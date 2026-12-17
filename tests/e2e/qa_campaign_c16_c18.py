"""QA da campanha C16–C18 como módulos isolados (importados no navegador).

O lote NÃO é integrado em BRIEFINGS/solutions.js: cards e briefing da UI continuam
intactos. Este QA valida no navegador real que os módulos carregam, que o i18n
pt/en/es é completo, que referências e alternativas passam no motor em fácil,
normal e profissional e que os negativos falham. Também confirma que a UI da main
não ganhou cards C16–C18 e que não há erro de console/página.

Uso: python tests/e2e/qa_campaign_c16_c18.py
Porta: QA_PORT=<porta> ou homologacao/server.port (padrão 8080).
Screenshots em homologacao/evidencias/. Imprime OK/FALHA e termina com 1 se houver falha.
"""
import json, os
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


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


PAGE_JS = """
async () => {
  const out = [];
  const add = (name, ok, info = '') => out.push({ name, ok: !!ok, info: String(info) });
  const camp = await import('/src/data/campaign-c16-c18.js');
  const sol = await import('/src/data/solutions-c16-c18.js');
  const { CATALOG, EQUIPMENT } = await import('/src/data/equipment.js');
  const { evaluate, bill, stars, findProblem, applyDifficulty } = await import('/src/engine/graph.js');
  const { DIFFICULTIES } = await import('/src/data/briefings.js');
  const { tx } = await import('/src/i18n/i18n.js');
  const phases = camp.CAMPAIGN_C16_C18;
  const ids = ['c16-congresso-hibrido', 'c17-casamento-externo', 'c18-comedia-clube'];
  const langs = ['pt', 'en', 'es'];
  const byId = Object.fromEntries(phases.map(p => [p.id, p]));
  const sets = [['ref', sol.REFERENCES_C16_C18], ['alt', sol.ALTERNATIVES_C16_C18]];

  add('módulo carrega no navegador', phases.length === 3);
  add('ids e ordem', phases.map(p => p.id).join(',') === ids.join(','));
  add('títulos em pt/en/es', ids.every(id => langs.every(l => {
    const v = byId[id]?.title; return v && typeof v[l] === 'string' && v[l].includes(' · ');
  })));

  const texts = [];
  for (const p of phases) {
    texts.push([`${p.id}.title`, p.title], [`${p.id}.client`, p.client], [`${p.id}.summary`, p.summary], [`${p.id}.chapter`, p.chapter]);
    p.rundown.forEach(([time, item, detail], i) => {
      texts.push([`${p.id}.rundown.${i}.item`, item], [`${p.id}.rundown.${i}.detail`, detail]);
    });
    p.notes.forEach((n, i) => texts.push([`${p.id}.notes.${i}`, n]));
    for (const r of p.requirements) texts.push([`${p.id}/${r.id}.label`, r.label], [`${p.id}/${r.id}.hint`, r.hint]);
  }
  const langKeys = langs.slice().sort().join(',');
  const bad = texts.filter(([path, v]) => !v || typeof v !== 'object' ||
    Object.keys(v).sort().join(',') !== langKeys ||
    !langs.every(l => typeof v[l] === 'string' && v[l].trim() && !/(R\\$|\\$\\s?\\d)/.test(v[l]) && !/r[ée]gie/i.test(v[l])));
  add('todo texto visível tem pt/en/es, sem $ + dígito e sem région', bad.length === 0, bad.slice(0, 3).map(x => x[0]).join(', '));
  add('tx() resolve en/es', tx(byId[ids[0]].title, 'en') === 'C16 · Hybrid conference with a remote speaker' &&
    tx(byId[ids[2]].title, 'es') === 'C18 · Show de comedia con pantalla y matriz');

  for (const id of ids) {
    const b = byId[id];
    const fixed = new Set(EQUIPMENT.filter(e => e.fixed).map(e => e.id));
    add(`${id}: venue fixo`, b.venue.every(v => fixed.has(v)));
    for (const [tag, set] of sets) {
      const fn = set[id];
      if (typeof fn !== 'function') { add(`${id}/${tag}: função presente`, false); continue; }
      const st = fn();
      const deviceOk = st.devices.every(d => CATALOG[d.type]);
      const byUid = new Map(st.devices.map(d => [d.uid, d]));
      const cableOk = st.cables.every(c => {
        const a = byUid.get(c.from.uid), z = byUid.get(c.to.uid);
        if (!a || !z) return false;
        const pa = CATALOG[a.type].ports.find(p => p.id === c.from.port);
        const pz = CATALOG[z.type].ports.find(p => p.id === c.to.port);
        return pa && pz && pa.dir === 'out' && pz.dir === 'in' && pa.type === pz.type && pa.type === c.type;
      });
      const ev = evaluate(CATALOG, st, b);
      const cost = bill(CATALOG, st).total;
      const scored = stars(CATALOG, st, b, { refCost: cost, mistakes: 0 });
      add(`${id}/${tag}: montagem e requisitos`, deviceOk && cableOk && ev.allOk, ev.reqs.filter(r => !r.ok).map(r => r.id).join(', '));
      add(`${id}/${tag}: verba e 3 estrelas`, cost <= b.budget && scored.stars === 3 && findProblem(CATALOG, st, b) === null, `${cost}/${b.budget}`);
    }
    const refCost = bill(CATALOG, sol.REFERENCES_C16_C18[id]()).total;
    for (const d of DIFFICULTIES) {
      const bb = applyDifficulty(b, d);
      const st = sol.REFERENCES_C16_C18[id]();
      const cost = bill(CATALOG, st).total;
      const scored = stars(CATALOG, st, bb, { refCost, mistakes: 0 });
      add(`${id}/${d.id}: referência aprovada`, cost <= bb.budget && scored.stars === 3, `${cost}/${bb.budget}`);
    }
    const noPower = sol.REFERENCES_C16_C18[id]();
    noPower.cables = noPower.cables.filter(c => c.type !== 'ac');
    const req = b.requirements.find(r => r.check.type === 'allActive');
    add(`${id}: negativo sem energia`, !!req && !evaluate(CATALOG, noPower, b).reqs.find(r => r.id === req.id).ok);
  }
  const broken = sol.REFERENCES_C16_C18[ids[0]]();
  const gone = new Set(broken.devices.filter(d => CATALOG[d.type].roles.includes('decoder')).map(d => d.uid));
  broken.devices = broken.devices.filter(d => !gone.has(d.uid));
  broken.cables = broken.cables.filter(c => !gone.has(c.from.uid) && !gone.has(c.to.uid));
  add('negativo: sem decoder o palestrante remoto falha',
    !evaluate(CATALOG, broken, byId[ids[0]]).reqs.find(r => r.id === 'remote').ok);

  return {
    checks: out,
    cards: document.querySelectorAll('[data-play^="c16-"], [data-play^="c17-"], [data-play^="c18-"]').length,
    catalog: document.getElementById('catCount')?.textContent || '',
  };
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(BASE)
    page.wait_for_timeout(500)

    result = page.evaluate(PAGE_JS)
    for c in result['checks']:
        check(c['name'], c['ok'], c['info'])
    check('cards C16–C18 ausentes da UI (módulos isolados)', result['cards'] == 0, str(result['cards']))
    check('catálogo da main intacto', 'equipamentos' in result['catalog'], result['catalog'][:60])
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))

    linhas = [('OK' if ok else 'FALHA') + '  ' + name + (f'  [{info}]' if info else '')
              for ok, name, info in RESULTS]
    page.evaluate("(s) => { let p = document.getElementById('qa-c16-c18'); if (!p) { p = document.createElement('pre'); p.id = 'qa-c16-c18'; p.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;max-height:90vh;overflow:auto;background:#fff;color:#111;padding:8px;font:11px monospace'; document.body.appendChild(p); } p.textContent = s; }",
                  '\n'.join(linhas))
    page.screenshot(path=os.path.join(OUT, 'campaign-c16-c18-module.png'), full_page=True)
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
