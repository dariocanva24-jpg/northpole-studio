import { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Maximize2,
  Music,
  Radio,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ChildProfile, EntityId, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { royalAudio } from '../utils/audio';
import { getCustomAudioMeta } from '../utils/customAudioStore';
import { buildLetterSpeech, voiceNarrator } from '../utils/voiceNarrator';
import { MagicChildRadarCanvas } from './MagicChildRadarCanvas';
import { WaxSealIcon } from './RoyalCrest';

interface ModuleRadarProps {
  profile: ChildProfile;
  lang: Lang;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export function ModuleRadar({
  profile,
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
    const script = buildLetterSpeech(profile, lang);
    void voiceNarrator.speak({
      text: script,
      lang,
      entity: entityKey,
      onStart: () => setSpeakingLang(lang),
      onEnd: () => setSpeakingLang(null),
      onError: () => setSpeakingLang(null),
    });
  };

  const childName = (profile.name || (lang === 'es' ? 'Sofía' : 'Emma')).trim();
  const childCity = (profile.city || (lang === 'es' ? 'Madrid' : 'London')).trim();
  const achievement = (
    profile.achievement ||
    (lang === 'es'
      ? 'aprendió a montar en bici sin ruedines'
      : 'learned to ride a bike without training wheels')
  ).trim();
  const gift = (
    profile.gift || (lang === 'es' ? 'una sorpresa muy especial' : 'a very special surprise')
  ).trim();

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
      className={`relative ${
        isFullscreen
          ? 'bg-enchanted-night fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto px-4 pb-8 pt-5 sm:px-8'
          : 'card-velvet space-y-3.5 overflow-visible rounded-2xl p-3.5'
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

      {/* Two-Column Desktop Radar + Royal Letter (Stacked on Mobile) */}
      <div
        className={`relative z-10 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6 ${
          isFullscreen ? 'mx-auto my-4 w-full max-w-6xl' : ''
        }`}
      >
        {/* Left Column (7/12): Animated Magic Child Radar & Telemetry */}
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

        {/* Right Column (5/12): Luminous Sealed Cream Envelope / Parchment Letter + Voice CTA */}
        <div className="space-y-3.5 lg:col-span-5">
          <div>
            {!envelopeOpen ? (
              <button
                type="button"
                onClick={handleOpenEnvelope}
                className="group relative flex w-full cursor-pointer flex-col items-center overflow-hidden rounded-2xl border-2 border-gold-royal/75 bg-gradient-to-b from-parchment-cream via-parchment-mid to-parchment-edge px-5 pb-6 pt-10 text-center shadow-xl transition-colors hover:border-gold-champagne lg:py-12"
              >
                {/* Clean top envelope flap lines positioned strictly above text */}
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

                  {/* 3D Crimson Wax Seal on Luminous Envelope */}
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
                      {t.letterSalutation} {childName},
                    </p>
                  </div>
                  <WaxSealIcon className="h-12 w-12 shrink-0" label="2026" />
                </div>

                <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-parchment-body">
                  <p>
                    {entityKey === 'reyes' ? t.letterBodyReyes : t.letterBodySanta}{' '}
                    <strong className="font-semibold text-wax">{achievement}</strong>.
                  </p>
                  <p>
                    {t.letterGiftLine}{' '}
                    <strong className="font-semibold text-night-elevated">{gift}</strong>.
                  </p>
                  <p className="text-parchment-warm">
                    {entityKey === 'reyes' ? t.letterTraditionReyes : t.letterTraditionSanta}
                  </p>
                  {profile.advice && profile.advice.trim().length > 0 && (
                    <p className="rounded-xl border border-gold-amber/40 bg-parchment-soft px-3 py-2 text-sm italic text-crimson">
                      “{profile.advice.trim()}”
                    </p>
                  )}
                  <p>{t.letterClosing}</p>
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

          {/* Prominent Primary Gold CTA */}
          {(voiceNarrator.isSupported() || hasCustomVoice) && (
            <button
              type="button"
              onClick={handleToggleSpeech}
              className="btn-royal flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm"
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
    </div>
  );
}
