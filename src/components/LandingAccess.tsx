import { useState } from 'react';
import { Award, BookOpen, Compass, LockOpen, Play, ShieldCheck } from 'lucide-react';
import type { Lang, ModuleId } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { verifyAccessCode } from '../utils/auth';
import { BottomGoldNav, TopEditorialNav, type NavSectionId } from './BottomGoldNav';
import { MagicChildRadarCanvas } from './MagicChildRadarCanvas';
import { BaroqueFlourish, NorthStarCrest, RoyalHeraldicCrest } from './RoyalCrest';

interface LandingAccessProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onUnlock: (code: string) => Promise<void>;
  onStartDemo: (initialTab?: ModuleId) => void;
}

export function LandingAccess({
  lang,
  onChangeLang,
  onUnlock,
  onStartDemo,
}: LandingAccessProps) {
  const t = TRANSLATIONS[lang];
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(false);
    const ok = await verifyAccessCode(code);
    setLoading(false);
    if (ok) {
      await onUnlock(code);
    } else {
      setError(true);
    }
  };

  const handleNavSelect = (section: NavSectionId) => {
    if (section === 'home') return;
    onStartDemo(section);
  };

  const modules = [
    {
      id: 'certificate' as ModuleId,
      icon: Award,
      title: t.landing.modules.certTitle,
      desc: t.landing.modules.certDesc,
    },
    {
      id: 'radar' as ModuleId,
      icon: Compass,
      title: t.landing.modules.radarTitle,
      desc: t.landing.modules.radarDesc,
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
        {/* Desktop Top Editorial Bar */}
        <header className="hidden items-center justify-between gap-4 border-b border-gold-royal/20 bg-night-deep/95 px-6 py-3.5 lg:flex">
          <div className="flex items-center gap-2.5">
            <NorthStarCrest className="h-7 w-7 shrink-0" />
            <span className="font-display text-sm font-bold text-gold-champagne">
              NorthPole &amp; Oriente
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

        {/* Responsive Main: Centered on Mobile, Two-Column Editorial Studio on Desktop */}
        <main className="flex flex-1 items-center px-6 pb-8 pt-8 lg:px-10 lg:py-10">
          <div className="mx-auto grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Column: Access Form & Actions */}
            <div className="flex flex-col items-center text-center lg:col-span-5 lg:items-start lg:text-left">
              <RoyalHeraldicCrest className="h-24 w-28 lg:h-20 lg:w-24" />

              <h1 className="font-display mt-3 text-[26px] leading-[1.15] font-bold text-ivory lg:text-4xl">
                {t.brandTitle}
              </h1>
              <p className="mt-2 text-base font-medium text-ivory-warm lg:text-lg">
                {t.brandSubtitle}
              </p>
              <p className="mt-2.5 hidden max-w-md text-sm leading-relaxed text-ivory-muted lg:block">
                {t.landing.heroSubtitle}
              </p>

              {/* Mobile ES | EN Selector */}
              <div
                className="mt-5 inline-flex items-center gap-2 text-xs font-bold lg:hidden"
                role="group"
                aria-label={t.langSwitchLabel}
              >
                <button
                  type="button"
                  onClick={() => onChangeLang('es')}
                  className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                    lang === 'es'
                      ? 'border border-gold-royal/80 bg-gold-royal/20 text-gold-champagne'
                      : 'text-ivory-dim hover:text-ivory'
                  }`}
                >
                  ES
                </button>
                <span className="text-gold-royal/50">|</span>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                    lang === 'en'
                      ? 'border border-gold-royal/80 bg-gold-royal/20 text-gold-champagne'
                      : 'text-ivory-dim hover:text-ivory'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Code Input Framed by Symmetrical Baroque Gold Filigrees */}
              <form onSubmit={handleCodeSubmit} className="mt-7 w-full max-w-md space-y-4">
                <div className="flex flex-col items-center lg:items-stretch">
                  <BaroqueFlourish className="mb-1.5 h-5 w-60 opacity-90 lg:mx-auto" />

                  <div className="w-full rounded-2xl border border-gold-royal/65 bg-night-void/80 px-3 py-1">
                    <input
                      id="access-code-input"
                      type="text"
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value);
                        if (error) setError(false);
                      }}
                      placeholder={t.landing.codePlaceholder}
                      aria-label={t.landing.codeLabel}
                      className="h-11 w-full bg-transparent text-center text-base font-medium text-gold-champagne placeholder:text-ivory-sand/80 focus:outline-none"
                    />
                  </div>

                  <BaroqueFlourish flip className="mt-1.5 h-5 w-60 opacity-90 lg:mx-auto" />
                </div>

                {error && (
                  <p className="rounded-xl border border-crimson-border/60 bg-crimson-alert/30 px-3 py-2 text-xs leading-relaxed text-crimson-ink">
                    {t.landing.invalidCode}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !code.trim()}
                  className="btn-royal flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-sm disabled:cursor-not-allowed disabled:opacity-90"
                >
                  <LockOpen className="h-4 w-4" strokeWidth={2.2} />
                  <span>{t.landing.unlockBtn}</span>
                </button>
              </form>

              <button
                type="button"
                onClick={() => onStartDemo('certificate')}
                className="btn-secondary mt-3.5 flex h-12 w-full max-w-md cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-ivory"
              >
                <Play className="h-3.5 w-3.5 text-gold-champagne" strokeWidth={2} />
                <span>{t.landing.demoBtn}</span>
              </button>

              <p className="mt-4 text-xs leading-relaxed text-ivory-dim">
                {t.landing.priceTag.replace(/ · /g, ', ')}
                <br />
                {t.landing.speedPill.replace(/ · /g, ', ')}
              </p>
            </div>

            {/* Right Column (Desktop Only): Live Vector Radar Showcase + 4 Studio Tools */}
            <div className="hidden space-y-4 lg:col-span-7 lg:block">
              <div className="card-velvet rounded-2xl p-4">
                <MagicChildRadarCanvas
                  city={lang === 'es' ? 'Madrid' : 'London'}
                  lat={lang === 'es' ? 40.4168 : 51.5072}
                  lon={lang === 'es' ? -3.7038 : -0.1276}
                  entityKey={lang === 'es' ? 'reyes' : 'santa'}
                  lang={lang}
                  isFullscreen
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {modules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => onStartDemo(mod.id)}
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
        </main>

        {/* Fixed Metallic Gold Bottom Navigation Bar (Mobile / Tablet) */}
        <BottomGoldNav active="home" lang={lang} onSelect={handleNavSelect} />
      </div>
    </div>
  );
}
