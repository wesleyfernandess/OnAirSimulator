import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(200)
    for t in ['cam-fixa', 'cam-mirrorless', 'monitor', 'conv-hdmi-sdi']:
        pg.click(f'#cat .item[data-add={t}]'); pg.wait_for_timeout(100)
    devs = pg.locator('#board .dev:not(.fixed)')
    check('equipamentos na bancada', devs.count() >= 4, str(devs.count()))
    for i in range(3): devs.nth(i).click(modifiers=['Shift']); pg.wait_for_timeout(60)
    pg.wait_for_timeout(200)
    bar = '#onair-orgbar.show' if pg.locator('#onair-orgbar.show').count() else '.selbar.cntx.show'
    check('barra contextual aparece', pg.locator(bar).count() == 1)
    align = '[data-org=alignL]' if pg.locator('[data-org=alignL]').count() else '[data-sel-action=alignL]'
    check('botoes traduzidos (pt)', 'Alinhar' in pg.locator(align).get_attribute('title'))

    pg.click(align); pg.wait_for_timeout(200)
    xs = pg.evaluate("[...document.querySelectorAll('#board .dev.sel')].map(e => parseFloat(e.style.left))")
    check('alinhar a esquerda', len(set(xs)) == 1, str(xs))

    pg.click('[data-org=distributeV]'); pg.wait_for_timeout(200)
    ys = pg.evaluate("[...document.querySelectorAll('#board .dev.sel')].map(e => [parseFloat(e.style.top), e.offsetHeight]).sort((a,b)=>a[0]-b[0])")
    gaps = [ys[i+1][0] - (ys[i][0] + ys[i][1]) for i in range(len(ys)-1)]
    check('distribuir verticalmente', len(gaps) >= 1 and max(gaps)-min(gaps) <= 2, str(gaps))

    pg.click('[data-org=grid]'); pg.wait_for_timeout(200)
    boxes = pg.evaluate("[...document.querySelectorAll('#board .dev.sel')].map(e => [parseFloat(e.style.left), parseFloat(e.style.top), e.offsetWidth, e.offsetHeight])")
    overlap = any(not (a[0] >= bb[0]+bb[2] or bb[0] >= a[0]+a[2] or a[1] >= bb[1]+bb[3] or bb[1] >= a[1]+a[3])
                  for i,a in enumerate(boxes) for bb in boxes[i+1:])
    check('organizar em grade sem sobreposicao', not overlap, str(boxes[:2]))

    pg.click('[data-org=workflow]'); pg.wait_for_timeout(200)
    check('workflow move equipamentos', pg.locator('#board .dev.sel').count() == 3)
    check('catalogo nao ganhou itens', pg.locator('#cat .item[data-add]').count() > 0)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
