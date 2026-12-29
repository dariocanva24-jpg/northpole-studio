export type AccessTier = 'uno' | 'familiar' | 'casa';

export interface KVNamespaceLike {
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string, options?: { expirationTtl?: number }) => Promise<void>;
  delete: (key: string) => Promise<void>;
  list?: (options?: {
    prefix?: string;
    limit?: number;
  }) => Promise<{ keys: { name: string }[]; list_complete: boolean; cursor?: string }>;
}

export interface CfEnv {
  PASES?: KVNamespaceLike;
  GUMROAD_PRODUCT_ID_UNO?: string;
  GUMROAD_PRODUCT_ID_FAMILIAR?: string;
  GUMROAD_PRODUCT_ID_CASA?: string;
  GUMROAD_PRODUCT_ID?: string;
  SESSION_SECRET?: string;
  STATS_TOKEN?: string;
  GOOGLE_TTS_API_KEY?: string;
  ELEVENLABS_API_KEY?: string;
  TTS_DAILY_CHAR_LIMIT?: string;
  TTS_IP_DAILY_CHAR_LIMIT?: string;
}

export interface PagesContext<Env = CfEnv> {
  request: Request;
  env: Env;
  params: Record<string, string | string[]>;
}

export type PagesFunction<Env = CfEnv> = (context: PagesContext<Env>) => Promise<Response>;

export interface PassRecord {
  tid: string;
  saleId: string;
  tier: AccessTier;
  maxChildren: number;
  maxHomes: number;
  productId: string;
  licenseKeyHash: string;
  createdAt: number;
  lastCheckedAt: number;
  refunded: boolean;
  disputed: boolean;
  certSlots?: Record<string, string>;
}

export interface CertRecord {
  id: string;
  firstName: string;
  lang: 'es' | 'en';
  entity: 'santa' | 'reyes';
  year: number;
  passTid: string;
  slotKey: string;
  createdAt: number;
}

export interface SessionPayload {
  tid: string;
  saleId: string;
  tier: AccessTier;
  maxChildren: number;
  maxHomes: number;
  iat: number;
  exp: number;
}

export const SESSION_COOKIE_NAME = 'dm_session';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function getHmacKey(secret: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage],
  );
}

export function getSigningSecret(env: CfEnv): string {
  return env.SESSION_SECRET?.trim() || '';
}

export async function signSessionToken(
  payload: SessionPayload,
  secret: string,
): Promise<string> {
  const data = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getHmacKey(secret, 'sign');
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return `${data}.${toBase64Url(new Uint8Array(sigBuf))}`;
}

export async function verifySessionToken(
  token: string,
  secret: string,
): Promise<SessionPayload | null> {
  if (!token || !secret || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;

  try {
    const key = await getHmacKey(secret, 'verify');
    const sigBytes = fromBase64Url(sig);
    const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
    new Uint8Array(sigBuffer).set(sigBytes);
    const valid = await crypto.subtle.verify('HMAC', key, sigBuffer, encoder.encode(data));
    if (!valid) return null;

    const parsed = JSON.parse(decoder.decode(fromBase64Url(data))) as SessionPayload;
    if (!parsed.tid || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function random128Hex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function kvGetJson<T>(kv: KVNamespaceLike | undefined, key: string): Promise<T | null> {
  if (!kv) return null;
  const raw = await kv.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function kvSetJson(
  kv: KVNamespaceLike | undefined,
  key: string,
  value: unknown,
  ttlSeconds?: number,
): Promise<void> {
  if (!kv) return;
  const serialized = JSON.stringify(value);
  if (ttlSeconds && ttlSeconds > 0) {
    await kv.put(key, serialized, { expirationTtl: Math.floor(ttlSeconds) });
  } else {
    await kv.put(key, serialized);
  }
}

export async function kvDelete(kv: KVNamespaceLike | undefined, key: string): Promise<void> {
  if (!kv) return;
  await kv.delete(key);
}

export async function kvIncrCounter(
  kv: KVNamespaceLike | undefined,
  key: string,
  delta: number,
  ttlSeconds: number,
): Promise<number> {
  if (!kv) return delta;
  const current = Number((await kv.get(key)) || '0');
  const next = (Number.isFinite(current) ? current : 0) + delta;
  await kv.put(key, String(next), { expirationTtl: Math.floor(ttlSeconds) });
  return next;
}

export function extractCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  const pairs = header.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function buildSessionCookie(request: Request, token: string, maxAgeSeconds: number): string {
  let isHttps = false;
  try {
    isHttps = new URL(request.url).protocol === 'https:';
  } catch {
    isHttps = true;
  }
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${isHttps ? '; Secure' : ''}`;
}

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow, noarchive',
      ...extraHeaders,
    },
  });
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
