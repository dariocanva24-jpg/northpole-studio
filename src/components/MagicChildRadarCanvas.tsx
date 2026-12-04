import { useEffect, useMemo, useRef } from 'react';
import { geoInterpolate, geoMercator, geoPath } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldCountriesRaw from 'world-atlas/countries-110m.json';
import type { EntityId, Lang } from '../types/studio';
import { resolveLatLon } from '../utils/worldMapGeo';

interface MagicChildRadarCanvasProps {
  city: string;
  lat?: number;
  lon?: number;
  entityKey: EntityId;
  lang: Lang;
  isFullscreen?: boolean;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

const worldTopology = worldCountriesRaw as unknown as Topology<{
  countries: GeometryCollection;
}>;
const countriesGeo = feature(worldTopology, worldTopology.objects.countries);
const countryBordersGeo = mesh(worldTopology, worldTopology.objects.countries);

function clampLat(lat: number): number {
  return Math.max(-74, Math.min(79, lat));
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSantaSleighIcon(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  const flip = Math.cos(angle) < 0 ? -1 : 1;
  const tilt = Math.max(-0.38, Math.min(0.38, Math.sin(angle) * 0.35));
  ctx.scale(flip, 1);
  ctx.rotate(tilt);

  ctx.shadowColor = 'rgba(252, 246, 186, 0.95)';
  ctx.shadowBlur = 14;

  ctx.strokeStyle = '#FCF6BA';
  ctx.fillStyle = '#D4AF37';
  ctx.lineWidth = 1.9;

  // Sleigh runner
  ctx.beginPath();
  ctx.moveTo(-15, 7);
  ctx.quadraticCurveTo(-4, 9, 6, 7);
  ctx.quadraticCurveTo(10, 6, 11, 2);
  ctx.stroke();

  // Sleigh body
  ctx.beginPath();
  ctx.moveTo(-13, 4);
  ctx.lineTo(-14, -5);
  ctx.quadraticCurveTo(-9, -3, -3, -1);
  ctx.lineTo(3, -1);
  ctx.quadraticCurveTo(6, -6, 9, -4);
  ctx.lineTo(6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Reins
  ctx.strokeStyle = 'rgba(252, 246, 186, 0.8)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(7, -2);
  ctx.lineTo(16, -4);
  ctx.stroke();

  // Reindeer
  ctx.fillStyle = '#FCF6BA';
  ctx.beginPath();
  ctx.ellipse(18.5, -2, 5.2, 2.6, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(24.5, -5.8, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FCF6BA';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(23.5, -7.8);
  ctx.lineTo(22.5, -11.5);
  ctx.moveTo(24.5, -7.8);
  ctx.lineTo(26.5, -11.5);
  ctx.stroke();

  // Rudolph nose
  ctx.fillStyle = '#FF5A67';
  ctx.shadowColor = '#FF5A67';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(26.8, -5.4, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawReyesCaravanIcon(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y);
  const flip = Math.cos(angle) < 0 ? -1 : 1;
  ctx.scale(flip, 1);

  ctx.shadowColor = 'rgba(252, 246, 186, 0.95)';
  ctx.shadowBlur = 14;

  const offsets = [-14, -3, 8];
  offsets.forEach((ox, idx) => {
    const oy = idx === 1 ? -1.5 : 0.5;
    ctx.fillStyle = idx === 1 ? '#FCF6BA' : '#E3BE54';
    ctx.beginPath();
    ctx.ellipse(ox, oy + 2, 4.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ox + 2.5, oy + 1);
    ctx.lineTo(ox + 4.5, oy - 3.5);
    ctx.lineTo(ox + 6, oy - 3);
    ctx.lineTo(ox + 3.8, oy + 1.5);
    ctx.fill();
    ctx.strokeStyle = '#FCF6BA';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ox - 2.5, oy + 3);
    ctx.lineTo(ox - 3, oy + 7);
    ctx.moveTo(ox + 2, oy + 3);
    ctx.lineTo(ox + 2.5, oy + 7);
    ctx.stroke();
    ctx.fillStyle = '#FCF6BA';
    ctx.beginPath();
    ctx.arc(ox, oy - 2.5, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#FFF9D6';
  ctx.shadowColor = '#FCF6BA';
  ctx.shadowBlur = 15;
  drawStarShape(ctx, 21, -7, 6.2, 2.1, 4);
  ctx.fill();

  ctx.restore();
}

export function MagicChildRadarCanvas({
  city,
  lat,
  lon,
  entityKey,
  lang,
  isFullscreen = false,
}: MagicChildRadarCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const target = useMemo(() => resolveLatLon(city, lat, lon), [city, lat, lon]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const particles: SparkParticle[] = [];
    const stars = Array.from({ length: 42 }, (_, i) => ({
      x: (Math.sin(i * 19.31) + 1) / 2,
      y: (Math.cos(i * 47.73) + 1) / 2,
      r: i % 3 === 0 ? 1.5 : 0.9,
      phase: i * 0.9,
      isGold: i % 4 === 0,
    }));

    // Real origin coordinates: Oriente (Jerusalem/Arabian East) vs Arctic Polo Norte
    const destLonLat: [number, number] = [target.lon, clampLat(target.lat)];
    const originLonLat: [number, number] =
      entityKey === 'reyes'
        ? [35.21, 31.77]
        : [target.lon < -25 ? -44 : 16, 73.5];

    // Build smart framing box with geographic margin so surrounding continents & borders shine
    const dLon = Math.abs(destLonLat[0] - originLonLat[0]);
    const dLat = Math.abs(destLonLat[1] - originLonLat[1]);
    const lonPad = Math.max(20, dLon * 0.34);
    const latPad = Math.max(12, dLat * 0.25);

    const frameBoundsGeo = {
      type: 'MultiPoint' as const,
      coordinates: [
        [Math.max(-175, Math.min(destLonLat[0], originLonLat[0]) - lonPad), clampLat(Math.min(destLonLat[1], originLonLat[1]) - latPad)],
        [Math.min(175, Math.max(destLonLat[0], originLonLat[0]) + lonPad), clampLat(Math.max(destLonLat[1], originLonLat[1]) + latPad)],
      ],
    };

    const interpolator = geoInterpolate(originLonLat, destLonLat);
    const geodesicGeoPoints: [number, number][] = Array.from({ length: 65 }, (_, i) =>
      interpolator(i / 64),
    );

    // Offscreen static map cache (re-rendered only if dimensions change)
    let cachedW = 0;
    let cachedH = 0;
    let mapCache: HTMLCanvasElement | null = null;
    let projectedRoute: [number, number][] = [];
    let originPx: [number, number] = [100, 80];
    let destPx: [number, number] = [200, 200];

    const rebuildMapCache = (w: number, h: number, dpr: number) => {
      cachedW = w;
      cachedH = h;
      const off = document.createElement('canvas');
      off.width = Math.round(w * dpr);
      off.height = Math.round(h * dpr);
      const octx = off.getContext('2d');
      if (!octx) return;

      octx.save();
      octx.scale(dpr, dpr);

      // 1. Deep Ocean Backdrop
      const bg = octx.createRadialGradient(w / 2, h * 0.48, 12, w / 2, h / 2, Math.max(w, h) * 0.78);
      bg.addColorStop(0, '#0B1F47');
      bg.addColorStop(0.6, '#071430');
      bg.addColorStop(1, '#040B1C');
      octx.fillStyle = bg;
      octx.fillRect(0, 0, w, h);

      // 2. Smart GeoMercator projection fitted between Origin & Destination
      const projection = geoMercator().fitExtent(
        [
          [26, 36],
          [w - 26, h - 38],
        ],
        frameBoundsGeo,
      );
      const pathGen = geoPath(projection, octx);

      // 3. Continents & Countries filled in midnight teal-blue (#102542)
      octx.fillStyle = '#102542';
      octx.beginPath();
      pathGen(countriesGeo);
      octx.fill();

      // 4. Illuminated Golden Coastlines & Country Borders (#C59B27)
      octx.strokeStyle = 'rgba(197, 155, 39, 0.56)';
      octx.lineWidth = 0.85;
      octx.beginPath();
      pathGen(countriesGeo);
      octx.stroke();

      octx.strokeStyle = 'rgba(197, 155, 39, 0.34)';
      octx.lineWidth = 0.6;
      octx.beginPath();
      pathGen(countryBordersGeo);
      octx.stroke();

      // 5. Concentric Subtle Gold Radar Rings
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(w, h) * 0.45;
      [0.32, 0.58, 0.82, 1.0].forEach((ratio, idx) => {
        octx.strokeStyle =
          idx === 3 ? 'rgba(212, 175, 55, 0.48)' : 'rgba(212, 175, 55, 0.2)';
        octx.lineWidth = idx === 3 ? 1.4 : 0.9;
        octx.beginPath();
        octx.arc(cx, cy, maxR * ratio, 0, Math.PI * 2);
        octx.stroke();
      });

      octx.restore();

      mapCache = off;
      projectedRoute = geodesicGeoPoints
        .map((pt) => projection(pt))
        .filter((p): p is [number, number] => Boolean(p));
      const oP = projection(originLonLat);
      const dP = projection(destLonLat);
      if (oP) originPx = oP;
      if (dP) destPx = dP;
    };

    const startTime = performance.now();
    let lastEmit = 0;

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 350;
      const h = canvas.clientHeight || 300;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      if (!mapCache || cachedW !== w || cachedH !== h) {
        rebuildMapCache(w, h, dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      if (mapCache) {
        ctx.drawImage(mapCache, 0, 0, w, h);
      }

      const cx = w / 2;
      const cy = h / 2;
      const radarR = Math.min(w, h) * 0.45;
      const tSec = Math.max(0, (now - startTime) / 1000);

      // Subtle twinkling stars over ocean/sky
      for (const s of stars) {
        const sx = s.x * w;
        const sy = s.y * h;
        const alpha = 0.16 + 0.45 * (0.5 + 0.5 * Math.sin(tSec * 2 + s.phase));
        ctx.fillStyle = s.isGold
          ? `rgba(252, 246, 186, ${alpha})`
          : `rgba(226, 236, 255, ${alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotating Golden Radar Sweep Beam
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radarR, 0, Math.PI * 2);
      ctx.clip();

      const sweepAngle = (tSec * 1.05) % (Math.PI * 2);
      const beamSpan = 0.85;
      const slices = 20;
      for (let i = 0; i < slices; i++) {
        const frac = i / slices;
        const a0 = sweepAngle - beamSpan * (1 - frac);
        const a1 = sweepAngle - beamSpan * (1 - (i + 1) / slices);
        ctx.fillStyle = `rgba(252, 246, 186, ${0.18 * Math.pow(frac, 2.2)})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radarR, a0, a1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(252, 246, 186, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * radarR, cy + Math.sin(sweepAngle) * radarR);
      ctx.stroke();
      ctx.restore();

      // Geodesic Dotted Starlight Route (Origin -> Destination)
      if (projectedRoute.length >= 2) {
        ctx.save();
        ctx.strokeStyle = 'rgba(252, 246, 186, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([2.5, 5]);
        ctx.shadowColor = 'rgba(252, 246, 186, 0.65)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        projectedRoute.forEach(([px, py], i) => {
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Origin Star + Label (POLO NORTE / ORIENTE)
      ctx.fillStyle = '#FCF6BA';
      ctx.shadowColor = '#F5D061';
      ctx.shadowBlur = 12;
      drawStarShape(ctx, originPx[0], originPx[1], 6, 2.5, 5);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = '700 9px Cinzel, Georgia, serif';
      ctx.fillStyle = '#FCF6BA';
      ctx.textAlign = 'center';
      ctx.fillText(
        entityKey === 'reyes' ? 'ORIENTE' : lang === 'es' ? 'POLO NORTE' : 'NORTH POLE',
        Math.max(42, Math.min(w - 42, originPx[0])),
        Math.max(22, originPx[1] - 12),
      );

      // Pulsing Destination Beacon + City Label
      const ping = (tSec * 0.78) % 1;
      ctx.strokeStyle = `rgba(252, 246, 186, ${0.85 * (1 - ping)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(destPx[0], destPx[1], 5 + ping * 20, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FCF6BA';
      ctx.shadowColor = '#F5D061';
      ctx.shadowBlur = 14;
      drawStarShape(ctx, destPx[0], destPx[1], 7, 3, 5);
      ctx.fill();
      ctx.shadowBlur = 0;

      const cityLabel = (city || (lang === 'es' ? 'Madrid' : 'London')).toUpperCase();
      ctx.font = '700 9.5px Cinzel, Georgia, serif';
      const labelText = `★ ${cityLabel.slice(0, 20)}`;
      const pillW = Math.min(172, ctx.measureText(labelText).width + 16);
      const pillX = Math.max(10, Math.min(w - pillW - 10, destPx[0] - pillW / 2));
      const pillY = Math.min(h - 24, destPx[1] + 12);

      ctx.fillStyle = 'rgba(5, 12, 29, 0.88)';
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.85)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 19, 9.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FCF6BA';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, pillX + pillW / 2, pillY + 10);

      // Animated Traveler along Real Geodesic Route
      if (projectedRoute.length >= 2) {
        const progress = 0.06 + 0.88 * ((tSec % 8) / 8);
        const exactIdx = progress * (projectedRoute.length - 1);
        const i0 = Math.max(0, Math.min(projectedRoute.length - 2, Math.floor(exactIdx)));
        const i1 = i0 + 1;
        const frac = exactIdx - i0;
        const p0 = projectedRoute[i0];
        const p1 = projectedRoute[i1];
        const tx = p0[0] + (p1[0] - p0[0]) * frac;
        const ty = p0[1] + (p1[1] - p0[1]) * frac;
        const angle = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);

        // Illuminated golden segment traveled so far
        ctx.strokeStyle = '#FCF6BA';
        ctx.lineWidth = 2.4;
        ctx.shadowColor = 'rgba(252, 246, 186, 0.8)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        for (let i = 0; i <= i0; i++) {
          const [rx, ry] = projectedRoute[i];
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (now - lastEmit > 45) {
          lastEmit = now;
          particles.push({
            x: tx + (Math.random() - 0.5) * 6,
            y: ty + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.4 + 0.1,
            life: 0,
            maxLife: 22 + Math.random() * 16,
            size: 1.4 + Math.random() * 1.8,
          });
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life += 1;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          const a = 1 - p.life / p.maxLife;
          ctx.fillStyle = `rgba(252, 246, 186, ${a * 0.9})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
          ctx.fill();
        }

        if (entityKey === 'reyes') {
          drawReyesCaravanIcon(ctx, tx, ty, angle);
        } else {
          drawSantaSleighIcon(ctx, tx, ty, angle);
        }
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [city, target.lat, target.lon, entityKey, lang]);

  return (
    <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-gold-royal/50 bg-night-void">
      <canvas
        ref={canvasRef}
        className={`block w-full ${isFullscreen ? 'h-72 sm:h-80 lg:h-[420px]' : 'h-64 lg:h-[390px]'}`}
        aria-label={`Magic Radar: ${city}`}
      />
      <div
        role="status"
        className="pointer-events-none absolute left-3 top-2.5 flex items-center gap-1.5 rounded-full border border-gold-royal/40 bg-night-navy/95 px-2.5 py-0.5 text-[11px] font-semibold text-gold-champagne"
      >
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint-border" />
        <span>
          {entityKey === 'reyes'
            ? lang === 'es'
              ? 'Oriente en directo'
              : 'Orient live'
            : lang === 'es'
              ? 'Polo Norte en directo'
              : 'North Pole live'}
        </span>
      </div>
    </div>
  );
}
