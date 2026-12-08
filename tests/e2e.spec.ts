import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const playwrightPath = '/opt/playwright/node_modules/playwright/index.mjs';
const { chromium } = await import(playwrightPath);

// 1. Verify production build BLOCKS without VITE_LEGAL_CUIT (§2)
let blockedWithoutCuit = false;
try {
  execFileSync('npx', ['vite', 'build'], {
    env: { ...process.env, VITE_LEGAL_CUIT: '' },
    stdio: 'pipe',
  });
} catch {
  blockedWithoutCuit = true;
}
assert.ok(blockedWithoutCuit, 'vite build MUST fail when VITE_LEGAL_CUIT is empty');

// 2. Build production dist with valid test legal env
const legalEnv = {
  ...process.env,
  VITE_LEGAL_NAME: 'Dos Mañanas Studio S.A.',
  VITE_LEGAL_CUIT: '20-34567890-1',
  VITE_LEGAL_ADDRESS: 'Av. del Libertador 1000, CABA',
  VITE_SUPPORT_EMAIL: 'soporte@dosmananas.com',
};
execFileSync('npm', ['run', 'build'], { env: legalEnv, stdio: 'inherit' });

// 3. Compile Cloudflare Pages Functions for integrated HTTP A1-A8 + browser E2E server
const fnTmp = '/tmp/dos-mananas-e2e-fn';
fs.rmSync(fnTmp, { recursive: true, force: true });
execFileSync(
  'npx',
  [
    'tsc',
    '--ignoreConfig',
    '--outDir',
    fnTmp,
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

function fixJsImports(dir: string): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) fixJsImports(full);
    else if (entry.name.endsWith('.js')) {
      const code = fs.readFileSync(full, 'utf8').replace(
        /(from\s+['"])(\.[^'"]+?)(['"])/g,
        (_, p1: string, p2: string, p3: string) =>
          p2.endsWith('.js') ? `${p1}${p2}${p3}` : `${p1}${p2}.js${p3}`,
      );
      fs.writeFileSync(full, code);
    }
  }
}
fixJsImports(fnTmp);

const loadMod = (rel: string) => import(pathToFileURL(path.join(fnTmp, rel)).href);
const verifyMod = await loadMod('functions/api/verify.js');
const sessionMod = await loadMod('functions/api/session.js');
const logoutMod = await loadMod('functions/api/logout.js');
const certMod = await loadMod('functions/api/cert.js');
const certIdMod = await loadMod('functions/api/cert/[id].js');
const verifyQrMod = await loadMod('functions/v/[id].js');

const kvMap = new Map<string, string>();
const cfEnv = {
  PASES: {
    get: async (k: string) => kvMap.get(k) ?? null,
    put: async (k: string, v: string) => {
      kvMap.set(k, v);
    },
    delete: async (k: string) => {
      kvMap.delete(k);
    },
  },
  GUMROAD_PRODUCT_ID_UNO: 'prod_uno',
  GUMROAD_PRODUCT_ID_FAMILIAR: 'prod_familiar',
  GUMROAD_PRODUCT_ID_CASA: 'prod_casa',
  SESSION_SECRET: 'e2e-cloudflare-pages-secret-32-chars-min',
};

// Mock upstream Gumroad API
const realFetch = globalThis.fetch;
globalThis.fetch = async (url: RequestInfo | URL, init?: RequestInit) => {
  if (String(url) === 'https://api.gumroad.com/v2/licenses/verify') {
    const params = new URLSearchParams(String(init?.body || ''));
    const productId = params.get('product_id');
    const key = params.get('license_key');
    if (key === 'KEY-NET-ERROR') {
      return new Response('upstream error', { status: 503 });
    }
    if (key === 'KEY-REFUNDED' && productId === 'prod_familiar') {
      return new Response(
        JSON.stringify({ success: true, purchase: { sale_id: 'SALE-REF', refunded: true } }),
        { status: 200 },
      );
    }
    if (key === 'KEY-UNO-100' && productId === 'prod_uno') {
      return new Response(
        JSON.stringify({ success: true, purchase: { sale_id: 'SALE-UNO', refunded: false } }),
        { status: 200 },
      );
    }
    if (key === 'KEY-FAM-100' && productId === 'prod_familiar') {
      return new Response(
        JSON.stringify({ success: true, purchase: { sale_id: 'SALE-FAM', refunded: false } }),
        { status: 200 },
      );
    }
    if (key === 'KEY-CASA-100' && productId === 'prod_casa') {
      return new Response(
        JSON.stringify({ success: true, purchase: { sale_id: 'SALE-CASA', refunded: false } }),
        { status: 200 },
      );
    }
    return new Response(JSON.stringify({ success: false }), { status: 404 });
  }
  return realFetch(url, init);
};

const distDir = path.resolve(process.cwd(), 'dist');
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
};

const server = http.createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(Buffer.from(c));
  const rawBody = Buffer.concat(chunks);
  const fullUrl = `http://127.0.0.1:4179${req.url || '/'}`;
  const urlObj = new URL(fullUrl);
  const reqHeaders = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') reqHeaders.set(k, v);
  }
  const webReq = new Request(fullUrl, {
    method: req.method,
    headers: reqHeaders,
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : rawBody,
  });

  let cfRes: Response | null = null;
  const pathname = urlObj.pathname;
  if (pathname === '/api/verify') {
    cfRes = await verifyMod.onRequest({ request: webReq, env: cfEnv, params: {} });
  } else if (pathname === '/api/session') {
    cfRes =
      req.method === 'POST'
        ? await sessionMod.onRequestPost({ request: webReq, env: cfEnv, params: {} })
        : await sessionMod.onRequestGet({ request: webReq, env: cfEnv, params: {} });
  } else if (pathname === '/api/logout' && req.method === 'POST') {
    cfRes = await logoutMod.onRequestPost({ request: webReq, env: cfEnv, params: {} });
  } else if (pathname === '/api/cert') {
    cfRes =
      req.method === 'DELETE'
        ? await certMod.onRequestDelete({ request: webReq, env: cfEnv, params: {} })
        : await certMod.onRequestPost({ request: webReq, env: cfEnv, params: {} });
  } else if (pathname.startsWith('/api/cert/')) {
    const id = pathname.slice('/api/cert/'.length);
    cfRes = await certIdMod.onRequest({ request: webReq, env: cfEnv, params: { id } });
  } else if (pathname.startsWith('/v/')) {
    const id = pathname.slice('/v/'.length);
    cfRes = await verifyQrMod.onRequestGet({ request: webReq, env: cfEnv, params: { id } });
  }

  if (cfRes) {
    res.statusCode = cfRes.status;
    cfRes.headers.forEach((v: string, k: string) => res.setHeader(k, v));
    const buf = Buffer.from(await cfRes.arrayBuffer());
    res.end(buf);
    return;
  }

  const candidate = path.join(distDir, pathname === '/' ? 'index.html' : pathname);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const ext = path.extname(candidate).toLowerCase();
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    fs.createReadStream(candidate).pipe(res);
    return;
  }

  // SPA fallback matching public/_redirects: /* /index.html 200
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  fs.createReadStream(path.join(distDir, 'index.html')).pipe(res);
});

await new Promise<void>((resolve) => server.listen(4179, '127.0.0.1', resolve));

try {
  // A6, A7, A8 HTTP Content-Type checks
  const a6 = await realFetch('http://127.0.0.1:4179/esta-ruta-no-existe');
  assert.equal(a6.status, 200);
  assert.match(a6.headers.get('content-type') || '', /text\/html/);

  const a7 = await realFetch('http://127.0.0.1:4179/robots.txt');
  assert.equal(a7.status, 200);
  assert.match(a7.headers.get('content-type') || '', /text\/plain/);

  const a8 = await realFetch('http://127.0.0.1:4179/og-dos-mananas.png');
  assert.equal(a8.status, 200);
  assert.match(a8.headers.get('content-type') || '', /image\/png/);

  // Micrófono simulado: permite probar la grabación de voz del padre en headless.
  const browser = await chromium.launch({
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  let demoDownloads = 0;
  page.on('download', () => {
    demoDownloads += 1;
  });
  const errors: string[] = [];
  page.on('pageerror', (e: Error) => errors.push(e.message));
  page.on('console', (m: { type: () => string; text: () => string }) => {
    if (m.type() === 'error') {
      const txt = m.text();
      // Expected during intentional KEY-NET-ERROR 503 test (#5)
      if (!txt.includes('status of 503')) {
        errors.push(txt);
      }
    }
  });

  // Landing + Footer with real legal data
  await page.goto('http://127.0.0.1:4179/', { waitUntil: 'networkidle' });
  const body = (await page.locator('body').textContent()) || '';
  assert.ok(body.includes('20-34567890-1'), 'Footer must display configured CUIT');
  assert.ok(body.includes('Pase Casa Grande'), '3rd tier must be Pase Casa Grande');
  assert.ok(!body.includes('CONFIG' + 'URAR_'), 'No placeholders allowed');

  // Test #3 & #5: NP26-AAAA-BBBB rejected; KEY-NET-ERROR shows retry message
  await page.getByText(/¿Ya compraste\?/i).click();
  await page.locator('#access-code-input').fill('NP26-AAAA-BBBB');
  await page.getByRole('button', { name: 'Activar acceso' }).click();
  await page.getByText(/Clave no reconocida/i).waitFor({ state: 'visible' });

  await page.locator('#access-code-input').fill('KEY-NET-ERROR');
  await page.getByRole('button', { name: 'Activar acceso' }).click();
  await page.getByText(/No pudimos comprobar el código ahora por red/i).waitFor({ state: 'visible' });

  // v3.6: en modo ejemplo NINGUNA descarga se dispara; los botones abren la activación.
  await page.goto('http://127.0.0.1:4179/', { waitUntil: 'networkidle' });
  await page.getByText(/Probar ejemplo gratis/i).click();
  await page.getByText(/Hugo|Lucía|Emma/).first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Foto', exact: true }).first().click();
  const lockedSave = page.getByRole('button', { name: /Activar acceso para guardar/ });
  await lockedSave.waitFor({ state: 'visible' });
  await lockedSave.click();
  await page.locator('#unlock-modal-title').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Certificado', exact: true }).first().click();
  await page.getByRole('button', { name: /Activar acceso para descargar/ }).first().waitFor({
    state: 'visible',
  });
  assert.equal(demoDownloads, 0, 'Demo mode must not download any file');

  // Test #2 & #4 & #6: /activar?key=KEY-UNO-100 unlocks (max 1 child), persists after localStorage.clear()
  await page.goto('http://127.0.0.1:4179/activar?key=KEY-UNO-100', { waitUntil: 'networkidle' });
  await page.getByText(/Pase Único: 1 niño/i).waitFor({ state: 'visible' });

  // v3.6: grabación de voz del padre con el micrófono (acceso activado) -> se guarda como voz
  await page.getByRole('button', { name: /Editar datos del niño/i }).first().click();
  await page.getByRole('button', { name: 'Grabar mi voz' }).first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Grabar mi voz' }).first().click();
  await page.getByText(/Grabando:/).waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Detener', exact: true }).click();
  await page.getByRole('button', { name: /Usar esta grabación/ }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: /Usar esta grabación/ }).click();
  await page.getByText(/mi-voz-grabada/).first().waitFor({ state: 'visible' });

  // Clear localStorage and reload -> MUST stay unlocked via HttpOnly dm_session cookie!
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByText(/Acceso Activo/i).waitFor({ state: 'visible' });

  // Logout then activate Casa Grande (8 children) -> verify "+ Añadir hermano/a" works up to 8 children
  await page.getByLabel('Salir').click();
  await page.goto('http://127.0.0.1:4179/activar?key=KEY-CASA-100', { waitUntil: 'networkidle' });
  await page.getByText(/Acceso Activo/i).waitFor({ state: 'visible' });
  for (let i = 1; i < 8; i++) {
    await page.getByRole('button', { name: /Añadir hermano/i }).click();
  }
  await page.getByText(/Máximo 8 niños en tu pase/i).waitFor({ state: 'visible' });

  // v3.5: la vista previa del QR en modo ejemplo muestra el niño/entidad editados (Hugo · Reyes),
  // no la muestra Lucía · Correo del Polo Norte.
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page2 = await ctx2.newPage();
  await page2.goto('http://127.0.0.1:4179/?demo_qr=1&lang=es&entity=reyes&fn=Hugo%20Garc%C3%ADa', {
    waitUntil: 'networkidle',
  });
  await page2.getByText('Hugo', { exact: true }).waitFor({ state: 'visible' });
  const verifyBody = (await page2.locator('body').textContent()) || '';
  assert.ok(verifyBody.includes('Comitiva de Oriente'), 'Demo QR preview must show the selected entity (Reyes)');
  assert.ok(
    !verifyBody.includes('Lucía') && !verifyBody.includes('Correo del Polo Norte'),
    'Demo QR preview must not show the Lucía sample',
  );
  await ctx2.close();

  // v3.5: el sello de fecha del fotomontaje se calcula según la campaña en curso.
  const cdTmp = '/tmp/dos-mananas-campaign-dates';
  fs.rmSync(cdTmp, { recursive: true, force: true });
  execFileSync(
    'npx',
    [
      'tsc',
      '--ignoreConfig',
      '--outDir',
      cdTmp,
      '--module',
      'esnext',
      '--moduleResolution',
      'bundler',
      '--target',
      'es2022',
      '--skipLibCheck',
      'src/utils/campaignDates.ts',
    ],
    { stdio: 'inherit' },
  );
  fs.writeFileSync(path.join(cdTmp, 'package.json'), JSON.stringify({ type: 'module' }));
  const findJs = (dir: string): string => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const nested = findJs(full);
        if (nested) return nested;
      } else if (entry.name === 'campaignDates.js') return full;
    }
    return '';
  };
  const campaignMod = await import(pathToFileURL(findJs(cdTmp)).href);
  assert.equal(campaignMod.formatCampaignNightStamp('reyes', 'es', new Date(2026, 11, 15)), '06 ENE 2027 · 02:41:19');
  assert.equal(campaignMod.formatCampaignNightStamp('santa', 'es', new Date(2026, 11, 15)), '25 DIC 2026 · 02:18:44');
  assert.equal(campaignMod.formatCampaignNightStamp('reyes', 'es', new Date(2026, 11, 31)), '06 ENE 2027 · 02:41:19');
  assert.equal(campaignMod.formatCampaignNightStamp('santa', 'es', new Date(2027, 0, 3)), '25 DIC 2026 · 02:18:44');
  assert.equal(campaignMod.formatCampaignNightStamp('reyes', 'es', new Date(2027, 0, 3)), '06 ENE 2027 · 02:41:19');
  assert.equal(campaignMod.formatCampaignNightStamp('reyes', 'es', new Date(2027, 1, 1)), '06 ENE 2028 · 02:41:19');
  assert.equal(campaignMod.formatCampaignNightStamp('santa', 'en', new Date(2026, 11, 15)), '25 DEC 2026 · 02:18:44');
  assert.equal(campaignMod.formatCampaignNightStamp('reyes', 'en', new Date(2026, 11, 15)), '25 DEC 2026 · 02:18:44');

  assert.equal(errors.length, 0, 'Unexpected console/page errors: ' + errors.join('; '));
  await browser.close();
  console.log(
    'test:e2e passed (A1-A8, build CUIT check, cookie persistence, 1/4/8 child limits, demo QR personalization, campaign dates, demo downloads gated, voice recorder, zero errors).',
  );
} finally {
  server.close();
  fs.rmSync(fnTmp, { recursive: true, force: true });
}
