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
    for _ in range(2):
        pg.click('#cat .item[data-add=cam-fixa]'); pg.wait_for_timeout(120)
    devs = pg.locator('#board .dev:not(.fixed)')
    check('dois cards para arrastar', devs.count() >= 2, str(devs.count()))
    a, m = devs.nth(0), devs.nth(1)

    def drag(target_dx, target_dy, keys=None, observe=False):
        box = m.locator('.hd').bounding_box()
        sx, sy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        if keys:
            for k in keys: pg.keyboard.down(k)
        pg.mouse.move(sx, sy); pg.mouse.down()
        pg.mouse.move(sx + target_dx, sy + target_dy, steps=8)
        pg.wait_for_timeout(80)
        guides = pg.locator('#onair-guides .guide').count() if observe else -1
        pg.mouse.up(); pg.wait_for_timeout(120)
        if keys:
            for k in reversed(keys): pg.keyboard.up(k)
        return guides

    la = float(a.evaluate('e => parseFloat(e.style.left)'))
    ta = float(a.evaluate('e => parseFloat(e.style.top)'))
    lm = float(m.evaluate('e => parseFloat(e.style.left)'))
    tm = float(m.evaluate('e => parseFloat(e.style.top)'))
    guides = drag(round(la - lm) + 4, round(ta - tm), observe=True)
    check('guia aparece durante arrasto', guides >= 1, str(guides))
    lm2 = float(m.evaluate('e => parseFloat(e.style.left)'))
    check('borda esquerda alinhada', abs(lm2 - la) <= 2, f'{lm2} vs {la}')
    check('guia some ao soltar', pg.locator('#onair-guides .guide').count() == 0)

    pg.keyboard.press('g'); pg.wait_for_timeout(100)
    badge = pg.locator('#onair-guides .magnet-badge').inner_text()
    check('tecla G desativa magnetismo', 'desativ' in badge.lower(), badge)
    lm = float(m.evaluate('e => parseFloat(e.style.left)'))
    guides = drag(23, 41, observe=True)
    check('sem guia com magnetismo desativado', guides == 0, str(guides))
    lm2 = float(m.evaluate('e => parseFloat(e.style.left)'))
    check('snap à grade permanece', lm2 % 20 == 0, str(lm2))
    pg.keyboard.press('g'); pg.wait_for_timeout(80)

    lm = float(m.evaluate('e => parseFloat(e.style.left)'))
    guides = drag(round(la - lm) + 4, 0, keys=['Alt'], observe=True)
    check('Alt suspende temporariamente', guides == 0, str(guides))

    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
