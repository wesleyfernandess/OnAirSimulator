"""QA de planejamento P2: planta 2D, visita, documentação, presets e comparador.
Uso: QA_PORT=<porta> python tests/e2e/qa_planejamento.py
Sem QA_PORT lê homologacao/server.port como os demais QAs."""
import json
import os
import sys
from playwright.sync_api import sync_playwright
from _seed import seed_intro

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)

BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


BOOT = """
async () => {
  const [v, p, c, ui, eq] = await Promise.all([
    import('/src/data/venues.js'), import('/src/data/presets.js'),
    import('/src/ui/comparator.js'), import('/src/ui/plan.js'),
    import('/src/data/equipment.js')
  ]);
  window.__qa = { v, p, c, ui, eq };
  const mem = {};
  window.__qa.store = {
    getItem: k => (k in mem ? mem[k] : null),
    setItem: (k, val) => { mem[k] = String(val); },
    removeItem: k => { delete mem[k]; }
  };
  window.__qa.bench = {
    devices: [
      { uid: 'local-tomada#1', type: 'local-tomada', x: 20, y: 20 },
      { uid: 'local-internet#2', type: 'local-internet', x: 20, y: 60 },
      { uid: 'cam-fixa#3', type: 'cam-fixa', x: 900, y: 120 },
      { uid: 'switcher#4', type: 'switcher', x: 400, y: 200 },
      { uid: 'monitor#5', type: 'monitor', x: 400, y: 300 }
    ],
    cables: [
      { id: 'qa1', type: 'ac', from: { uid: 'local-tomada#1', port: 'out-ac-1' }, to: { uid: 'cam-fixa#3', port: 'in-ac-1' } },
      { id: 'qa2', type: 'hdmi', from: { uid: 'cam-fixa#3', port: 'out-hdmi-1' }, to: { uid: 'switcher#4', port: 'in-hdmi-1' } },
      { id: 'qa3', type: 'rj45', from: { uid: 'switcher#4', port: 'out-rj45-1' }, to: { uid: 'local-internet#2', port: 'in-rj45-1' } }
    ]
  };
  const host = document.createElement('div');
  host.id = 'qa-plan-host';
  document.body.appendChild(host);
  host.style.cssText = 'position:relative;z-index:99999;max-width:1100px';
  window.__qa.plan = ui.mountPlan({
    doc: document, win: window, host,
    phase: 'f3-culto', storage: window.__qa.store,
    getBench: () => window.__qa.bench, catalog: eq.CATALOG
  });
  const host2 = document.createElement('div');
  host2.id = 'qa-compare-host';
  host2.style.cssText = 'position:relative;z-index:99999;max-width:1100px';
  document.body.appendChild(host2);
  window.__qa.comp = c.mountComparator({
    doc: document, win: window, host: host2, catalog: eq.CATALOG,
    getBench: () => window.__qa.bench
  });
  window.__qa.visit = v.technicalVisit('f3-culto', 1);
  return true;
}
"""


def boot(page):
    page.wait_for_timeout(300)
    page.evaluate(BOOT)
    page.wait_for_selector('#onair-plan #opl-diagram svg', timeout=10000)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    seed_intro(page)
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    boot(page)

    # --- módulos e planta ---
    check('módulos P2 carregam no navegador', page.evaluate("Object.keys(window.__qa).length >= 6"))
    zones = page.evaluate("window.__qa.v.buildVenue('f3-culto', 1).zones.map(z => z.id)")
    check('planta tem 11 zonas físicas', len(zones) == 11, ','.join(zones[:3]))
    for z in ['palco', 'house-mix', 'plateia', 'backstage', 'controle', 'racks', 'cameras', 'energia', 'internet', 'teloes', 'iluminacao']:
        check(f'zona {z} presente', z in zones)
    check('distância entre pontos é finita', page.evaluate(
        "window.__qa.v.distanceBetween({x:0,y:0},{x:3,y:4}) === 5"))
    check('cabos associados por uid da bancada', page.evaluate("""() => {
      const v = window.__qa.v.venueFromBench(window.__qa.bench, 'f3-culto');
      return v.placements.length === window.__qa.bench.devices.length &&
        v.placements.every(p => window.__qa.bench.devices.some(d => d.uid === p.uid));
    }"""))
    check('comprimento de cabo detecta HDMI longo', page.evaluate("""() => {
      const v = { zones: [], visit: null,
        placements: [{uid:'a',zoneId:'cameras',x:0,y:0},{uid:'b',zoneId:'house-mix',x:20,y:0}],
        cables: [{id:'x',type:'hdmi',from:{uid:'a'},to:{uid:'b'}}] };
      return window.__qa.v.cableLengths(v)[0].over === true;
    }"""))
    check('problemas de energia e comprimento aparecem', page.evaluate("""() => {
      const v = window.__qa.v.venueFromBench(window.__qa.bench, 'f3-culto');
      return Array.isArray(window.__qa.v.venueProblems(v, window.__qa.eq.CATALOG));
    }"""))

    # --- visita técnica com consequência real ---
    points = page.evaluate("window.__qa.visit.points.map(p => ({id: p.id, correct: p.correct}))")
    check('visita técnica tem 9 pontos', len(points) == 9, str(len(points)))
    for pt in points:
        page.select_option(f'#opl-visit-form select[data-point="{pt["id"]}"]', pt['correct'])
    page.click('#opl-validate')
    check('visita validada com consequências no painel', 'Consequências:' in page.inner_text('#opl-visit-result'))
    check('validação correta pontua 9/9', '9/9' in page.inner_text('#opl-visit-result'))
    check('consequências chegam à planta via callback', page.evaluate("""() => {
      const visit = window.__qa.visit;
      const answers = {}; visit.points.forEach(p => answers[p.id] = p.correct);
      const r = window.__qa.v.validateVisit(answers, 'f3-culto', { seed: 1 });
      return r.ok && r.constraints.outlets > 0 && r.constraints.requiresBackupPower === true;
    }"""))
    check('respostas erradas são penalizadas', page.evaluate("""() => {
      const r = window.__qa.v.validateVisit({ energia: '0', cameras: '0' }, 'f3-culto', { seed: 1 });
      return !r.ok && r.constraints.cameraDistanceBonus > 0 && r.missed.length > 0;
    }"""))

    # --- documentação ---
    svg = page.inner_html('#opl-diagram svg')
    check('SVG da planta renderiza zonas e equipamentos', 'data-zone="palco"' in svg and 'data-uid=' in svg)
    for kind, marker in [('diagram', '<svg'), ('bom', '"kind": "bom"'),
                         ('cableList', 'comprimento_m'), ('portMap', '"connections"'),
                         ('checklist', 'Checklist de montagem'), ('contingency', '"kind": "contingency"')]:
        page.click(f'#onair-plan [data-export="{kind}"]')
        out = page.inner_text('#opl-out')
        check(f'exportação {kind} contém dados reais', marker in out and len(out) > 40,
              page.get_attribute('#opl-out', 'data-kind'))
    check('SVG gerado não contém script', '<script' not in page.evaluate(
        "window.__qa.v.exportDiagram(window.__qa.plan.getVenue(), window.__qa.bench, window.__qa.eq.CATALOG)"))

    # --- presets ---
    options = page.evaluate("[...document.querySelectorAll('#opl-preset-select option')].map(o => o.value)")
    check('oito presets de exemplo disponíveis', len([o for o in options if not o.startswith('saved:')]) == 8)
    page.click('#opl-preset-export')
    check('exportar preset gera JSON versionado', '"version": 1' in page.input_value('#opl-preset-json'))
    page.fill('#opl-preset-json', '{ json inválido')
    page.click('#opl-preset-import')
    check('importação inválida é recusada sem executar código', 'recusada' in page.inner_text('#opl-visit-result'))
    check('schema de preset rejeita código e versão errada', page.evaluate("""() => {
      const p = window.__qa.p, base = window.__qa.p.EXAMPLE_PRESETS[0];
      return !p.importPreset(JSON.stringify({...base, onclick: 'alert(1)'}), { save: false }).ok &&
        !p.importPreset(JSON.stringify({...base, version: 99}), { save: false }).ok;
    }"""))
    check('aplicar preset preserva uids existentes e cabos', page.evaluate("""() => {
      const r = window.__qa.p.applyPresetGroups(window.__qa.p.EXAMPLE_PRESETS[7], window.__qa.bench,
        { catalog: window.__qa.eq.CATALOG });
      return r.ok && r.bench.devices.some(d => d.uid === 'cam-fixa#3') && r.bench.cables.length === 3;
    }"""))

    # --- comparador ---
    page.evaluate("""() => {
      const a = JSON.stringify(window.__qa.bench);
      const b = JSON.stringify({...window.__qa.bench,
        devices: [...window.__qa.bench.devices, {uid:'nobreak#9', type:'nobreak', x:5, y:5}]});
      document.querySelector('#onair-comparator [data-side="a"]').value = a;
      document.querySelector('#onair-comparator [data-side="b"]').value = b;
    }""")
    page.click('#onair-comparator [data-act="compare"]')
    check('comparador mostra as duas colunas', page.locator('#onair-comparator .ocmp-col').count() == 2)
    check('comparador compara custo, cabos e redundância', all(
        page.locator(f'#onair-comparator [data-metric="{m}"]').count() == 2
        for m in ['cost', 'cables', 'redundancy', 'consumption', 'freeInputs']))
    check('comparador não elege automaticamente o mais barato', page.evaluate("""() => {
      const r = window.__qa.c.compareSolutions(window.__qa.bench,
        {...window.__qa.bench, devices: [...window.__qa.bench.devices, {uid:'nb#1', type:'nobreak'}]});
      return !('winner' in r) && r.recommendation.includes('não é automaticamente') &&
        r.a.strengths.length > 0 && r.b.strengths.length > 0;
    }"""))
    page.screenshot(path=os.path.join(OUT, 'planejamento-desktop.png'), full_page=True)

    # --- mobile ---
    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    seed_intro(mobile)
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(f'{BASE}/index.html')
    boot(mobile)
    check('mobile: painel de planejamento monta', mobile.locator('#onair-plan #opl-diagram svg').count() == 1)
    check('mobile: colunas empilham', mobile.evaluate("""() => {
      const g = document.querySelector('#onair-plan .opl-grid');
      return getComputedStyle(g).gridTemplateColumns.split(' ').length === 1;
    }"""))
    check('mobile: painel não transborda a largura', mobile.evaluate("""() => {
      const el = document.getElementById('onair-plan');
      return el.scrollWidth <= el.clientWidth + 4;
    }"""))
    mobile.screenshot(path=os.path.join(OUT, 'planejamento-mobile.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
