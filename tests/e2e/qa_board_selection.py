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
    for item in ['cam-fixa','monitor','local-tomada'][:3]:
        if pg.locator(f'#cat .item[data-add={item}]').count(): pg.click(f'#cat .item[data-add={item}]'); pg.wait_for_timeout(80)
    devs = pg.locator('#board .dev:not(.fixed)')
    check('ha equipamentos para selecionar', devs.count() >= 2, str(devs.count()))
    devs.nth(0).click(modifiers=['Shift']); devs.nth(1).click(modifiers=['Shift']); pg.wait_for_timeout(150)
    check('shift-clique seleciona multiplos', pg.locator('#board .dev.sel').count() == 2, str(pg.locator('#board .dev.sel').count()))
    check('botoes de alinhamento habilitam', not pg.locator('[data-sel-action=alignL]').is_disabled())
    pg.click('[data-sel-action=alignL]'); pg.wait_for_timeout(200)
    lefts = pg.evaluate("[...document.querySelectorAll('#board .dev.sel')].map(e => parseFloat(e.style.left))")
    check('alinhamento iguala x', len(set(lefts)) == 1, str(lefts))
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
