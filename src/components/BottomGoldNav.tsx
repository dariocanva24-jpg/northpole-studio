import { Award, BookOpen, Compass, Home, ShieldCheck } from 'lucide-react';
import type { Lang, ModuleId } from '../types/studio';

export type NavSectionId = 'home' | ModuleId;

function getNavItems(lang: Lang): { id: NavSectionId; label: string; icon: typeof Home }[] {
  return [
    { id: 'home', label: lang === 'es' ? 'Inicio' : 'Home', icon: Home },
    { id: 'certificate', label: lang === 'es' ? 'Certificado' : 'Certificate', icon: Award },
    { id: 'radar', label: 'Radar', icon: Compass },
    { id: 'proof', label: lang === 'es' ? 'Pruebas' : 'Proof', icon: ShieldCheck },
    { id: 'vault', label: lang === 'es' ? 'Bóveda' : 'Vault', icon: BookOpen },
  ];
}

interface BottomGoldNavProps {
  active: NavSectionId;
  lang: Lang;
  onSelect: (section: NavSectionId) => void;
}

export function BottomGoldNav({ active, lang, onSelect }: BottomGoldNavProps) {
  const items = getNavItems(lang);

  return (
    <nav
      aria-label={lang === 'es' ? 'Navegación móvil' : 'Mobile navigation'}
      className="bottom-nav-gold sticky bottom-0 z-40 mt-auto w-full px-2 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 sm:rounded-b-[32px] lg:hidden"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                isActive
                  ? 'bg-[var(--gold-ink)]/15 text-[var(--gold-ink)]'
                  : 'text-[var(--gold-ink)]/80 hover:bg-[var(--gold-ink)]/10 hover:text-[var(--gold-ink)]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
              <span className={`text-[10px] leading-tight ${isActive ? 'font-bold' : 'font-semibold'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function TopEditorialNav({ active, lang, onSelect }: BottomGoldNavProps) {
  const items = getNavItems(lang);

  return (
    <nav
      aria-label={lang === 'es' ? 'Navegación principal' : 'Primary navigation'}
      className="hidden items-center gap-1 rounded-full border border-gold-royal/25 bg-night-panel p-1 lg:flex"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors ${
              isActive
                ? 'bg-gradient-to-r from-gold-champagne to-gold-royal text-[var(--gold-ink)]'
                : 'text-ivory-muted hover:bg-night-elevated hover:text-ivory'
            }`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={isActive ? 2.25 : 1.75} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
