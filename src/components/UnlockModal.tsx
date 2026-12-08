import { useState } from 'react';
import { Check, ExternalLink, KeyRound, LockOpen, ShieldCheck, X } from 'lucide-react';
import type { AccessTier, Lang, VerifyReason } from '../types/studio';
import { getBuyCtaLabel, getTierPriceLabel, isEarlyBirdActive, SITE_CONFIG } from '../config/site';
import { TRANSLATIONS } from '../i18n/translations';
import { trackEvent } from '../utils/analytics';
import { verifyAccessCode, type LicenseVerifyResult } from '../utils/auth';

interface UnlockModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onUnlocked: (result: LicenseVerifyResult) => void;
}

export function UnlockModal({ open, lang, onClose, onUnlocked }: UnlockModalProps) {
  const t = TRANSLATIONS[lang].unlockModal;
  const [selectedTier, setSelectedTier] = useState<AccessTier>('familiar');
  const [code, setCode] = useState('');
  const [errorReason, setErrorReason] = useState<VerifyReason | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState(false);

  if (!open) return null;

  const isEs = lang === 'es';
  const earlyBird = isEarlyBirdActive();

  const handleCheckout = () => {
    trackEvent('checkout_click', { tier: selectedTier, source: 'unlock_modal' });
    const url = SITE_CONFIG.tiers[selectedTier].checkoutUrl;
    if (!url) {
      setCheckoutNotice(true);
      return;
    }
    setCheckoutNotice(false);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setErrorReason(null);
    const result = await verifyAccessCode(code, true);
    setChecking(false);
    if (result.ok) {
      trackEvent('license_activated', { tier: result.tier || 'familiar', source: 'modal' });
      onUnlocked(result);
      setCode('');
      onClose();
    } else {
      setErrorReason(result.reason);
    }
  };

  const getErrorText = (reason: VerifyReason): string => {
    if (reason === 'refunded') return t.refundedCode;
    if (reason === 'retry') return t.retryCode;
    if (reason === 'not_configured') return t.notConfiguredCode;
    return t.invalidCode;
  };

  const tierOptions: { id: AccessTier; label: string }[] = [
    { id: 'uno', label: isEs ? '1 niño · 1 casa' : '1 child · 1 home' },
    { id: 'familiar', label: isEs ? '4 niños + PDFs' : '4 kids + PDFs' },
    { id: 'casa', label: isEs ? 'Casa Grande (8)' : 'Big House (8)' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-night-void/85 p-4"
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

        <h2 id="unlock-modal-title" className="font-display pr-8 text-xl font-bold text-gold-bright">
          {t.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ivory-muted">{t.subtitle}</p>

        {/* Pricing Tiers */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {tierOptions.map((opt) => {
            const active = selectedTier === opt.id;
            const price = getTierPriceLabel(opt.id, lang);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSelectedTier(opt.id);
                  setCheckoutNotice(false);
                }}
                className={`flex cursor-pointer flex-col justify-between rounded-xl border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-gold-champagne bg-night-elevated'
                    : 'border-gold-royal/25 bg-night-panel hover:border-gold-royal/55'
                }`}
              >
                <span className="flex items-center justify-between text-[11px] font-semibold text-ivory">
                  <span>{opt.label}</span>
                  {active && <Check className="h-3 w-3 shrink-0 text-gold-champagne" />}
                </span>
                <span className="mt-1 text-sm font-bold text-gold-champagne">
                  {price}
                  {opt.id === 'familiar' && earlyBird && (
                    <span className="ml-1 text-[10px] font-normal text-ivory-dim line-through">
                      {isEs ? '14,90 €' : SITE_CONFIG.tiers.familiar.priceEn}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Direct Gumroad Checkout CTA — mismo texto dinámico que el botón de la portada */}
        <button
          type="button"
          onClick={handleCheckout}
          className="btn-lacre mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          <span className="text-center">{getBuyCtaLabel(selectedTier, lang)}</span>
        </button>

        {checkoutNotice && (
          <p className="mt-2 rounded-lg border border-gold-royal/30 bg-night-panel px-3 py-2 text-[11px] text-ivory-muted">
            {isEs
              ? 'Configura VITE_GUMROAD_URL_UNO / _FAMILIAR / _CASA en Cloudflare Pages para activar el enlace directo de compra.'
              : 'Set VITE_GUMROAD_URL_UNO / _FAMILIAR / _CASA in Cloudflare Pages to link your live Gumroad checkout.'}
          </p>
        )}

        <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] font-medium text-mint-live">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>{t.guaranteeLine}</span>
        </p>

        {/* License Key Activation Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-3 border-t border-gold-royal/20 pt-4">
          <label className="block text-xs font-semibold text-ivory-muted">{t.codeLabel}</label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-bright" />
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (errorReason) setErrorReason(null);
              }}
              placeholder={t.codePlaceholder}
              className="input-royal h-11 pl-10 text-sm font-medium placeholder:text-ivory-slate"
            />
          </div>

          {errorReason && (
            <p className="rounded-lg border border-crimson-border/50 bg-crimson-alert/25 px-3 py-2 text-xs text-crimson-ink">
              {getErrorText(errorReason)}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={checking || !code.trim()}
              className="btn-royal flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-xs disabled:opacity-50"
            >
              <LockOpen className="h-3.5 w-3.5" />
              <span>{t.confirmBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary h-11 cursor-pointer rounded-full px-4 text-xs font-semibold"
            >
              {t.cancelBtn}
            </button>
          </div>
        </form>

        <p className="mt-3 text-center text-[11px] text-ivory-dim">{t.priceNote}</p>
      </div>
    </div>
  );
}
