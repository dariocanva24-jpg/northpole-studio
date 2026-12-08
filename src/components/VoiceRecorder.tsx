import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Mic, RotateCcw, Square } from 'lucide-react';
import type { Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';

const MAX_SECONDS = 45;

type RecorderStatus = 'idle' | 'requesting' | 'recording' | 'preview' | 'saving';

/** Safari/iPhone graba en audio/mp4; Chrome/Android en webm/opus. Se elige el primero admitido. */
function pickMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // ignore
    }
  }
  return '';
}

function extensionFor(mime: string): string {
  if (mime.includes('mp4')) return 'm4a';
  if (mime.includes('aac')) return 'aac';
  if (mime.includes('ogg')) return 'ogg';
  return 'webm';
}

function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface VoiceRecorderProps {
  lang: Lang;
  onSaved: (file: File) => Promise<void> | void;
  onError: (message: string) => void;
}

/**
 * Graba la voz del padre con el micrófono y la entrega como archivo de audio,
 * para usarla como "voz" de la carta (misma ranura que "Subir audio").
 */
export function VoiceRecorder({ lang, onSaved, onError }: VoiceRecorderProps) {
  const t = TRANSLATIONS[lang].customAudio;
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [seconds, setSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const blobRef = useRef<Blob | null>(null);
  const urlRef = useRef<string | null>(null);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const revokePreview = () => {
    if (urlRef.current) {
      try {
        URL.revokeObjectURL(urlRef.current);
      } catch {
        // ignore
      }
      urlRef.current = null;
    }
    setPreviewUrl(null);
  };

  // Al desmontar: liberar micrófono, temporizador y URL de vista previa.
  useEffect(
    () => () => {
      clearTimer();
      stopStream();
      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }
      recorderRef.current = null;
      if (urlRef.current) {
        try {
          URL.revokeObjectURL(urlRef.current);
        } catch {
          // ignore
        }
      }
    },
    [],
  );

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
  };
  const startRecording = async () => {
    onError('');
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      onError(t.recordUnsupported);
      return;
    }
    const mime = pickMimeType();
    if (mime === null) {
      onError(t.recordUnsupported);
      return;
    }

    revokePreview();
    blobRef.current = null;
    chunksRef.current = [];
    setSeconds(0);
    setStatus('requesting');

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      setStatus('idle');
      onError(t.micDenied);
      return;
    }
    streamRef.current = stream;

    let recorder: MediaRecorder;
    try {
      recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch {
      stopStream();
      setStatus('idle');
      onError(t.recordUnsupported);
      return;
    }
    recorderRef.current = recorder;

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onerror = () => {
      clearTimer();
      stopStream();
      setStatus('idle');
      onError(t.recordUnsupported);
    };
    recorder.onstop = () => {
      clearTimer();
      stopStream();
      const type = recorder.mimeType || mime || 'audio/webm';
      const blob = new Blob(chunksRef.current, { type });
      chunksRef.current = [];
      recorderRef.current = null;
      if (blob.size < 400) {
        setStatus('idle');
        onError(t.recordEmpty);
        return;
      }
      blobRef.current = blob;
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setPreviewUrl(url);
      setStatus('preview');
    };

    try {
      // Pedir datos cada 500 ms: si el navegador se bloquea, no se pierde la grabación.
      recorder.start(500);
    } catch {
      stopStream();
      setStatus('idle');
      onError(t.recordUnsupported);
      return;
    }

    setStatus('recording');
    timerRef.current = window.setInterval(() => {
      setSeconds((prev) => {
        const next = prev + 1;
        if (next >= MAX_SECONDS) {
          // Máximo alcanzado: se cierra la grabación en la siguiente tarea.
          window.setTimeout(() => {
            const rec = recorderRef.current;
            if (rec && rec.state !== 'inactive') {
              try {
                rec.stop();
              } catch {
                // ignore
              }
            }
          }, 0);
        }
        return next;
      });
    }, 1000);
  };

  const confirmRecording = async () => {
    const blob = blobRef.current;
    if (!blob) return;
    const file = new File([blob], `${t.recordedFileName}.${extensionFor(blob.type)}`, {
      type: blob.type,
    });
    setStatus('saving');
    try {
      await onSaved(file);
    } finally {
      revokePreview();
      blobRef.current = null;
      setStatus('idle');
      setSeconds(0);
    }
  };

  const discardRecording = () => {
    revokePreview();
    blobRef.current = null;
    setStatus('idle');
    setSeconds(0);
  };

  return (
    <div className="contents">
      {status === 'idle' && (
        <button
          type="button"
          onClick={() => void startRecording()}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gold-royal/40 bg-gold-royal/15 px-2.5 py-1.5 text-[11px] font-semibold text-gold-champagne transition hover:bg-gold-royal/25"
        >
          <Mic className="h-3.5 w-3.5" />
          <span>{t.recordBtn}</span>
        </button>
      )}

      {status === 'requesting' && (
        <button
          type="button"
          disabled
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gold-royal/40 bg-gold-royal/15 px-2.5 py-1.5 text-[11px] font-semibold text-gold-champagne opacity-80"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>{t.recordRequesting}</span>
        </button>
      )}

      {status === 'recording' && (
        <div className="flex basis-full items-center gap-2 rounded-lg border border-rose-400/50 bg-rose-500/10 px-3 py-2">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
          </span>
          <span className="min-w-0 flex-1 text-[11px] font-medium text-rose-100">
            {t.recordingLabel} · {formatSeconds(seconds)} / {formatSeconds(MAX_SECONDS)}
          </span>
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-rose-300/60 bg-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-50 transition hover:bg-rose-500/50"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>{t.stopRecordBtn}</span>
          </button>
        </div>
      )}

      {status === 'preview' && (
        <div className="basis-full space-y-1.5 rounded-lg border border-gold-royal/35 bg-night-navy/70 p-2">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption -- audio de vista previa grabado por el propio usuario */}
          <audio controls src={previewUrl ?? undefined} className="h-10 w-full" preload="metadata" />
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void confirmRecording()}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-mint-border/60 bg-mint-well px-2.5 py-1.5 text-[11px] font-semibold text-mint-live transition hover:brightness-110"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{t.useRecordingBtn}</span>
            </button>
            <button
              type="button"
              onClick={discardRecording}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gold-royal/30 bg-night-panel px-2.5 py-1.5 text-[11px] font-semibold text-ivory-muted transition hover:text-ivory"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.discardRecordingBtn}</span>
            </button>
          </div>
          <p className="text-[10px] text-ivory-dim">{t.recordMax}</p>
        </div>
      )}

      {status === 'saving' && (
        <div className="flex basis-full items-center justify-center gap-1.5 rounded-lg border border-gold-royal/35 bg-night-navy/70 px-3 py-2 text-[11px] text-ivory-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>{t.recordSaving}</span>
        </div>
      )}
    </div>
  );
}
