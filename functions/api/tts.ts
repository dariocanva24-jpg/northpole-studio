import {
  type CfEnv,
  jsonResponse,
  kvIncrCounter,
  type PagesFunction,
  sha256Hex,
} from '../../server/cf.js';

export const onRequestPost: PagesFunction<CfEnv> = async ({ request, env }) => {
  const apiKey = env.GOOGLE_TTS_API_KEY?.trim();
  if (!apiKey) {
    return jsonResponse({ ok: false, reason: 'tts_not_configured' }, 503);
  }

  const body = (await request.json().catch(() => null)) as {
    text?: string;
    lang?: string;
  } | null;

  const text = typeof body?.text === 'string' ? body.text.trim().slice(0, 1800) : '';
  if (!text) {
    return jsonResponse({ ok: false, reason: 'missing_text' }, 400);
  }

  const day = new Date().toISOString().slice(0, 10);
  const clientIp =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  const ipHash = (await sha256Hex(clientIp)).slice(0, 16);

  // Enforce both per-IP daily quota and global daily quota in KV (§7)
  const perIpLimit = Number(env.TTS_IP_DAILY_CHAR_LIMIT || '3000');
  const globalLimit = Number(env.TTS_DAILY_CHAR_LIMIT || '50000');

  const ipUsed = await kvIncrCounter(
    env.PASES,
    `tts:ip:${day}:${ipHash}`,
    text.length,
    60 * 60 * 36,
  );
  if (ipUsed > perIpLimit) {
    return jsonResponse({ ok: false, reason: 'ip_quota_exceeded' }, 429);
  }

  const globalUsed = await kvIncrCounter(
    env.PASES,
    `tts:chars:${day}`,
    text.length,
    60 * 60 * 36,
  );
  if (globalUsed > globalLimit) {
    return jsonResponse({ ok: false, reason: 'daily_quota_exceeded' }, 429);
  }

  const isEn = body?.lang === 'en';
  const voiceConfig = isEn
    ? { languageCode: 'en-GB', name: 'en-GB-Neural2-B' }
    : { languageCode: 'es-ES', name: 'es-ES-Neural2-B' };

  try {
    const ttsRes = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text },
          voice: voiceConfig,
          audioConfig: {
            audioEncoding: 'MP3',
            speakingRate: 0.94,
            pitch: -1.5,
          },
        }),
      },
    );

    if (!ttsRes.ok) {
      return jsonResponse({ ok: false, reason: 'tts_upstream_error' }, 502);
    }

    const data = (await ttsRes.json()) as { audioContent?: string };
    if (!data.audioContent) {
      return jsonResponse({ ok: false, reason: 'empty_audio' }, 502);
    }

    return jsonResponse({ ok: true, audioBase64: data.audioContent }, 200);
  } catch {
    return jsonResponse({ ok: false, reason: 'tts_network_error' }, 503);
  }
};

// Un GET a un endpoint solo-POST no debe caer en la página (SPA): responder 405 JSON.
export const onRequestGet: PagesFunction<CfEnv> = async () =>
  jsonResponse({ ok: false, reason: 'method_not_allowed' }, 405, { allow: 'POST' });
