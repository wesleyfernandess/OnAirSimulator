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
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    check('modulo registrado', pg.evaluate("!!window.onairB1"))
    check('registrado no hub', pg.evaluate("(window.onairFormationModules||[]).some(m=>m.id==='b1')"))
    has_hub = pg.evaluate("!!document.getElementById('bFormacao')")
    if has_hub:
        pg.evaluate("document.getElementById('bFormacao')?.click()"); pg.wait_for_timeout(150)
        check('botao B1 no hub', pg.locator('[data-formation=b1]').count() == 1)
        pg.evaluate("document.querySelector('[data-formation=b1]')?.click()"); pg.wait_for_timeout(150)
    else:
        print('INFO  hub #56 ausente no standalone; abrindo modulo direto')
        pg.evaluate("window.onairB1.open()"); pg.wait_for_timeout(150)
    check('painel B1 aberto', pg.locator('#onair-b1-panel').count() == 1)
    check('duas fases no painel', pg.locator('#onair-b1-panel .b1-card').count() == 2)
    check('B1 visivel', 'B1 · Gravando um podcast' in (pg.locator('#onair-b1-panel').inner_text() or ''))
    check('B2 visivel', 'B2 · Reunião híbrida' in (pg.locator('#onair-b1-panel').inner_text() or ''))
    pg.evaluate("document.querySelector('[data-b1phase=b1-gravacao]')?.click()"); pg.wait_for_timeout(700)
    check('fase B1 selecionada', pg.evaluate("localStorage.getItem('onair-fase-atual')==='b1-gravacao'"))
    pg.evaluate("document.getElementById('bFases')?.click()"); pg.wait_for_timeout(200)
    check('fase B1 nos briefings', pg.locator('[data-play=b1-gravacao]').count() == 1)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
