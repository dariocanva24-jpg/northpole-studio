import { useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Lock,
  RefreshCw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { AccessMode, ChildProfile, EntityId, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { trackEvent } from '../utils/analytics';
import {
  exportCanvasToA4Pdf,
  renderCertificateCanvas,
  retireCertificateRecord,
} from '../utils/certificateRenderer';
import { getCustomAudioMeta } from '../utils/customAudioStore';
import { buildCertificateSpeech, voiceNarrator } from '../utils/voiceNarrator';
import { playMagicCue } from '../utils/audio';

interface ModuleCertificateProps {
  profile: ChildProfile;
  profileIndex: number;
  lang: Lang;
  accessMode: AccessMode;
  onRequestUnlock: () => void;
  onOpenVerifyUrl: (url: string) => void;
}

export function ModuleCertificate({
  profile,
  profileIndex,
  lang,
  accessMode,
  onRequestUnlock,
  onOpenVerifyUrl,
}: ModuleCertificateProps) {
  const t = TRANSLATIONS[lang].cert;
  const voiceT = TRANSLATIONS[lang].voice;
  const entityKey: EntityId = lang === 'en' ? 'santa' : profile.entity;
  const listenLabel = entityKey === 'reyes' ? voiceT.listenReyes : voiceT.listenSanta;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [verifyUrl, setVerifyUrl] = useState('');
  const [certId, setCertId] = useState<string | null>(null);
  const [qrRetired, setQrRetired] = useState(false);
  const [speakingLang, setSpeakingLang] = useState<Lang | null>(null);
  const [hasCustomVoice, setHasCustomVoice] = useState(false);
  const isSpeaking = speakingLang === lang;

  const isDemo = accessMode !== 'unlocked';

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      void getCustomAudioMeta('voice').then((meta) => {
        if (mounted) setHasCustomVoice(Boolean(meta));
      });
    };
    refresh();
    window.addEventListener('np-custom-audio-changed', refresh);
    return () => {
      mounted = false;
      window.removeEventListener('np-custom-audio-changed', refresh);
      voiceNarrator.stop();
    };
  }, []);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      voiceNarrator.stop();
      setSpeakingLang(null);
      return;
    }
    trackEvent('voice_play', {
      lang,
      source: hasCustomVoice ? 'custom_audio' : 'tts',
    });
    const script = buildCertificateSpeech(profile, lang);
    // Magia propia (/audio/magia.mp3) al abrir el certificado.
    void playMagicCue();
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
    setQrRetired(false);
    try {
      const registered = await renderCertificateCanvas(
        canvas,
        profile,
        lang,
        isDemo,
        profileIndex,
      );
      setVerifyUrl(registered.verifyUrl);
      setCertId(registered.certId);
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
    // En modo ejemplo NO se descarga: se pide activar el acceso.
    if (isDemo) {
      onRequestUnlock();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const safeName = (profile.name || 'certificado').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
    const link = document.createElement('a');
    link.download = `certificado-dos-mananas-2026-${safeName}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  };

  const handleDownloadPdf = async () => {
    // En modo ejemplo NO se descarga: se pide activar el acceso.
    if (isDemo) {
      onRequestUnlock();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExportingPdf(true);
    try {
      const safeName = (profile.name || 'certificado').toLowerCase().replace(/[^a-z0-9]+/gi, '-');
      await exportCanvasToA4Pdf(
        canvas,
        `certificado-dos-mananas-2026-${safeName}.pdf`,
        verifyUrl,
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const handleRetireQr = async () => {
    if (!certId) return;
    const ok = await retireCertificateRecord(certId);
    if (ok) {
      setCertId(null);
      setQrRetired(true);
    }
  };

  return (
    <div className="space-y-4">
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
        <div className="order-2 space-y-3.5 lg:order-1 lg:col-span-5">
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={exportingPdf}
            className="btn-lacre flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm disabled:opacity-50"
          >
            {isDemo ? <Lock className="h-4 w-4" strokeWidth={2.2} /> : <FileText className="h-4 w-4" strokeWidth={2.2} />}
            <span>{isDemo ? t.downloadPdfLocked : t.downloadPdf}</span>
          </button>

          <div className="card-velvet space-y-2.5 rounded-2xl p-4">
            {(voiceNarrator.isSupported() || hasCustomVoice) && (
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
                  <Lock className="h-3.5 w-3.5 shrink-0 text-gold-royal" strokeWidth={1.75} />
                ) : (
                  <Download className="h-3.5 w-3.5 text-gold-royal" strokeWidth={1.75} />
                )}
                <span className="truncate">{isDemo ? t.downloadPngLocked : t.downloadPng}</span>
              </button>

              {verifyUrl && (
                <button
                  type="button"
                  onClick={() => onOpenVerifyUrl(verifyUrl)}
                  className="btn-secondary flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs text-ivory-muted"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-gold-royal" strokeWidth={1.75} />
                  <span className="truncate">{t.previewVerification}</span>
                </button>
              )}
            </div>

            {!isDemo && certId && (
              <button
                type="button"
                onClick={() => void handleRetireQr()}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.retireQrBtn}</span>
              </button>
            )}

            {qrRetired && (
              <p className="text-center text-xs font-medium text-mint-live">{t.qrRetiredNote}</p>
            )}

            <p className="pt-0.5 text-center text-xs leading-relaxed text-ivory-dim lg:text-left">
              {isDemo ? t.lockedDesc : t.qrHint}
            </p>
          </div>
        </div>

        {/* Certificate Preview */}
        <div className="order-1 lg:order-2 lg:col-span-7">
          <div className="mx-auto max-w-[350px] overflow-hidden rounded-2xl border border-gold-royal/65 bg-parchment lg:max-w-[540px]">
            <canvas
              ref={canvasRef}
              onContextMenu={isDemo ? (e) => e.preventDefault() : undefined}
              className="block h-auto w-full select-none"
              aria-label={t.title}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
