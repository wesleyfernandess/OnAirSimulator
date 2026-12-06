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
    check('botao Modo Livre existe', pg.locator('#bSandbox').count() == 1)
    pg.evaluate("document.getElementById('bSandbox').click()"); pg.wait_for_timeout(150)
    check('modal do sandbox abre', pg.locator('#sandbox.show').count() == 1)
    pg.evaluate("document.getElementById('sStart').click()"); pg.wait_for_timeout(250)
    check('sandbox inicia com fixos', pg.locator('#board .dev').count() >= 2, str(pg.locator('#board .dev').count()))
    check('diagnostico do sandbox aparece', 'Sinal' in pg.inner_text('#reqs') or 'Signal' in pg.inner_text('#reqs'))
    item = pg.locator('#cat .item[data-add=cam-fixa]')
    if item.count(): item.click(); pg.wait_for_timeout(150)
    check('catalogo livre permite equipamento', pg.locator('#board .dev').count() >= 3)
    before = pg.inner_text('#reqs')
    pg.evaluate("document.getElementById('bSandbox').click()"); pg.wait_for_timeout(150)
    pg.evaluate("document.getElementById('sExit').click()"); pg.wait_for_timeout(250)
    check('saida restaura campanha', pg.locator('#sandbox.show').count() == 0 and pg.locator('#board .dev').count() >= 1)
    pg.evaluate("document.getElementById('bTest')?.click()"); pg.wait_for_timeout(300)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
