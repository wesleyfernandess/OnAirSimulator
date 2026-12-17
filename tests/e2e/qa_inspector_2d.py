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
    item = pg.locator('#cat .item[data-add=cam-fixa]')
    if item.count(): item.click(); pg.wait_for_timeout(150)
    info = pg.locator('#board .dev .info')
    check('botao de inspecao existe', info.count() >= 1, str(info.count()))
    info.first.click(); pg.wait_for_timeout(250)
    check('inspector abre', pg.locator('#onair-inspector.show').count() == 1)
    text = pg.inner_text('#onair-inspector')
    check('mostra portas tecnicas', 'SDI' in text or 'HDMI' in text or 'Entradas' in text, text[:80])
    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    check('Escape fecha inspector', pg.locator('#onair-inspector.show').count() == 0)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
