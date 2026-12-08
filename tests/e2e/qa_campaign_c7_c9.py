"""QA da campanha C7–C9 no navegador (Playwright/Chromium), sem pilha central.

Importa os módulos isolados via ES modules no próprio navegador e avalia as três
referências com o motor real (evaluate/bill/stars/findProblem). Não exige que as
fases estejam em BRIEFINGS/REFERENCES — isso é feito depois pelo orquestrador.

Uso: python tests/e2e/qa_campaign_c7_c9.py
Porta: QA_PORT=<porta> ou homologacao/server.port (padrão 8080).
Imprime OK/FALHA e termina com 1 se houver falha.
"""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
PORT = PORT or '8080'
BASE = f'http://127.0.0.1:{PORT}/'
IDS = ['c7-telejornal-gc', 'c8-festival-led', 'c9-movel-esportiva']

# Roda dentro da página: importa os módulos isolados e devolve só dados serializáveis.
PROBE = """async (ids) => {
  const [camp, sol, eq, graph, i18n] = await Promise.all([
    import('/src/data/campaign-c7-c9.js'),
    import('/src/data/solutions-c7-c9.js'),
    import('/src/data/equipment.js'),
    import('/src/engine/graph.js'),
    import('/src/i18n/i18n.js'),
  ]);
  const phases = Object.fromEntries(camp.CAMPAIGN_C7_C9.map(b => [b.id, b]));
  const out = [];
  for (const id of ids) {
    const b = phases[id];
    const state = sol.REFERENCES_C7_C9[id]();
    const ev = graph.evaluate(eq.CATALOG, state, b);
    const cost = graph.bill(eq.CATALOG, state).total;
    const bad = ev.reqs.filter(r => !r.ok).map(r => r.id);
    const diffs = [];
    for (const d of [{ id:'facil', budgetFactor:1.05, efficiencyDelta:0.10, mistakesDelta:2 },
                     { id:'normal', budgetFactor:1, efficiencyDelta:0, mistakesDelta:0 },
                     { id:'profissional', budgetFactor:0.97, efficiencyDelta:-0.05, zeroMistakes:true }]) {
      const db = graph.applyDifficulty(b, d);
      const s = graph.stars(eq.CATALOG, state, db, { refCost: cost, mistakes: 0 });
      diffs.push({ id: d.id, stars: s.stars, within: s.withinBudget, budget: db.budget, cost: s.cost });
    }
    const texts = [b.title, b.client, b.summary, b.chapter,
      ...b.rundown.flatMap(([, item, detail]) => [item, detail]),
      ...b.notes,
      ...b.requirements.flatMap(r => [r.label, r.hint])];
    const badText = texts.filter(v => !v || typeof v !== 'object' ||
      ['pt','en','es'].some(c => typeof v[c] !== 'string' || !v[c].trim() || /(R\\$|\\$\\s?\\d)/.test(v[c])) ||
      (v.pt.includes('house mix') && !v.en.includes('house mix')) ||
      (v.pt.includes('house mix') && !v.es.includes('house mix'))).length;
    out.push({ id, devices: state.devices.length, cables: state.cables.length,
      failed: bad, allOk: ev.reqs.every(r => r.ok), cost, budget: b.budget,
      problem: graph.findProblem(eq.CATALOG, state, b), diffs, badText,
      titleEn: i18n.tx(b.title, 'en') });
  }
  return out;
}"""

results = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE, wait_until='domcontentloaded')
    data = page.evaluate(PROBE, IDS)
    for row in data:
        ok = row['allOk'] and not row['failed'] and row['problem'] is None \
            and row['cost'] <= row['budget'] and row['badText'] == 0 \
            and len(row['diffs']) == 3 and all(d['stars'] == 3 and d['within'] and d['cost'] <= d['budget'] for d in row['diffs'])
        results.append((ok, row['id'], f"reqs={row['devices']}dev/{row['cables']}cab "
                                       f"custo={row['cost']}/{row['budget']} "
                                       f"falhas={row['failed']} texto={row['badText']} "
                                       f"diffs=" + ','.join(f"{d['id']}:{d['stars']}stars" for d in row['diffs'])))
    results.append((not errors, 'console/página', ' | '.join(errors[:2])))
    browser.close()

for ok, name, info in results:
    print(('OK    ' if ok else 'FALHA ') + name + f'  [{info}]', flush=True)
falhas = [r for r in results if not r[0]]
print(f'\n{len(results) - len(falhas)}/{len(results)} verificações OK')
raise SystemExit(1 if falhas else 0)
