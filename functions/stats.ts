import type { CfEnv, PagesFunction } from '../server/cf.js';

/**
 * Panel privado del embudo. Se abre en /stats?key=<STATS_TOKEN>.
 * Sin indexar y sin caché. Las cifras salen de /api/stats.
 */

const PAGE = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow, noarchive" />
<title>Panel de actividad · Dos Mañanas</title>
<style>
  :root { --night:#070b16; --navy:#0d1526; --gold:#d9b060; --gold-soft:#f0d9a8; --ivory:#f5efe2; --muted:#a9b3c7; --mint:#7ee0b0; }
  * { box-sizing: border-box; }
  body { margin:0; background: radial-gradient(1000px 500px at 50% -10%, #16223d 0%, var(--night) 60%), var(--night); color:var(--ivory); font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; padding: 24px 16px 48px; }
  .wrap { max-width: 980px; margin: 0 auto; }
  h1 { font-family: Georgia, 'Times New Roman', serif; color: var(--gold-soft); font-size: 28px; margin: 0 0 4px; }
  h2 { font-family: Georgia, 'Times New Roman', serif; color: var(--gold); font-size: 18px; margin: 28px 0 10px; }
  .sub { color: var(--muted); font-size: 13px; margin: 0 0 20px; }
  .card { background: linear-gradient(180deg, rgba(217,176,96,.08), rgba(13,21,38,.9)); border:1px solid rgba(217,176,96,.3); border-radius:16px; padding:20px; }
  .toolbar { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; flex-wrap:wrap; }
  .toolbar span { color: var(--muted); font-size:12px; }
  button { cursor:pointer; border-radius:999px; border:1px solid rgba(217,176,96,.5); background: rgba(217,176,96,.15); color: var(--gold-soft); padding:9px 16px; font-weight:600; font-size:13px; }
  button:hover { background: rgba(217,176,96,.25); }
  input { background:#0b1220; border:1px solid rgba(217,176,96,.4); color:var(--ivory); border-radius:10px; padding:10px 12px; font-size:14px; width: 260px; max-width:100%; }
  .gate form { display:flex; gap:10px; flex-wrap:wrap; margin-top:10px; }
  .err { color:#ff9c9c; font-size:13px; margin-top:10px; }
  table { width:100%; border-collapse: collapse; font-size:13px; }
  th, td { padding: 9px 10px; text-align: right; border-bottom: 1px solid rgba(217,176,96,.14); }
  th:first-child, td:first-child { text-align:left; }
  th { color: var(--gold); font-weight:600; font-size:12px; }
  td { color: var(--ivory); }
  .muted { color: var(--muted); }
  .tableWrap { overflow-x:auto; }
  .hidden { display:none; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Panel de actividad</h1>
  <p class="sub">Dos Mañanas · datos anónimos, sin cookies. Embudo real de la web.</p>

  <div id="gate" class="card">
    <p style="margin:0;color:var(--muted);font-size:14px;">Introduce tu clave de acceso para ver las cifras:</p>
    <form id="keyForm">
      <input id="keyInput" type="password" placeholder="Clave de acceso" autocomplete="off" />
      <button type="submit">Entrar</button>
    </form>
    <p id="gateErr" class="err"></p>
  </div>

  <div id="panel" class="hidden">
    <div class="toolbar">
      <span id="updated">Cargando…</span>
      <button id="refresh" type="button">Actualizar</button>
    </div>
    <p id="error" class="err hidden"></p>

    <h2>Embudo</h2>
    <div class="tableWrap"><table id="funnel"></table></div>

    <h2>Conversión</h2>
    <div class="tableWrap"><table id="conv"></table></div>

    <h2>Origen de las visitas y de las entradas a la app</h2>
    <div class="tableWrap"><table id="sources"></table></div>

    <h2>Últimos días con datos</h2>
    <div class="tableWrap"><table id="days"></table></div>
  </div>
</div>

<script>
(function () {
  var params = new URLSearchParams(location.search);
  var key = params.get('key') || '';
  var gate = document.getElementById('gate');
  var panel = document.getElementById('panel');
  var errorEl = document.getElementById('error');
  var labels = {
    page_view: 'Visitas a la web',
    demo_start: 'Entraron a la app',
    voice_play: 'Escucharon la carta',
    call_play: 'Probaron la llamada',
    paywall_open: 'Vieron el aviso de pago',
    checkout_click: 'Pulsaron comprar',
    license_activated: 'Activaron su pase'
  };
  var order = ['page_view', 'demo_start', 'voice_play', 'call_play', 'paywall_open', 'checkout_click', 'license_activated'];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) { return (n || 0).toLocaleString('es-ES'); }
  function pct(a, b) { return b > 0 ? (Math.round((a / b) * 1000) / 10) + '%' : '—'; }

  function render(data) {
    document.getElementById('updated').textContent = 'Actualizado: ' + new Date(data.generatedAt).toLocaleString('es-ES') + ' · zona ' + data.timezone;

    var html = '<thead><tr><th>Paso</th><th>Hoy</th><th>Últimos 7 días</th><th>Últimos 30 días</th><th>Total</th></tr></thead><tbody>';
    order.forEach(function (e) {
      html += '<tr><td>' + esc(labels[e]) + '</td><td>' + num(data.today[e]) + '</td><td>' + num(data.last7[e]) + '</td><td>' + num(data.last30[e]) + '</td><td>' + num(data.total[e]) + '</td></tr>';
    });
    html += '</tbody>';
    document.getElementById('funnel').innerHTML = html;

    var cols = [['Hoy', data.today], ['Últimos 7 días', data.last7], ['Últimos 30 días', data.last30], ['Total', data.total]];
    var ch = '<thead><tr><th>Métrica</th>' + cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>';
    function row(label, fn) {
      ch += '<tr><td>' + label + '</td>' + cols.map(function (c) { return '<td>' + fn(c[1]) + '</td>'; }).join('') + '</tr>';
    }
    row('Entradas a la app / Visitas', function (d) { return pct(d.demo_start, d.page_view); });
    row('Compras / Entradas a la app', function (d) { return pct(d.checkout_click, d.demo_start); });
    row('Compras / Visitas', function (d) { return pct(d.checkout_click, d.page_view); });
    row('Activaciones / Compras', function (d) { return pct(d.license_activated, d.checkout_click); });
    ch += '</tbody>';
    document.getElementById('conv').innerHTML = ch;

    var hosts = {};
    Object.keys(data.sources.page_view || {}).forEach(function (h) { hosts[h] = true; });
    Object.keys(data.sources.demo_start || {}).forEach(function (h) { hosts[h] = true; });
    var list = Object.keys(hosts).sort(function (a, b) {
      return (data.sources.page_view[b] || 0) - (data.sources.page_view[a] || 0);
    });
    var sh = '<thead><tr><th>Origen</th><th>Visitas</th><th>Entradas a la app</th><th>% entrada</th></tr></thead><tbody>';
    list.forEach(function (h) {
      var v = data.sources.page_view[h] || 0;
      var d = data.sources.demo_start[h] || 0;
      sh += '<tr><td>' + esc(h) + '</td><td>' + num(v) + '</td><td>' + num(d) + '</td><td>' + pct(d, v) + '</td></tr>';
    });
    sh += '</tbody>';
    document.getElementById('sources').innerHTML = sh;

    var dh = '<thead><tr><th>Día</th><th>Visitas</th><th>Entradas</th><th>Compras</th><th>Activaciones</th></tr></thead><tbody>';
    data.byDay.slice().reverse().forEach(function (d) {
      dh += '<tr><td>' + esc(d.date) + '</td><td>' + num(d.counts.page_view) + '</td><td>' + num(d.counts.demo_start) + '</td><td>' + num(d.counts.checkout_click) + '</td><td>' + num(d.counts.license_activated) + '</td></tr>';
    });
    dh += '</tbody>';
    document.getElementById('days').innerHTML = dh;
  }

  function load() {
    if (!key) { gate.className = 'card'; panel.className = 'hidden'; return; }
    gate.className = 'card hidden';
    panel.className = '';
    errorEl.className = 'err hidden';
    fetch('/api/stats?key=' + encodeURIComponent(key), { cache: 'no-store' })
      .then(function (res) {
        if (res.status === 403) throw new Error('Clave incorrecta.');
        if (!res.ok) throw new Error('No se pudieron cargar las cifras (HTTP ' + res.status + ').');
        return res.json();
      })
      .then(function (data) {
        if (!data.ok) throw new Error('Respuesta no válida.');
        render(data);
      })
      .catch(function (e) {
        errorEl.textContent = e.message || 'Error al cargar.';
        errorEl.className = 'err';
        document.getElementById('updated').textContent = 'Sin datos';
      });
  }

  document.getElementById('keyForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var v = document.getElementById('keyInput').value.trim();
    if (!v) return;
    params.set('key', v);
    location.search = params.toString();
  });
  document.getElementById('refresh').addEventListener('click', load);
  load();
  setInterval(load, 60000);
})();
</script>
</body>
</html>`;

export const onRequestGet: PagesFunction<CfEnv> = async () => {
  return new Response(PAGE, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow, noarchive',
    },
  });
};
