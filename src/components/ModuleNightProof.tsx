import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  FlipHorizontal2,
  Lock,
  Image as ImageIcon,
  Move,
  Sliders,
  Video,
} from 'lucide-react';
import reyesSpriteUrl from '../assets/reyes-sprite.png';
import sampleLivingRoomUrl from '../assets/sample-living-room.jpg';
import { formatCampaignNightStamp } from '../utils/campaignDates';
import santaSpriteUrl from '../assets/santa-sprite.png';
import type { AccessMode, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';

export type VisitorSpriteKind = 'santa' | 'reyes';

interface ModuleNightProofProps {
  lang: Lang;
  accessMode: AccessMode;
  onRequestUnlock: () => void;
  defaultEntity: VisitorSpriteKind;
}

export function ModuleNightProof({
  lang,
  accessMode,
  onRequestUnlock,
  defaultEntity,
}: ModuleNightProofProps) {
  const t = TRANSLATIONS[lang].proof;
  const certT = TRANSLATIONS[lang].cert;
  const isDemo = accessMode !== 'unlocked';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const spriteImgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [bgSrc, setBgSrc] = useState<string>(sampleLivingRoomUrl);
  const [manualVisitor, setManualVisitor] = useState<VisitorSpriteKind | null>(null);
  const visitor: VisitorSpriteKind = lang === 'en' ? 'santa' : (manualVisitor ?? defaultEntity);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0.45, y: 0.67 });
  const [scale, setScale] = useState<number>(0.42);
  const [opacity, setOpacity] = useState<number>(0.94);
  const [warmth, setWarmth] = useState<number>(18);
  const [blurPx, setBlurPx] = useState<number>(0.8);
  const [flipX, setFlipX] = useState<boolean>(false);
  const [camHud, setCamHud] = useState<boolean>(true);
  const [dragging, setDragging] = useState<boolean>(false);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const drawComposite = () => {
    const canvas = canvasRef.current;
    const bg = bgImgRef.current;
    const sprite = spriteImgRef.current;
    if (!canvas || !bg || !bg.complete || !bg.naturalWidth) return;

    const maxW = 1280;
    const ratio = Math.min(1, maxW / bg.naturalWidth);
    const w = Math.round(bg.naturalWidth * ratio);
    const h = Math.round(bg.naturalHeight * ratio);
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Room background photo
    ctx.drawImage(bg, 0, 0, w, h);

    // 2. Photorealistic transparent sprite + realistic grounded floor shadow
    if (sprite && sprite.complete && sprite.naturalWidth) {
      const spriteTargetH = h * scale;
      const spriteTargetW = (sprite.naturalWidth / sprite.naturalHeight) * spriteTargetH;
      const cx = pos.x * w;
      const cy = pos.y * h;

      // Ground contact shadow right under visitor's feet
      ctx.save();
      const shadowY = cy + spriteTargetH * 0.46;
      const shadowGrad = ctx.createRadialGradient(
        cx,
        shadowY,
        spriteTargetW * 0.08,
        cx,
        shadowY,
        spriteTargetW * 0.56,
      );
      shadowGrad.addColorStop(0, `rgba(0, 0, 0, ${(0.68 * opacity).toFixed(2)})`);
      shadowGrad.addColorStop(0.6, `rgba(0, 0, 0, ${(0.28 * opacity).toFixed(2)})`);
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cx, shadowY, spriteTargetW * 0.54, spriteTargetH * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Visitor figure with matched lighting & subtle motion blur
      ctx.save();
      ctx.translate(cx, cy);
      if (flipX) ctx.scale(-1, 1);
      ctx.globalAlpha = opacity;
      const brightness = 76 + warmth * 0.85;
      const sepia = Math.min(35, warmth * 0.55);
      ctx.filter = `blur(${blurPx.toFixed(1)}px) brightness(${brightness}%) sepia(${sepia}%) contrast(104%)`;
      ctx.drawImage(
        sprite,
        -spriteTargetW / 2,
        -spriteTargetH / 2,
        spriteTargetW,
        spriteTargetH,
      );
      ctx.restore();
    }

    // 3. Optional Security Camera Night-Proof HUD
    if (camHud) {
      ctx.save();
      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.78);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      const pad = Math.max(18, w * 0.025);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.58)';
      ctx.beginPath();
      ctx.roundRect(pad, pad, 134, 34, 8);
      ctx.fill();

      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(pad + 20, pad + 17, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F8F5EE';
      ctx.font = '700 15px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('REC · CAM 01', pad + 34, pad + 17);

      // Fecha de la campaña en curso (Navidad/Reyes más próximos), no una fecha fija.
      const stamp = formatCampaignNightStamp(visitor, lang);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.58)';
      ctx.beginPath();
      ctx.roundRect(w - pad - 242, h - pad - 34, 242, 34, 8);
      ctx.fill();

      ctx.fillStyle = '#E5E7EB';
      ctx.font = '600 14px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(stamp, w - pad - 14, h - pad - 17);
      ctx.restore();
    }

    // 4. Demo watermark
    if (isDemo) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 7);
      ctx.fillStyle = 'rgba(243, 217, 126, 0.22)';
      ctx.strokeStyle = 'rgba(11, 19, 43, 0.42)';
      ctx.lineWidth = 2.5;
      ctx.font = `700 ${Math.max(26, Math.round(w * 0.044))}px Cinzel, Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(certT.demoWatermark, 0, 0);
      ctx.strokeText(certT.demoWatermark, 0, 0);
      ctx.restore();
    }
  };

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      bgImgRef.current = img;
      drawComposite();
    };
    img.src = bgSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bgSrc]);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      spriteImgRef.current = img;
      drawComposite();
    };
    img.src = visitor === 'santa' ? santaSpriteUrl : reyesSpriteUrl;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visitor]);

  useEffect(() => {
    drawComposite();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, scale, opacity, warmth, blurPx, flipX, camHud, isDemo, lang]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBgSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toNormalizedCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { nx: 0.5, ny: 0.5 };
    const rect = canvas.getBoundingClientRect();
    return {
      nx: Math.max(0.05, Math.min(0.95, (clientX - rect.left) / rect.width)),
      ny: Math.max(0.05, Math.min(0.95, (clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { nx, ny } = toNormalizedCoords(e.clientX, e.clientY);
    dragOffsetRef.current = { dx: pos.x - nx, dy: pos.y - ny };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    const { nx, ny } = toNormalizedCoords(e.clientX, e.clientY);
    setPos({
      x: Math.max(0.08, Math.min(0.92, nx + dragOffsetRef.current.dx)),
      y: Math.max(0.12, Math.min(0.92, ny + dragOffsetRef.current.dy)),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleDownload = () => {
    // En modo ejemplo NO se guarda: se pide activar el acceso (el fotomontaje sin marca
    // de agua es parte del pase). La vista previa con marca de agua queda en pantalla.
    if (isDemo) {
      onRequestUnlock();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = lang === 'en' ? `photomontage-${visitor}.png` : `fotomontaje-${visitor}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-gold-champagne lg:text-xl">
          {t.title}
        </h2>
        <p className="mt-0.5 text-xs leading-snug text-ivory-muted lg:text-sm">{t.subtitle}</p>
      </div>

      {/* Responsive Studio Grid: Stacked on Mobile, Two-Column on Desktop */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6">
        {/* Left Column (7/12): Living Room Photo Canvas & Action Strip */}
        <div className="space-y-3 lg:col-span-7">
          <div className="space-y-1.5">
            <div className="overflow-hidden rounded-2xl border border-gold-royal/45 bg-night-deep p-1.5">
              <canvas
                ref={canvasRef}
                aria-label={t.title}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="block h-auto w-full cursor-grab touch-none rounded-xl active:cursor-grabbing"
              />
            </div>
            <p className="flex items-center justify-center gap-1.5 text-xs text-gold-champagne">
              <Move className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{t.dragHint}</span>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-xs text-gold-champagne"
            >
              <Camera className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span className="whitespace-nowrap">{t.uploadPhoto}</span>
            </button>

            <button
              type="button"
              onClick={() => setBgSrc(sampleLivingRoomUrl)}
              className="btn-secondary inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-xs"
            >
              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-gold-royal" strokeWidth={1.75} />
              <span className="whitespace-nowrap">{t.useSamplePhoto}</span>
            </button>

            <button
              type="button"
              onClick={() => setFlipX((prev) => !prev)}
              className="btn-secondary inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-xs"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5 shrink-0 text-gold-royal" strokeWidth={1.75} />
              <span className="whitespace-nowrap">{t.flipLabel}</span>
            </button>
          </div>
        </div>

        {/* Right Column (5/12): Realism Sliders & Save Proof CTA */}
        <div className="card-velvet space-y-3.5 rounded-2xl p-4 lg:col-span-5 lg:p-5">
        {lang === 'es' && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-ivory-muted">{t.chooseVisitor}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setManualVisitor('santa')}
                className={`h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-colors ${
                  visitor === 'santa'
                    ? 'border-gold-champagne bg-gold-royal/20 text-gold-champagne'
                    : 'border-gold-royal/25 bg-night-navy text-ivory-dim hover:text-ivory-soft'
                }`}
              >
                {t.santaVisitor}
              </button>
              <button
                type="button"
                onClick={() => setManualVisitor('reyes')}
                className={`h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-colors ${
                  visitor === 'reyes'
                    ? 'border-gold-champagne bg-gold-royal/20 text-gold-champagne'
                    : 'border-gold-royal/25 bg-night-navy text-ivory-dim hover:text-ivory-soft'
                }`}
              >
                {t.reyesVisitor}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-champagne">
            <Sliders className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{t.controlsTitle}</span>
          </div>

          <label className="block">
            <div className="mb-1 flex justify-between text-xs text-ivory-soft">
              <span>{t.scaleLabel}</span>
              <span className="tabular-nums text-gold-champagne">{Math.round(scale * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="0.85"
              step="0.02"
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-gold-royal"
            />
          </label>

          <label className="block">
            <div className="mb-1 flex justify-between text-xs text-ivory-soft">
              <span>{t.opacityLabel}</span>
              <span className="tabular-nums text-gold-champagne">{Math.round(opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.35"
              max="1"
              step="0.02"
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-gold-royal"
            />
          </label>

          <label className="block">
            <div className="mb-1 flex justify-between text-xs text-ivory-soft">
              <span>{t.warmthLabel}</span>
              <span className="tabular-nums text-gold-champagne">{warmth}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="60"
              step="2"
              value={warmth}
              onChange={(e) => setWarmth(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-gold-royal"
            />
          </label>

          <label className="block">
            <div className="mb-1 flex justify-between text-xs text-ivory-soft">
              <span>{t.blurLabel}</span>
              <span className="tabular-nums text-gold-champagne">{blurPx.toFixed(1)} px</span>
            </div>
            <input
              type="range"
              min="0"
              max="3.5"
              step="0.2"
              value={blurPx}
              onChange={(e) => setBlurPx(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-gold-royal"
            />
          </label>

          <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-xl border border-gold-royal/25 bg-night-navy px-3 py-1.5">
            <span className="flex items-center gap-2 text-xs font-medium text-ivory-soft">
              <Video className="h-3.5 w-3.5 text-danger" strokeWidth={1.75} />
              {t.camOverlayLabel}
            </span>
            <input
              type="checkbox"
              checked={camHud}
              onChange={(e) => setCamHud(e.target.checked)}
              className="h-4 w-4 cursor-pointer accent-gold-royal"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="btn-royal flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm"
        >
          {isDemo ? <Lock className="h-4 w-4" strokeWidth={2.2} /> : <Download className="h-4 w-4" strokeWidth={2.2} />}
          <span>{isDemo ? t.downloadProofLocked : t.downloadProof}</span>
        </button>

        {isDemo && <p className="text-center text-xs text-ivory-dim">{t.lockedDesc}</p>}
        </div>
      </div>
    </div>
  );
}
