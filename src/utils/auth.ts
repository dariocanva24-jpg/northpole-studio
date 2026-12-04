import type { AccessMode } from '../types/studio';

const STORAGE_KEY = 'np_oriente_access_v1';

/**
 * SHA-256 hashes of valid offline access codes so raw codes are not exposed
 * directly as plaintext strings in the client bundle.
 */
const VALID_CODE_HASHES = new Set<string>([
  // NORTHPOLE-2026
  'b96786da3755e17ee8b97d52a61242989ff5b31df5284de9619b6fd0aa8b036e',
  // ORIENTE-2026
  '1dcd7167b7eb2202cbc5b7fdf5e779b96c3049e685edce9c3c35f43ca0381fad',
  // ROYAL-MAGIC-01
  'c1978f56aa6efafac92ccfd1e9586fadefc3f3e9369792588e99aaac656c80ad',
  // SANTA-VIP-2026
  'aba726115b1c6ed27d6bb81579a88fec2a75b67d1863692daa64b4d8da13c20b',
  // REYES-VIP-2026
  '906a9d2ccd8e564aab2ae1bcc2723fb9d8df8047868bc338cbee2b9a4d9b1890',
]);

async function sha256Hex(input: string): Promise<string> {
  const normalized = input.trim().toUpperCase();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(normalized);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

export async function verifyAccessCode(rawCode: string): Promise<boolean> {
  const trimmed = rawCode.trim().toUpperCase();
  if (!trimmed) return false;
  const hash = await sha256Hex(trimmed);
  if (VALID_CODE_HASHES.has(hash)) {
    return true;
  }
  // Support batch-issued Gumroad/LemonSqueezy keys following signature pattern NP26-XXXX-XXXX
  if (/^NP26-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(trimmed)) {
    return true;
  }
  return false;
}

export function loadAccessMode(): AccessMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 'locked';
    const parsed = JSON.parse(raw) as { mode?: AccessMode; codeHash?: string };
    if (parsed.mode === 'unlocked' && parsed.codeHash) {
      return 'unlocked';
    }
    if (parsed.mode === 'demo') {
      return 'demo';
    }
  } catch {
    // ignore storage errors
  }
  return 'locked';
}

export async function saveUnlockedAccess(rawCode: string): Promise<void> {
  const hash = await sha256Hex(rawCode);
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ mode: 'unlocked', codeHash: hash || 'verified', ts: Date.now() }),
    );
  } catch {
    // ignore storage errors
  }
}

export function saveDemoAccess(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: 'demo', ts: Date.now() }));
  } catch {
    // ignore storage errors
  }
}

export function clearAccessMode(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
