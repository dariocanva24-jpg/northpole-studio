import { useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Lock,
  QrCode,
  RefreshCw,
  Square,
  Volume2,
} from 'lucide-react';
import type { AccessMode, ChildProfile, EntityId, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { exportCanvasToA4Pdf, renderCertificateCanvas } from '../utils/certificateRenderer';
import { buildCertificateSpeech, voiceNarrator } from '../utils/voiceNarrator';

interface ModuleCertificateProps {
  profile: ChildProfile;
  lang: Lang;
  accessMode: AccessMode;
  onRequestUnlock: () => void;
  onOpenVerifyUrl: (url: string) => void;
}

export function ModuleCertificate({
  profile,
  lang,
  accessMode,
  onRequestUnlock,
  onOpenVerifyUrl,
}: ModuleCertificateProps) {
  const t = TRANSLATIONS[lang].cert;
  const voiceT = TRANSLATIONS[lang].voice;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [verifyUrl, setVerifyUrl] = useState('');
  const [rendering, setRendering] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [speakingLang, setSpeakingLang] = useState<Lang | null>(null);

  const isDemo = accessMode !== 'unlocked';
  const entityKey: EntityId = lang === 'en' ? 'santa' : profile.entity;
  const listenLabel =
    entityKey === 'reyes' ? voiceT.listenReyes : voiceT.listenSanta;
  const isSpeaking = speakingLang === lang;

  useEffect(() => {
    return () => {
      voiceNarrator.stop();
    };
  }, []);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      voiceNarrator.stop();
      setSpeakingLang(null);
      return;
    }
    const script = buildCertificateSpeech(profile, lang);
    void voiceNarrator.speak({
      text: script,
      lang,
      entity: entityKey,
      onStart: () => setSpeakingLang(lang),
      onEnd: () => setSpeakingLang(null),
      onError: () => setSpeakingLang(null),
    });
  };

  const drawCertificate = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setRendering(true);
    try {
      const url = await renderCertificateCanvas(canvas, profile, lang, isDemo);
      setVerifyUrl(url);
    } finally {
      setRendering(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void drawCertificate();
    }, 100);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, lang, isDemo]);

  const handleDownloadPng = () => {
    if (isDemo) {
      onRequestUnlock();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const safeName = (profile.name || 'certificado').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
    const link = document.createElement('a');
    link.download = `certificado-2026-${safeName}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  };

  const handleDownloadPdf = async () => {
    if (isDemo) {
      onRequestUnlock();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExportingPdf(true);
    try {
      const safeName = (profile.name || 'certificado').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
      await exportCanvasToA4Pdf(canvas, `certificado-oficial-2026-${safeName}.pdf`);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-gold-champagne lg:text-xl">
            {t.title}
          </h2>
          <p className="mt-0.5 text-xs leading-snug text-ivory-muted lg:text-sm">{t.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => void drawCertificate()}
          disabled={rendering}
          title={t.generateBtn}
          aria-label={t.generateBtn}
          className="btn-secondary flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full"
        >
          <RefreshCw
            className={`h-4 w-4 text-gold-champagne ${rendering ? 'animate-spin' : ''}`}
            strokeWidth={1.75}
          />
        </button>
      </div>

      {/* Responsive Studio Grid: Mobile Stacked -> Desktop 2-Column */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6">
        {/* Left on Desktop (Controls & Exports), Below Canvas on Mobile */}
        <div className="order-2 space-y-3.5 lg:order-1 lg:col-span-5">
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={exportingPdf}
            className="btn-royal flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm disabled:opacity-50"
          >
            {isDemo ? (
              <Lock className="h-4 w-4" strokeWidth={2.2} />
            ) : (
              <FileText className="h-4 w-4" strokeWidth={2.2} />
            )}
            <span>{t.downloadPdf}</span>
          </button>

          <div className="card-velvet space-y-2.5 rounded-2xl p-4">
            {voiceNarrator.isSupported() && (
              <button
                type="button"
                onClick={handleToggleSpeech}
                className="btn-secondary flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-xs text-gold-champagne"
              >
                {isSpeaking ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
                    <span>{voiceT.stopListening}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" strokeWidth={2} />
                    <span>{listenLabel}</span>
                  </>
                )}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="btn-secondary flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs"
              >
                {isDemo ? (
                  <Lock className="h-3.5 w-3.5 text-gold-royal" strokeWidth={1.75} />
                ) : (
                  <Download className="h-3.5 w-3.5 text-gold-royal" strokeWidth={1.75} />
                )}
                <span className="truncate">{t.downloadPng}</span>
              </button>

              {verifyUrl && (
                <button
                  type="button"
                  onClick={() => onOpenVerifyUrl(verifyUrl)}
                  className="btn-secondary flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs text-gold-champagne"
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="truncate">{t.previewVerification}</span>
                </button>
              )}
            </div>

            {isDemo && (
              <div className="rounded-xl border border-gold-royal/30 bg-gold-royal/10 px-3 py-2 text-center">
                <p className="text-xs font-semibold text-gold-champagne">{t.lockedTitle}</p>
                <p className="mt-0.5 text-xs leading-snug text-ivory-muted">{t.lockedDesc}</p>
              </div>
            )}

            <div className="flex items-center gap-2 border-t border-gold-royal/15 pt-2 text-xs text-ivory-muted">
              <QrCode className="h-3.5 w-3.5 shrink-0 text-gold-royal" strokeWidth={1.75} />
              <span>{t.qrHint}</span>
            </div>
          </div>
        </div>

        {/* Right on Desktop (Centerpiece A4 Certificate), First on Mobile */}
        <div className="order-1 lg:order-2 lg:col-span-7">
          <div className="mx-auto max-w-[540px] rounded-2xl border border-gold-royal/40 bg-night-deep p-2 lg:p-3">
            <canvas
              ref={canvasRef}
              className="mx-auto block h-auto w-full rounded-xl"
              aria-label={t.title}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
