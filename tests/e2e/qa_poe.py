"""QA PoE no navegador: contrato, casos negativos e exercício da Academia."""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

SCRIPT = """async () => {
  const p = await import('/src/data/poe.js');
  const cat = {
    tomada: { ports: [{ id: 'out-ac-1', dir: 'out', type: 'ac' }] },
    sw: { ports: [{ id: 'in-ac-1', dir: 'in', type: 'ac', req: true }, { id: 'out-poe-1', dir: 'out', type: 'poe' }, { id: 'out-rj45-1', dir: 'out', type: 'rj45' }] },
    ap: { ports: [{ id: 'in-poe-1', dir: 'in', type: 'poe' }] },
  };
  const dev = (uid, type) => ({ uid, type, x: 0, y: 0 });
  const ok = { devices: [dev('t#1','tomada'), dev('sw#1','sw'), dev('ap#1','ap')], cables: [
    { id:'a', from:{uid:'t#1',port:'out-ac-1'}, to:{uid:'sw#1',port:'in-ac-1'}, type:'ac' },
    { id:'b', from:{uid:'sw#1',port:'out-poe-1'}, to:{uid:'ap#1',port:'in-poe-1'}, type:'poe' },
  ]};
  const broken = { devices: ok.devices, cables: [ok.cables[0]] };
  const good = p.poeAnalysis(cat, ok);
  const bad = p.poeAnalysis(cat, broken);
  let academy = false, academyWire = false, ex = null;
  try {
    const a = await import('/src/data/academy.js');
    ex = a.ACADEMY.find((x) => x.id === 'ptz-poe-ndi');
    academy = !!ex; academyWire = String(ex?.title || '').includes('PoE') && (ex?.steps || []).some((s) => String(s).includes('PoE'));
  } catch (e) {}
  return {
    contract: good.contract,
    good: good.ok,
    powered: good.powered.length,
    bad: bad.ok,
    badPowered: bad.powered.length,
    classification: [p.poeClassify('poe'), p.poeClassify('rj45'), p.poeClassify('dmx')].join(','),
    academy: !!ex,
    academyWire,
  };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 800})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    v = pg.evaluate(SCRIPT)
    check('contrato PoE no navegador', v['contract'] == 'onair.power.poe/1', v['contract'])
    check('energia remota funcionando', v['good'] and v['powered'] == 1)
    check('cabo desconectado não alimenta', v['badPowered'] == 0)
    check('classificação de portas', v['classification'] == 'power,data,control', v['classification'])
    if v['academy']:
        check('exercício da Academia preservado', v['academyWire'])
    else:
        print('INFO  Academia (#54) ausente no standalone; verificada na árvore combinada')
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
