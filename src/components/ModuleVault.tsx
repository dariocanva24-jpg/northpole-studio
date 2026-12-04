import { useState } from 'react';
import { BookOpenCheck, FileDown, Lock } from 'lucide-react';
import vaultFootprintsImg from '../assets/vault-footprints.jpg';
import vaultGuideImg from '../assets/vault-guide.jpg';
import vaultTagsImg from '../assets/vault-tags.jpg';
import type { AccessMode, ChildProfile, Lang } from '../types/studio';
import { TRANSLATIONS } from '../i18n/translations';
import {
  downloadFootprintsPdf,
  downloadFullLuxuryPackPdf,
  downloadGamesGuidePdf,
  downloadGiftTagsPdf,
} from '../utils/printablesPdf';

interface ModuleVaultProps {
  lang: Lang;
  accessMode: AccessMode;
  profiles: ChildProfile[];
  onRequestUnlock: () => void;
}

export function ModuleVault({ lang, accessMode, profiles, onRequestUnlock }: ModuleVaultProps) {
  const t = TRANSLATIONS[lang].vault;
  const isDemo = accessMode !== 'unlocked';
  const [busyId, setBusyId] = useState<string | null>(null);

  const runDownload = async (id: string, fn: () => Promise<void>) => {
    if (isDemo) {
      onRequestUnlock();
      return;
    }
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  const items = [
    {
      id: 'footprints',
      img: vaultFootprintsImg,
      title: t.items.footprintsTitle,
      desc: t.items.footprintsDesc,
      detail: t.items.footprintsDetail,
      action: () => runDownload('footprints', () => downloadFootprintsPdf(lang, false)),
    },
    {
      id: 'tags',
      img: vaultTagsImg,
      title: t.items.tagsTitle,
      desc: t.items.tagsDesc,
      detail: t.items.tagsDetail,
      action: () => runDownload('tags', () => downloadGiftTagsPdf(lang, false)),
    },
    {
      id: 'guide',
      img: vaultGuideImg,
      title: t.items.guideTitle,
      desc: t.items.guideDesc,
      detail: t.items.guideDetail,
      action: () => runDownload('guide', () => downloadGamesGuidePdf(lang, false)),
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

      {isDemo && (
        <div className="rounded-xl border border-gold-royal/35 bg-gold-royal/10 px-3.5 py-2.5 text-xs font-medium text-gold-champagne">
          {t.lockedLabel}
        </div>
      )}

      {/* Two-Column Desktop Vault: Full Pack Hero (Left 5/12) + 3 Individual Sheets (Right 7/12) */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="card-velvet rounded-2xl border-2 border-gold-royal/80 p-4 lg:col-span-5 lg:p-6">
          <div className="flex items-start gap-3">
            <BookOpenCheck className="mt-0.5 h-6 w-6 shrink-0 text-gold-champagne" strokeWidth={1.85} />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-sm font-bold text-gold-champagne lg:text-base">
                {t.fullPackTitle}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-ivory-warm lg:text-sm">
                {t.fullPackDesc}
              </p>
              <p className="mt-2 text-xs font-semibold text-gold-bright">
                {profiles.length}{' '}
                {profiles.length === 1
                  ? lang === 'es'
                    ? 'certificado'
                    : 'certificate'
                  : lang === 'es'
                    ? 'certificados'
                    : 'certificates'}{' '}
                + 4 {lang === 'es' ? 'páginas Royal Magic' : 'Royal Magic pages'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void runDownload('fullpack', () => downloadFullLuxuryPackPdf(profiles, lang, false))
            }
            disabled={busyId === 'fullpack'}
            className="btn-royal mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm disabled:opacity-50"
          >
            {isDemo ? (
              <Lock className="h-4 w-4" strokeWidth={2.2} />
            ) : (
              <FileDown className="h-4 w-4" strokeWidth={2.2} />
            )}
            <span>{t.fullPackBtn}</span>
          </button>
        </div>

        {/* 3 Luxury Crimson & Gold Individual Sheets */}
        <div className="space-y-4 lg:col-span-7">
          {items.map((item, idx) => {
            const isBusy = busyId === item.id;
            return (
              <article
                key={item.id}
                className="group relative overflow-hidden rounded-2xl border border-gold-royal/65 bg-gradient-to-br from-crimson-bright via-crimson-deep to-crimson-dark p-4 transition-colors hover:border-gold-champagne/80 lg:p-5"
              >
                <div className="flex items-start gap-3 lg:items-center lg:gap-4">
                  {/* Illuminated Cover Miniature (imagery stays still) */}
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

                  {/* Title & Details */}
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
                  {isDemo ? (
                    <Lock className="h-3.5 w-3.5" strokeWidth={2} />
                  ) : (
                    <FileDown className="h-3.5 w-3.5" strokeWidth={2} />
                  )}
                  <span>{t.downloadBtn}</span>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
