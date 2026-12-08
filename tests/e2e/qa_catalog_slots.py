import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 800})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(350)
    v = pg.evaluate("""async () => {
      const m = await import('/src/data/catalog-slots.js');
      const s = m.createCatalogSlots();
      const known = s.slotsFor('cam-mirrorless');
      const none = s.slotsFor('mesa-som');
      const ok = s.attachAccessory({ devices:[{uid:'cam#1',type:'cam-mirrorless',x:0,y:0}], cables:[] }, 'cam#1', 'lens', 'lente');
      return { contract:m.CATALOG_SLOT_CONTRACT, known:known.length, none:none.length, attached:ok.ok,
               engine:Object.values(s.engine||{}).every(v=>v===null) };
    }""")
    check('contrato no navegador', v['contract'] == 'onair.catalog.slots/1', v['contract'])
    check('slots do host conhecido', v['known'] >= 2, str(v['known']))
    check('host sem slots', v['none'] == 0)
    check('acessÃ³rio anexado', v['attached'])
    check('sem motor concorrente instalado', v['engine'])
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)

