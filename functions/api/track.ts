import { jsonResponse, type CfEnv, type PagesFunction } from '../../server/cf.js';

/**
 * Contador propio del embudo (€0, sin cookies, sin datos personales).
 * Cada evento se suma al día en curso (horario de Madrid) dentro del KV PASES,
 * con el prefijo "stats:v1:" para no mezclarlo con las licencias.
 */

const ALLOWED_EVENTS = new Set([
  'page_view',
  'demo_start',
  'voice_play',
  'call_play',
  'paywall_open',
  'checkout_click',
  'license_activated',
]);

interface StatsDay {
  events: Record<string, number>;
  sources: Record<string, Record<string, number>>;
}

function currentDay(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function referrerHost(ref: string): string {
  if (!ref) return 'direct';
  try {
    return new URL(ref).hostname.toLowerCase().replace(/^www\./, '') || 'direct';
  } catch {
    return 'direct';
  }
}

export const onRequestPost: PagesFunction<CfEnv> = async ({ request, env }) => {
  if (!env.PASES) return jsonResponse({ ok: false, reason: 'no_kv' }, 503);

  // Solo se aceptan eventos enviados desde el propio sitio.
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) {
    return jsonResponse({ ok: false, reason: 'forbidden_origin' }, 403);
  }

  const body = (await request.json().catch(() => null)) as {
    event?: unknown;
    ref?: unknown;
    src?: unknown;
  } | null;
  const event = typeof body?.event === 'string' ? body.event : '';
  if (!ALLOWED_EVENTS.has(event)) {
    return jsonResponse({ ok: false, reason: 'invalid_event' }, 400);
  }

  const key = `stats:v1:${currentDay()}`;
  let day: StatsDay;
  try {
    const raw = await env.PASES.get(key);
    day = raw ? (JSON.parse(raw) as StatsDay) : { events: {}, sources: {} };
  } catch {
    day = { events: {}, sources: {} };
  }
  if (!day.events) day.events = {};
  if (!day.sources) day.sources = {};

  day.events[event] = (day.events[event] || 0) + 1;

  // Origen (Instagram, TikTok, Etsy, directo...) solo para las dos claves del embudo.
  // Prioridad: marca del enlace (?ref= / ?utm_source=) > página de origen > directo.
  if (event === 'page_view' || event === 'demo_start') {
    const src = typeof body?.src === 'string' && /^[a-z0-9_-]{1,24}$/.test(body.src) ? body.src : '';
    const host = src || referrerHost(typeof body?.ref === 'string' ? body.ref : '');
    const bucket = (day.sources[event] ||= {});
    bucket[host] = (bucket[host] || 0) + 1;
  }

  await env.PASES.put(key, JSON.stringify(day));
  return jsonResponse({ ok: true });
};
