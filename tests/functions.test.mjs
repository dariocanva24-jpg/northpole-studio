import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const tmpDir = '/tmp/dos-mananas-fn-test';
fs.rmSync(tmpDir, { recursive: true, force: true });

execFileSync(
  'npx',
  [
    'tsc',
    '--ignoreConfig',
    '--outDir',
    tmpDir,
    '--module',
    'nodenext',
    '--moduleResolution',
    'nodenext',
    '--target',
    'es2022',
    '--skipLibCheck',
    'server/cf.ts',
    'functions/api/verify.ts',
    'functions/api/session.ts',
    'functions/api/logout.ts',
    'functions/api/cert.ts',
    'functions/api/cert/[id].ts',
    'functions/api/tts.ts',
    'functions/api/track.ts',
    'functions/api/stats.ts',
    'functions/v/[id].ts',
  ],
  { stdio: 'inherit' },
);

// Patch relative extensionless imports in compiled JS for direct Node ESM execution
function fixJsImports(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      fixJsImports(full);
    } else if (entry.name.endsWith('.js')) {
      const code = fs.readFileSync(full, 'utf8').replace(
        /(from\s+['"])(\.[^'"]+?)(['"])/g,
        (_, p1, p2, p3) => (p2.endsWith('.js') ? `${p1}${p2}${p3}` : `${p1}${p2}.js${p3}`),
      );
      fs.writeFileSync(full, code);
    }
  }
}
fixJsImports(tmpDir);

const loadMod = (rel) => import(pathToFileURL(path.join(tmpDir, rel)).href);

const verifyMod = await loadMod('functions/api/verify.js');
const sessionMod = await loadMod('functions/api/session.js');
const logoutMod = await loadMod('functions/api/logout.js');
const certMod = await loadMod('functions/api/cert.js');
const certIdMod = await loadMod('functions/api/cert/[id].js');
const ttsMod = await loadMod('functions/api/tts.js');
const verifyQrMod = await loadMod('functions/v/[id].js');
const trackMod = await loadMod('functions/api/track.js');
const statsMod = await loadMod('functions/api/stats.js');

function createMockKv() {
  const map = new Map();
  return {
    async get(k) {
      return map.get(k) ?? null;
    },
    async put(k, v) {
      map.set(k, v);
    },
    async delete(k) {
      map.delete(k);
    },
    async list(opts) {
      const prefix = opts?.prefix || '';
      return {
        keys: [...map.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })),
        list_complete: true,
      };
    },
  };
}

const env = {
  PASES: createMockKv(),
  GUMROAD_PRODUCT_ID_UNO: 'prod_uno',
  GUMROAD_PRODUCT_ID_FAMILIAR: 'prod_familiar',
  GUMROAD_PRODUCT_ID_CASA: 'prod_casa',
  SESSION_SECRET: 'test-cf-pages-secret-at-least-32-chars',
  STATS_TOKEN: 'test-stats-token',
};

const origFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url) === 'https://api.gumroad.com/v2/licenses/verify') {
    const params = new URLSearchParams(String(init?.body || ''));
    const productId = params.get('product_id');
    const key = params.get('license_key');

    if (key === 'KEY-UNO-VALID' && productId === 'prod_uno') {
      return new Response(
        JSON.stringify({
          success: true,
          purchase: { sale_id: 'SALE-UNO-1', refunded: false, chargebacked: false },
        }),
        { status: 200 },
      );
    }
    if (key === 'KEY-CASA-VALID' && productId === 'prod_casa') {
      return new Response(
        JSON.stringify({
          success: true,
          purchase: { sale_id: 'SALE-CASA-1', refunded: false, chargebacked: false },
        }),
        { status: 200 },
      );
    }
    if (key === 'KEY-REFUNDED' && productId === 'prod_familiar') {
      return new Response(
        JSON.stringify({
          success: true,
          purchase: { sale_id: 'SALE-REF-1', refunded: true, chargebacked: false },
        }),
        { status: 200 },
      );
    }
    return new Response(JSON.stringify({ success: false }), { status: 404 });
  }
  return origFetch(url, init);
};

// A1: Fake key -> 200 application/json {"ok":false}
{
  const res = await verifyMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: 'NP26-AAAA-BBBB' }),
    }),
    env,
    params: {},
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /application\/json/);
  const json = await res.json();
  assert.equal(json.ok, false);
  assert.equal(json.reason, 'invalid');
}

// A2: Valid Gumroad key (Pase Uno) -> 200 + sessionToken + HttpOnly cookie + maxChildren: 1
let unoToken = '';
let unoCookie = '';
{
  const res = await verifyMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: 'KEY-UNO-VALID', incrementUses: true }),
    }),
    env,
    params: {},
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.ok, true);
  assert.equal(json.tier, 'uno');
  assert.equal(json.maxChildren, 1);
  assert.ok(json.sessionToken);
  unoToken = json.sessionToken;
  const setCookie = res.headers.get('set-cookie') || '';
  assert.match(setCookie, /dm_session=/);
  assert.match(setCookie, /HttpOnly/i);
  unoCookie = setCookie.split(';')[0];
}

// Session check via cookie alone (even with empty localStorage)
{
  const res = await sessionMod.onRequestGet({
    request: new Request('https://dosmananas.pages.dev/api/session', {
      method: 'GET',
      headers: { cookie: unoCookie },
    }),
    env,
    params: {},
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.ok, true);
  assert.equal(json.maxChildren, 1);
}

// A3: Refunded key -> {"ok":false,"reason":"refunded"}
{
  const res = await verifyMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: 'KEY-REFUNDED' }),
    }),
    env,
    params: {},
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.ok, false);
  assert.equal(json.reason, 'refunded');
}

// §3.3 Server enforcement: uno pass allows slot 0, blocks slot 1 with 403
let certId = '';
{
  const okRes = await certMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/cert', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: unoCookie },
      body: JSON.stringify({ firstName: 'Sofía García', lang: 'es', entity: 'reyes', childSlot: 'child-1', childIndex: 0 }),
    }),
    env,
    params: {},
  });
  assert.equal(okRes.status, 200);
  const okJson = await okRes.json();
  certId = okJson.id;
  assert.ok(certId);

  const blockedRes = await certMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/cert', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionToken: unoToken, firstName: 'Hugo', lang: 'es', entity: 'reyes', childSlot: 'child-2', childIndex: 1 }),
    }),
    env,
    params: {},
  });
  assert.equal(blockedRes.status, 403);
}

// A4: GET /v/<id> -> HTML no-JS with first name only + X-Robots-Tag
{
  const res = await verifyQrMod.onRequestGet({
    request: new Request(`https://dosmananas.pages.dev/v/${certId}`),
    env,
    params: { id: certId },
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /text\/html/);
  assert.match(res.headers.get('x-robots-tag') || '', /noindex/);
  const html = await res.text();
  assert.ok(html.includes('Sofía'), 'Expected first name');
  assert.ok(!html.includes('García'), 'Surname must never appear');
  assert.ok(!html.includes('<script'), 'QR view must work without JS');
}

// A5: DELETE /api/cert/<id> and re-GET /v/<id> -> 404
{
  const delRes = await certIdMod.onRequestDelete({
    request: new Request(`https://dosmananas.pages.dev/api/cert/${certId}`, {
      method: 'DELETE',
      headers: { 'content-type': 'application/json', cookie: unoCookie },
    }),
    env,
    params: { id: certId },
  });
  assert.equal(delRes.status, 200);

  const afterRes = await verifyQrMod.onRequestGet({
    request: new Request(`https://dosmananas.pages.dev/v/${certId}`),
    env,
    params: { id: certId },
  });
  assert.equal(afterRes.status, 404);
}

// Casa Grande pass -> maxChildren: 8
{
  const res = await verifyMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: 'KEY-CASA-VALID' }),
    }),
    env,
    params: {},
  });
  const json = await res.json();
  assert.equal(json.tier, 'casa');
  assert.equal(json.maxChildren, 8);
  assert.equal(json.maxHomes, 2);
}

// ElevenLabs TTS: acceso, límite y parámetros, sin llamadas reales al proveedor.
{
  const req = (body, token = unoToken) => new Request('https://dosmananas.pages.dev/api/tts', {
    method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4', ...(token ? { cookie: `dm_session=${token}` } : {}) }, body: JSON.stringify(body),
  });
  const body = { text: 'Hola Sofía', lang: 'es', entity: 'santa' };
  assert.equal((await ttsMod.onRequestPost({request: req(body), env, params: {}})).status, 503);
  const e = { ...env, ELEVENLABS_API_KEY: 'test-secret', TTS_IP_DAILY_CHAR_LIMIT: '1000' };
  assert.equal((await ttsMod.onRequestPost({request: req(body, ''), env: e, params: {}})).status, 401);
  assert.equal((await ttsMod.onRequestPost({request: req({...body, entity:'other'}), env: e, params: {}})).status, 400);
  const oldFetch = globalThis.fetch;
  let upstreamCalls = 0;
  globalThis.fetch = async (url, init) => {
    upstreamCalls++;
    const expectedVoice = upstreamCalls === 1 ? 'orF2qy9215xjwqqxqsWW' : 'H9PuY3AusdlQdsZahmpv';
    assert.ok(String(url).endsWith(expectedVoice));
    assert.equal(init.headers['xi-api-key'], 'test-secret');
    const payload = JSON.parse(init.body);
    assert.equal(payload.model_id, 'eleven_multilingual_v2');
    assert.equal(payload.voice_settings.similarity_boost, 0.82);
    assert.equal(payload.language_code, undefined);
    return new Response(new Uint8Array([73, 68, 51]), {status: 200});
  };
  try {
    const res = await ttsMod.onRequestPost({request: req(body), env: e, params: {}});
    assert.equal(res.status, 200);
    assert.equal((await res.json()).audioBase64, 'SUQz');
    assert.equal(upstreamCalls, 1);
    const reyes = await ttsMod.onRequestPost({request: req({...body, entity: 'reyes'}), env: e, params: {}});
    assert.equal(reyes.status, 200);
    assert.equal(upstreamCalls, 2);
    const limited = {...e, TTS_IP_DAILY_CHAR_LIMIT: '1'};
    assert.equal((await ttsMod.onRequestPost({request: req(body), env: limited, params: {}})).status, 429);
    assert.equal(upstreamCalls, 2);
  } finally { globalThis.fetch = oldFetch; }
}

// Logout clears cookie
{
  const res = await logoutMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/logout', { method: 'POST' }),
    env,
    params: {},
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie') || '', /Max-Age=0/i);
}

// Stats: contador del embudo + panel protegido por token
{
  const statsKv = createMockKv();
  const statsEnv = { PASES: statsKv, STATS_TOKEN: 'test-stats-token' };

  const res1 = await trackMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/track', {
      method: 'POST',
      headers: { origin: 'https://dosmananas.pages.dev', 'content-type': 'text/plain' },
      body: JSON.stringify({ event: 'demo_start', ref: 'https://www.instagram.com/reel/abc' }),
    }),
    env: statsEnv,
    params: {},
  });
  assert.equal(res1.status, 200);
  assert.equal((await res1.json()).ok, true);

  // La marca del enlace (?ref=) manda sobre la página de origen
  const res1b = await trackMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/track', {
      method: 'POST',
      headers: { origin: 'https://dosmananas.pages.dev', 'content-type': 'text/plain' },
      body: JSON.stringify({ event: 'demo_start', ref: 'https://www.instagram.com/reel/abc', src: 'tiktok' }),
    }),
    env: statsEnv,
    params: {},
  });
  assert.equal(res1b.status, 200);
  // una marca inválida se ignora y se usa la página de origen
  const res1c = await trackMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/track', {
      method: 'POST',
      headers: { origin: 'https://dosmananas.pages.dev', 'content-type': 'text/plain' },
      body: JSON.stringify({ event: 'demo_start', ref: 'https://www.instagram.com/reel/abc', src: 'no válida!' }),
    }),
    env: statsEnv,
    params: {},
  });
  assert.equal(res1c.status, 200);

  const res2 = await trackMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/track', {
      method: 'POST',
      headers: { origin: 'https://dosmananas.pages.dev' },
      body: JSON.stringify({ event: 'hack' }),
    }),
    env: statsEnv,
    params: {},
  });
  assert.equal(res2.status, 400);

  const res3 = await trackMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/track', {
      method: 'POST',
      headers: { origin: 'https://otro-dominio.com' },
      body: JSON.stringify({ event: 'demo_start' }),
    }),
    env: statsEnv,
    params: {},
  });
  assert.equal(res3.status, 403);

  await trackMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/track', {
      method: 'POST',
      headers: { origin: 'https://dosmananas.pages.dev' },
      body: JSON.stringify({ event: 'page_view', ref: '' }),
    }),
    env: statsEnv,
    params: {},
  });

  const res4 = await statsMod.onRequestGet({
    request: new Request('https://dosmananas.pages.dev/api/stats?key=test-stats-token'),
    env: statsEnv,
    params: {},
  });
  assert.equal(res4.status, 200);
  const stats = await res4.json();
  assert.equal(stats.ok, true);
  assert.equal(stats.total.page_view, 1);
  assert.equal(stats.total.demo_start, 3);
  assert.equal(stats.sources.demo_start['instagram.com'], 2);
  assert.equal(stats.sources.demo_start['tiktok'], 1);
  assert.equal(stats.sources.page_view.direct, 1);

  const res5 = await statsMod.onRequestGet({
    request: new Request('https://dosmananas.pages.dev/api/stats?key=mala'),
    env: statsEnv,
    params: {},
  });
  assert.equal(res5.status, 403);

  const res6 = await statsMod.onRequestGet({
    request: new Request('https://dosmananas.pages.dev/api/stats?key=test-stats-token'),
    env: { PASES: statsKv },
    params: {},
  });
  assert.equal(res6.status, 404);

  // Varios días: last7 / last30 / byDay deben sumar solo los días que corresponden
  const daysKv = createMockKv();
  const put = (date, events) => daysKv.put(`stats:v1:${date}`, JSON.stringify({ events, sources: {} }));
  const today = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date()).reduce((a, p) => ({ ...a, [p.type]: p.value }), {});
  const todayStr = `${today.year}-${today.month}-${today.day}`;
  const shift = (n) => {
    const d = new Date(`${todayStr}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const d3 = shift(-3);
  const d10 = shift(-10);
  await put(todayStr, { page_view: 5, demo_start: 2, checkout_click: 1 });
  await put(d3, { page_view: 10, demo_start: 4 });
  await put(d10, { page_view: 100, demo_start: 50 });
  const res7 = await statsMod.onRequestGet({
    request: new Request('https://dosmananas.pages.dev/api/stats?key=test-stats-token'),
    env: { PASES: daysKv, STATS_TOKEN: 'test-stats-token' },
    params: {},
  });
  const multi = await res7.json();
  assert.equal(multi.total.page_view, 115);
  assert.equal(multi.last7.page_view, 15);
  assert.equal(multi.last30.page_view, 115);
  assert.equal(multi.today.page_view, 5);
  assert.equal(multi.byDay.length, 3);
  assert.deepEqual(multi.byDay.map((d) => d.date), [d10, d3, todayStr]);
}

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log('test:functions passed (A1-A5, server maxChildren=1/8, cookies, TTS 503/429, stats track/panel).');
