import {
  buildSessionCookie,
  type CfEnv,
  extractCookie,
  getSigningSecret,
  jsonResponse,
  kvGetJson,
  type PagesFunction,
  type PassRecord,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '../../server/cf.js';

async function handleSessionCheck(request: Request, env: CfEnv): Promise<Response> {
  const secret = getSigningSecret(env);
  if (!secret) {
    return jsonResponse({ ok: false, reason: 'not_configured' }, 503);
  }

  let token = extractCookie(request, SESSION_COOKIE_NAME) || '';
  if (!token && request.method === 'POST') {
    const body = (await request.json().catch(() => null)) as { sessionToken?: string } | null;
    if (typeof body?.sessionToken === 'string') {
      token = body.sessionToken.trim();
    }
  }

  const payload = await verifySessionToken(token, secret);
  if (!payload) {
    return jsonResponse({ ok: false, reason: 'invalid' }, 200);
  }

  const record = await kvGetJson<PassRecord>(env.PASES, `pass:${payload.tid}`);
  if (record?.refunded) {
    return jsonResponse(
      { ok: false, reason: 'refunded' },
      200,
      { 'set-cookie': buildSessionCookie(request, '', 0) },
    );
  }

  return jsonResponse({
    ok: true,
    tier: record?.tier ?? payload.tier,
    maxChildren: record?.maxChildren ?? payload.maxChildren,
    maxHomes: record?.maxHomes ?? payload.maxHomes,
    saleId: record?.saleId ?? payload.saleId,
    disputed: record?.disputed ?? false,
  });
}

export const onRequestGet: PagesFunction<CfEnv> = async ({ request, env }) =>
  handleSessionCheck(request, env);

export const onRequestPost: PagesFunction<CfEnv> = async ({ request, env }) =>
  handleSessionCheck(request, env);
