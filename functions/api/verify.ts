import {
  type AccessTier,
  buildSessionCookie,
  type CfEnv,
  getSigningSecret,
  jsonResponse,
  kvGetJson,
  kvSetJson,
  type PagesFunction,
  type PassRecord,
  random128Hex,
  sha256Hex,
  signSessionToken,
} from '../../server/cf.js';

interface GumroadVerifyResponse {
  success?: boolean;
  uses?: number;
  purchase?: {
    sale_id?: string;
    product_id?: string;
    refunded?: boolean;
    chargebacked?: boolean;
    disputed?: boolean;
    dispute_won?: boolean;
  };
}

interface ProductCandidate {
  productId: string;
  tier: AccessTier;
  maxChildren: number;
  maxHomes: number;
}

function getConfiguredProducts(env: CfEnv): ProductCandidate[] {
  const candidates: ProductCandidate[] = [];
  if (env.GUMROAD_PRODUCT_ID_CASA?.trim()) {
    candidates.push({
      productId: env.GUMROAD_PRODUCT_ID_CASA.trim(),
      tier: 'casa',
      maxChildren: 8,
      maxHomes: 2,
    });
  }
  if (env.GUMROAD_PRODUCT_ID_FAMILIAR?.trim()) {
    candidates.push({
      productId: env.GUMROAD_PRODUCT_ID_FAMILIAR.trim(),
      tier: 'familiar',
      maxChildren: 4,
      maxHomes: 1,
    });
  }
  if (env.GUMROAD_PRODUCT_ID_UNO?.trim()) {
    candidates.push({
      productId: env.GUMROAD_PRODUCT_ID_UNO.trim(),
      tier: 'uno',
      maxChildren: 1,
      maxHomes: 1,
    });
  }
  if (
    env.GUMROAD_PRODUCT_ID?.trim() &&
    !candidates.some((c) => c.productId === env.GUMROAD_PRODUCT_ID!.trim())
  ) {
    candidates.push({
      productId: env.GUMROAD_PRODUCT_ID.trim(),
      tier: 'familiar',
      maxChildren: 4,
      maxHomes: 1,
    });
  }
  return candidates;
}

export const onRequestPost: PagesFunction<CfEnv> = async ({ request, env }) => {
  const secret = getSigningSecret(env);
  if (!secret) {
    return jsonResponse({ ok: false, reason: 'not_configured' }, 503);
  }

  const products = getConfiguredProducts(env);
  if (products.length === 0) {
    return jsonResponse({ ok: false, reason: 'not_configured' }, 503);
  }

  const body = (await request.json().catch(() => null)) as {
    key?: string;
    incrementUses?: boolean;
  } | null;

  const rawKey = typeof body?.key === 'string' ? body.key.trim() : '';
  if (!rawKey) {
    return jsonResponse({ ok: false, reason: 'missing' }, 400);
  }

  const incrementUses = body?.incrementUses === true;

  let transientError = false;
  let matchedData: GumroadVerifyResponse | null = null;
  let matchedCandidate: ProductCandidate | null = null;

  for (const candidate of products) {
    try {
      const gumroadRes = await fetch('https://api.gumroad.com/v2/licenses/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          product_id: candidate.productId,
          license_key: rawKey,
          increment_uses_count: incrementUses ? 'true' : 'false',
        }),
      });

      if (gumroadRes.status === 429 || gumroadRes.status >= 500) {
        transientError = true;
        continue;
      }

      const data = (await gumroadRes.json().catch(() => null)) as GumroadVerifyResponse | null;
      if (data?.success) {
        matchedData = data;
        matchedCandidate = candidate;
        break;
      }
    } catch {
      transientError = true;
    }
  }

  if (!matchedData || !matchedCandidate) {
    if (transientError) {
      return jsonResponse({ ok: false, reason: 'retry' }, 503);
    }
    return jsonResponse({ ok: false, reason: 'invalid' }, 200);
  }

  const purchase = matchedData.purchase ?? {};
  const keyHash = await sha256Hex(rawKey.toUpperCase());
  const saleId = purchase.sale_id || `SALE-${keyHash.slice(0, 10)}`;
  const passTidKey = `sale:${saleId}`;
  const existingTid = await kvGetJson<{ tid: string }>(env.PASES, passTidKey);
  const tid = existingTid?.tid || random128Hex();
  const existingPass = await kvGetJson<PassRecord>(env.PASES, `pass:${tid}`);

  if (purchase.refunded || purchase.chargebacked) {
    if (existingPass) {
      await kvSetJson(
        env.PASES,
        `pass:${tid}`,
        { ...existingPass, refunded: true, lastCheckedAt: Date.now() },
        60 * 60 * 24 * 365,
      );
    }
    return jsonResponse(
      { ok: false, reason: 'refunded' },
      200,
      { 'set-cookie': buildSessionCookie(request, '', 0) },
    );
  }

  const disputed = Boolean(purchase.disputed && !purchase.dispute_won);

  const record: PassRecord = {
    tid,
    saleId,
    tier: matchedCandidate.tier,
    maxChildren: matchedCandidate.maxChildren,
    maxHomes: matchedCandidate.maxHomes,
    productId: matchedCandidate.productId,
    licenseKeyHash: keyHash,
    createdAt: existingPass?.createdAt ?? Date.now(),
    lastCheckedAt: Date.now(),
    refunded: false,
    disputed,
    certSlots: existingPass?.certSlots ?? {},
  };

  await kvSetJson(env.PASES, passTidKey, { tid }, 60 * 60 * 24 * 365);
  await kvSetJson(env.PASES, `pass:${tid}`, record, 60 * 60 * 24 * 365);

  const ttlSeconds = 60 * 60 * 24 * 120;
  const sessionToken = await signSessionToken(
    {
      tid,
      saleId,
      tier: matchedCandidate.tier,
      maxChildren: matchedCandidate.maxChildren,
      maxHomes: matchedCandidate.maxHomes,
      iat: Date.now(),
      exp: Date.now() + ttlSeconds * 1000,
    },
    secret,
  );

  return jsonResponse(
    {
      ok: true,
      tier: matchedCandidate.tier,
      maxChildren: matchedCandidate.maxChildren,
      maxHomes: matchedCandidate.maxHomes,
      saleId,
      disputed,
      sessionToken,
    },
    200,
    {
      'set-cookie': buildSessionCookie(request, sessionToken, ttlSeconds),
    },
  );
};

export const onRequest: PagesFunction<CfEnv> = async ({ request, env, params }) => {
  if (request.method === 'POST') {
    return onRequestPost({ request, env, params });
  }
  return jsonResponse({ ok: false, reason: 'method_not_allowed' }, 405);
};
