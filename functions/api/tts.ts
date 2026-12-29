import {
  type CfEnv, extractCookie, getSigningSecret, jsonResponse, kvGetJson,
  kvIncrCounter, type PagesFunction, type PassRecord, SESSION_COOKIE_NAME,
  sha256Hex, verifySessionToken,
} from '../../server/cf.js';

// IDs públicos elegidos por el propietario. La clave permanece exclusivamente en el servidor.
const VOICES = { santa: 'orF2qy9215xjwqqxqsWW', reyes: 'H9PuY3AusdlQdsZahmpv' } as const;

export const onRequestPost: PagesFunction<CfEnv> = async ({ request, env }) => {
  const apiKey = env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey || !env.PASES || !getSigningSecret(env)) {
    return jsonResponse({ ok: false, reason: 'tts_not_configured' }, 503);
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return jsonResponse({ ok: false, reason: 'invalid_origin' }, 403);
  }
  const session = await verifySessionToken(extractCookie(request, SESSION_COOKIE_NAME) || '', getSigningSecret(env));
  if (!session) return jsonResponse({ ok: false, reason: 'unauthorized' }, 401);
  const pass = await kvGetJson<PassRecord>(env.PASES, `pass:${session.tid}`);
  if (!pass || pass.refunded || pass.disputed) return jsonResponse({ ok: false, reason: 'unauthorized' }, 403);

  const body = (await request.json().catch(() => null)) as { text?: unknown; lang?: unknown; entity?: unknown } | null;
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text || text.length > 1800 || body?.lang !== 'es' || (body?.entity !== 'santa' && body?.entity !== 'reyes')) {
    return jsonResponse({ ok: false, reason: 'invalid_request' }, 400);
  }
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const ipHash = (await sha256Hex(ip)).slice(0, 16);
  // KV no es transaccional: estos límites reducen el riesgo, pero no son un techo absoluto.
  const ipUsed = await kvIncrCounter(env.PASES, `tts:ip:${day}:${ipHash}`, text.length, 129600);
  if (ipUsed > Number(env.TTS_IP_DAILY_CHAR_LIMIT || '3000')) return jsonResponse({ ok: false, reason: 'ip_quota_exceeded' }, 429);
  const used = await kvIncrCounter(env.PASES, `tts:chars:${day}`, text.length, 129600);
  if (used > Number(env.TTS_DAILY_CHAR_LIMIT || '50000')) return jsonResponse({ ok: false, reason: 'daily_quota_exceeded' }, 429);

  try {
    const upstream = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[body.entity]}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'audio/mpeg', 'xi-api-key': apiKey },
      // Multilingual v2 no admite language_code; detecta el idioma a partir del texto.
      body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: {
        stability: 0.5, similarity_boost: 0.82, style: 0.15, use_speaker_boost: true,
      } }),
    });
    if (!upstream.ok) return jsonResponse({ ok: false, reason: 'tts_upstream_error' }, 502);
    const bytes = new Uint8Array(await upstream.arrayBuffer());
    if (!bytes.length || bytes.length > 8_000_000) return jsonResponse({ ok: false, reason: 'invalid_audio' }, 502);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return jsonResponse({ ok: true, audioBase64: btoa(binary) });
  } catch {
    return jsonResponse({ ok: false, reason: 'tts_network_error' }, 503);
  }
};

export const onRequestGet: PagesFunction<CfEnv> = async () =>
  jsonResponse({ ok: false, reason: 'method_not_allowed' }, 405, { allow: 'POST' });
