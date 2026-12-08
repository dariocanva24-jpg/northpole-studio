import { useState } from 'react';
import { BookOpen, FileDown, Lock } from 'lucide-react';
import type { AccessMode, AccessTier, ChildProfile, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import { trackEvent } from '../utils/analytics';
import {
  downloadFootprintsPdf,
  downloadFullLuxuryPackPdf,
  downloadGamesGuidePdf,
  downloadGiftTagsPdf,
} from '../utils/printablesPdf';
import vaultFootprintsImg from '../assets/vault-footprints.jpg';
import vaultGuideImg from '../assets/vault-guide.jpg';
import vaultTagsImg from '../assets/vault-tags.jpg';

interface ModuleVaultProps {
  lang: Lang;
  accessMode: AccessMode;
  accessTier: AccessTier;
  profiles: ChildProfile[];
  onRequestUnlock: () => void;
}

export function ModuleVault({
  lang,
  accessMode,
  accessTier,
  profiles,
  onRequestUnlock,
}: ModuleVaultProps) {
  const t = TRANSLATIONS[lang].vault;
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const isDemo = accessMode !== 'unlocked';
  // El Pase Único no incluye los imprimibles. En modo ejemplo tampoco se descarga:
  // se pide activar el acceso (los PDF con marca de agua solo se ven en pantalla).
  const isLocked = accessMode === 'unlocked' && accessTier === 'uno';
  const gate = isLocked || isDemo;

  const runDownload = async (id: string, fn: () => Promise<void>) => {
    if (gate) {
      trackEvent('paywall_open', { source: `vault_${id}` });
      onRequestUnlock();
      return;
    }
    setDownloadingId(id);
    try {
      await fn();
    } finally {
      setDownloadingId(null);
    }
  };

  const items = [
    {
      id: 'footprints',
      img: vaultFootprintsImg,
      title: t.items.footprintsTitle,
      desc: t.items.footprintsDesc,
      detail: t.items.footprintsDetail,
      action: () => runDownload('footprints', () => downloadFootprintsPdf(lang, isDemo)),
    },
    {
      id: 'tags',
      img: vaultTagsImg,
      title: t.items.tagsTitle,
      desc: t.items.tagsDesc,
      detail: t.items.tagsDetail,
      action: () => runDownload('tags', () => downloadGiftTagsPdf(lang, isDemo)),
    },
    {
      id: 'guide',
      img: vaultGuideImg,
      title: t.items.guideTitle,
      desc: t.items.guideDesc,
      detail: t.items.guideDetail,
      action: () => runDownload('guide', () => downloadGamesGuidePdf(lang, isDemo)),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-bold text-gold-champagne lg:text-xl">
          {t.title}
        </h2>
        <p className="mt-0.5 text-xs leading-snug text-ivory-muted lg:text-sm">{t.subtitle}</p>
      </div>

      {(isLocked || isDemo) && (
        <div className="flex items-start gap-2 rounded-xl border border-gold-royal/40 bg-night-panel px-3.5 py-2.5 text-xs leading-relaxed text-ivory-warm">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-champagne" strokeWidth={1.75} />
          <span>
            {accessMode === 'unlocked' && accessTier === 'uno'
              ? lang === 'es'
                ? 'Tu Pase Único es para 1 niño. Los imprimibles de la Bóveda se incluyen desde el Pase Familiar.'
                : 'Your Single Pass is for 1 child. Printable PDF packs are included in the Family Pass.'
              : t.lockedLabel}
          </span>
        </div>
      )}

      {/* Desktop 2-Column Layout: Complete Pack Summary (Left) + Individual Sheets (Right) */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="card-velvet rounded-2xl border-gold-royal/65 p-4 lg:col-span-5 lg:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold-royal/40 bg-night-panel text-gold-champagne">
              <BookOpen className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-gold-champagne lg:text-base">
                {t.fullPackTitle}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ivory-muted lg:text-sm">
                {t.fullPackDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void runDownload('fullpack', () => downloadFullLuxuryPackPdf(profiles, lang, isDemo))
            }
            disabled={downloadingId === 'fullpack'}
            className="btn-lacre mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm disabled:opacity-50"
          >
            {gate ? (
              <Lock className="h-4 w-4" strokeWidth={2.2} />
            ) : (
              <FileDown className="h-4 w-4" strokeWidth={2.2} />
            )}
            <span>{isDemo ? t.fullPackBtnLocked : t.fullPackBtn}</span>
          </button>
        </div>

        <div className="space-y-3 lg:col-span-7">
          {items.map((item, idx) => {
            const isBusy = downloadingId === item.id;
            return (
              <article
                key={item.id}
                className="group relative overflow-hidden rounded-2xl border border-gold-royal/65 bg-gradient-to-br from-crimson-bright via-crimson-deep to-crimson-dark p-4 transition-colors hover:border-gold-champagne/80 lg:p-5"
              >
                <div className="flex items-start gap-3 lg:items-center lg:gap-4">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg border border-gold-royal/70 bg-crimson-dark">
                    <img
                      src={item.img}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-crimson-dark/60 via-transparent to-transparent" />
                    <span className="font-display absolute left-1.5 top-1 rounded bg-[var(--gold-ink)]/85 px-1.5 py-0.5 text-[10px] font-bold text-gold-champagne">
                      0{idx + 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-bold leading-snug text-gold-champagne lg:text-base">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-rose-cream lg:text-sm">
                      {item.desc}
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-gold-bright">{item.detail}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void item.action()}
                  disabled={isBusy}
                  className="mt-3.5 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-gold-champagne/65 bg-crimson-dark/80 px-4 text-sm font-semibold text-gold-champagne transition-colors hover:border-gold-champagne hover:bg-crimson-dark disabled:opacity-50"
                >
                  {gate ? (
                    <Lock className="h-3.5 w-3.5" strokeWidth={2} />
                  ) : (
                    <FileDown className="h-3.5 w-3.5" strokeWidth={2} />
                  )}
                  <span>{isDemo ? t.downloadBtnLocked : t.downloadBtn}</span>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
