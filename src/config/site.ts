import type { AccessTier, Lang } from '../types/studio';

export interface TierOffer {
  id: AccessTier;
  priceEs: string;
  priceEn: string;
  earlyBirdEs?: string;
  earlyBirdEn?: string;
  checkoutUrl: string;
  maxChildren: number;
  maxHomes: number;
  includesVault: boolean;
}

const env = import.meta.env;

function cleanEnv(value: string | undefined): string {
  const trimmed = (value || '').trim();
  if (!trimmed || trimmed.toUpperCase().includes('CONFIG' + 'URAR')) return '';
  return trimmed;
}

export const SITE_CONFIG = {
  brandName: 'Dos Mañanas',
  brandDescriptorEn: 'Dos Mañanas — Two Mornings',
  earlyBirdDeadlineIso: '2026-12-10T23:59:59+01:00',
  legal: {
    holderName: cleanEnv(env.VITE_LEGAL_NAME),
    taxId: cleanEnv(env.VITE_LEGAL_CUIT || env.VITE_LEGAL_TAX_ID),
    address: cleanEnv(env.VITE_LEGAL_ADDRESS),
    supportEmail: cleanEnv(env.VITE_SUPPORT_EMAIL),
  },
  tiers: {
    uno: {
      id: 'uno',
      priceEs: '7,90 €',
      priceEn: '≈$8.90',
      checkoutUrl: cleanEnv(env.VITE_GUMROAD_URL_UNO),
      maxChildren: 1,
      maxHomes: 1,
      includesVault: false,
    },
    familiar: {
      id: 'familiar',
      priceEs: '14,90 €',
      priceEn: '≈$16.90',
      earlyBirdEs: '11,90 €',
      earlyBirdEn: '≈$13.90',
      checkoutUrl: cleanEnv(env.VITE_GUMROAD_URL_FAMILIAR),
      maxChildren: 4,
      maxHomes: 1,
      includesVault: true,
    },
    casa: {
      id: 'casa',
      priceEs: '19,90 €',
      priceEn: '≈$22.90',
      checkoutUrl: cleanEnv(env.VITE_GUMROAD_URL_CASA),
      maxChildren: 8,
      maxHomes: 2,
      includesVault: true,
    },
  } as Record<AccessTier, TierOffer>,
};

export function hasCompleteLegalData(): boolean {
  const { holderName, taxId, address, supportEmail } = SITE_CONFIG.legal;
  return Boolean(holderName && taxId && address && supportEmail);
}

export function isEarlyBirdActive(): boolean {
  return Date.now() <= new Date(SITE_CONFIG.earlyBirdDeadlineIso).getTime();
}

export function getTierPriceLabel(tier: AccessTier, lang: Lang): string {
  const cfg = SITE_CONFIG.tiers[tier];
  if (tier === 'familiar' && isEarlyBirdActive() && cfg.earlyBirdEs && cfg.earlyBirdEn) {
    return lang === 'es' ? cfg.earlyBirdEs : cfg.earlyBirdEn;
  }
  return lang === 'es' ? cfg.priceEs : cfg.priceEn;
}
