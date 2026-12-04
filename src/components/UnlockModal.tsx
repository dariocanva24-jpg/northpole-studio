import { useState } from 'react';
import { KeyRound, LockOpen, Sparkles, X } from 'lucide-react';
import type { Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { verifyAccessCode } from '../utils/auth';

interface UnlockModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onUnlocked: (code: string) => Promise<void>;
}

export function UnlockModal({ open, lang, onClose, onUnlocked }: UnlockModalProps) {
  const t = TRANSLATIONS[lang].unlockModal;
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setError(false);
    const valid = await verifyAccessCode(code);
    setChecking(false);
    if (valid) {
      await onUnlocked(code);
      setCode('');
      onClose();
    } else {
      setError(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-night-void/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
    >
      <div className="card-velvet relative w-full max-w-md rounded-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-ivory-muted transition-colors hover:bg-night-elevated hover:text-ivory"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex h-11 w-11 items-center justify-center text-gold-bright">
          <Sparkles className="h-6 w-6" />
        </div>

        <h2 id="unlock-modal-title" className="font-display text-xl font-bold text-gold-bright">
          {t.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ivory-muted">{t.subtitle}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gold-bright" />
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError(false);
              }}
              placeholder={t.codePlaceholder}
              autoFocus
              className="input-royal h-12 pl-11 font-medium placeholder:text-ivory-slate"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-crimson-border/50 bg-crimson-alert/25 px-3 py-2 text-sm text-crimson-ink">
              {t.invalidCode}
            </p>
          )}

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="submit"
              disabled={checking || !code.trim()}
              className="btn-royal flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm disabled:opacity-50"
            >
              <LockOpen className="h-4 w-4" />
              {t.confirmBtn}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary h-12 cursor-pointer rounded-xl px-4 text-sm font-semibold"
            >
              {t.cancelBtn}
            </button>
          </div>
        </form>

        <p className="mt-4 text-center text-xs text-ivory-muted">{t.priceNote}</p>
      </div>
    </div>
  );
}
