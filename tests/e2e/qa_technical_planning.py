"""QA de import no navegador do módulo puro de planejamento técnico.

Uso: python3 -m http.server 8793 (na raiz) e depois
     QA_PORT=8793 python3 tests/e2e/qa_technical_planning.py
Verifica import ES no navegador, saídas da bancada F1, i18n e os três negativos.
"""
import os
import sys
from playwright.sync_api import sync_playwright

PORT = os.environ.get('QA_PORT', '8793')
BASE = f'http://localhost:{PORT}/index.html'
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


BOOT = """
async () => {
  const [tp, sol, eq, ports] = await Promise.all([
    import('/src/data/technical-planning.js'),
    import('/src/data/solutions.js'),
    import('/src/data/equipment.js'),
    import('/src/data/ports.js')
  ]);
  window.__tp = { tp, sol, eq, ports };
  window.__tp.bench = sol.referenceF1();
  return true;
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 800})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(BASE, wait_until='domcontentloaded')
    page.evaluate(BOOT)

    api = page.evaluate("Object.keys(window.__tp.tp).sort()")
    check('import ES no navegador expõe a API', all(k in api for k in [
        'venueLimits', 'cableLimitsFor', 'materialList', 'cableList',
        'technicalVisit', 'validateVisit', 'planSummary', 'floorPlan']), ','.join(api[:5]))

    base = page.evaluate("""() => {
      const {tp, eq, bench} = window.__tp;
      const s = tp.planSummary(bench, {phase:'f1-forum', catalog:eq.CATALOG});
      return {ok:s.ok, warnings:s.warnings.map(w=>w.code), items:s.totals.items,
        cables:s.totals.cables, total:s.totals.total, zones:tp.VENUE_ZONES.length,
        limit:tp.venueLimits('f1-forum').hdmi};
    }""")
    check('F1: resumo sem avisos', base['ok'] and not base['warnings'], str(base['warnings']))
    check('F1: materiais e cabos vêm da bancada',
          base['items'] == 23 and base['cables'] == 26, f"{base['items']}/{base['cables']}")
    check('planta 2D tem 11 zonas e limite HDMI 10 m', base['zones'] == 11 and base['limit'] == 10)

    visit = page.evaluate("""() => {
      const {tp} = window.__tp;
      const v = tp.technicalVisit('f1-forum', {seed:1});
      const answers = Object.fromEntries(v.points.map(p=>[p.id, p.correct]));
      const r = tp.validateVisit(answers, 'f1-forum', {seed:1});
      return {points:v.points.length, ok:r.ok, score:r.score, outlets:r.constraints.outlets};
    }""")
    check('visita técnica 9/9 no navegador',
          visit['points'] == 9 and visit['ok'] and visit['score'] == 1 and visit['outlets'] == 3,
          str(visit))

    i18n = page.evaluate("""() => {
      const {tp} = window.__tp;
      const pt = tp.technicalVisit('f1-forum', {seed:1, locale:'pt'}).points[0].title;
      const en = tp.technicalVisit('f1-forum', {seed:1, locale:'en'}).points[0].title;
      const es = tp.technicalVisit('f1-forum', {seed:1, locale:'es'}).points[0].title;
      return {pt, en, es};
    }""")
    check('i18n pt/en/es no navegador',
          i18n['pt'] != i18n['en'] and i18n['pt'] != i18n['es'] and bool(i18n['en'] and i18n['es']),
          str(i18n))

    negatives = page.evaluate("""() => {
      const {tp, eq, bench} = window.__tp;
      const one = {devices:[{uid:'cam#1', type:'cam-fixa', x:1, y:1}], cables:[]};
      const longHdmi = {devices:bench.devices, cables:[{id:'x', type:'hdmi',
        from:{uid:'cam-fixa#8', port:'out-hdmi-1'}, to:{uid:'interface#16', port:'in-hdmi-1'}}]};
      const cable = tp.cableList(longHdmi, eq.CATALOG, {lengths:{x:25}})[0];
      const noOutlet = tp.planSummary(one, {phase:'f1-forum',
        venue:{zones:[{id:'energia', outlets:0}], measurements:{outlets:0}}});
      const missing = tp.planSummary({devices:[{uid:'ghost#1', type:'nao-existe', x:1, y:1}], cables:[]},
        {phase:'custom'});
      return {over:cable.over, length:cable.length,
        noOutlet:noOutlet.warnings.some(w=>w.code==='venue-without-outlet'),
        missing:missing.warnings.some(w=>w.code==='missing-material')};
    }""")
    check('negativo: cabo acima do limite', negatives['over'] and negatives['length'] == 25)
    check('negativo: venue sem tomada', negatives['noOutlet'])
    check('negativo: material ausente', negatives['missing'])
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))

    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
raise SystemExit(1 if falhas else 0)
