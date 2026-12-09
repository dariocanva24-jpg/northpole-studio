import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneCall, PhoneOff, X } from 'lucide-react';
import reyesSpriteUrl from '../assets/reyes-sprite.png';
import santaSpriteUrl from '../assets/santa-sprite.png';
import type { ChildProfile, EntityId, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { playMagicCue } from '../utils/audio';
import { voiceNarrator, buildCallSpeech } from '../utils/voiceNarrator';

type CallPhase = 'incoming' | 'active' | 'ended';

interface SantaCallProps {
  open: boolean;
  lang: Lang;
  profile: ChildProfile;
  entityKey: EntityId;
  onClose: () => void;
}

function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * "Llamada de Papá Noel / Reyes Magos": pantalla de llamada entrante que el niño
 * contesta. El audio es la voz grabada por el padre (si la hay) o la voz del
 * navegador leyendo un guion corto con el nombre, la ciudad y el logro del niño.
 */
export function SantaCall({ open, lang, profile, entityKey, onClose }: SantaCallProps) {
  const t = TRANSLATIONS[lang].call;
  const entityInfo = TRANSLATIONS[lang].entities[entityKey];
  const [phase, setPhase] = useState<CallPhase>('incoming');
  const [seconds, setSeconds] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const timerRef = useRef<number | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Al abrir: llamada entrante + toque mágico. Al cerrar: cortar audio y temporizador.
  useEffect(() => {
    if (!open) return;
    setPhase('incoming');
    setSeconds(0);
    setSpeaking(false);
    void playMagicCue();
    return () => {
      clearTimer();
      voiceNarrator.stop();
    };
  }, [open]);

  const hangUp = () => {
    clearTimer();
    voiceNarrator.stop();
    setSpeaking(false);
    setPhase('ended');
  };

  const answer = () => {
    if (phase !== 'incoming') return;
    setPhase('active');
    setSeconds(0);
    clearTimer();
    timerRef.current = window.setInterval(() => setSeconds((prev) => prev + 1), 1000);

    const script = buildCallSpeech(profile, lang);
    void voiceNarrator.speak({
      text: script,
      lang,
      entity: entityKey,
      onStart: () => setSpeaking(true),
      onEnd: () => {
        setSpeaking(false);
        if (!openRef.current) return;
        // Fin natural de la llamada: se muestra "llamada finalizada".
        window.setTimeout(() => {
          if (!openRef.current) return;
          clearTimer();
          setPhase('ended');
        }, 900);
      },
      onError: () => {
        setSpeaking(false);
        clearTimer();
        if (openRef.current) setPhase('ended');
      },
    });
  };

  useEffect(
    () => () => {
      clearTimer();
    },
    [],
  );

  if (!open) return null;

  const isReyes = entityKey === 'reyes' && lang === 'es';
  const avatar = isReyes ? reyesSpriteUrl : santaSpriteUrl;
  const callerName = isReyes ? entityInfo.name : TRANSLATIONS[lang].entities.santa.name;
  const callerPlace = isReyes ? entityInfo.origin : TRANSLATIONS[lang].entities.santa.origin;
  const childName = (profile.name || (lang === 'es' ? 'Lucía' : 'Emma')).trim().split(/\s+/)[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="santa-call-title"
      className="fixed inset-0 z-[70] flex flex-col items-center justify-between overflow-hidden bg-night-void/95 px-6 py-8 text-center backdrop-blur-sm sm:px-10"
    >
      {/* Llamada entrante: solo nombre + contestar/rechazar */}
      {phase === 'incoming' && (
        <>
          <div className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-ivory-muted">
            {t.incoming}
          </div>

          <div className="flex flex-1 flex-col items-center justify-center gap-5">
            <div className="relative">
              <span className="absolute inset-0 -m-4 animate-ping rounded-[2rem] bg-gold-royal/25" />
              <div className="relative flex h-44 w-40 items-end justify-center overflow-hidden rounded-[2rem] border border-gold-royal/60 bg-gradient-to-b from-crimson-dark via-night-navy to-night-void shadow-[0_0_60px_rgba(217,176,96,0.35)] sm:h-56 sm:w-52">
                <img src={avatar} alt={callerName} className="h-full w-full object-contain object-bottom p-2" />
              </div>
            </div>
            <div>
              <h2 id="santa-call-title" className="font-display text-2xl font-bold text-gold-bright sm:text-3xl">
                {callerName}
              </h2>
              <p className="mt-1 text-sm text-ivory-muted">
                {callerPlace} · {t.mobileLabel}
              </p>
            </div>
          </div>

          <div className="flex w-full max-w-sm items-center justify-around pb-4">
            <button
              type="button"
              onClick={onClose}
              aria-label={t.decline}
              className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow-lg transition hover:bg-rose-500"
            >
              <PhoneOff className="h-7 w-7" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={answer}
              aria-label={t.answer}
              className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_0_40px_rgba(16,185,129,0.55)] transition hover:bg-emerald-400"
            >
              <Phone className="h-8 w-8" strokeWidth={2.2} />
            </button>
          </div>
        </>
      )}

      {/* En llamada */}
      {phase === 'active' && (
        <>
          <div className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-mint-live">
            {t.inCall} · {formatSeconds(seconds)}
          </div>

          <div className="flex flex-1 flex-col items-center justify-center gap-5">
            <div className="relative">
              <span
                className={`absolute inset-0 -m-4 rounded-[2rem] bg-gold-royal/30 ${speaking ? 'animate-pulse' : 'opacity-40'}`}
              />
              <div className="relative flex h-44 w-40 items-end justify-center overflow-hidden rounded-[2rem] border border-gold-royal/60 bg-gradient-to-b from-crimson-dark via-night-navy to-night-void shadow-[0_0_60px_rgba(217,176,96,0.35)] sm:h-56 sm:w-52">
                <img src={avatar} alt={callerName} className="h-full w-full object-contain object-bottom p-2" />
              </div>
            </div>
            <div>
              <h2 id="santa-call-title" className="font-display text-2xl font-bold text-gold-bright sm:text-3xl">
                {callerName}
              </h2>
              <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-ivory-muted">
                {speaking ? (
                  <>
                    <PhoneCall className="h-4 w-4 animate-pulse text-mint-live" />
                    <span>{t.speaking}</span>
                  </>
                ) : (
                  <span>{t.listening.replace('{name}', childName)}</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex w-full max-w-sm items-center justify-center pb-4">
            <button
              type="button"
              onClick={hangUp}
              aria-label={t.hangUp}
              className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow-lg transition hover:bg-rose-500"
            >
              <PhoneOff className="h-8 w-8" strokeWidth={2.2} />
            </button>
          </div>
        </>
      )}

      {/* Llamada finalizada */}
      {phase === 'ended' && (
        <>
          <div />
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <div className="flex h-32 w-32 items-center justify-center rounded-full border border-gold-royal/50 bg-night-navy text-gold-champagne">
              <PhoneOff className="h-12 w-12" strokeWidth={1.75} />
            </div>
            <h2 id="santa-call-title" className="font-display text-2xl font-bold text-gold-bright">
              {t.ended}
            </h2>
            <p className="max-w-xs text-sm leading-relaxed text-ivory-muted">{t.endedNote}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-royal flex h-12 w-full max-w-xs cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm"
          >
            <X className="h-4 w-4" />
            <span>{t.close}</span>
          </button>
        </>
      )}
    </div>
  );
}
