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
    for t in ['cam-fixa', 'cam-mirrorless', 'monitor']:
        pg.click(f'#cat .item[data-add={t}]'); pg.wait_for_timeout(100)
    devs = pg.locator('#board .dev:not(.fixed)')
    devs.nth(0).click(modifiers=['Shift']); devs.nth(1).click(modifiers=['Shift']); pg.wait_for_timeout(150)
    check('selecao para agrupar', pg.locator('#board .dev.sel').count() == 2)
    check('botao de agrupar disponivel', pg.locator('#onair-group-btn.show').count() == 1)
    if pg.locator('#onair-group-btn.show').count():
        pg.click('#onair-group-btn')
    else:
        pg.evaluate("dispatchEvent(new CustomEvent('onair:group:create', { detail: { uids: [...document.querySelectorAll('#board .dev.sel')].map(e => e.dataset.uid) } }))")
    pg.wait_for_timeout(250)
    check('grupo criado', pg.locator('#onair-groupchips .chip').count() == 1)
    check('chip mostra quantidade', pg.locator('#onair-groupchips .chip .badge').first.inner_text() == '2')

    name = pg.locator('#onair-groupchips .chip [data-name]')
    name.fill('Cinegrafia'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    check('nome personalizado', 'Cinegrafia' in pg.locator('#onair-groupchips .chip').inner_text())

    cables_before = pg.evaluate("() => { const id=localStorage.getItem('onair-fase-atual'); const r=JSON.parse(localStorage.getItem('onair-bancada-'+id)); return r?.state?.cables?.length ?? 0 }")
    pos_before = pg.evaluate("[...document.querySelectorAll('#board .dev:not(.fixed)')].slice(0,2).map(e => [parseFloat(e.style.left), parseFloat(e.style.top)])")
    pg.click('#onair-groupchips .chip [data-act=toggle]'); pg.wait_for_timeout(220)
    check('recolhimento esconde membros', pg.locator('#board .dev.group-hidden').count() == 2)
    check('chip recolhido mostra resumo', pg.locator('#onair-groupchips .chip').inner_text().find('2') >= 0)
    cables_after = pg.evaluate("() => { const id=localStorage.getItem('onair-fase-atual'); const r=JSON.parse(localStorage.getItem('onair-bancada-'+id)); return r?.state?.cables?.length ?? 0 }")
    check('cabos preservados no recolhimento', cables_before == cables_after, f'{cables_before}/{cables_after}')
    pg.click('#onair-groupchips .chip [data-act=toggle]'); pg.wait_for_timeout(220)
    check('expansao restaura posicoes', pg.evaluate("[...document.querySelectorAll('#board .dev:not(.fixed)')].slice(0,2).map(e => [parseFloat(e.style.left), parseFloat(e.style.top)])") == pos_before)

    a = devs.nth(0).locator('.hd').bounding_box()
    ax, ay = a['x'] + a['width']/2, a['y'] + a['height']/2
    pg.mouse.move(ax, ay); pg.mouse.down(); pg.mouse.move(ax+41, ay+21, steps=8); pg.mouse.up(); pg.wait_for_timeout(250)
    pos_after = pg.evaluate("[...document.querySelectorAll('#board .dev:not(.fixed)')].slice(0,2).map(e => [parseFloat(e.style.left), parseFloat(e.style.top)])")
    dx1 = pos_after[0][0]-pos_before[0][0]; dy1 = pos_after[0][1]-pos_before[0][1]
    dx2 = pos_after[1][0]-pos_before[1][0]; dy2 = pos_after[1][1]-pos_before[1][1]
    check('grupo move junto', dx1 == dx2 and dy1 == dy2, f'{dx1},{dy1} vs {dx2},{dy2}')

    pg.keyboard.press('Control+z'); pg.wait_for_timeout(250)
    pos_undo = pg.evaluate("[...document.querySelectorAll('#board .dev:not(.fixed)')].slice(0,2).map(e => [parseFloat(e.style.left), parseFloat(e.style.top)])")
    check('undo restaura posicoes do grupo', pos_undo == pos_before, str(pos_undo))
    check('undo desfaz o movimento, nao o expandir', pg.locator('#board .dev.group-hidden').count() == 0)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
