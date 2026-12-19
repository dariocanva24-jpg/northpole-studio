import { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  ExternalLink,
  KeyRound,
  LockOpen,
  Play,
  ShieldCheck,
} from 'lucide-react';
import type { AccessTier, Lang, ModuleId, VerifyReason } from '../types/studio';
import { getTierPriceLabel, isEarlyBirdActive, SITE_CONFIG } from '../config/site';
import { TRANSLATIONS } from '../i18n/translations';
import { trackEvent } from '../utils/analytics';
import { verifyAccessCode, type LicenseVerifyResult } from '../utils/auth';
import { BottomGoldNav, TopEditorialNav, type NavSectionId } from './BottomGoldNav';
import { FooterLegal } from './FooterLegal';
import { MagicChildRadarCanvas } from './MagicChildRadarCanvas';
import { DosMananasMark } from './BrandMark';

interface LandingAccessProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onUnlock: (result: LicenseVerifyResult) => void;
  onStartDemo: (initialTab?: ModuleId) => void;
  onOpenStatus: () => void;
}

export function LandingAccess({
  lang,
  onChangeLang,
  onUnlock,
  onStartDemo,
  onOpenStatus,
}: LandingAccessProps) {
  const t = TRANSLATIONS[lang];
  const [selectedTier, setSelectedTier] = useState<AccessTier>('familiar');
  const [showKeyForm, setShowKeyForm] = useState(false);
  const [code, setCode] = useState('');
  const [errorReason, setErrorReason] = useState<VerifyReason | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const isEs = lang === 'es';
  const earlyBird = isEarlyBirdActive();

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorReason(null);
    const result = await verifyAccessCode(code, true);
    setLoading(false);
    if (result.ok) {
      trackEvent('license_activated', { tier: result.tier || 'familiar', source: 'landing' });
      onUnlock(result);
    } else {
      setErrorReason(result.reason);
    }
  };

  const handleNavSelect = (section: NavSectionId) => {
    if (section === 'home') return;
    trackEvent('demo_start', { tab: section });
    onStartDemo(section);
  };

  const handleStartSample = () => {
    trackEvent('demo_start', { tab: 'radar' });
    onStartDemo('radar');
  };

  const handleBuyClick = () => {
    trackEvent('checkout_click', { tier: selectedTier, source: 'landing' });
    const url = SITE_CONFIG.tiers[selectedTier].checkoutUrl;
    if (!url) {
      setCheckoutNotice(true);
      return;
    }
    setCheckoutNotice(false);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const getErrorText = (reason: VerifyReason): string => {
    if (reason === 'refunded') return t.landing.refundedCode;
    if (reason === 'retry') return t.landing.retryCode;
    if (reason === 'not_configured') return t.landing.notConfiguredCode;
    return t.landing.invalidCode;
  };

  const tierCards: {
    id: AccessTier;
    title: string;
    shortTitle: string;
    subtitle: string;
    badge?: string;
  }[] = [
    {
      id: 'uno',
      title: isEs ? 'Pase Único (1 niño)' : 'Single Pass (1 child)',
      shortTitle: isEs ? 'Pase Único' : 'Single Pass',
      subtitle: isEs
        ? '1 niño · 1 casa · Navidad y Reyes · QR + radar + voz'
        : '1 child · 1 home · Dec 25 & Jan 6 · QR + radar + voice',
    },
    {
      id: 'familiar',
      title: isEs ? 'Pase Familiar (4 niños)' : 'Family Pass (4 kids)',
      shortTitle: isEs ? 'Pase Familiar' : 'Family Pass',
      badge: isEs ? (earlyBird ? 'Oferta hasta 10/12' : 'Recomendado') : 'Recommended',
      subtitle: isEs
        ? 'Hasta 4 niños · 1 casa · Navidad y Reyes + imprimibles A4'
        : 'Up to 4 kids · 1 home · Dec 25 & Jan 6 + printable PDFs',
    },
    {
      id: 'casa',
      title: isEs ? 'Pase Casa Grande (8 niños)' : 'Big House Pass (8 kids)',
      shortTitle: isEs ? 'Pase Casa Grande' : 'Big House Pass',
      subtitle: isEs
        ? 'Hasta 8 niños en 2 casas · ideal abuelos + imprimibles A4'
        : 'Up to 8 kids across 2 homes · grandparents + printable PDFs',
    },
  ];

  const modules = [
    {
      id: 'radar' as ModuleId,
      icon: Compass,
      title: t.landing.modules.radarTitle,
      desc: t.landing.modules.radarDesc,
    },
    {
      id: 'certificate' as ModuleId,
      icon: Award,
      title: t.landing.modules.certTitle,
      desc: t.landing.modules.certDesc,
    },
    {
      id: 'proof' as ModuleId,
      icon: ShieldCheck,
      title: t.landing.modules.proofTitle,
      desc: t.landing.modules.proofDesc,
    },
    {
      id: 'vault' as ModuleId,
      icon: BookOpen,
      title: t.landing.modules.vaultTitle,
      desc: t.landing.modules.vaultDesc,
    },
  ];

  return (
    <div className="relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center sm:px-4">
      <div className="app-mobile-shell flex flex-col justify-between overflow-hidden">
        {/* Top Bar (Mobile + Desktop) */}
        <header className="flex items-center justify-between gap-3 border-b border-gold-royal/20 bg-night-deep/95 px-4 py-3 lg:px-6 lg:py-3.5">
          <div className="flex items-center gap-2.5">
            <DosMananasMark className="h-7 w-7 shrink-0" />
            <span className="font-display text-sm font-bold text-gold-champagne">
              {SITE_CONFIG.brandName}
            </span>
          </div>

          <TopEditorialNav active="home" lang={lang} onSelect={handleNavSelect} />

          <div
            className="inline-flex h-8 items-center rounded-lg border border-gold-royal/30 bg-night-panel p-0.5"
            role="group"
            aria-label={t.langSwitchLabel}
          >
            <button
              type="button"
              onClick={() => onChangeLang('es')}
              className={`h-6 cursor-pointer rounded px-2 text-xs font-bold transition-colors ${
                lang === 'es'
                  ? 'bg-gradient-to-r from-gold-champagne to-gold-royal text-[var(--gold-ink)]'
                  : 'text-ivory-muted hover:text-ivory'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`h-6 cursor-pointer rounded px-2 text-xs font-bold transition-colors ${
                lang === 'en'
                  ? 'bg-gradient-to-r from-gold-champagne to-gold-royal text-[var(--gold-ink)]'
                  : 'text-ivory-muted hover:text-ivory'
              }`}
            >
              EN
            </button>
          </div>
        </header>

        {/* Responsive Main: Mobile-First Heroic CTA Above the Fold -> Two-Column Desktop */}
        <main className="flex-1 px-5 pb-8 pt-6 lg:px-10 lg:py-9">
          <div className="mx-auto grid w-full grid-cols-1 items-start gap-7 lg:grid-cols-12 lg:gap-10">
            {/* Left Column: Clear Offer, Single Primary Action, Pricing Ladder & Key Input */}
            <div className="flex flex-col items-start text-left lg:col-span-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-royal/40 bg-night-panel px-3 py-1 text-[11px] font-semibold text-gold-champagne">
                {t.landing.badge}
              </span>

              <h1 className="font-display mt-3 text-[26px] leading-[1.15] font-bold text-ivory sm:text-3xl lg:text-4xl">
                {t.landing.heroTitle}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ivory-muted lg:text-base">
                {t.landing.heroSubtitle}
              </p>

              {/* Trust & Risk Reversal Pills Above the Fold */}
              <div className="mt-3.5 flex flex-wrap gap-2 text-[11px] font-semibold">
                <span className="rounded-full border border-mint-border/40 bg-mint-well px-2.5 py-1 text-mint-live">
                  {t.landing.noSubPill}
                </span>
                <span className="rounded-full border border-gold-royal/35 bg-night-panel px-2.5 py-1 text-ivory-warm">
                  {t.landing.guaranteePill}
                </span>
                <span className="rounded-full border border-gold-royal/35 bg-night-panel px-2.5 py-1 text-ivory-muted">
                  PayPal, Card, Apple Pay
                </span>
              </div>

              {/* Primary CTA Above the Fold: Try Free Sample (Radar + Voice + Certificate) */}
              <div className="mt-5 w-full space-y-2">
                <button
                  type="button"
                  onClick={handleStartSample}
                  className="btn-lacre flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>{t.landing.demoBtn}</span>
                </button>
                <p className="text-center text-xs text-ivory-dim lg:text-left">
                  {t.landing.demoHint}
                </p>
              </div>

              {/* 3-Tier Pricing Ladder + Direct Checkout */}
              <div className="mt-5 w-full space-y-2.5 rounded-2xl border border-gold-royal/30 bg-night-panel/80 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gold-champagne">
                    {isEs ? 'Elige tu opción (pago único):' : 'Choose your option (one-time):'}
                  </span>
                  <span className="text-[11px] text-ivory-dim">{t.landing.speedPill}</span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {tierCards.map((tier) => {
                    const active = selectedTier === tier.id;
                    const priceLabel = getTierPriceLabel(tier.id, lang);
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => {
                          setSelectedTier(tier.id);
                          setCheckoutNotice(false);
                        }}
                        className={`flex cursor-pointer flex-col justify-between rounded-xl border p-2.5 text-left transition-colors ${
                          active
                            ? 'border-gold-champagne bg-night-elevated'
                            : 'border-gold-royal/25 bg-night-void/60 hover:border-gold-royal/55'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="text-xs font-bold text-ivory">{tier.title}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-gold-champagne" />}
                        </div>
                        <p className="mt-1 text-base font-bold text-gold-champagne">
                          {priceLabel}
                          {tier.id === 'familiar' && earlyBird && (
                            <span className="ml-1.5 text-[11px] font-normal text-ivory-dim line-through">
                              {isEs ? '14,90 €' : SITE_CONFIG.tiers.familiar.priceEn}
                            </span>
                          )}
                        </p>
                        {tier.badge && (
                          <span className="mt-1 inline-block text-[10px] font-semibold text-mint-live">
                            {tier.badge}
                          </span>
                        )}
                        <p className="mt-1 text-[11px] leading-snug text-ivory-dim">
                          {tier.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleBuyClick}
                  className="btn-secondary flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-gold-royal/60 px-4 text-xs font-semibold text-gold-champagne"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>
                    {isEs
                      ? `✨ Obtener ${tierCards.find((c) => c.id === selectedTier)?.shortTitle ?? ''} ahora (${getTierPriceLabel(selectedTier, lang)})`
                      : `✨ Get the ${tierCards.find((c) => c.id === selectedTier)?.shortTitle ?? ''} now (${getTierPriceLabel(selectedTier, lang)})`}
                  </span>
                </button>

                {checkoutNotice && (
                  <p className="rounded-lg border border-gold-royal/30 bg-night-void px-3 py-2 text-[11px] text-ivory-muted">
                    {isEs
                      ? 'Enlace de Gumroad pendiente de configurar (VITE_GUMROAD_URL_UNO / _FAMILIAR / _CASA en Cloudflare Pages). Mientras tanto puedes probar el ejemplo gratis arriba.'
                      : 'Gumroad checkout URL pending setup (VITE_GUMROAD_URL_UNO / _FAMILIAR / _CASA in Cloudflare Pages). You can try the free sample above right now.'}
                  </p>
                )}
              </div>

              {/* Secondary: Existing Buyer License Activation */}
              <div className="mt-4 w-full">
                {!showKeyForm ? (
                  <button
                    type="button"
                    onClick={() => setShowKeyForm(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ivory-muted underline decoration-gold-royal/50 underline-offset-4 hover:text-gold-champagne"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-gold-royal" />
                    <span>{t.landing.alreadyBoughtTitle}</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleCodeSubmit}
                    className="space-y-2.5 rounded-xl border border-gold-royal/30 bg-night-panel/70 p-3"
                  >
                    <label
                      htmlFor="access-code-input"
                      className="block text-xs font-semibold text-gold-champagne"
                    >
                      {t.landing.codeLabel}
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        id="access-code-input"
                        type="text"
                        value={code}
                        onChange={(e) => {
                          setCode(e.target.value);
                          if (errorReason) setErrorReason(null);
                        }}
                        placeholder={t.landing.codePlaceholder}
                        className="input-royal h-11 flex-1 px-3 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={loading || !code.trim()}
                        className="btn-royal flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs disabled:opacity-50"
                      >
                        <LockOpen className="h-3.5 w-3.5" />
                        <span>{t.landing.unlockBtn}</span>
                      </button>
                    </div>
                    {errorReason && (
                      <p className="rounded-lg border border-crimson-border/60 bg-crimson-alert/30 px-3 py-2 text-xs text-crimson-ink">
                        {getErrorText(errorReason)}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </div>

            {/* Right Column: Live Vector Radar Preview + 4 Studio Features */}
            <div className="space-y-4 lg:col-span-6">
              <div className="card-velvet rounded-2xl p-3.5 sm:p-4">
                <MagicChildRadarCanvas
                  city={lang === 'es' ? 'Sevilla' : 'London'}
                  lat={lang === 'es' ? 37.3891 : 51.5072}
                  lon={lang === 'es' ? -5.9845 : -0.1276}
                  entityKey={lang === 'es' ? 'reyes' : 'santa'}
                  lang={lang}
                  isFullscreen
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {modules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => handleNavSelect(mod.id)}
                      className="card-velvet flex cursor-pointer items-start gap-3 rounded-xl p-3.5 text-left transition-colors hover:border-gold-champagne/65"
                    >
                      <Icon
                        className="mt-0.5 h-5 w-5 shrink-0 text-gold-bright"
                        strokeWidth={1.75}
                      />
                      <div className="min-w-0">
                        <p className="font-display text-xs font-bold text-gold-champagne">
                          {mod.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-ivory-muted">{mod.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* FAQ: acordeón compacto a ancho completo, entre los Bonus y el footer */}
          <section className="mt-8 w-full lg:mt-10" aria-label={t.landing.faqTitle}>
            <h2 className="font-display text-center text-lg font-bold text-gold-champagne lg:text-xl">
              {t.landing.faqTitle}
            </h2>
            <div className="mt-4 space-y-2.5">
              {t.landing.faqItems.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={idx} className="card-velvet overflow-hidden rounded-xl">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      aria-expanded={open}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left"
                    >
                      <span className="text-sm font-semibold text-ivory">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-gold-champagne transition-transform ${open ? 'rotate-180' : ''}`}
                        strokeWidth={1.75}
                      />
                    </button>
                    {open && (
                      <p className="border-t border-gold-royal/20 px-4 py-3 text-sm leading-relaxed text-ivory-muted">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* Legal, Support & Guarantee Footer (C8) */}
        <FooterLegal lang={lang} onOpenStatus={onOpenStatus} />

        {/* Fixed Metallic Gold Bottom Navigation Bar (Mobile / Tablet) */}
        <BottomGoldNav active="home" lang={lang} onSelect={handleNavSelect} />
      </div>
    </div>
  );
}
