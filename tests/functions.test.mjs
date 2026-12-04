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
  };
}

const env = {
  PASES: createMockKv(),
  GUMROAD_PRODUCT_ID_UNO: 'prod_uno',
  GUMROAD_PRODUCT_ID_FAMILIAR: 'prod_familiar',
  GUMROAD_PRODUCT_ID_CASA: 'prod_casa',
  SESSION_SECRET: 'test-cf-pages-secret-at-least-32-chars',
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

// §7 TTS without key -> 503; with key + exceeding IP limit -> 429
{
  const res503 = await ttsMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Hola Sofía', lang: 'es' }),
    }),
    env,
    params: {},
  });
  assert.equal(res503.status, 503);

  const envWithTts = { ...env, GOOGLE_TTS_API_KEY: 'fake-key', TTS_IP_DAILY_CHAR_LIMIT: '10' };
  const res429 = await ttsMod.onRequestPost({
    request: new Request('https://dosmananas.pages.dev/api/tts', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4' },
      body: JSON.stringify({ text: 'Texto mayor a diez caracteres', lang: 'es' }),
    }),
    env: envWithTts,
    params: {},
  });
  assert.equal(res429.status, 429);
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

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log('test:functions passed (A1-A5, server maxChildren=1/8, cookies, TTS 503/429).');
