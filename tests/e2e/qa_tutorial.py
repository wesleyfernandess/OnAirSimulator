import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(os.environ.get('TEMP', '/tmp'), 'onair-evidencias')
os.makedirs(OUT, exist_ok=True)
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
    before = pg.locator('#board .dev').count()

    if pg.locator('#bFormacao').count():
        pg.click('#bFormacao'); pg.wait_for_timeout(120)
        pg.click('#formationMenu [data-formation=tutorial]'); pg.wait_for_timeout(200)
        check('tutorial registrado no hub', True)
    else:
        check('botao proprio do tutorial', pg.locator('#bTutorial').count() == 1)
        pg.click('#bTutorial'); pg.wait_for_timeout(200)
    check('painel do instrutor abre', pg.locator('#onair-tutorial').count() == 1)
    check('primeira etapa A1', 'Energia primeiro' in pg.locator('#onair-tutorial').inner_text())
    check('destaque de porta', pg.locator('.port.tut-hi').count() >= 1)
    pg.screenshot(path=os.path.join(OUT, 'tutorial-a1.png'))

    pg.click('.port[data-uid="outlet#1"][data-port="out-ac-1"]'); pg.wait_for_timeout(100)
    pg.click('.port[data-uid="cam#1"][data-port="in-ac-1"]'); pg.wait_for_timeout(250)
    check('acao real validada', 'Conexão correta' in pg.locator('#tutStatus').inner_text())
    pg.click('#tutNext'); pg.wait_for_timeout(200)
    check('progressao para A2', 'lente' in pg.locator('#onair-tutorial').inner_text().lower())
    progress = pg.evaluate("JSON.parse(localStorage.getItem('onair-tutorial-v1')||'{}')")
    check('progresso salvo', progress.get('step', 0) >= 1, str(progress))
    pg.screenshot(path=os.path.join(OUT, 'tutorial-a2.png'))

    pg.click('#tutExit'); pg.wait_for_timeout(250)
    check('painel fecha', pg.locator('#onair-tutorial').count() == 0)
    check('campanha restaurada', pg.locator('#board .dev').count() == before)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
