import { ArrowLeft, CheckCircle2, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import type { VerificationPayload } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { NorthStarCrest, WaxSealIcon } from './RoyalCrest';

interface VerificationViewProps {
  payload: VerificationPayload;
  onExitVerify: () => void;
}

export function VerificationView({ payload, onExitVerify }: VerificationViewProps) {
  const t = TRANSLATIONS[payload.lang];
  const entityInfo = t.entities[payload.lang === 'en' ? 'santa' : payload.entity];

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="card-velvet w-full max-w-lg rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <NorthStarCrest className="h-12 w-12" />

          <h1 className="font-display mt-3 text-2xl font-bold text-ivory-soft sm:text-3xl">
            {t.verify.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full border border-mint-border/40 bg-mint-well px-3.5 py-1 text-xs font-semibold text-mint-live"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t.verify.badge}
            </span>
            <span className="inline-flex items-center gap-2 rounded-lg bg-night-panel px-3 py-1 text-xs font-semibold text-gold-bright">
              <ShieldCheck className="h-4 w-4 text-mint-border" />
              {t.verify.statusApproved}
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-3 rounded-2xl border border-gold-royal/25 bg-night-panel p-5">
          <div>
            <p className="text-xs font-medium text-ivory-muted">{t.verify.childLabel}</p>
            <p className="font-display mt-0.5 text-2xl font-bold text-gold-bright">{payload.name}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-gold-royal/15 pt-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-ivory-muted">{t.verify.cityLabel}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-ivory-soft">
                <MapPin className="h-4 w-4 text-gold-royal" />
                {payload.city}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-ivory-muted">{t.verify.registryLabel}</p>
              <p className="tabular-nums mt-0.5 text-sm font-semibold text-ivory-soft">
                {payload.code}
              </p>
            </div>
          </div>

          <div className="border-t border-gold-royal/15 pt-3">
            <p className="text-xs font-medium text-ivory-muted">{t.verify.authorityLabel}</p>
            <p className="mt-0.5 text-sm font-medium text-ivory-soft">{entityInfo.authority}</p>
          </div>

          <div className="border-t border-gold-royal/15 pt-3">
            <p className="text-xs font-medium text-ivory-muted">{t.verify.meritLabel}</p>
            <p className="mt-1 text-lg font-medium italic text-ivory-soft">
              “{payload.achievement}”
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-4">
          <WaxSealIcon className="h-20 w-20" label="2026" />
          <p className="flex items-center gap-1.5 text-center text-xs text-ivory-muted">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold-royal" />
            {t.verify.sealNote}
          </p>

          <button
            type="button"
            onClick={onExitVerify}
            className="btn-secondary flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold text-gold-bright"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.verify.backToStudio}
          </button>
        </div>
      </div>
    </div>
  );
}
