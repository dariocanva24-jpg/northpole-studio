import { useMemo, useRef, useState } from 'react';
import { geoInterpolate, geoMercator, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldCountriesRaw from 'world-atlas/countries-110m.json';
import { Compass, LocateFixed, Minus, Plus } from 'lucide-react';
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

const worldTopology = worldCountriesRaw as unknown as Topology<{
  countries: GeometryCollection;
}>;
const countriesGeo = feature(worldTopology, worldTopology.objects.countries);
const countryBordersGeo = mesh(worldTopology, worldTopology.objects.countries);

const MAP_W = 800;
const MAP_H = 440;

export function RealWorldRadarMap({
  city,
  lat,
  lon,
  entityKey,
  lang,
  isFullscreen = false,
  onPinCoords,
}: RealWorldRadarMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const target = useMemo(() => resolveLatLon(city, lat, lon), [city, lat, lon]);
  const [zoom, setZoom] = useState(1.6);
  const [centerOverride, setCenterOverride] = useState<[number, number] | null>(null);

  const centerLon = centerOverride ? centerOverride[0] : target.lon;
  const centerLat = centerOverride ? centerOverride[1] : target.lat;
  const originLon = entityKey === 'reyes' ? 35.21 : 16.0;
  const originLat = entityKey === 'reyes' ? 31.77 : 79.0;

  const { countriesPath, bordersPath, routePath, originPx, targetPx, projection } = useMemo(() => {
    const originLonLat: [number, number] = [originLon, originLat];
    const proj = geoMercator()
      .center([centerLon, centerLat])
      .scale(130 * zoom)
      .translate([MAP_W / 2, MAP_H / 2]);

    const pathGen = geoPath(proj);
    const cPath = pathGen(countriesGeo) || '';
    const bPath = pathGen(countryBordersGeo) || '';

    const interp = geoInterpolate(originLonLat, [target.lon, target.lat]);
    const coords: [number, number][] = [];
    for (let i = 0; i <= 40; i++) {
      coords.push(interp(i / 40));
    }
    const rPath =
      pathGen({
        type: 'LineString',
        coordinates: coords,
      }) || '';

    const oPx = proj(originLonLat) || [MAP_W * 0.5, MAP_H * 0.25];
    const tPx = proj([target.lon, target.lat]) || [MAP_W * 0.5, MAP_H * 0.55];

    return {
      countriesPath: cPath,
      bordersPath: bPath,
      routePath: rPath,
      originPx: oPx,
      targetPx: tPx,
      projection: proj,
    };
  }, [centerLat, centerLon, originLat, originLon, target.lat, target.lon, zoom]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isFullscreen || !onPinCoords || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * MAP_W;
    const svgY = ((e.clientY - rect.top) / rect.height) * MAP_H;
    const coords = projection.invert?.([svgX, svgY]);
    if (!coords) return;
    const [pickedLon, pickedLat] = coords;
    if (
      Number.isFinite(pickedLat) &&
      Number.isFinite(pickedLon) &&
      pickedLat >= -80 &&
      pickedLat <= 84
    ) {
      setCenterOverride(null);
      onPinCoords(pickedLat, pickedLon);
    }
  };

  const handleRecenter = () => {
    setCenterOverride(null);
    setZoom(1.8);
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-gold-royal/40 bg-night-deep ${
        isFullscreen ? 'h-[260px] sm:h-[320px]' : 'h-[230px] sm:h-[260px]'
      }`}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        preserveAspectRatio="xMidYMid slice"
        onClick={handleSvgClick}
        role="img"
        aria-label={
          lang === 'es'
            ? 'Mapa vectorial interactivo para fijar ubicación'
            : 'Interactive vector map to pin location'
        }
        className="h-full w-full cursor-crosshair select-none"
      >
        <rect width={MAP_W} height={MAP_H} fill="#071124" />
        <path d={countriesPath} fill="#102542" />
        <path d={bordersPath} fill="none" stroke="#C59B27" strokeOpacity="0.45" strokeWidth="0.9" />
        <path
          d={routePath}
          fill="none"
          stroke="#F5ECD7"
          strokeWidth="2.4"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />

        {/* Origin beacon */}
        <circle cx={originPx[0]} cy={originPx[1]} r="6" fill="#C8A24A" stroke="#F5ECD7" strokeWidth="1.5" />

        {/* Target pin */}
        <circle
          cx={targetPx[0]}
          cy={targetPx[1]}
          r="11"
          fill="rgba(163, 22, 33, 0.35)"
          stroke="#C8A24A"
          strokeWidth="1.5"
        />
        <circle cx={targetPx[0]} cy={targetPx[1]} r="5.5" fill="#A31621" stroke="#FFFFFF" strokeWidth="1.8" />
      </svg>

      {/* Top-right Zoom & Recenter Controls */}
      <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(6, +(z * 1.35).toFixed(2)))}
          aria-label={lang === 'es' ? 'Acercar mapa' : 'Zoom in'}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gold-royal/45 bg-night-void/90 text-gold-champagne transition hover:border-gold-champagne"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, +(z / 1.35).toFixed(2)))}
          aria-label={lang === 'es' ? 'Alejar mapa' : 'Zoom out'}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gold-royal/45 bg-night-void/90 text-gold-champagne transition hover:border-gold-champagne"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          className="flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-gold-royal/45 bg-night-void/90 px-2.5 text-[11px] font-semibold text-gold-champagne transition hover:border-gold-champagne"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          <span>{lang === 'es' ? 'Centrar' : 'Center'}</span>
        </button>
      </div>

      {/* Bottom Hint */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-royal/35 bg-night-void/90 px-2.5 py-1 text-[11px] font-medium text-ivory-muted">
          <Compass className="h-3 w-3 text-gold-royal" />
          <span className="truncate">
            {city || (lang === 'es' ? 'Ubicación' : 'Location')} ·{' '}
            {target.isExact
              ? `(${target.lat.toFixed(2)}, ${target.lon.toFixed(2)})`
              : lang === 'es'
                ? 'sin ubicar, toca el mapa'
                : 'not located, tap the map'}
          </span>
        </span>
        {!isFullscreen && onPinCoords && (
          <span className="hidden rounded-full border border-gold-royal/30 bg-night-void/90 px-2.5 py-1 text-[10px] font-medium text-gold-champagne sm:inline-block">
            {lang === 'es' ? 'Toca el mapa para mover el pin' : 'Tap map to move pin'}
          </span>
        )}
      </div>
    </div>
  );
}
