import { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Maximize2,
  Music,
  Phone,
  Radio,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ChildProfile, EntityId, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { trackEvent } from '../utils/analytics';
import { playMagicCue, royalAudio } from '../utils/audio';
import { getCustomAudioMeta } from '../utils/customAudioStore';
import {
  buildLetterParagraphs,
  buildLetterSpeech,
  voiceNarrator,
} from '../utils/voiceNarrator';
import { MagicChildRadarCanvas } from './MagicChildRadarCanvas';
import { SantaCall } from './SantaCall';
import { WaxSealIcon } from './RoyalCrest';

interface ModuleRadarProps {
  profile: ChildProfile;
  profileIndex: number;
  isDemo: boolean;
  lang: Lang;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export function ModuleRadar({
  profile,
  profileIndex,
  isDemo,
  lang,
  soundEnabled,
  onToggleSound,
}: ModuleRadarProps) {
  const t = TRANSLATIONS[lang].radar;
  const voiceT = TRANSLATIONS[lang].voice;
  const entityKey: EntityId = lang === 'en' ? 'santa' : profile.entity;
  const entityInfo = TRANSLATIONS[lang].entities[entityKey];
  const listenLabel = entityKey === 'reyes' ? voiceT.listenReyes : voiceT.listenSanta;

  const [childFullscreen, setChildFullscreen] = useState(false);
  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const callT = TRANSLATIONS[lang].call;
  const callBtnLabel = entityKey === 'reyes' ? callT.btnReyes : callT.btnSanta;
  const callChildBtnLabel = entityKey === 'reyes' ? callT.childBtnReyes : callT.childBtnSanta;
  const [speakingLang, setSpeakingLang] = useState<Lang | null>(null);
  const [hasCustomVoice, setHasCustomVoice] = useState(false);
  const [altitude, setAltitude] = useState(4180);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const isSpeaking = speakingLang === lang;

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
    const script = buildLetterSpeech(profile, lang, profileIndex);
    void voiceNarrator.speak({
      text: script,
      lang,
      entity: entityKey,
      onStart: () => setSpeakingLang(lang),
      onEnd: () => setSpeakingLang(null),
      onError: () => setSpeakingLang(null),
    });
  };

  const childName = (profile.name || (lang === 'es' ? 'Lucía' : 'Emma')).trim();
  const childCity = (profile.city || (lang === 'es' ? 'Sevilla' : 'London')).trim();
  const letterParts = buildLetterParagraphs(profile, lang, profileIndex);

  useEffect(() => {
    const id = window.setInterval(() => {
      setAltitude((prev) => {
        const delta = Math.round((Math.random() - 0.5) * 42);
        return Math.max(2800, Math.min(5400, prev + delta));
      });
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  const handleOpenEnvelope = () => {
    setEnvelopeOpen(true);
    royalAudio.playMagicSealOpen();
    // Magia propia (/audio/magia.mp3) al abrir la carta.
    void playMagicCue();
  };

  const startHoldExit = () => {
    if (holdTimerRef.current !== null) return;
    const start = performance.now();
    const duration = 1200;
    const step = (now: number) => {
      const pct = Math.min(100, ((now - start) / duration) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        holdTimerRef.current = null;
        setHoldProgress(0);
        voiceNarrator.stop();
        setSpeakingLang(null);
        setChildFullscreen(false);
        return;
      }
      holdTimerRef.current = window.requestAnimationFrame(step);
    };
    holdTimerRef.current = window.requestAnimationFrame(step);
  };

  const cancelHoldExit = () => {
    if (holdTimerRef.current !== null) {
      window.cancelAnimationFrame(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  const radarExperience = (isFullscreen: boolean) => (
    <div
      className={`${
        isFullscreen
          ? // Solo "fixed" (sin "relative", que en Tailwind se aplica después y anula fixed):
            // la pantalla del niño debe cubrir cabecera, formulario y menú.
            'bg-enchanted-night fixed inset-0 z-[60] flex flex-col justify-between overflow-y-auto overscroll-contain px-4 pb-8 pt-5 sm:px-8'
          : 'card-velvet relative space-y-3.5 overflow-visible rounded-2xl p-3.5'
      }`}
    >
      {/* Top Controls */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        {isFullscreen ? (
          <button
            type="button"
            onPointerDown={startHoldExit}
            onPointerUp={cancelHoldExit}
            onPointerLeave={cancelHoldExit}
            onPointerCancel={cancelHoldExit}
            title={t.holdToExit}
            className="relative flex h-10 cursor-pointer items-center gap-2 overflow-hidden rounded-full border border-gold-royal/35 bg-night-navy px-3.5 text-xs font-medium text-ivory-muted"
          >
            <span
              className="absolute inset-y-0 left-0 bg-gold-royal/30 transition-none"
              style={{ width: `${holdProgress}%` }}
            />
            <Lock className="relative z-10 h-3.5 w-3.5 text-gold-champagne" strokeWidth={1.75} />
            <span className="relative z-10">{t.holdToExit}</span>
          </button>
        ) : (
          <div
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border border-mint-border/40 bg-mint-well px-2.5 py-1 text-xs font-semibold text-mint-live"
          >
            <Radio className="h-3 w-3 animate-pulse" strokeWidth={1.75} />
            <span>{t.trackingLabel}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
            soundEnabled
              ? 'border-gold-champagne/65 bg-gold-royal/20 text-gold-champagne'
              : 'border-gold-royal/25 bg-night-navy text-ivory-muted hover:text-ivory'
          }`}
        >
          {soundEnabled ? (
            <Music className="h-3.5 w-3.5 animate-pulse" strokeWidth={1.75} />
          ) : (
            <VolumeX className="h-3.5 w-3.5" strokeWidth={1.75} />
          )}
          <span>{soundEnabled ? TRANSLATIONS[lang].header.soundOn : TRANSLATIONS[lang].header.soundOff}</span>
        </button>
      </div>

      {/* Two-Column Desktop Radar + Letter (Stacked on Mobile) */}
      <div
        className={`relative z-10 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6 ${
          isFullscreen ? 'mx-auto my-4 w-full max-w-6xl' : ''
        }`}
      >
        <div className="relative z-20 flex flex-col items-center text-center lg:col-span-7">
          <MagicChildRadarCanvas
            city={childCity}
            lat={profile.cityLat}
            lon={profile.cityLon}
            entityKey={entityKey}
            lang={lang}
            isFullscreen={isFullscreen}
          />

          <p className="mt-2.5 text-xs font-semibold text-mint-live">
            {t.signalOver} <span className="text-gold-champagne">{childCity}</span>
          </p>

          <div className="mt-2.5 grid w-full grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-gold-royal/25 bg-night-navy px-3 py-2">
              <p className="text-[11px] font-medium text-ivory-muted">{t.altitudeLabel}</p>
              <p className="tabular-nums mt-0.5 text-xs font-bold text-gold-champagne lg:text-sm">
                {altitude.toLocaleString()} m
              </p>
            </div>
            <div className="rounded-xl border border-gold-royal/25 bg-night-navy px-3 py-2">
              <p className="text-[11px] font-medium text-ivory-muted">{t.etaLabel}</p>
              <p className="mt-0.5 text-xs font-bold text-ivory lg:text-sm">{t.etaValue}</p>
            </div>
          </div>
        </div>

        {/* Right Column: Envelope / Distinct Sibling Letter + Voice CTA */}
        <div className="space-y-3.5 lg:col-span-5">
          <div>
            {!envelopeOpen ? (
              <button
                type="button"
                onClick={handleOpenEnvelope}
                className="group relative flex w-full cursor-pointer flex-col items-center overflow-hidden rounded-2xl border-2 border-gold-royal/75 bg-gradient-to-b from-parchment-cream via-parchment-mid to-parchment-edge px-5 pb-6 pt-10 text-center shadow-xl transition-colors hover:border-gold-champagne lg:py-12"
              >
                <svg
                  viewBox="0 0 400 72"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-14 w-full"
                >
                  <polygon points="0,0 400,0 200,56" fill="rgba(179,135,40,0.14)" />
                  <polyline
                    points="0,0 200,56 400,0"
                    fill="none"
                    stroke="#B38728"
                    strokeWidth="1.75"
                  />
                </svg>

                <div className="relative z-10 flex flex-col items-center">
                  <p className="font-display text-base font-bold text-parchment-warm">
                    {t.envelopePrompt} {childName}
                  </p>
                  <p className="mt-1 text-xs font-medium text-parchment-muted">
                    {t.envelopeSubtitle}
                  </p>

                  <div className="animate-float-gentle my-3.5 transition-transform group-hover:scale-105 lg:my-5">
                    <WaxSealIcon className="h-16 w-16 lg:h-20 lg:w-20" label="2026" />
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-amber/50 bg-[var(--gold-ink)]/10 px-4 py-1.5 text-xs font-bold text-parchment-label">
                    <Sparkles className="h-3.5 w-3.5 text-wax" strokeWidth={2} />
                    {t.envelopeButton}
                  </span>
                </div>
              </button>
            ) : (
              <div className="relative rounded-2xl border-2 border-gold-royal bg-parchment p-4 text-parchment-ink shadow-2xl lg:p-5">
                <div className="flex items-start justify-between gap-2 border-b border-gold-royal/40 pb-2.5">
                  <div>
                    <p className="text-xs font-bold text-wax">{entityInfo.authority}</p>
                    <p className="font-display mt-0.5 text-lg font-bold text-night-elevated">
                      {letterParts.salutation}
                    </p>
                  </div>
                  <WaxSealIcon className="h-12 w-12 shrink-0" label="2026" />
                </div>

                <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-parchment-body">
                  <p>{letterParts.body}</p>
                  <p>{letterParts.giftLine}</p>
                  <p className="text-parchment-warm">{letterParts.traditionLine}</p>
                  {profile.advice && profile.advice.trim().length > 0 && (
                    <p className="rounded-xl border border-gold-amber/40 bg-parchment-soft px-3 py-2 text-sm italic text-crimson">
                      “{profile.advice.trim()}”
                    </p>
                  )}
                  <p>{letterParts.closing}</p>
                </div>

                <div className="mt-4 flex items-end justify-between border-t border-gold-royal/35 pt-3">
                  <div>
                    <p className="font-script text-2xl text-night-elevated">{entityInfo.signature}</p>
                    <p className="text-xs font-semibold text-parchment-note">{entityInfo.origin}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      voiceNarrator.stop();
                      setSpeakingLang(null);
                      setEnvelopeOpen(false);
                    }}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-night-elevated/25 px-3 text-xs font-semibold text-night-elevated transition-colors hover:bg-night-elevated/10"
                  >
                    <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                    {t.replayEnvelope}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Primary Crimson Seal Voice CTA */}
          {(voiceNarrator.isSupported() || hasCustomVoice) && (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={handleToggleSpeech}
                className="btn-lacre flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm"
              >
                {isSpeaking ? (
                  <>
                    <Square className="h-4 w-4 fill-current" strokeWidth={2} />
                    <span>{voiceT.stopListening}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" strokeWidth={2.2} />
                    <span>{listenLabel}</span>
                  </>
                )}
              </button>
              {!isFullscreen && (
                <p className="text-center text-[11px] leading-snug text-ivory-dim">
                  {isDemo ? voiceT.customVoiceHintDemo : voiceT.customVoiceHint}
                </p>
              )}
            </div>
          )}

          {/* Llamada de Papá Noel / Reyes (pantalla de llamada entrante para el niño).
              Solo se ofrece si hay voz del navegador o voz grabada por el padre. */}
          {(voiceNarrator.isSupported() || hasCustomVoice) && (
            <button
              type="button"
              onClick={() => {
                trackEvent('call_play', { lang, entity: entityKey });
                setCallOpen(true);
              }}
              className={`btn-secondary flex cursor-pointer items-center justify-center gap-2 rounded-full text-gold-champagne ${
                isFullscreen ? 'h-14 w-full px-5 text-sm' : 'h-11 w-full px-4 text-xs'
              }`}
            >
              <Phone className="h-4 w-4" strokeWidth={2} />
              <span>{isFullscreen ? callChildBtnLabel : callBtnLabel}</span>
            </button>
          )}
        </div>
      </div>

      {isFullscreen && <div className="h-2" />}

    </div>
  );

  return (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-gold-champagne">{t.title}</h2>
          <p className="mt-0.5 text-xs leading-snug text-ivory-muted">{t.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEnvelopeOpen(false);
            setChildFullscreen(true);
          }}
          className="btn-secondary inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs text-gold-champagne"
        >
          <Maximize2 className="h-3.5 w-3.5" strokeWidth={2} />
          <span>{t.launchChildMode}</span>
        </button>
      </div>

      {radarExperience(false)}

      {childFullscreen && radarExperience(true)}

      {/* Una sola instancia de la llamada, compartida por la vista normal y el Modo Niño */}
      <SantaCall
        open={callOpen}
        lang={lang}
        profile={profile}
        entityKey={entityKey}
        onClose={() => {
          voiceNarrator.stop();
          setCallOpen(false);
        }}
      />
    </div>
  );
}
