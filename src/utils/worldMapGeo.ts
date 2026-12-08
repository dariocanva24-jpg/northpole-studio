/**
 * Global Geocoding & Real GPS Coordinate Resolver.
 * Combines Open-Meteo Geocoding (great for major cities & localized names like "Londres")
 * and Photon / OpenStreetMap (great for countries, provinces, islands & tiny villages).
 */

import type { Lang } from '../types/studio';

const KNOWN_CITY_COORDS: Record<string, [number, number]> = {
  madrid: [40.4168, -3.7038],
  barcelona: [41.3874, 2.1686],
  mallorca: [39.5696, 2.6502],
  'palma de mallorca': [39.5696, 2.6502],
  palma: [39.5696, 2.6502],
  valencia: [39.4699, -0.3763],
  sevilla: [37.3891, -5.9845],
  malaga: [36.7213, -4.4214],
  bilbao: [43.263, -2.935],
  espana: [40.4168, -3.7038],
  spain: [40.4168, -3.7038],
  tenerife: [28.2916, -16.6291],
  lisboa: [38.7223, -9.1393],
  londres: [51.5072, -0.1276],
  london: [51.5072, -0.1276],
  paris: [48.8566, 2.3522],
  roma: [41.9028, 12.4964],
  rome: [41.9028, 12.4964],
  berlin: [52.52, 13.405],
  'nueva york': [40.7128, -74.006],
  'new york': [40.7128, -74.006],
  chicago: [41.8781, -87.6298],
  miami: [25.7617, -80.1918],
  toronto: [43.6532, -79.3832],
  mexico: [19.4326, -99.1332],
  bogota: [4.711, -74.0721],
  lima: [-12.0464, -77.0428],
  santiago: [-33.4489, -70.6693],
  'buenos aires': [-34.6037, -58.3816],
  jujuy: [-24.1858, -65.2995],
  'san salvador de jujuy': [-24.1858, -65.2995],
  tokio: [35.6762, 139.6503],
  tokyo: [35.6762, 139.6503],
  sidney: [-33.8688, 151.2093],
  sydney: [-33.8688, 151.2093],
};

export function resolveLatLon(
  city: string,
  lat?: number,
  lon?: number,
): { lat: number; lon: number; isExact: boolean } {
  if (typeof lat === 'number' && typeof lon === 'number' && !Number.isNaN(lat) && !Number.isNaN(lon)) {
    return { lat, lon, isExact: true };
  }

  const normalized = city
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (KNOWN_CITY_COORDS[normalized]) {
    const [kLat, kLon] = KNOWN_CITY_COORDS[normalized];
    return { lat: kLat, lon: kLon, isExact: true };
  }

  for (const [key, coords] of Object.entries(KNOWN_CITY_COORDS)) {
    if (normalized.includes(key)) {
      return { lat: coords[0], lon: coords[1], isExact: true };
    }
  }

  // Fallback centered in Western Europe / Atlantic when a tiny village is typed offline
  return { lat: 40.4168, lon: -3.7038, isExact: false };
}

export interface GeocodingMatch {
  id: string;
  name: string;
  admin1?: string;
  country?: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  displayLabel: string;
  score: number;
}

function normalizeStr(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

type GeoJsonResponse = { results?: unknown[]; features?: unknown[] } | null;

/** Tiempo máximo por proveedor: si uno no responde (p. ej. Photon bloqueado en una red móvil),
 *  el otro devuelve resultados y el campo nunca se queda "cargando" indefinidamente. */
const GEO_TIMEOUT_MS = 5000;
const PHOTON_TIMEOUT_MS = 3500;

async function fetchJsonWithTimeout(
  url: string,
  timeoutMs: number,
  outer?: AbortSignal,
): Promise<GeoJsonResponse> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (outer) {
    if (outer.aborted) controller.abort();
    else outer.addEventListener('abort', abort, { once: true });
  }
  const timer = setTimeout(abort, timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as GeoJsonResponse;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    if (outer) outer.removeEventListener('abort', abort);
  }
}

/**
 * Open-Meteo: si la búsqueda completa no devuelve nada ("Salta Argentina"),
 * reintenta quitando la última palabra ("Salta") y luego solo con la primera,
 * para que escribir "ciudad + país" también dé resultados.
 */
async function fetchOpenMeteo(query: string, lang: Lang, signal?: AbortSignal): Promise<GeoJsonResponse> {
  const variants: string[] = [query];
  const tokens = query.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2) {
    const withoutLast = tokens.slice(0, -1).join(' ');
    if (withoutLast.length >= 2) variants.push(withoutLast);
    if (tokens[0].length >= 3) variants.push(tokens[0]);
  }
  const responses = await Promise.all(
    variants.map((variant) =>
      fetchJsonWithTimeout(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          variant,
        )}&count=6&language=${lang}&format=json`,
        GEO_TIMEOUT_MS,
        signal,
      ),
    ),
  );
  // Se devuelve la primera variante (de más a menos específica) que tenga resultados.
  return (
    responses.find((data) => data && Array.isArray(data.results) && data.results.length > 0) ??
    responses[0] ??
    null
  );
}

export async function searchGlobalPlaces(
  query: string,
  lang: Lang,
  signal?: AbortSignal,
): Promise<GeocodingMatch[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const qNorm = normalizeStr(trimmed);

  const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=6`;

  // Open-Meteo primero (suele responder en <1 s). Solo si no encuentra nada se espera a
  // Photon, que es más lento o puede estar bloqueado en algunas redes móviles.
  const omSettled = await Promise.allSettled([fetchOpenMeteo(trimmed, lang, signal)]);
  const omResult = omSettled[0];
  const omHasResults =
    omResult.status === 'fulfilled' &&
    Array.isArray(omResult.value?.results) &&
    (omResult.value?.results.length ?? 0) > 0;
  const phResult = omHasResults
    ? ({ status: 'fulfilled', value: null } as PromiseSettledResult<GeoJsonResponse>)
    : await Promise.allSettled([fetchJsonWithTimeout(photonUrl, PHOTON_TIMEOUT_MS, signal)]).then(
        (r) => r[0],
      );

  const candidates: GeocodingMatch[] = [];

  // 1. Parse Photon (OSM) — excels at countries, provinces, islands & tiny towns
  if (
    phResult.status === 'fulfilled' &&
    phResult.value &&
    Array.isArray((phResult.value as { features?: unknown }).features)
  ) {
    for (const feat of (phResult.value as { features: unknown[] }).features as Array<{
      geometry?: { coordinates?: [number, number] };
      properties?: {
        osm_id?: number;
        name?: string;
        country?: string;
        countrycode?: string;
        state?: string;
        county?: string;
        osm_value?: string;
        type?: string;
      };
    }>) {
      const p = feat.properties;
      const coords = feat.geometry?.coordinates;
      if (!p?.name || !coords) continue;

      const lon = coords[0];
      const lat = coords[1];
      const cc = (p.countrycode || '').toUpperCase();
      const region = p.state || p.county;
      const parts = [p.name];
      if (region && region.toLowerCase() !== p.name.toLowerCase()) parts.push(region);
      if (p.country && p.country.toLowerCase() !== p.name.toLowerCase()) parts.push(p.country);

      let score = 40;
      const type = (p.osm_value || p.type || '').toLowerCase();
      if (type === 'country') score += 90;
      else if (type === 'state' || type === 'region' || type === 'island') score += 70;
      else if (type === 'city' || type === 'administrative') score += 55;
      else if (type === 'town') score += 35;
      else if (type === 'village') score += 20;

      if (normalizeStr(p.name) === qNorm) score += 30;
      if (p.country && normalizeStr(p.country) === qNorm) score += 45;

      candidates.push({
        id: `ph-${p.osm_id || `${lat}-${lon}`}`,
        name: p.name,
        admin1: region,
        country: p.country,
        countryCode: cc,
        latitude: lat,
        longitude: lon,
        displayLabel: parts.join(', '),
        score,
      });
    }
  }

  // 2. Parse Open-Meteo — excels at major world cities & localized exonyms (Londres, Nueva York)
  if (
    omResult.status === 'fulfilled' &&
    omResult.value &&
    Array.isArray(omResult.value.results)
  ) {
    for (const item of omResult.value.results as Array<{
      id: number;
      name: string;
      admin1?: string;
      country?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
      population?: number;
      feature_code?: string;
    }>) {
      const cc = (item.country_code || '').toUpperCase();
      const parts = [item.name];
      if (item.admin1 && item.admin1.toLowerCase() !== item.name.toLowerCase()) {
        parts.push(item.admin1);
      }
      if (item.country) parts.push(item.country);

      const pop = item.population || 0;
      let score = 30;
      if (pop >= 1_000_000) score += 110;
      else if (pop >= 200_000) score += 80;
      else if (pop >= 30_000) score += 50;
      else if (pop >= 5_000) score += 25;

      if (item.feature_code === 'PPLC') score += 35; // Capital city
      if (normalizeStr(item.name) === qNorm) score += 25;

      candidates.push({
        id: `om-${item.id}`,
        name: item.name,
        admin1: item.admin1,
        country: item.country,
        countryCode: cc,
        latitude: item.latitude,
        longitude: item.longitude,
        displayLabel: parts.join(', '),
        score,
      });
    }
  }

  // Sort by relevance + population, then deduplicate within ~0.18 deg (~18 km)
  candidates.sort((a, b) => b.score - a.score);
  const deduped: GeocodingMatch[] = [];
  for (const cand of candidates) {
    const duplicate = deduped.some(
      (existing) =>
        Math.abs(existing.latitude - cand.latitude) < 0.18 &&
        Math.abs(existing.longitude - cand.longitude) < 0.18 &&
        normalizeStr(existing.name) === normalizeStr(cand.name),
    );
    if (!duplicate) {
      deduped.push(cand);
    }
    if (deduped.length >= 7) break;
  }

  return deduped;
}
