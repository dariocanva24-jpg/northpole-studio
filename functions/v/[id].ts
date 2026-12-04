import {
  type CertRecord,
  type CfEnv,
  escapeHtml,
  kvGetJson,
  type PagesFunction,
} from '../../server/cf.js';

const PRIVATE_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'x-robots-tag': 'noindex, nofollow, noarchive',
  'cache-control': 'no-store',
};

export const onRequestGet: PagesFunction<CfEnv> = async ({ env, params }) => {
  const rawId = typeof params.id === 'string' ? params.id.trim() : '';
  const safeId = rawId.replace(/[^a-fA-F0-9]/g, '');
  const record = safeId ? await kvGetJson<CertRecord>(env.PASES, `cert:${safeId}`) : null;

  if (!record) {
    return new Response(
      `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Certificado retirado — Dos Mañanas</title>
    <style>
      body{margin:0;min-height:100vh;display:grid;place-items:center;background:#12203A;color:#F5ECD7;font-family:system-ui,-apple-system,sans-serif;padding:24px}
      .card{max-width:440px;width:100%;border:1px solid rgba(200,162,74,.45);border-radius:20px;padding:28px;background:#0b1528;text-align:center}
      h1{margin:0 0 10px;font-size:22px;color:#F5ECD7}
      p{margin:0 0 20px;font-size:14px;line-height:1.5;color:#d6ceb8}
      a{display:inline-block;padding:12px 20px;border-radius:999px;background:#A31621;color:#fff;text-decoration:none;font-weight:600;font-size:14px}
    </style>
  </head>
  <body>
    <main class="card">
      <h1>Certificado retirado o no encontrado</h1>
      <p>Este código QR no corresponde a ningún certificado activo o ha sido eliminado por su familia.</p>
      <a href="/">Volver a Dos Mañanas</a>
    </main>
  </body>
</html>`,
      { status: 404, headers: PRIVATE_HEADERS },
    );
  }

  const isEn = record.lang === 'en';
  const safeFirstName = escapeHtml(record.firstName);
  const title = isEn ? 'Valid Certificate · Dos Mañanas' : 'Certificado válido · Dos Mañanas';
  const authority = isEn ? 'Issued by Dos Mañanas' : 'Emitido por Dos Mañanas';
  const subtitle = isEn
    ? 'Issued for Dec 25 or Jan 6, 2026.'
    : 'Emitido para el 25 de diciembre o el 6 de enero de 2026.';
  const label = isEn ? 'First name on record' : 'Nombre de pila';
  const listLine = isEn ? 'In the 2026 Honor List' : 'En la Lista de Honor de 2026';
  const privacyLine = isEn
    ? 'Privacy protected: surname, city, and personal details are never published on this page.'
    : 'Privacidad protegida: nunca se publican apellidos, ciudad, edad ni datos de contacto.';

  return new Response(
    `<!doctype html>
<html lang="${isEn ? 'en' : 'es'}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>${title}</title>
    <style>
      body{margin:0;min-height:100vh;display:grid;place-items:center;background:#12203A;color:#F5ECD7;font-family:system-ui,-apple-system,sans-serif;padding:20px}
      .card{max-width:460px;width:100%;border:2px solid #C8A24A;border-radius:24px;padding:30px 24px;background:#F5ECD7;color:#12203A;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35)}
      .badge{display:inline-block;padding:6px 14px;border-radius:999px;background:#12203A;color:#F5ECD7;font-size:12px;font-weight:700;letter-spacing:.03em}
      h1{margin:16px 0 6px;font-size:24px;line-height:1.2}
      .name{margin:18px auto;padding:16px;border:1px solid rgba(200,162,74,.65);border-radius:16px;background:rgba(255,255,255,.65)}
      .name span{display:block;font-size:12px;color:#475569;margin-bottom:4px}
      .name strong{font-size:30px;color:#A31621}
      p{font-size:14px;line-height:1.5;color:#1e293b;margin:10px 0}
      .privacy{font-size:12px;color:#475569;margin-top:16px;padding-top:14px;border-top:1px solid rgba(18,32,58,.15)}
      a{display:inline-block;margin-top:16px;padding:12px 22px;border-radius:999px;background:#A31621;color:#fff;text-decoration:none;font-weight:600;font-size:14px}
    </style>
  </head>
  <body>
    <main class="card">
      <span class="badge">${authority} · 2026</span>
      <h1>${listLine}</h1>
      <p>${subtitle}</p>
      <div class="name">
        <span>${label}</span>
        <strong>${safeFirstName}</strong>
      </div>
      <p class="privacy">${privacyLine}</p>
      <a href="/">${isEn ? 'Open Dos Mañanas' : 'Abrir Dos Mañanas'}</a>
    </main>
  </body>
</html>`,
    { status: 200, headers: PRIVATE_HEADERS },
  );
};
