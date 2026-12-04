import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Compass, Layers, LocateFixed } from 'lucide-react';
import type { EntityId, Lang } from '../types/studio';
import { resolveLatLon } from '../utils/worldMapGeo';

interface RealWorldRadarMapProps {
  city: string;
  lat?: number;
  lon?: number;
  entityKey: EntityId;
  lang: Lang;
  isFullscreen?: boolean;
  onPinCoords?: (lat: number, lon: number) => void;
}

function buildCurvedRoute(
  start: [number, number],
  end: [number, number],
  steps = 40,
): [number, number][] {
  const pts: [number, number][] = [];
  const dLon = end[1] - start[1];
  const dLat = end[0] - start[0];
  const dist = Math.hypot(dLat, dLon);
  const arcLift = Math.min(18, Math.max(2, dist * 0.14));

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = start[0] + dLat * t + Math.sin(t * Math.PI) * arcLift;
    const lon = start[1] + dLon * t;
    pts.push([Math.max(-82, Math.min(84, lat)), lon]);
  }
  return pts;
}

export function RealWorldRadarMap({
  city,
  lat,
  lon,
  entityKey,
  lang,
  isFullscreen = false,
  onPinCoords,
}: RealWorldRadarMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.TileLayer | null>(null);
  const labelsLayerRef = useRef<L.TileLayer | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const targetMarkerRef = useRef<L.Marker | null>(null);
  const travelerMarkerRef = useRef<L.Marker | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [mapStyle, setMapStyle] = useState<'satellite' | 'dark'>('satellite');

  const target = useMemo(() => resolveLatLon(city, lat, lon), [city, lat, lon]);
  const origin: [number, number] = useMemo(
    () => (entityKey === 'reyes' ? [31.77, 35.21] : [79.0, 16.0]),
    [entityKey],
  );
  const routePoints = useMemo(
    () => buildCurvedRoute(origin, [target.lat, target.lon]),
    [origin, target.lat, target.lon],
  );

  // Initialize Leaflet Map once
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [target.lat, target.lon],
      zoom: 5,
      minZoom: 2,
      maxZoom: 16,
      zoomControl: true,
      worldCopyJump: true,
    });

    mapRef.current = map;
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      if (animFrameRef.current !== null) {
        window.cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      labelsLayerRef.current = null;
      routeLineRef.current = null;
      targetMarkerRef.current = null;
      travelerMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap tile style (Google Earth Satellite Night vs Dark GPS Map)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (baseLayerRef.current) {
      map.removeLayer(baseLayerRef.current);
      baseLayerRef.current = null;
    }
    if (labelsLayerRef.current) {
      map.removeLayer(labelsLayerRef.current);
      labelsLayerRef.current = null;
    }

    if (mapStyle === 'satellite') {
      baseLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri World Imagery',
          maxZoom: 17,
          className: 'leaflet-satellite-night',
        },
      ).addTo(map);

      labelsLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Esri Labels',
          maxZoom: 17,
          pane: 'overlayPane',
        },
      ).addTo(map);
    } else {
      baseLayerRef.current = L.tileLayer(
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: 'OpenStreetMap',
          maxZoom: 18,
          className: 'leaflet-dark-night',
        },
      ).addTo(map);
    }
  }, [mapStyle]);

  // Handle Parent Click-to-Pin on Map
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      if (!isFullscreen && onPinCoords) {
        onPinCoords(e.latlng.lat, e.latlng.lng);
      }
    };
    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [isFullscreen, onPinCoords]);

  // Invalidate size when toggling fullscreen Child Mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);
    return () => window.clearTimeout(t);
  }, [isFullscreen]);

  // Update Route, Target Beacon, Moving Sleigh/Star & Camera Focus
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
    }
    if (targetMarkerRef.current) {
      map.removeLayer(targetMarkerRef.current);
    }
    if (travelerMarkerRef.current) {
      map.removeLayer(travelerMarkerRef.current);
    }
    if (animFrameRef.current !== null) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    // Golden dashed route arc
    routeLineRef.current = L.polyline(routePoints, {
      color: '#F5D061',
      weight: 2.5,
      opacity: 0.85,
      dashArray: '6 6',
    }).addTo(map);

    // Pulsing Target Beacon + City Tag
    const safeCity = city
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .toUpperCase();

    const targetIcon = L.divIcon({
      className: '',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      html: `
        <div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
          <span class="gps-beacon-ring" style="position:absolute;inset:0;border-radius:9999px;border:2px solid #22C55E;"></span>
          <span style="width:11px;height:11px;border-radius:9999px;background:#F5D061;border:2px solid #070D1F;box-shadow:0 0 12px #F5D061;"></span>
          <div style="position:absolute;top:24px;left:50%;transform:translateX(-50%);white-space:nowrap;background:rgba(7,13,31,0.92);border:1px solid rgba(245,208,97,0.65);color:#F5D061;padding:2px 8px;border-radius:9999px;font-family:Cinzel,Georgia,serif;font-size:10px;font-weight:700;letter-spacing:0.05em;box-shadow:0 4px 12px rgba(0,0,0,0.65);">
            ★ ${safeCity}
          </div>
        </div>
      `,
    });

    targetMarkerRef.current = L.marker([target.lat, target.lon], {
      icon: targetIcon,
      interactive: false,
    }).addTo(map);

    // Animated Sleigh / Bethlehem Star along real GPS route
    const travelerHtml =
      entityKey === 'reyes'
        ? `<div style="width:26px;height:26px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 8px rgba(245,208,97,0.95));">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path d="M12 2 L14.4 9.6 L22 12 L14.4 14.4 L12 22 L9.6 14.4 L2 12 L9.6 9.6 Z" fill="#FFF4C4" stroke="#D4AF37" stroke-width="1.2"/>
            </svg>
           </div>`
        : `<div style="width:28px;height:22px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 0 8px rgba(245,208,97,0.95));">
            <svg viewBox="0 0 28 20" width="26" height="19">
              <path d="M3 14 L21 14 C24 14 25 11 25 8 M6 14 L6 8 L16 8 L19 13" fill="none" stroke="#FFF4C4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="24" cy="6" r="2.2" fill="#EF4444"/>
            </svg>
           </div>`;

    const travelerIcon = L.divIcon({
      className: '',
      iconSize: [28, 26],
      iconAnchor: [14, 13],
      html: travelerHtml,
    });

    travelerMarkerRef.current = L.marker(routePoints[0], {
      icon: travelerIcon,
      interactive: false,
    }).addTo(map);

    // Smooth continuous animation along route
    const startTime = performance.now();
    const durationMs = 7000;
    const animate = (now: number) => {
      if (routePoints.length < 2) return;
      const elapsed = Math.max(0, now - startTime);
      const progress = (elapsed % durationMs) / durationMs;
      const exactIdx = progress * (routePoints.length - 1);
      const i0 = Math.max(0, Math.min(routePoints.length - 1, Math.floor(exactIdx)));
      const i1 = Math.min(routePoints.length - 1, i0 + 1);
      const frac = exactIdx - i0;
      const p0 = routePoints[i0];
      const p1 = routePoints[i1];
      if (p0 && p1) {
        const curLat = p0[0] + (p1[0] - p0[0]) * frac;
        const curLon = p0[1] + (p1[1] - p0[1]) * frac;
        travelerMarkerRef.current?.setLatLng([curLat, curLon]);
      }
      animFrameRef.current = window.requestAnimationFrame(animate);
    };
    animFrameRef.current = window.requestAnimationFrame(animate);

    // Fly camera to destination city
    map.flyTo([target.lat, target.lon], Math.max(map.getZoom(), 5), {
      duration: 1.0,
    });
  }, [city, target.lat, target.lon, entityKey, routePoints]);

  const handleZoomCity = () => {
    mapRef.current?.flyTo([target.lat, target.lon], 10, { duration: 1.0 });
  };

  const handleFitRoute = () => {
    const map = mapRef.current;
    if (!map || !routeLineRef.current) return;
    map.fitBounds(routeLineRef.current.getBounds(), { padding: [36, 36], duration: 0.9 });
  };

  return (
    <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-gold-bright/35 bg-night-deep shadow-xl">
      {/* Real Interactive Leaflet Map */}
      <div
        ref={mapContainerRef}
        className={isFullscreen ? 'h-64 w-full' : 'h-48 w-full'}
        aria-label={`GPS Radar Map: ${city}`}
      />

      {/* Top-Right Interactive Map Controls */}
      <div className="absolute right-2.5 top-2.5 z-[400] flex flex-wrap justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setMapStyle((s) => (s === 'satellite' ? 'dark' : 'satellite'))}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-gold-bright/45 bg-night-navy/95 px-2.5 text-[11px] font-semibold text-gold-bright transition-colors hover:bg-night-elevated"
        >
          <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>
            {mapStyle === 'satellite'
              ? lang === 'es'
                ? 'Satélite'
                : 'Satellite'
              : lang === 'es'
                ? 'Mapa GPS'
                : 'Night GPS'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleZoomCity}
          title={lang === 'es' ? 'Acercar a tu ciudad' : 'Zoom to city'}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-gold-bright/35 bg-night-navy/95 px-2.5 text-[11px] font-semibold text-ivory transition-colors hover:border-gold-bright"
        >
          <LocateFixed className="h-3.5 w-3.5 text-gold-bright" strokeWidth={1.75} />
          <span>{lang === 'es' ? 'Ciudad' : 'City'}</span>
        </button>

        <button
          type="button"
          onClick={handleFitRoute}
          title={lang === 'es' ? 'Ver ruta completa' : 'View full route'}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-gold-bright/35 bg-night-navy/95 px-2.5 text-[11px] font-semibold text-ivory transition-colors hover:border-gold-bright"
        >
          <Compass className="h-3.5 w-3.5 text-gold-bright" strokeWidth={1.75} />
          <span>{lang === 'es' ? 'Ruta' : 'Route'}</span>
        </button>
      </div>

      {/* Subtle GPS Coordinates Overlay */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 z-[400] rounded-md border border-gold-bright/25 bg-night-navy/90 px-2 py-0.5 text-[10px] font-medium tabular-nums text-ivory-muted">
        GPS {target.lat.toFixed(2)}°, {target.lon.toFixed(2)}°
      </div>
    </div>
  );
}
