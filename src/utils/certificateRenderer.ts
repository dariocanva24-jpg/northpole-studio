import QRCode from 'qrcode';
import type { ChildProfile, EntityId, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { loadSessionToken } from './auth';

export interface RegisteredCertificateResult {
  verifyUrl: string;
  certId: string | null;
}

export async function registerCertificateVerifyUrl(
  profile: ChildProfile,
  lang: Lang,
  isDemo: boolean,
  childIndex = 0,
): Promise<RegisteredCertificateResult> {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://dosmananas.com';

  const effectiveEntity: EntityId = lang === 'en' ? 'santa' : profile.entity;
  const firstName = ((profile.name || '').trim().split(/\s+/)[0]) || (lang === 'es' ? 'Lucía' : 'Emma');

  if (isDemo) {
    // La vista previa del QR debe mostrar el niño/entidad editados en el ejemplo
    // (no la muestra Lucía/Emma), también al escanearlo desde otro navegador.
    const params = new URLSearchParams({
      demo_qr: '1',
      lang,
      entity: effectiveEntity,
      fn: firstName,
    });
    return {
      verifyUrl: `${origin}/?${params.toString()}`,
      certId: null,
    };
  }
  const sessionToken = loadSessionToken();

  try {
    const res = await fetch('/api/cert', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(sessionToken ? { sessionToken } : {}),
        firstName,
        lang,
        entity: effectiveEntity,
        childSlot: profile.id || `slot-${childIndex}`,
        childIndex,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; id?: string; verifyPath?: string };
      if (data.ok && data.id && data.verifyPath) {
        return {
          verifyUrl: `${origin}${data.verifyPath}`,
          certId: data.id,
        };
      }
    }
  } catch {
    // fallback cleanly below when offline
  }

  const params = new URLSearchParams({
    v: 'local',
    fn: firstName,
    lang,
  });
  return {
    verifyUrl: `${origin}/?${params.toString()}`,
    certId: null,
  };
}

export async function retireCertificateRecord(certId: string): Promise<boolean> {
  if (!certId) return false;
  const sessionToken = loadSessionToken();
  try {
    const res = await fetch(`/api/cert/${encodeURIComponent(certId)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sessionToken ? { sessionToken } : {}),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX, scaleY);
  ctx.strokeStyle = '#B8861B';
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(0, 88);
  ctx.quadraticCurveTo(0, 0, 88, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(14, 68);
  ctx.quadraticCurveTo(18, 18, 68, 14);
  ctx.stroke();

  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.arc(16, 16, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(40, 14, 3.5, 0, Math.PI * 2);
  ctx.arc(14, 40, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTopCrimsonWaxSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sealLabel: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Deep 3D drop shadow
  ctx.shadowColor = 'rgba(48, 4, 8, 0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;

  // Scalloped 3D Crimson Red Wax (#8B0000)
  const lobes = 22;
  const outerGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.08, 0, 0, r * 1.05);
  outerGrad.addColorStop(0, '#D42832');
  outerGrad.addColorStop(0.38, '#9A0C16');
  outerGrad.addColorStop(0.75, '#8B0000');
  outerGrad.addColorStop(1, '#4A0005');

  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  for (let i = 0; i <= lobes * 6; i++) {
    const a = (i / (lobes * 6)) * Math.PI * 2;
    const wobble = Math.sin(a * lobes) * 4.5 + Math.cos(a * 7) * 1.8;
    const rad = r + wobble;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = 'transparent';

  // Top-left glossy specular highlight
  ctx.strokeStyle = 'rgba(255, 220, 220, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, Math.PI * 1.05, Math.PI * 1.72);
  ctx.stroke();

  // Inner embossed gold-dusted ring
  ctx.strokeStyle = 'rgba(252, 246, 186, 0.5)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(55, 0, 5, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.67, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle North Star + 2026 inside crimson relief
  ctx.fillStyle = 'rgba(252, 246, 186, 0.9)';
  ctx.font = '700 28px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2026', 0, -5);

  ctx.font = '700 11px Cinzel, Georgia, serif';
  ctx.fillText(sealLabel, 0, 20);

  ctx.restore();
}

export async function renderCertificateCanvas(
  canvas: HTMLCanvasElement,
  profile: ChildProfile,
  lang: Lang,
  isDemo: boolean,
  childIndex = 0,
): Promise<RegisteredCertificateResult> {
  if (typeof document !== 'undefined' && document.fonts) {
    await Promise.all([
      document.fonts.ready,
      document.fonts.load('400 120px "Great Vibes"'),
      document.fonts.load('700 42px Cinzel'),
      document.fonts.load('600 40px "Cormorant Garamond"'),
    ]).catch(() => undefined);
  }

  const width = 1240;
  const height = 1754;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return { certId: null, verifyUrl: '' };

  const t = TRANSLATIONS[lang];
  const entityKey: EntityId = lang === 'en' ? 'santa' : profile.entity;
  const entityInfo = t.entities[entityKey];
  const childName = (profile.name || (lang === 'es' ? 'Sofía' : 'Emma')).trim();
  const childCity = (profile.city || (lang === 'es' ? 'Madrid' : 'London')).trim();
  const childAge = (profile.age || '7').trim();
  const achievement = (
    profile.achievement ||
    (lang === 'es'
      ? 'aprendió a montar en bici sin ruedines'
      : 'learned to ride a bike without training wheels')
  ).trim();

  // 1. Warm Parchment Paper (#F6EFE0) with subtle aged edge vignette
  const bgGrad = ctx.createRadialGradient(width / 2, height * 0.45, 140, width / 2, height / 2, width * 0.95);
  bgGrad.addColorStop(0, '#FBF6EA');
  bgGrad.addColorStop(0.58, '#F6EFE0');
  bgGrad.addColorStop(1, '#E3D0AA');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle parchment grain speckles
  ctx.save();
  for (let i = 0; i < 2000; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 19341.123) % 1;
    const rx = Math.abs(x) * width;
    const ry = Math.abs(y) * height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 92, 30, 0.032)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(rx, ry, 2.2, 2.2);
  }
  ctx.restore();

  // 2. Ornamental Double Gold Frame & Baroque Corners
  const goldGrad = ctx.createLinearGradient(0, 0, width, height);
  goldGrad.addColorStop(0, '#BF953F');
  goldGrad.addColorStop(0.35, '#E9CA6C');
  goldGrad.addColorStop(0.7, '#B38728');
  goldGrad.addColorStop(1, '#8C620D');

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 8;
  ctx.strokeRect(52, 52, width - 104, height - 104);

  ctx.strokeStyle = '#B8861B';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(72, 72, width - 144, height - 144);

  // Corner Baroque Ornaments
  drawCornerOrnament(ctx, 88, 88, 1, 1);
  drawCornerOrnament(ctx, width - 88, 88, -1, 1);
  drawCornerOrnament(ctx, 88, height - 88, 1, -1);
  drawCornerOrnament(ctx, width - 88, height - 88, -1, -1);

  // 3. Top Center 3D Crimson Wax Seal (#8B0000)
  drawTopCrimsonWaxSeal(ctx, width / 2, 238, 92, lang === 'es' ? 'OFICIAL' : 'OFFICIAL');

  // Authority small header
  ctx.fillStyle = '#5B462C';
  ctx.textAlign = 'center';
  ctx.font = '700 20px Cinzel, Georgia, serif';
  ctx.fillText(entityInfo.authority.toUpperCase(), width / 2, 385);

  // Main Official Title (wrapped cleanly across 2 balanced lines if long)
  ctx.fillStyle = '#18100A';
  ctx.font = '700 42px Cinzel, Georgia, serif';
  const headerLines = wrapTextLines(ctx, t.cert.officialHeader, width - 220);
  headerLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, 446 + idx * 54);
  });

  // El año va solo en su propia línea: las fechas (25-dic / 6-ene) no se repiten arriba,
  // porque las dos mañanas ya se anuncian en el cuerpo y en la lista de honor.
  const yearBlockLines = String(t.cert.honorRollYear || '').trim()
    ? wrapTextLines(ctx, String(t.cert.honorRollYear).toUpperCase(), width - 220)
    : [];
  ctx.fillStyle = '#5B462C';
  ctx.font = '600 22px Cinzel, Georgia, serif';
  yearBlockLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, 446 + headerLines.length * 54 + idx * 30);
  });

  const afterHeaderY = 446 + headerLines.length * 54 + yearBlockLines.length * 30;

  // Gold divider
  ctx.strokeStyle = '#C29324';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 240, afterHeaderY - 10);
  ctx.lineTo(width / 2 + 240, afterHeaderY - 10);
  ctx.stroke();

  // 4. Body Copy + Hero Child Name in Calligraphic Great Vibes Script
  ctx.fillStyle = '#36291D';
  ctx.font = 'italic 500 36px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(t.cert.certifiesThat, width / 2, afterHeaderY + 54);

  ctx.fillStyle = '#160F09';
  const scriptSize = childName.length > 15 ? 112 : 142;
  ctx.font = `400 ${scriptSize}px "Great Vibes", "Cormorant Garamond", cursive`;
  ctx.fillText(childName, width / 2, afterHeaderY + 185);

  // Decorative flourish underline under calligraphic name
  ctx.strokeStyle = '#C29324';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(220, afterHeaderY + 232);
  ctx.lineTo(width - 220, afterHeaderY + 232);
  ctx.stroke();

  // Age & City line
  ctx.fillStyle = '#4B3A26';
  ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
  const locationLine = childAge
    ? `${childAge} ${t.cert.ageYears} · ${t.cert.fromCity} ${childCity}`
    : `${t.cert.fromCity} ${childCity}`;
  ctx.fillText(locationLine, width / 2, afterHeaderY + 286);

  // Achievement Card
  const achBoxTop = afterHeaderY + 328;
  ctx.fillStyle = 'rgba(139, 0, 0, 0.04)';
  ctx.strokeStyle = 'rgba(184, 134, 27, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(150, achBoxTop, width - 300, 225, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8B0000';
  ctx.font = '700 22px Cinzel, Georgia, serif';
  ctx.fillText(t.cert.reasonPrefix.toUpperCase(), width / 2, achBoxTop + 48);

  ctx.fillStyle = '#1B1510';
  ctx.font = 'italic 600 40px "Cormorant Garamond", Georgia, serif';
  const lines = wrapTextLines(ctx, `“${achievement}”`, width - 360).slice(0, 3);
  lines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, achBoxTop + 108 + idx * 50);
  });

  // Origin line
  ctx.fillStyle = '#4B3A26';
  ctx.font = '500 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${t.cert.issuedIn} ${entityInfo.origin}`, width / 2, achBoxTop + 275);

  // 5. Bottom-Left: Clean Dynamic Verification QR (C5: random 128-bit /v/<id>, no child PII) | Bottom-Right: Calligraphic Signature
  const registered = await registerCertificateVerifyUrl(profile, lang, isDemo, childIndex);
  const verifyUrl = registered.verifyUrl;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, verifyUrl, {
    width: 215,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#18100A',
      light: '#FBF6EA',
    },
  });

  const qrX = 165;
  const qrY = 1285;
  ctx.fillStyle = '#FBF6EA';
  ctx.strokeStyle = '#B8861B';
  ctx.lineWidth = 3;
  ctx.fillRect(qrX - 10, qrY - 10, 235, 235);
  ctx.strokeRect(qrX - 10, qrY - 10, 235, 235);
  ctx.drawImage(qrCanvas, qrX, qrY, 215, 215);

  ctx.fillStyle = '#36291D';
  ctx.textAlign = 'center';
  ctx.font = '700 15px Cinzel, Georgia, serif';
  ctx.fillText(t.cert.scanVerify, qrX + 107, qrY + 248);

  // Bottom-Right: Signature block
  const sigX = width - 355;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#18100A';
  const sigFontSize = entityInfo.signature.length > 18 ? 54 : 66;
  ctx.font = `400 ${sigFontSize}px "Great Vibes", "Cormorant Garamond", cursive`;
  ctx.fillText(entityInfo.signature, sigX, 1415, 420);
  ctx.strokeStyle = '#8A6310';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(sigX - 185, 1445);
  ctx.lineTo(sigX + 185, 1445);
  ctx.stroke();
  ctx.fillStyle = '#5B462C';
  ctx.font = '600 18px Cinzel, Georgia, serif';
  ctx.fillText(entityInfo.shortName.toUpperCase(), sigX, 1480);

  // Footer registry line (brand-aligned, no fake "official" claim)
  ctx.fillStyle = '#6B5335';
  ctx.font = '600 15px Inter, sans-serif';
  ctx.fillText(
    lang === 'es' ? 'DOS MAÑANAS · 2026' : 'DOS MAÑANAS — TWO MORNINGS · 2026',
    width / 2,
    1630,
  );

  // 6. Demo Watermark (if Demo Mode) — burned directly into canvas
  if (isDemo) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-Math.PI / 5);
    ctx.fillStyle = 'rgba(163, 22, 33, 0.16)';
    ctx.strokeStyle = 'rgba(163, 22, 33, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.font = '700 62px Cinzel, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let y = -480; y <= 480; y += 320) {
      ctx.fillText(t.cert.demoWatermark, 0, y);
      ctx.strokeText(t.cert.demoWatermark, 0, y);
    }
    ctx.restore();
  }

  return registered;
}

export function drawVectorQrOnPdfPage(
  page: import('pdf-lib').PDFPage,
  rgbFn: typeof import('pdf-lib').rgb,
  verifyUrl: string,
  x: number,
  y: number,
  size: number,
): void {
  const qr = QRCode.create(verifyUrl, { errorCorrectionLevel: 'M' });
  const count = qr.modules.size;
  const quiet = 2;
  const total = count + quiet * 2;
  const cell = size / total;

  // Quiet zone cream background
  page.drawRectangle({
    x,
    y,
    width: size,
    height: size,
    color: rgbFn(0.984, 0.965, 0.918),
  });

  const dark = rgbFn(0.094, 0.063, 0.039);
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.modules.get(row, col)) {
        const rx = x + (col + quiet) * cell;
        const ry = y + size - (row + quiet + 1) * cell;
        page.drawRectangle({
          x: rx,
          y: ry,
          width: cell + 0.08,
          height: cell + 0.08,
          color: dark,
        });
      }
    }
  }
}

export function drawPdfCropMarks(
  page: import('pdf-lib').PDFPage,
  rgbFn: typeof import('pdf-lib').rgb,
  w = 595.28,
  h = 841.89,
): void {
  const m = 14;
  const len = 10;
  const color = rgbFn(0.45, 0.36, 0.2);
  const segs: [[number, number], [number, number]][] = [
    [[m, h - m], [m + len, h - m]],
    [[m, h - m], [m, h - m - len]],
    [[w - m, h - m], [w - m - len, h - m]],
    [[w - m, h - m], [w - m, h - m - len]],
    [[m, m], [m + len, m]],
    [[m, m], [m, m + len]],
    [[w - m, m], [w - m - len, m]],
    [[w - m, m], [w - m, m + len]],
  ];
  for (const [[x1, y1], [x2, y2]] of segs) {
    page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.6, color });
  }
}

export async function exportCanvasToA4Pdf(
  canvas: HTMLCanvasElement,
  filename: string,
  verifyUrl?: string,
): Promise<void> {
  const { PDFDocument, rgb } = await import('pdf-lib');
  const pngDataUrl = canvas.toDataURL('image/png', 1.0);
  const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());

  const pdfDoc = await PDFDocument.create();
  // A4 in points: 595.28 x 841.89
  const page = pdfDoc.addPage([595.28, 841.89]);
  const pngImage = await pdfDoc.embedPng(pngBytes);
  page.drawImage(pngImage, {
    x: 0,
    y: 0,
    width: 595.28,
    height: 841.89,
  });

  // C7: Overlay razor-sharp vector QR & subtle crop marks inside A4 PDF
  if (verifyUrl) {
    const sx = 595.28 / 1240;
    const sy = 841.89 / 1754;
    const qrPdfSize = 215 * sx; // ~103.2 pt (> 36 mm)
    const qrPdfX = 165 * sx;
    const qrPdfY = 841.89 - (1285 + 215) * sy;
    drawVectorQrOnPdfPage(page, rgb, verifyUrl, qrPdfX, qrPdfY, qrPdfSize);
  }
  drawPdfCropMarks(page, rgb);

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
