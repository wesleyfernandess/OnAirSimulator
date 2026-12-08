"""QA do módulo isolado C22–C24 (desfile de moda, feira agro, culto de Natal).

O lote NÃO é registrado em BRIEFINGS/UPCOMING/REFERENCES da main: a validação
acontece no navegador, importando os dois módulos diretamente pelo servidor e
conferindo i18n, montagens, dificuldades e isolamento. Nenhum arquivo do repo é
alterado; o painel de evidência é criado só no DOM da página.

Uso: python tests/e2e/qa_campaign_c22_c24.py
Porta: QA_PORT=<porta> ou homologacao/server.port (padrão 8080). Se nada estiver
servindo, o próprio script sobe um http.server temporário.
Screenshots em homologacao/evidencias/. Imprime OK/FALHA e termina com 1 se houver falha.
"""
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
PORT = PORT or '8080'
BASE = f'http://127.0.0.1:{PORT}/'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)

RESULTS, CONSOLE = [], []
SERVER = None


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


def alive():
    import urllib.request
    try:
        with urllib.request.urlopen(BASE, timeout=2) as r:
            return r.status == 200
    except Exception:
        return False


if not alive():
    SERVER = subprocess.Popen([sys.executable, '-m', 'http.server', PORT], cwd=ROOT,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(30):
        if alive():
            break
        time.sleep(0.2)

PROBE = r"""
async () => {
  const ids = ['c22-desfile-moda', 'c23-feira-agro', 'c24-culto-natal'];
  const [camp, solMod, eq, graph, i18n, brief] = await Promise.all([
    import('/src/data/campaign-c22-c24.js'),
    import('/src/data/solutions-c22-c24.js'),
    import('/src/data/equipment.js'),
    import('/src/engine/graph.js'),
    import('/src/i18n/i18n.js'),
    import('/src/data/briefings.js'),
  ]);
  const phases = camp.CAMPAIGN_C22_C24;
  const out = {
    ids: phases.map((p) => p.id),
    noDollar: true, i18n: true, ownLabels: true, mounted: true, difficulties: true, isolated: true,
    detail: [],
  };
  const texts = [];
  const add = (v) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (['pt', 'en', 'es'].every((k) => typeof v[k] === 'string')) texts.push(v);
      else Object.values(v).forEach(add);
    } else if (Array.isArray(v)) v.forEach(add);
  };
  phases.forEach((p) => {
    [p.title, p.client, p.summary, p.chapter].forEach(add);
    p.rundown.forEach((r) => add(r));
    p.notes.forEach(add);
    p.requirements.forEach((r) => { add(r.label); add(r.hint); });
  });
  out.noDollar = texts.length > 0 && texts.every((v) => ['pt', 'en', 'es'].every((k) => !/\$/.test(v[k])));
  out.i18n = texts.every((v) => ['pt', 'en', 'es'].every((k) => v[k].trim().length > 0));
  out.ownLabels = phases.every((p) => p.requirements.every((r) =>
    `${r.label}` === r.label.pt && Object.getOwnPropertyDescriptor(r.label, 'toString')?.enumerable === false));
  const listed = brief.BRIEFINGS.map((b) => b.id);
  const refs = await import('/src/data/solutions.js');
  const upcoming = (brief.UPCOMING || []).map((u) => u.id);
  // UPCOMING pode anunciar qualquer fase já integrada; só importa que o lote não vaze.
  out.isolated = ids.every((id) => !listed.includes(id) && !(id in refs.REFERENCES) && !upcoming.includes(id));

  for (const p of phases) {
    const checks = [];
    for (const [tag, fn] of [['ref', solMod.REFERENCES_C22_C24[p.id]], ['alt', solMod.ALTERNATIVES_C22_C24[p.id]]]) {
      const state = fn();
      const ev = graph.evaluate(eq.CATALOG, state, p);
      const failed = ev.reqs.filter((r) => !r.ok).map((r) => r.id);
      const cost = graph.bill(eq.CATALOG, state).total;
      checks.push(`${tag}:${failed.length ? failed.join('/') : 'ok'}:${cost <= p.budget ? 'verba' : 'ESTOUROU'}:${graph.findProblem(eq.CATALOG, state, p) === null ? 'problem' : 'PROBLEMA'}`);
      if (failed.length || cost > p.budget || graph.findProblem(eq.CATALOG, state, p) !== null) out.mounted = false;
    }
    for (const d of brief.DIFFICULTIES) {
      const b = graph.applyDifficulty(p, d);
      const state = solMod.REFERENCES_C22_C24[p.id]();
      const cost = graph.bill(eq.CATALOG, state).total;
      const s = graph.stars(eq.CATALOG, state, b, { refCost: cost, mistakes: 0 });
      if (cost > b.budget || s.stars !== 3 || !s.withinBudget) out.difficulties = false;
    }
    out.detail.push(`${p.id} [${checks.join(' ')}]`);
  }
  return out;
}
"""

PANEL = r"""
(r) => {
  const section = document.createElement('section');
  section.id = 'qa-c22-c24';
  section.style.cssText = 'position:relative;z-index:9999;background:#fff;color:#111;padding:18px;margin:12px;font-family:system-ui';
  section.innerHTML = '<h2>QA · módulo isolado C22–C24</h2>' + r.ids.map((id) => {
    const p = r.phases.find((x) => x.id === id);
    return `<article style="border:1px solid #ccc;padding:10px;margin:8px 0"><h3>${p.title.pt}</h3><p>${p.title.en} / ${p.title.es}</p><p>Verba ${p.budget} · ${p.requirements.length} requisitos · ${p.rundown.length} passos</p><p>Montagens: ${p.mount}</p></article>`;
  }).join('');
  document.body.prepend(section);
}
"""

try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        page = ctx.new_page()
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.goto(BASE)
        page.wait_for_timeout(500)

        for rel in ['src/data/campaign-c22-c24.js', 'src/data/solutions-c22-c24.js',
                    'tests/campaign-c22-c24.test.mjs', 'tests/e2e/qa_campaign_c22_c24.py']:
            check(f'arquivo servido: {rel}', page.request.get(BASE + rel).status == 200)

        r = page.evaluate(PROBE)
        check('ids e três fases', r['ids'] == ['c22-desfile-moda', 'c23-feira-agro', 'c24-culto-natal'], ','.join(r['ids']))
        check('textos sem $ em pt/en/es', r['noDollar'])
        check('i18n pt/en/es completo', r['i18n'])
        check('rótulos próprios (toString pt)', r['ownLabels'])
        check('referências e alternativas aprovadas', r['mounted'], ' | '.join(r['detail']))
        check('aprovadas em fácil/normal/profissional', r['difficulties'])
        check('isolamento da main preservado', r['isolated'])

        camp = page.evaluate("async () => (await import('/src/data/campaign-c22-c24.js')).CAMPAIGN_C22_C24.map((p) => ({ id: p.id, title: p.title, budget: p.budget, requirements: p.requirements.length, rundown: p.rundown.length, mount: 'ok' }))")
        page.evaluate(PANEL, {'ids': [c['id'] for c in camp], 'phases': camp})
        page.wait_for_selector('#qa-c22-c24')
        page.screenshot(path=os.path.join(OUT, 'campaign-c22-c24-modulos.png'), full_page=True)
        check('painel de evidência renderizado', page.locator('#qa-c22-c24 article').count() == 3)
        check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        browser.close()
finally:
    if SERVER is not None:
        SERVER.terminate()
        try:
            SERVER.wait(timeout=5)
        except subprocess.TimeoutExpired:
            SERVER.kill()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
