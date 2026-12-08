import type { ChildProfile, EntityId, Lang } from '../types/studio';
import reyesSpriteUrl from '../assets/reyes-sprite.png';
import sampleLivingRoomUrl from '../assets/sample-living-room.jpg';
import santaSpriteUrl from '../assets/santa-sprite.png';
import { formatCampaignNightStamp } from './campaignDates';
import {
  drawPdfCropMarks,
  drawVectorQrOnPdfPage,
  renderCertificateCanvas,
} from './certificateRenderer';

const A4_W = 595.28;
const A4_H = 841.89;
const CANVAS_W = 1240;
const CANVAS_H = 1754;

function triggerPdfDownload(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function ensureFonts(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    await Promise.all([
      document.fonts.ready,
      document.fonts.load('700 36px Cinzel'),
      document.fonts.load('600 28px "Cormorant Garamond"'),
      document.fonts.load('400 64px "Great Vibes"'),
    ]).catch(() => undefined);
  }
}

function drawParchmentBase(ctx: CanvasRenderingContext2D): void {
  const bg = ctx.createRadialGradient(
    CANVAS_W / 2,
    CANVAS_H * 0.44,
    140,
    CANVAS_W / 2,
    CANVAS_H / 2,
    CANVAS_W * 0.96,
  );
  bg.addColorStop(0, '#FCF6E6');
  bg.addColorStop(0.6, '#F6EFE0');
  bg.addColorStop(1, '#E3CFA9');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle parchment texture speckles
  ctx.save();
  for (let i = 0; i < 1600; i++) {
    const rx = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * CANVAS_W;
    const ry = Math.abs((Math.sin(i * 78.233) * 19341.123) % 1) * CANVAS_H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 92, 30, 0.03)' : 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(rx, ry, 2, 2);
  }
  ctx.restore();

  // Double metallic gold borders
  const goldGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  goldGrad.addColorStop(0, '#C59B27');
  goldGrad.addColorStop(0.35, '#F0D57A');
  goldGrad.addColorStop(0.7, '#B38728');
  goldGrad.addColorStop(1, '#8C620D');

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 7;
  ctx.strokeRect(46, 46, CANVAS_W - 92, CANVAS_H - 92);

  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 64, CANVAS_W - 128, CANVAS_H - 128);

  drawBaroqueCorner(ctx, 80, 80, 1, 1);
  drawBaroqueCorner(ctx, CANVAS_W - 80, 80, -1, 1);
  drawBaroqueCorner(ctx, 80, CANVAS_H - 80, 1, -1);
  drawBaroqueCorner(ctx, CANVAS_W - 80, CANVAS_H - 80, -1, -1);
}

function drawBaroqueCorner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.quadraticCurveTo(0, 0, 56, 0);
  ctx.moveTo(12, 46);
  ctx.quadraticCurveTo(14, 14, 46, 12);
  ctx.stroke();

  ctx.fillStyle = '#C59B27';
  ctx.beginPath();
  ctx.arc(10, 10, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoldStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  pts = 4,
): void {
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const a = (i * Math.PI) / pts - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawRoyalHeaderBanner(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string,
): void {
  // Crimson Velvet Banner (#7A121C) with gold bevel
  ctx.save();
  ctx.shadowColor = 'rgba(40, 6, 10, 0.28)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;

  const grad = ctx.createLinearGradient(110, 100, CANVAS_W - 110, 230);
  grad.addColorStop(0, '#8E1722');
  grad.addColorStop(0.5, '#7A121C');
  grad.addColorStop(1, '#580A11');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(110, 102, CANVAS_W - 220, 124, 18);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(116, 108, CANVAS_W - 232, 112, 14);
  ctx.stroke();

  ctx.fillStyle = '#FCF6BA';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 32px Cinzel, Georgia, serif';
  ctx.fillText(title, CANVAS_W / 2, 148, CANVAS_W - 280);

  ctx.fillStyle = '#F3DFC1';
  ctx.font = 'italic 500 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(subtitle, CANVAS_W / 2, 190, CANVAS_W - 280);
}

function drawDemoWatermarkCanvas(ctx: CanvasRenderingContext2D, lang: Lang): void {
  ctx.save();
  ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
  ctx.rotate(-Math.PI / 5);
  ctx.fillStyle = 'rgba(122, 18, 28, 0.14)';
  ctx.font = '700 62px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  const label = lang === 'es' ? 'VISTA PREVIA · DEMO' : 'DEMO PREVIEW ONLY';
  for (let y = -450; y <= 450; y += 300) {
    ctx.fillText(label, 0, y);
  }
  ctx.restore();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const out: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width > maxW && line) {
      out.push(line);
      line = w;
    } else {
      line = candidate;
    }
  }
  if (line) out.push(line);
  return out;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function appendCanvasPageToPdf(
  pdfDoc: Awaited<ReturnType<typeof import('pdf-lib').PDFDocument.create>>,
  canvas: HTMLCanvasElement,
  rgbFn?: typeof import('pdf-lib').rgb,
  vectorQrUrl?: string,
): Promise<void> {
  const pngDataUrl = canvas.toDataURL('image/png', 1.0);
  const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
  const img = await pdfDoc.embedPng(pngBytes);
  const page = pdfDoc.addPage([A4_W, A4_H]);
  page.drawImage(img, { x: 0, y: 0, width: A4_W, height: A4_H });
  if (rgbFn) {
    if (vectorQrUrl) {
      const sx = A4_W / CANVAS_W;
      const sy = A4_H / CANVAS_H;
      drawVectorQrOnPdfPage(
        page,
        rgbFn,
        vectorQrUrl,
        165 * sx,
        A4_H - (1285 + 215) * sy,
        215 * sx,
      );
    }
    drawPdfCropMarks(page, rgbFn, A4_W, A4_H);
  }
}

/* ============================================================================
 * 1. HUELLAS MÁGICAS (Sculpted Boot Soles + Cloven Camel Hooves on Parchment)
 * ============================================================================ */
function drawDetailedBootStencil(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  mirror: 1 | -1,
  cutLabel: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(mirror, 1);

  // Subtle drop shadow under paper cut guide
  ctx.fillStyle = 'rgba(122, 18, 28, 0.04)';
  ctx.strokeStyle = '#7A121C';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);

  // Anatomical sculpted boot sole silhouette (curved arch waist + rounded toe + heel)
  ctx.beginPath();
  ctx.moveTo(-48, -165);
  ctx.bezierCurveTo(-76, -155, -86, -85, -72, -15);
  // Narrow arch waist
  ctx.bezierCurveTo(-56, 40, -48, 72, -52, 108);
  // Heel curve
  ctx.bezierCurveTo(-55, 162, -32, 188, 6, 188);
  ctx.bezierCurveTo(44, 188, 58, 158, 54, 108);
  // Outer arch curve
  ctx.bezierCurveTo(50, 65, 76, 10, 74, -65);
  ctx.bezierCurveTo(72, -135, 22, -182, -48, -165);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner sculpted lugged tread grooves (gold accent guides)
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(197, 155, 39, 0.72)';
  ctx.lineWidth = 2.5;

  // Forefoot tread bars
  for (let ty = -118; ty <= -20; ty += 24) {
    const halfW = ty < -85 ? 42 : ty < -50 ? 52 : 44;
    ctx.beginPath();
    ctx.roundRect(-halfW, ty, halfW * 1.9, 10, 5);
    ctx.stroke();
  }

  // Separate heel tread block
  ctx.beginPath();
  ctx.roundRect(-36, 102, 72, 62, 18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-24, 124);
  ctx.lineTo(24, 124);
  ctx.moveTo(-24, 144);
  ctx.lineTo(24, 144);
  ctx.stroke();

  ctx.restore();

  ctx.fillStyle = '#7A121C';
  ctx.font = '700 18px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(cutLabel, cx, cy + 216);
}

function drawDetailedCamelHoof(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tiltDeg: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((tiltDeg * Math.PI) / 180);

  // Outer soft cushion pad silhouette
  ctx.fillStyle = 'rgba(122, 18, 28, 0.05)';
  ctx.strokeStyle = '#7A121C';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([10, 7]);

  // Left cloven camel toe pad
  ctx.beginPath();
  ctx.moveTo(-10, -72);
  ctx.bezierCurveTo(-52, -68, -68, -18, -56, 42);
  ctx.bezierCurveTo(-46, 76, -16, 84, -8, 52);
  ctx.bezierCurveTo(-4, 18, -5, -32, -10, -72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Right cloven camel toe pad
  ctx.beginPath();
  ctx.moveTo(10, -72);
  ctx.bezierCurveTo(52, -68, 68, -18, 56, 42);
  ctx.bezierCurveTo(46, 76, 16, 84, 8, 52);
  ctx.bezierCurveTo(4, 18, 5, -32, 10, -72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rear heel cushion & toenail tip details in metallic gold
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(197, 155, 39, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-28, -56, 10, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(28, -56, 10, Math.PI * 1.1, Math.PI * 2.1);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 62, 34, 14, 0, 0, Math.PI);
  ctx.stroke();

  ctx.restore();
}

export async function renderFootprintsCanvas(lang: Lang, isDemo: boolean): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  drawParchmentBase(ctx);

  // Twinkling decorative gold stars around borders
  ctx.fillStyle = 'rgba(197, 155, 39, 0.55)';
  [
    [130, 290],
    [1110, 290],
    [150, 930],
    [1090, 930],
    [620, 975],
    [140, 1540],
    [1100, 1540],
  ].forEach(([sx, sy]) => {
    drawGoldStar(ctx, sx, sy, 14, 5, 4);
    ctx.fill();
  });

  drawRoyalHeaderBanner(
    ctx,
    lang === 'es'
      ? 'HUELLAS MÁGICAS DE NAVIDAD Y REYES'
      : 'MAGIC SANTA BOOT STENCILS · 2026',
    lang === 'es'
      ? 'Siluetas recortables a escala real · Edición Especial de Lujo'
      : 'Full-Scale Printable Stencils · Royal Magic Edition',
  );

  // Illustrated step-by-step instructions banner
  ctx.fillStyle = 'rgba(197, 155, 39, 0.1)';
  ctx.strokeStyle = 'rgba(197, 155, 39, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(110, 255, CANVAS_W - 220, 132, 16);
  ctx.fill();
  ctx.stroke();

  const steps =
    lang === 'es'
      ? [
          ['1. RECORTA', 'Sigue las líneas carmesí para vaciar las suelas y pezuñas.'],
          ['2. COLOCA', 'Apoya la plantilla junto al árbol o la chimenea.'],
          ['3. ESPOLVOREA', 'Aplica harina, polvos de talco o nieve mágica y retira.'],
        ]
      : [
          ['1. CUT OUT', 'Trim along the crimson dashed boot outlines carefully.'],
          ['2. PLACE', 'Lay the sheet beside your Christmas tree or fireplace.'],
          ['3. DUST SNOW', 'Sprinkle flour or snow powder lightly, then lift gently.'],
        ];

  steps.forEach(([stTitle, stDesc], idx) => {
    const bx = 135 + idx * 332;
    ctx.fillStyle = '#7A121C';
    ctx.font = '700 18px Cinzel, Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(stTitle, bx, 296);

    ctx.fillStyle = '#2C2219';
    ctx.font = '500 18px "Cormorant Garamond", Georgia, serif';
    wrapLines(ctx, stDesc, 300).forEach((ln, li) => {
      ctx.fillText(ln, bx, 328 + li * 24);
    });
  });

  // Section 1: Santa Boot Soles
  ctx.fillStyle = '#7A121C';
  ctx.textAlign = 'center';
  ctx.font = '700 24px Cinzel, Georgia, serif';
  ctx.fillText(
    lang === 'es' ? 'BOTAS DE PAPÁ NOEL (SUELA LABRADA)' : 'SANTA CLAUS SCULPTED BOOTS',
    CANVAS_W / 2,
    448,
  );

  const cutLabel = lang === 'es' ? '✂ RECORTAR SILUETA' : '✂ CUT STENCIL';
  drawDetailedBootStencil(ctx, 410, 685, 1, cutLabel);
  drawDetailedBootStencil(ctx, 830, 715, -1, cutLabel);

  // Ornamental gold divider
  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(170, 985);
  ctx.lineTo(1070, 985);
  ctx.stroke();

  if (lang === 'es') {
    ctx.fillStyle = '#7A121C';
    ctx.font = '700 24px Cinzel, Georgia, serif';
    ctx.fillText('PISADAS DE CAMELLOS REALES (REYES MAGOS)', CANVAS_W / 2, 1045);

    drawDetailedCamelHoof(ctx, 350, 1215, -8);
    drawDetailedCamelHoof(ctx, 620, 1265, 4);
    drawDetailedCamelHoof(ctx, 890, 1210, 10);

    ctx.fillStyle = '#4B3A26';
    ctx.font = 'italic 500 22px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(
      'Consejo mágico: alterna dos pisadas rumbo a los zapatos junto al árbol.',
      CANVAS_W / 2,
      1415,
    );
  } else {
    // Extra Santa boot trail + reindeer hoof prints for EN
    ctx.fillStyle = '#7A121C';
    ctx.font = '700 24px Cinzel, Georgia, serif';
    ctx.fillText('REINDEER ROOFTOP HOOF PRINTS', CANVAS_W / 2, 1045);

    drawDetailedCamelHoof(ctx, 380, 1220, -6);
    drawDetailedCamelHoof(ctx, 620, 1265, 2);
    drawDetailedCamelHoof(ctx, 860, 1215, 8);

    ctx.fillStyle = '#4B3A26';
    ctx.font = 'italic 500 22px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(
      'Magic Tip: Create a light trail leading from the balcony or fireplace to the presents.',
      CANVAS_W / 2,
      1415,
    );
  }

  ctx.fillStyle = '#6B5335';
  ctx.font = '600 15px Inter, sans-serif';
  ctx.fillText('DOS MAÑANAS · PLANTILLAS DE HUELLAS 2026', CANVAS_W / 2, 1630);

  if (isDemo) drawDemoWatermarkCanvas(ctx, lang);
  return canvas;
}

/* ============================================================================
 * 2. 8 ETIQUETAS VINTAGE DE LUJO (Miniature Crimson & Cream Christmas Postcards)
 * ============================================================================ */
function drawRoyalCrownMini(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#FCF6BA';
  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-16, 10);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-8, 2);
  ctx.lineTo(0, -12);
  ctx.lineTo(8, 2);
  ctx.lineTo(18, -6);
  ctx.lineTo(16, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSnowflakeMini(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#FCF6BA';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -14);
    ctx.moveTo(0, -8);
    ctx.lineTo(-4, -11);
    ctx.moveTo(0, -8);
    ctx.lineTo(4, -11);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export async function renderGiftTagsCanvas(lang: Lang, isDemo: boolean): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  drawParchmentBase(ctx);

  drawRoyalHeaderBanner(
    ctx,
    lang === 'es' ? '8 ETIQUETAS POSTALES VINTAGE 2026' : '8 ROYAL VINTAGE POSTCARD TAGS',
    lang === 'es'
      ? 'Recorta por la línea dorada · Correo Real de Oriente y Polo Norte'
      : 'Cut along dashed borders · North Pole Express Deluxe Seals',
  );

  const cols = 2;
  const rows = 4;
  const cardW = 505;
  const cardH = 305;
  const startX = 104;
  const startY = 268;
  const gapX = 22;
  const gapY = 22;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const x = startX + c * (cardW + gapX);
      const y = startY + r * (cardH + gapY);
      const isOriente = lang === 'es' && idx % 2 === 1;

      // Dashed outer cut line
      ctx.save();
      ctx.strokeStyle = '#7A121C';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(x, y, cardW, cardH);
      ctx.restore();

      // Miniature Postcard Crimson Header + Cream Parchment Body
      ctx.fillStyle = '#FBF4E4';
      ctx.fillRect(x + 10, y + 10, cardW - 20, cardH - 20);

      // Left / Top Crimson Velvet Strip (#7A121C)
      const crimGrad = ctx.createLinearGradient(x, y, x + cardW, y + 84);
      crimGrad.addColorStop(0, '#8E1722');
      crimGrad.addColorStop(1, '#680C14');
      ctx.fillStyle = crimGrad;
      ctx.fillRect(x + 12, y + 12, cardW - 24, 72);

      // Double gold frame inside postcard
      ctx.strokeStyle = '#C59B27';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 14, y + 14, cardW - 28, cardH - 28);

      // Baroque corners inside tag
      drawBaroqueCorner(ctx, x + 22, y + 22, 0.55, 0.55);
      drawBaroqueCorner(ctx, x + cardW - 22, y + 22, -0.55, 0.55);
      drawBaroqueCorner(ctx, x + 22, y + cardH - 22, 0.55, -0.55);
      drawBaroqueCorner(ctx, x + cardW - 22, y + cardH - 22, -0.55, -0.55);

      // Ribbon hole punch
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#C59B27';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x + 42, y + 48, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vector Icon inside header
      if (isOriente) {
        drawRoyalCrownMini(ctx, x + cardW - 52, y + 48);
      } else {
        drawSnowflakeMini(ctx, x + cardW - 52, y + 48);
      }

      // Header text
      ctx.fillStyle = '#FCF6BA';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 17px Cinzel, Georgia, serif';
      ctx.fillText(
        isOriente
          ? 'CORREO REAL DE ORIENTE'
          : lang === 'es'
            ? 'ENVÍO EXPRÉS POLO NORTE'
            : 'NORTH POLE EXPRESS MAIL',
        x + cardW / 2,
        y + 48,
      );

      // Vintage Circular Postmark Stamp on bottom-right
      ctx.save();
      ctx.translate(x + cardW - 72, y + cardH - 64);
      ctx.rotate(-0.18);
      ctx.strokeStyle = 'rgba(122, 18, 28, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(122, 18, 28, 0.72)';
      ctx.font = '700 10px Cinzel, Georgia, serif';
      ctx.fillText('2026', 0, -4);
      ctx.font = '700 8px Cinzel, Georgia, serif';
      ctx.fillText(isOriente ? 'ORIENTE' : 'OFFICIAL', 0, 9);
      ctx.restore();

      // "Para:" and "De parte de:" gold ruled lines
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7A121C';
      ctx.font = 'italic 700 24px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(lang === 'es' ? 'Para:' : 'To:', x + 34, y + 138);

      ctx.strokeStyle = '#C59B27';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 98, y + 144);
      ctx.lineTo(x + cardW - 36, y + 144);
      ctx.stroke();

      ctx.fillText(lang === 'es' ? 'De:' : 'From:', x + 34, y + 198);
      ctx.beginPath();
      ctx.moveTo(x + 98, y + 204);
      ctx.lineTo(x + cardW - 118, y + 204);
      ctx.stroke();

      ctx.fillStyle = '#5B462C';
      ctx.font = '600 13px Cinzel, Georgia, serif';
      ctx.fillText(
        isOriente ? 'MELCHOR, GASPAR Y BALTASAR' : lang === 'es' ? 'PAPÁ NOEL · POLO NORTE' : 'SANTA CLAUS · NORTH POLE',
        x + 34,
        y + cardH - 42,
      );
    }
  }

  ctx.fillStyle = '#6B5335';
  ctx.textAlign = 'center';
  ctx.font = '600 15px Inter, sans-serif';
  ctx.fillText('DOS MAÑANAS · ETIQUETAS 2026', CANVAS_W / 2, 1630);

  if (isDemo) drawDemoWatermarkCanvas(ctx, lang);
  return canvas;
}

/* ============================================================================
 * 3. GUÍA DE JUEGOS NOCHEBUENA / REYES (Parchment + 10 Framed Gold Icon Cards)
 * ============================================================================ */
function drawGameBadgeIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, idx: number): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Crimson & Gold medallion circle
  ctx.fillStyle = '#7A121C';
  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#FCF6BA';
  ctx.fillStyle = '#FCF6BA';
  ctx.lineWidth = 2;

  switch (idx % 5) {
    case 0: // Star
      drawGoldStar(ctx, 0, 0, 14, 6, 5);
      ctx.fill();
      break;
    case 1: // Tree
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(-11, 4);
      ctx.lineTo(-4, 4);
      ctx.lineTo(-13, 12);
      ctx.lineTo(13, 12);
      ctx.lineTo(4, 4);
      ctx.lineTo(11, 4);
      ctx.closePath();
      ctx.fill();
      break;
    case 2: // Crown
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(-14, -5);
      ctx.lineTo(-6, 1);
      ctx.lineTo(0, -10);
      ctx.lineTo(6, 1);
      ctx.lineTo(14, -5);
      ctx.lineTo(12, 8);
      ctx.closePath();
      ctx.fill();
      break;
    case 3: // Bell
      ctx.beginPath();
      ctx.arc(0, -2, 9, Math.PI, 0);
      ctx.lineTo(12, 8);
      ctx.lineTo(-12, 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 11, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    default: // Sparkle / Gift
      ctx.strokeRect(-10, -8, 20, 18);
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 10);
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
      break;
  }

  ctx.restore();
}

export async function renderGamesGuideCanvas(lang: Lang, isDemo: boolean): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  drawParchmentBase(ctx);

  drawRoyalHeaderBanner(
    ctx,
    lang === 'es' ? 'GUÍA DE JUEGOS · NOCHE MÁGICA' : 'CHRISTMAS EVE FAMILY GAMES GUIDE',
    lang === 'es'
      ? '10 dinámicas sin pantallas para disfrutar antes de las doce'
      : '10 Screen-Free Five-Minute Rituals to Share Together',
  );

  const games =
    lang === 'es'
      ? [
          ['1. El Detective del Árbol', 'Un jugador describe un adorno sin nombrarlo; los demás tienen 30 s para señalarlo.'],
          ['2. Estatua de Nieve', 'Música navideña breve: al pausarla, todos quedan congelados con pose graciosa.'],
          ['3. La Pista del Camello', 'Esconded 3 objetos pequeños en el salón usando pistas de frío o caliente.'],
          ['4. Cuento Encadenado', 'Cada persona añade 1 frase a una historia inventada del Polo Norte u Oriente.'],
          ['5. Mímica Mágica', 'Actuar sin hablar: envolver regalos gigantes, guiar renos o seguir la estrella.'],
          ['6. Eco de Abuelos', 'Los abuelos cuentan en 2 minutos su recuerdo favorito de infancia.'],
          ['7. La Campana Silenciosa', 'Pasar una cuchara con una bola de papel de mano en mano sin que caiga.'],
          ['8. Retrato a Ciegas', 'Dibujar a Papá Noel o un Rey Mago en 45 s con los ojos cerrados.'],
          ['9. Tres Deseos del Corazón', 'Cada uno comparte algo bonito que desea hacer en familia el próximo año.'],
          ['10. Ritual de Preparación', 'Dejar zapatos, agua, turrón o leche junto al árbol antes de abrir el Radar.'],
        ]
      : [
          ['1. Ornament Detective', 'One player describes a tree ornament without naming it; 30s to spot it.'],
          ['2. Snowman Freeze', 'Play a cheerful holiday song and pause—everyone freezes like a statue.'],
          ['3. Reindeer Hot & Cold', 'Hide 3 tiny holiday treasures in the living room using warm & cold clues.'],
          ['4. Chain Story', 'Everyone adds one magical sentence to an improvised North Pole tale.'],
          ['5. Elf Charades', 'Act out wrapping giant gifts, steering the sleigh, or baking cookies silently.'],
          ['6. Grandparent Memory', 'Elders share a 2-minute childhood holiday story while kids ask questions.'],
          ['7. Silent Snowball Relay', 'Pass a cotton ball on a wooden spoon around the circle without dropping it.'],
          ['8. Blindfolded Sketch', 'Draw Santa or a reindeer in 45 seconds with eyes closed—laugh together!'],
          ['9. Three Kindness Wishes', 'Everyone shares one kind thing they want to do for others next year.'],
          ['10. Bedtime Magic Ritual', 'Leave milk & cookies by the tree, dim the lights, and open Live Radar.'],
        ];

  const colW = 498;
  const cardH = 192;
  const startX = 110;
  const startY = 258;
  const gapX = 24;
  const gapY = 16;

  games.forEach(([title, desc], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (colW + gapX);
    const y = startY + row * (cardH + gapY);

    // Parchment Card with double gold trim
    ctx.fillStyle = 'rgba(255, 252, 244, 0.86)';
    ctx.strokeStyle = '#C59B27';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, colW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(122, 18, 28, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 6, colW - 12, cardH - 12, 12);
    ctx.stroke();

    drawGameBadgeIcon(ctx, x + 42, y + 42, idx);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7A121C';
    ctx.font = '700 19px Cinzel, Georgia, serif';
    ctx.fillText(title, x + 80, y + 42, colW - 98);

    ctx.fillStyle = '#2B2118';
    ctx.font = '500 20px "Cormorant Garamond", Georgia, serif';
    wrapLines(ctx, desc, colW - 52).forEach((ln, li) => {
      ctx.fillText(ln, x + 26, y + 92 + li * 26);
    });
  });

  // C7 & Offer.md: Print quality guide + "What to say if your child asks"
  const guideY = 1312;
  ctx.fillStyle = 'rgba(18, 32, 58, 0.06)';
  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(startX, guideY, CANVAS_W - 220, 275, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7A121C';
  ctx.font = '700 19px Cinzel, Georgia, serif';
  ctx.fillText(
    lang === 'es'
      ? 'GUÍA DE IMPRESIÓN Y QUÉ DECIR SI PREGUNTA'
      : 'PRINTING GUIDE & WHAT TO SAY IF THEY ASK',
    startX + 26,
    guideY + 34,
  );

  ctx.fillStyle = '#12203A';
  ctx.font = '600 19px Inter, sans-serif';
  const tips =
    lang === 'es'
      ? [
          '• Papel: 120 a 160 g/m². En folio normal, elige calidad «Alta» y escala «Tamaño real (100%)», nunca «Ajustar a página».',
          '• ¿Cómo llegó el certificado?: «Lo dejaron junto al árbol anoche y al escanear el código sale solo tu nombre.»',
          '• ¿Por qué no vimos el trineo / camellos?: «Solo pasan cuando toda la casa está en silencio y dormida.»',
        ]
      : [
          '• Paper: 120–160 gsm cardstock. On regular paper, select "High" quality and "Actual size (100%)" — never "Fit to page".',
          '• How did the certificate arrive?: "It was left near the tree last night, and scanning the code confirms your name."',
          '• Why didn’t we hear the sleigh?: "Magic only arrives once the whole house is quiet and fast asleep."',
        ];
  tips.forEach((tip, i) => {
    const wrapped = wrapLines(ctx, tip, CANVAS_W - 275);
    wrapped.forEach((ln, li) => {
      ctx.fillText(ln, startX + 26, guideY + 76 + i * 62 + li * 24);
    });
  });

  ctx.fillStyle = '#6B5335';
  ctx.textAlign = 'center';
  ctx.font = '600 15px Inter, sans-serif';
  ctx.fillText('DOS MAÑANAS · GUÍA FAMILIAR E IMPRESIÓN 2026', CANVAS_W / 2, 1630);

  if (isDemo) drawDemoWatermarkCanvas(ctx, lang);
  return canvas;
}

/* ============================================================================
 * 4. PRUEBA FOTOGRÁFICA ENMARCADA EN ÁLBUM ANTIGUO + SELLO ROJO (Para Pack)
 * ============================================================================ */
export async function renderLuxuryNightProofAlbumCanvas(
  entity: EntityId,
  lang: Lang,
  isDemo: boolean,
  customProofDataUrl?: string,
): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  drawParchmentBase(ctx);

  drawRoyalHeaderBanner(
    ctx,
    lang === 'es' ? 'PRUEBA FOTOGRÁFICA NOCTURNA' : 'NIGHTTIME PHOTOGRAPHIC PROOF',
    lang === 'es'
      ? 'Archivo Confidencial de Vigilancia Mágica · Edición 2026'
      : 'Confidential Magic Surveillance Archive · 2026 Edition',
  );

  // Antique Gold Album Polaroid Card
  const cardX = 115;
  const cardY = 285;
  const cardW = CANVAS_W - 230;
  const cardH = 890;

  ctx.save();
  ctx.shadowColor = 'rgba(20, 12, 4, 0.35)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.restore();

  // Gold antique album double trim
  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(cardX + 12, cardY + 12, cardW - 24, cardH - 24, 12);
  ctx.stroke();

  // Photo composite inside Polaroid window
  const photoX = cardX + 38;
  const photoY = cardY + 38;
  const photoW = cardW - 76;
  const photoH = 620;

  if (customProofDataUrl) {
    const img = await loadImg(customProofDataUrl);
    ctx.drawImage(img, photoX, photoY, photoW, photoH);
  } else {
    const [bgImg, spriteImg] = await Promise.all([
      loadImg(sampleLivingRoomUrl),
      loadImg(entity === 'reyes' ? reyesSpriteUrl : santaSpriteUrl),
    ]);
    ctx.drawImage(bgImg, photoX, photoY, photoW, photoH);

    const spH = photoH * 0.44;
    const spW = (spriteImg.naturalWidth / spriteImg.naturalHeight) * spH;
    ctx.save();
    ctx.globalAlpha = 0.94;
    ctx.filter = 'brightness(0.88) sepia(0.16)';
    ctx.drawImage(
      spriteImg,
      photoX + photoW * 0.44 - spW / 2,
      photoY + photoH * 0.66 - spH / 2,
      spW,
      spH,
    );
    ctx.restore();

    // REC HUD
    ctx.fillStyle = 'rgba(10, 12, 18, 0.72)';
    ctx.fillRect(photoX + 18, photoY + 18, 175, 34);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(photoX + 36, photoY + 35, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F9FAFB';
    ctx.font = '700 15px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('REC · CAM 01', photoX + 52, photoY + 35);

    ctx.fillStyle = 'rgba(10, 12, 18, 0.72)';
    ctx.fillRect(photoX + photoW - 240, photoY + photoH - 48, 222, 32);
    ctx.fillStyle = '#E5E7EB';
    ctx.font = '600 14px monospace';
    // Fecha de la campaña en curso (Navidad/Reyes más próximos), no una fecha fija.
    ctx.fillText(
      formatCampaignNightStamp(entity, lang),
      photoX + photoW - 228,
      photoY + photoH - 32,
    );
  }

  ctx.strokeStyle = '#C59B27';
  ctx.lineWidth = 3;
  ctx.strokeRect(photoX, photoY, photoW, photoH);

  // Polaroid handwritten caption
  ctx.fillStyle = '#18100A';
  ctx.textAlign = 'center';
  ctx.font = '400 50px "Great Vibes", "Cormorant Garamond", cursive';
  ctx.fillText(
    entity === 'reyes'
      ? 'Sus Majestades junto al árbol · 2026'
      : lang === 'es'
        ? 'Papá Noel dejando regalos · 2026'
        : 'Santa Claus beside our tree · 2026',
    CANVAS_W / 2 - 55,
    cardY + 745,
  );

  // Red Verified Stamp ("EVIDENCIA VERIFICADA · CÁMARA NOCTURNA")
  ctx.save();
  ctx.translate(CANVAS_W - 255, cardY + 835);
  ctx.rotate(-0.14);
  ctx.strokeStyle = '#7A121C';
  ctx.fillStyle = 'rgba(122, 18, 28, 0.08)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-185, -36, 370, 72, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7A121C';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 15px Cinzel, Georgia, serif';
  ctx.fillText(
    lang === 'es' ? 'EVIDENCIA VERIFICADA' : 'VERIFIED EVIDENCE',
    0,
    -11,
  );
  ctx.font = '700 12px Cinzel, Georgia, serif';
  ctx.fillText(
    lang === 'es' ? 'CÁMARA NOCTURNA · 2026' : 'NIGHT VISION CAM · 2026',
    0,
    12,
  );
  ctx.restore();

  // Bottom album note
  ctx.fillStyle = '#4B3A26';
  ctx.font = 'italic 500 25px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    lang === 'es'
      ? 'Registro fotográfico conservado para el álbum familiar de Navidad.'
      : 'Photographic keepsake preserved for your family holiday album.',
    CANVAS_W / 2,
    1320,
  );

  ctx.fillStyle = '#6B5335';
  ctx.font = '600 15px Inter, sans-serif';
  ctx.fillText('DOS MAÑANAS · ARCHIVO FAMILIAR 2026', CANVAS_W / 2, 1630);

  if (isDemo) drawDemoWatermarkCanvas(ctx, lang);
  return canvas;
}

/* ============================================================================
 * PUBLIC PDF EXPORTERS
 * ============================================================================ */
export async function downloadFootprintsPdf(lang: Lang, isDemo: boolean): Promise<void> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const canvas = await renderFootprintsCanvas(lang, isDemo);
  await appendCanvasPageToPdf(doc, canvas, rgb);
  const bytes = await doc.save();
  triggerPdfDownload(
    bytes,
    lang === 'es' ? 'huellas-dos-mananas-2026.pdf' : 'magic-boot-stencils-2026.pdf',
  );
}

export async function downloadGiftTagsPdf(lang: Lang, isDemo: boolean): Promise<void> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const canvas = await renderGiftTagsCanvas(lang, isDemo);
  await appendCanvasPageToPdf(doc, canvas, rgb);
  const bytes = await doc.save();
  triggerPdfDownload(
    bytes,
    lang === 'es' ? 'etiquetas-dos-mananas-2026.pdf' : 'gift-tags-dos-mananas-2026.pdf',
  );
}

export async function downloadGamesGuidePdf(lang: Lang, isDemo: boolean): Promise<void> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const canvas = await renderGamesGuideCanvas(lang, isDemo);
  await appendCanvasPageToPdf(doc, canvas, rgb);
  const bytes = await doc.save();
  triggerPdfDownload(
    bytes,
    lang === 'es' ? 'guia-impresion-y-juegos-2026.pdf' : 'printing-and-games-guide-2026.pdf',
  );
}

export async function downloadFullLuxuryPackPdf(
  profiles: ChildProfile[],
  lang: Lang,
  isDemo: boolean,
): Promise<void> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const list = profiles.length > 0 ? profiles : [];

  // 1. Certificate for every child profile with crisp vector QR & crop marks
  for (const child of list) {
    const certCanvas = document.createElement('canvas');
    const registered = await renderCertificateCanvas(certCanvas, child, lang, isDemo);
    await appendCanvasPageToPdf(doc, certCanvas, rgb, registered.verifyUrl);
  }

  // 2. Framed Night Photo Composite Page
  const primaryEntity: EntityId =
    lang === 'en' ? 'santa' : list[0]?.entity === 'reyes' ? 'reyes' : 'santa';
  const proofCanvas = await renderLuxuryNightProofAlbumCanvas(primaryEntity, lang, isDemo);
  await appendCanvasPageToPdf(doc, proofCanvas, rgb);

  // 3. Magic Footprints
  const footprintsCanvas = await renderFootprintsCanvas(lang, isDemo);
  await appendCanvasPageToPdf(doc, footprintsCanvas, rgb);

  // 4. 8 Gift Tags
  const tagsCanvas = await renderGiftTagsCanvas(lang, isDemo);
  await appendCanvasPageToPdf(doc, tagsCanvas, rgb);

  // 5. Printing & Games Guide
  const gamesCanvas = await renderGamesGuideCanvas(lang, isDemo);
  await appendCanvasPageToPdf(doc, gamesCanvas, rgb);

  const bytes = await doc.save();
  triggerPdfDownload(
    bytes,
    lang === 'es'
      ? 'pack-familiar-dos-mananas-2026.pdf'
      : 'dos-mananas-family-pack-2026.pdf',
  );
}
