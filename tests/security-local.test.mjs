// AGENTE 4 — segurança local: CSP, XSS, importação, saves, números não finitos
// e referências inexistentes. Usa APIs reais do repositório; não edita index.html.
//
// npm test                         → testes rápidos e determinísticos (sem navegador)
// ONAIR_SECURITY_PLAYWRIGHT=1 npm test → acrescenta Chrome real via Playwright (Python)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const index = read('index.html');

// Trecho recomendado (NÃO aplicado: index.html está fora do escopo deste agente).
// O hash é o do único <script> inline existente, calculado do próprio arquivo.
const inlineScripts = [...index.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
assert.equal(inlineScripts.length, 1, 'index.html deve ter exatamente um script inline');
const INLINE_HASH = `sha256-${createHash('sha256').update(inlineScripts[0][1]).digest('base64')}`;
export const CSP_RECOMMENDED = [
  "default-src 'self'",
  `script-src 'self' '${INLINE_HASH}'`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'",
].join('; ');
export const CSP_META_TAG = `<meta http-equiv="Content-Security-Policy" content="${CSP_RECOMMENDED}">`;
const CSP_STRICT_TEST = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";

test('CSP recomendada é compatível com o index.html atual e não usa unsafe-inline em script', () => {
  assert.match(CSP_RECOMMENDED, /script-src 'self' 'sha256-[A-Za-z0-9+/=]+'/);
  assert.ok(CSP_RECOMMENDED.includes(INLINE_HASH));
  assert.ok(!/script-src[^;]*unsafe-inline/.test(CSP_RECOMMENDED));
  assert.ok(CSP_RECOMMENDED.includes("object-src 'none'"));
  assert.ok(CSP_RECOMMENDED.includes("base-uri 'self'"));
  assert.ok(CSP_RECOMMENDED.includes("form-action 'self'"));
  // Diretivas inválidas em <meta> não devem aparecer na policy proposta.
  assert.ok(!/frame-ancestors|report-uri|report-to|sandbox/.test(CSP_RECOMMENDED));
  assert.match(index, /http-equiv="Content-Security-Policy"/);
  assert.match(index, /sha256-NcsVPgSXca7FWkoVAmcYt\/VkOsE\/Ysrh9t8oCcvjYt4=/);
  assert.match(index, /<link href="https:\/\/fonts\.googleapis\.com/);
  assert.match(index, /<script type="module" src="src\/ui\/app\.js"><\/script>/);
});

test('XSS/importação: cenário malicioso é recusado pela API real do editor', async () => {
  const { sampleScenario, scenarioFromJson } = await import('../src/data/scenario-schema.js');
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const xss = clone(sampleScenario());
  xss.title = '<img src=x onerror="window.__pwned=1">';
  const r1 = scenarioFromJson(JSON.stringify(xss));
  assert.equal(r1.ok, false);
  assert.match(r1.errors.join(' '), /código\/programação/);

  const js = clone(sampleScenario());
  js.events[0][2] = 'javascript:alert(1)';
  const r2 = scenarioFromJson(JSON.stringify(js));
  assert.equal(r2.ok, false);
  assert.match(r2.errors.join(' '), /javascript:/);

  assert.equal(scenarioFromJson('{').ok, false, 'JSON quebrado não pode lançar');
  const polluted = scenarioFromJson(JSON.stringify(JSON.parse('{"__proto__":{"polluted":true}}')));
  assert.equal(polluted.ok, false);
  assert.equal({}.polluted, undefined);
});

test('números não finitos e referências inexistentes são barrados na importação', async () => {
  const { sampleScenario, scenarioFromJson } = await import('../src/data/scenario-schema.js');
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const inf = clone(sampleScenario());
  inf.budget = Number.POSITIVE_INFINITY;
  assert.equal(scenarioFromJson(JSON.stringify(inf)).ok, false);

  const nan = clone(sampleScenario());
  nan.assessment.efficiency = NaN;
  assert.equal(scenarioFromJson(JSON.stringify(nan)).ok, false);

  const ghost = clone(sampleScenario());
  ghost.reference.devices[0].type = 'equipamento-inexistente';
  const r = scenarioFromJson(JSON.stringify(ghost));
  assert.equal(r.ok, false);
  assert.match(r.errors.join(' '), /equipamento não existe/);

  const badPort = clone(sampleScenario());
  badPort.reference.cables[0].to.port = 'porta-inexistente';
  assert.equal(scenarioFromJson(JSON.stringify(badPort)).ok, false);

  // Limite explícito do motor puro (fora do schema): bill() não valida refs.
  const { bill } = await import('../src/engine/graph.js');
  const { CATALOG } = await import('../src/data/equipment.js');
  const phantom = bill(CATALOG, {
    devices: [{ uid: 'a', type: 'cam-fixa' }],
    cables: [{ from: { uid: 'ghost', port: 'x' }, to: { uid: 'ghost2', port: 'y' }, type: 'hdmi' }],
  });
  assert.equal(phantom.total, 310, 'LACUNA: motor puro cobra equipamento/cabo fantasma; o schema bloqueia');
});

test('save: migração normaliza números, mas preserva strings de papel para o escape da UI', async () => {
  const { migrateSave, mergeCloudProgress } = await import('../src/data/saves.js');
  const migrated = migrateSave({ version: 1, xp: '999', money: 'NaN', cards: '99' });
  assert.equal(migrated.xp, 999);
  assert.equal(migrated.money, 0);
  assert.equal(migrated.cards, 3);
  assert.equal(migrateSave({ version: 1, xp: Infinity, money: NaN }).xp, 0);

  const role = '<img src=x onerror=alert(1)>';
  const kept = migrateSave({ version: 2, role, xp: 1 });
  assert.equal(kept.role, role, 'LACUNA controlada: papel v2 não é revalidado; a UI precisa escapar');

  const merged = mergeCloudProgress({ xp: 1, phases: {} }, { xp: Infinity, money: NaN });
  assert.equal(merged.xp, 1, 'nuvem com número não finito não pode destruir o save local');
});

test('números não finitos: layout e applyResult são finitos', async () => {
  const { snapPosition, layoutStats } = await import('../src/ui/board.js');
  assert.deepEqual(snapPosition(Infinity, NaN), { x: 0, y: 0 });
  const stats = layoutStats([{ uid: 'a', x: Infinity, y: NaN }], {});
  assert.ok(Number.isFinite(stats.length) && Number.isFinite(stats.intersections));

  const { applyResult } = await import('../src/engine/graph.js');
  const out = applyResult({ xp: 1, money: 1, phases: {} }, 'f1-forum',
    { stars: Infinity, profit: NaN, onAir: true });
  assert.equal(Number.isFinite(out.career.xp), true);
  assert.equal(Number.isFinite(out.career.money), true);
});

test('Playwright: CSP bloqueia inline e externo, e save hostil não executa', async (t) => {
  if (process.env.ONAIR_SECURITY_PLAYWRIGHT !== '1') {
    t.skip('defina ONAIR_SECURITY_PLAYWRIGHT=1 para rodar o Chrome real');
    return;
  }
  const cspHtml = `<!doctype html><html><head>
<meta http-equiv="Content-Security-Policy" content="${CSP_STRICT_TEST}">
</head><body><script src="/__allowed.js"></script>
<script>window.inlineRan = true;</script>
<script src="http://127.0.0.1:1/evil.js"></script>
<img src="/__missing.png" onerror="window.handlerRan = true">
<div id="probe">local-ok</div></body></html>`;
  const frameHtml = '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="frame-ancestors \'none\'"></head><body><iframe src="/__csp_test"></iframe></body></html>';

  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mjs': 'text/javascript; charset=utf-8' };
  const server = createServer((req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/__csp_test') { res.writeHead(200, { 'Content-Type': types['.html'] }); res.end(cspHtml); return; }
    if (pathname === '/__frame_test') { res.writeHead(200, { 'Content-Type': types['.html'] }); res.end(frameHtml); return; }
    if (pathname === '/__allowed.js') { res.writeHead(200, { 'Content-Type': types['.js'] }); res.end('window.allowed = true;'); return; }
    const rel = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
    const file = new URL(rel, root);
    if (!file.href.startsWith(root.href)) { res.writeHead(403); res.end(); return; }
    try {
      const ext = rel.slice(rel.lastIndexOf('.'));
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
      res.end(readFileSync(file));
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });

  const PY = `
import json, sys
from playwright.sync_api import sync_playwright
url = sys.argv[1]
out = {}
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(url + "__csp_test", wait_until="load")
    out["allowed"] = page.evaluate("window.allowed === true")
    out["inlineRan"] = page.evaluate("window.inlineRan === true")
    out["handlerRan"] = page.evaluate("window.handlerRan === true")
    out["probe"] = page.locator("#probe").inner_text()
    out["blocked"] = [m for m in errors if "violates" in m][:5]
    frame = browser.new_page()
    frame.goto(url + "__frame_test", wait_until="load")
    out["frameAccessible"] = frame.evaluate("(()=>{try{const f=document.querySelector('iframe');return !!(f && f.contentDocument && f.contentDocument.getElementById('probe'))}catch(e){return false}})()")
    app = browser.new_page()
    app.goto(url + "index.html", wait_until="load")
    role = '<img src=x onerror="window.__pwned=1">'
    app.evaluate("(p) => localStorage.setItem('onair-carreira-v1', JSON.stringify(p))",
                 {"version": 2, "xp": 5, "money": 0, "cards": 1, "phases": {}, "role": role})
    app.evaluate("(p) => localStorage.setItem('onair-bancada-f1-forum', JSON.stringify(p))",
                 {"devices": [{"uid": "evil", "type": role}], "cables": []})
    app.reload(wait_until="load")
    app.wait_for_timeout(1200)
    out["pwned"] = app.evaluate("window.__pwned === true")
    out["appBoard"] = app.evaluate("!!document.getElementById('board')")
    browser.close()
print("RESULT=" + json.dumps(out))
`;

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/`;
    const run = await new Promise((resolve, reject) => {
      const child = spawn('python', ['-c', PY, url]);
      let stdout = '';
      let stderr = '';
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (chunk) => { stdout += chunk; });
      child.stderr.on('data', (chunk) => { stderr += chunk; });
      child.on('error', reject);
      child.on('close', (status) => resolve({ status, stdout, stderr }));
    });
    assert.equal(run.status, 0, `Playwright falhou: ${run.stderr}`);
    const match = run.stdout.match(/RESULT=(\{.*\})/);
    assert.ok(match, `sem resultado do Playwright: ${run.stdout}`);
    const out = JSON.parse(match[1]);
    console.log('PLAYWRIGHT_RESULTS=' + JSON.stringify(out));
    assert.equal(out.allowed, true, 'script local permitido deve carregar');
    assert.equal(out.inlineRan, false, 'script inline deve ser bloqueado');
    assert.equal(out.handlerRan, false, 'event handler inline deve ser bloqueado');
    assert.equal(out.probe, 'local-ok');
    assert.ok(out.blocked.length >= 3, 'inline, handler e script externo devem ser bloqueados');
    assert.ok(out.blocked.some((m) => /evil\.js/.test(m)), 'script externo foi bloqueado pela CSP');
    assert.equal(out.frameAccessible, true, "frame-ancestors em <meta> é IGNORADO pelo navegador");
    assert.equal(out.pwned, false, 'save hostil não pode executar código');
    assert.equal(out.appBoard, true, 'o app real deve continuar funcionando');
  } finally {
    server.close();
  }
});
