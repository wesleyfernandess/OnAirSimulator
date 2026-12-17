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
    check('catalogo possui camera mirrorless', pg.locator('#cat .item[data-add=cam-mirrorless]').count() == 1)
    pg.evaluate("document.querySelector('#cat .item[data-add=cam-mirrorless]').click()"); pg.wait_for_timeout(200)
    slots = pg.locator('#board .dev .eq-slots')
    check('slots aparecem no card', slots.count() >= 1, str(slots.count()))
    check('camera incompleta mostra 3 slots', slots.first.locator('.eq-slot').count() == 3, str(slots.first.locator('.eq-slot').count()))
    first = slots.first.locator('.eq-slot').first
    first.click(); pg.wait_for_timeout(250)
    check('slot preenchido ao clicar', pg.locator('#board .dev .eq-slot.filled').count() >= 1)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
