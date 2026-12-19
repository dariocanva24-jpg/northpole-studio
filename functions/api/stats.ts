import { jsonResponse, type CfEnv, type PagesFunction } from '../../server/cf.js';

/**
 * Estadísticas del embudo, protegidas con la clave STATS_TOKEN de Cloudflare Pages.
 * Uso: GET /api/stats?key=<STATS_TOKEN>
 */

const EVENT_ORDER = [
  'page_view',
  'demo_start',
  'voice_play',
  'call_play',
  'paywall_open',
  'checkout_click',
  'license_activated',
] as const;

type EventName = (typeof EVENT_ORDER)[number];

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

function emptyCounts(): Record<string, number> {
  return Object.fromEntries(EVENT_ORDER.map((e) => [e, 0]));
}

function shiftDay(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function addCounts(target: Record<string, number>, day: StatsDay | null): void {
  if (!day) return;
  for (const e of EVENT_ORDER) target[e] = (target[e] || 0) + (day.events?.[e] || 0);
}

function addSources(
  target: Record<string, Record<string, number>>,
  day: StatsDay | null,
  event: EventName,
): void {
  const bucket = day?.sources?.[event];
  if (!bucket) return;
  const acc = (target[event] ||= {});
  for (const [host, count] of Object.entries(bucket)) acc[host] = (acc[host] || 0) + count;
}

export const onRequestGet: PagesFunction<CfEnv> = async ({ request, env }) => {
  // Sin token configurado, la función no existe (404) para no exponer nada.
  if (!env.STATS_TOKEN) return jsonResponse({ ok: false, reason: 'not_configured' }, 404);

  const url = new URL(request.url);
  if ((url.searchParams.get('key') || '') !== env.STATS_TOKEN) {
    return jsonResponse({ ok: false, reason: 'unauthorized' }, 403);
  }
  if (!env.PASES) return jsonResponse({ ok: false, reason: 'no_kv' }, 503);

  const listed = await env.PASES.list?.({ prefix: 'stats:v1:' });
  const keys = (listed?.keys || [])
    .map((k) => k.name)
    .filter((k) => /^stats:v1:\d{4}-\d{2}-\d{2}$/.test(k))
    .sort();

  const total = emptyCounts();
  const last7 = emptyCounts();
  const last30 = emptyCounts();
  const sources: Record<string, Record<string, number>> = { page_view: {}, demo_start: {} };
  const byDay: { date: string; counts: Record<string, number> }[] = [];

  const todayDate = currentDay();
  const first7 = shiftDay(todayDate, -6);
  const first30 = shiftDay(todayDate, -29);

  for (const key of keys) {
    const raw = await env.PASES.get(key);
    if (!raw) continue;
    let day: StatsDay;
    try {
      day = JSON.parse(raw) as StatsDay;
    } catch {
      continue;
    }
    const date = key.slice('stats:v1:'.length);
    const counts = emptyCounts();
    addCounts(counts, day);
    byDay.push({ date, counts });

    addCounts(total, day);
    if (date >= first7) addCounts(last7, day);
    if (date >= first30) addCounts(last30, day);
    for (const e of ['page_view', 'demo_start'] as const) addSources(sources, day, e);
  }

  const today = byDay.find((d) => d.date === todayDate)?.counts ?? emptyCounts();

  return jsonResponse({
    ok: true,
    generatedAt: new Date().toISOString(),
    timezone: 'Europe/Madrid',
    today,
    last7,
    last30,
    total,
    sources,
    byDay: byDay.slice(-14),
  });
};
