import type { AccessMode, AccessTier, VerifyReason } from '../types/studio';

const STORAGE_KEY = 'dos_mananas_access_v2';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface StoredAccessState {
  mode: AccessMode;
  tier?: AccessTier;
  maxChildren?: number;
  maxHomes?: number;
  saleId?: string;
  sessionToken?: string;
  disputed?: boolean;
  lastVerifiedAt?: number;
  ts: number;
}

export interface LicenseVerifyResult {
  ok: boolean;
  reason: VerifyReason;
  tier?: AccessTier;
  maxChildren?: number;
  maxHomes?: number;
  saleId?: string;
  disputed?: boolean;
  sessionToken?: string;
}

function defaultMaxChildrenForTier(tier: AccessTier): number {
  if (tier === 'uno') return 1;
  if (tier === 'casa') return 8;
  return 4;
}

function defaultMaxHomesForTier(tier: AccessTier): number {
  return tier === 'casa' ? 2 : 1;
}

export async function verifyAccessCode(
  rawCode: string,
  incrementUses = false,
): Promise<LicenseVerifyResult> {
  const key = rawCode.trim();
  if (!key) return { ok: false, reason: 'missing' };

  try {
    const res = await fetch('/api/verify', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, incrementUses }),
    });

    if (res.status === 503 || res.status === 429 || res.status >= 500) {
      const data = (await res.json().catch(() => null)) as { reason?: VerifyReason } | null;
      if (data?.reason === 'not_configured') {
        return { ok: false, reason: 'not_configured' };
      }
      return { ok: false, reason: 'retry' };
    }

    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      reason?: VerifyReason;
      tier?: AccessTier;
      maxChildren?: number;
      maxHomes?: number;
      saleId?: string;
      disputed?: boolean;
      sessionToken?: string;
    } | null;

    if (!data?.ok || !data.sessionToken) {
      return { ok: false, reason: data?.reason || 'invalid' };
    }

    const tier: AccessTier = data.tier || 'familiar';
    return {
      ok: true,
      reason: 'ok',
      tier,
      maxChildren: data.maxChildren ?? defaultMaxChildrenForTier(tier),
      maxHomes: data.maxHomes ?? defaultMaxHomesForTier(tier),
      saleId: data.saleId,
      disputed: Boolean(data.disputed),
      sessionToken: data.sessionToken,
    };
  } catch {
    return { ok: false, reason: 'retry' };
  }
}

export async function revalidateStoredSession(): Promise<{
  mode: AccessMode;
  tier: AccessTier;
  maxChildren: number;
  maxHomes: number;
  reason: VerifyReason;
}> {
  const state = loadAccessState();

  try {
    // Always consult the server session endpoint (supports HttpOnly dm_session cookie
    // even if localStorage was cleared completely).
    const res = await fetch('/api/session', {
      method: state.sessionToken ? 'POST' : 'GET',
      credentials: 'include',
      headers: state.sessionToken ? { 'Content-Type': 'application/json' } : undefined,
      body: state.sessionToken ? JSON.stringify({ sessionToken: state.sessionToken }) : undefined,
    });

    if (res.status >= 500 || res.status === 429) {
      const age = Date.now() - (state.lastVerifiedAt || state.ts || 0);
      if (state.mode === 'unlocked' && state.sessionToken && age <= SEVEN_DAYS_MS) {
        const tier = state.tier || 'familiar';
        return {
          mode: 'unlocked',
          tier,
          maxChildren: state.maxChildren ?? defaultMaxChildrenForTier(tier),
          maxHomes: state.maxHomes ?? defaultMaxHomesForTier(tier),
          reason: 'retry',
        };
      }
      return {
        mode: state.mode === 'demo' ? 'demo' : 'locked',
        tier: 'familiar',
        maxChildren: 4,
        maxHomes: 1,
        reason: 'retry',
      };
    }

    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      reason?: VerifyReason;
      tier?: AccessTier;
      maxChildren?: number;
      maxHomes?: number;
      saleId?: string;
      disputed?: boolean;
    } | null;

    if (data?.ok) {
      const tier: AccessTier = data.tier || state.tier || 'familiar';
      const maxChildren = data.maxChildren ?? defaultMaxChildrenForTier(tier);
      const maxHomes = data.maxHomes ?? defaultMaxHomesForTier(tier);
      persistAccessState({
        ...state,
        mode: 'unlocked',
        tier,
        maxChildren,
        maxHomes,
        saleId: data.saleId || state.saleId,
        disputed: Boolean(data.disputed),
        lastVerifiedAt: Date.now(),
        ts: state.ts || Date.now(),
      });
      return { mode: 'unlocked', tier, maxChildren, maxHomes, reason: 'ok' };
    }

    if (data?.reason === 'refunded' || data?.reason === 'invalid') {
      if (state.mode === 'unlocked') {
        clearLocalAccessState();
      }
      return {
        mode: state.mode === 'demo' ? 'demo' : 'locked',
        tier: 'familiar',
        maxChildren: 4,
        maxHomes: 1,
        reason: data.reason,
      };
    }
  } catch {
    const age = Date.now() - (state.lastVerifiedAt || state.ts || 0);
    if (state.mode === 'unlocked' && state.sessionToken && age <= SEVEN_DAYS_MS) {
      const tier = state.tier || 'familiar';
      return {
        mode: 'unlocked',
        tier,
        maxChildren: state.maxChildren ?? defaultMaxChildrenForTier(tier),
        maxHomes: state.maxHomes ?? defaultMaxHomesForTier(tier),
        reason: 'retry',
      };
    }
  }

  return {
    mode: state.mode === 'demo' ? 'demo' : 'locked',
    tier: 'familiar',
    maxChildren: 4,
    maxHomes: 1,
    reason: 'ok',
  };
}

function persistAccessState(state: StoredAccessState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function clearLocalAccessState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadAccessState(): StoredAccessState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { mode: 'locked', ts: 0 };
    const parsed = JSON.parse(raw) as StoredAccessState;
    if (parsed.mode === 'unlocked' && parsed.sessionToken) {
      return parsed;
    }
    if (parsed.mode === 'demo') {
      return { mode: 'demo', ts: parsed.ts || Date.now() };
    }
  } catch {
    // ignore storage errors
  }
  return { mode: 'locked', ts: 0 };
}

export function loadAccessMode(): AccessMode {
  return loadAccessState().mode;
}

export function loadAccessTier(): AccessTier {
  const tier = loadAccessState().tier;
  if (tier === 'uno' || tier === 'familiar' || tier === 'casa') return tier;
  return 'familiar';
}

export function loadMaxChildren(): number {
  const state = loadAccessState();
  if (typeof state.maxChildren === 'number' && state.maxChildren > 0) {
    return state.maxChildren;
  }
  return defaultMaxChildrenForTier(loadAccessTier());
}

export function loadSessionToken(): string | null {
  return loadAccessState().sessionToken || null;
}

export function saveUnlockedAccess(result: LicenseVerifyResult): void {
  if (!result.ok || !result.sessionToken) return;
  const tier: AccessTier = result.tier || 'familiar';
  persistAccessState({
    mode: 'unlocked',
    tier,
    maxChildren: result.maxChildren ?? defaultMaxChildrenForTier(tier),
    maxHomes: result.maxHomes ?? defaultMaxHomesForTier(tier),
    saleId: result.saleId,
    sessionToken: result.sessionToken,
    disputed: result.disputed,
    lastVerifiedAt: Date.now(),
    ts: Date.now(),
  });
}

export function saveDemoAccess(): void {
  persistAccessState({ mode: 'demo', ts: Date.now() });
}

export function clearAccessMode(): void {
  clearLocalAccessState();
  if (typeof fetch === 'function') {
    void fetch('/api/logout', { method: 'POST', credentials: 'include' }).catch(() => undefined);
  }
}
