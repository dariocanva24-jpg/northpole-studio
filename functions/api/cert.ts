import {
  type CertRecord,
  type CfEnv,
  extractCookie,
  getSigningSecret,
  jsonResponse,
  kvDelete,
  kvGetJson,
  kvSetJson,
  type PagesFunction,
  type PassRecord,
  random128Hex,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '../../server/cf.js';

function sanitizeFirstName(raw: string): string {
  const firstWord = raw.trim().split(/\s+/)[0] || '';
  return firstWord.slice(0, 32);
}

async function resolveSessionToken(
  request: Request,
  bodyToken?: string,
): Promise<string> {
  if (typeof bodyToken === 'string' && bodyToken.trim()) {
    return bodyToken.trim();
  }
  return extractCookie(request, SESSION_COOKIE_NAME) || '';
}

export const onRequestPost: PagesFunction<CfEnv> = async ({ request, env }) => {
  const secret = getSigningSecret(env);
  if (!secret) {
    return jsonResponse({ ok: false, reason: 'not_configured' }, 503);
  }

  const body = (await request.json().catch(() => null)) as {
    sessionToken?: string;
    firstName?: string;
    lang?: string;
    entity?: string;
    childSlot?: string;
    childIndex?: number;
  } | null;

  const token = await resolveSessionToken(request, body?.sessionToken);
  const payload = await verifySessionToken(token, secret);
  if (!payload) {
    return jsonResponse({ ok: false, reason: 'unauthorized' }, 401);
  }

  const passRec = await kvGetJson<PassRecord>(env.PASES, `pass:${payload.tid}`);
  if (passRec?.refunded) {
    return jsonResponse({ ok: false, reason: 'refunded' }, 403);
  }

  const maxChildren = passRec?.maxChildren ?? payload.maxChildren ?? 1;
  if (typeof body?.childIndex === 'number' && body.childIndex >= maxChildren) {
    return jsonResponse(
      { ok: false, reason: 'max_children_exceeded', maxChildren },
      403,
    );
  }

  const slotKey =
    typeof body?.childSlot === 'string' && body.childSlot.trim()
      ? body.childSlot.trim().slice(0, 32)
      : `idx-${typeof body?.childIndex === 'number' ? body.childIndex : 0}`;

  const existingSlots = { ...(passRec?.certSlots ?? {}) };
  if (!existingSlots[slotKey] && Object.keys(existingSlots).length >= maxChildren) {
    return jsonResponse(
      { ok: false, reason: 'max_children_exceeded', maxChildren },
      403,
    );
  }

  const firstName = sanitizeFirstName(typeof body?.firstName === 'string' ? body.firstName : '');
  if (!firstName) {
    return jsonResponse({ ok: false, reason: 'missing_name' }, 400);
  }

  const id = random128Hex();
  const record: CertRecord = {
    id,
    firstName,
    lang: body?.lang === 'en' ? 'en' : 'es',
    entity: body?.entity === 'reyes' ? 'reyes' : 'santa',
    year: 2026,
    passTid: payload.tid,
    slotKey,
    createdAt: Date.now(),
  };

  await kvSetJson(env.PASES, `cert:${id}`, record, 60 * 60 * 24 * 365);

  if (passRec) {
    existingSlots[slotKey] = id;
    await kvSetJson(
      env.PASES,
      `pass:${payload.tid}`,
      { ...passRec, certSlots: existingSlots, lastCheckedAt: Date.now() },
      60 * 60 * 24 * 365,
    );
  }

  return jsonResponse({
    ok: true,
    id,
    verifyPath: `/v/${id}`,
    maxChildren,
  });
};

export async function deleteCertById(
  request: Request,
  env: CfEnv,
  rawId: string,
  bodyToken?: string,
): Promise<Response> {
  const secret = getSigningSecret(env);
  if (!secret) {
    return jsonResponse({ ok: false, reason: 'not_configured' }, 503);
  }

  const token = await resolveSessionToken(request, bodyToken);
  const payload = await verifySessionToken(token, secret);
  const id = rawId.trim();

  if (!payload || !/^[a-f0-9]{16,64}$/i.test(id)) {
    return jsonResponse({ ok: false, reason: 'invalid_request' }, 400);
  }

  const existing = await kvGetJson<CertRecord>(env.PASES, `cert:${id}`);
  if (existing && existing.passTid !== payload.tid) {
    return jsonResponse({ ok: false, reason: 'forbidden' }, 403);
  }

  await kvDelete(env.PASES, `cert:${id}`);

  if (existing) {
    const passRec = await kvGetJson<PassRecord>(env.PASES, `pass:${payload.tid}`);
    if (passRec?.certSlots) {
      const nextSlots = { ...passRec.certSlots };
      if (nextSlots[existing.slotKey] === id) {
        delete nextSlots[existing.slotKey];
        await kvSetJson(
          env.PASES,
          `pass:${payload.tid}`,
          { ...passRec, certSlots: nextSlots },
          60 * 60 * 24 * 365,
        );
      }
    }
  }

  return jsonResponse({ ok: true, deleted: true });
}

export const onRequestDelete: PagesFunction<CfEnv> = async ({ request, env }) => {
  const url = new URL(request.url);
  const body = (await request.json().catch(() => null)) as {
    sessionToken?: string;
    id?: string;
  } | null;
  const id =
    typeof body?.id === 'string' ? body.id : url.searchParams.get('id') || '';
  return deleteCertById(request, env, id, body?.sessionToken);
};

// Un GET a un endpoint solo-POST no debe caer en la página (SPA): responder 405 JSON.
export const onRequestGet: PagesFunction<CfEnv> = async () =>
  jsonResponse({ ok: false, reason: 'method_not_allowed' }, 405, { allow: 'POST' });
