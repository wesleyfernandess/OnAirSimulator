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
    before = pg.locator('#board .dev:not(.fixed)').count()
    if pg.locator('#bFormacao').count():
        pg.click('#bFormacao'); pg.wait_for_timeout(120)
        pg.click('#formationMenu [data-formation=academy]'); pg.wait_for_timeout(200)
        check('acessivel pelo hub de formacao', True)
    else:
        check('botao da academia injetado', pg.locator('#bAcademy').count() == 1 and pg.is_visible('#bAcademy'))
        pg.click('#bAcademy'); pg.wait_for_timeout(200)
    check('modal da academia abre', pg.locator('#academy.show').count() == 1)
    cards = pg.locator('#academy .ac-card').count()
    check('exercicios listados', cards == 20, str(cards))
    pg.screenshot(path=os.path.join(OUT, 'academia-lista.png'))

    pg.locator('#academy [data-start="energia-camera"]').click(); pg.wait_for_timeout(250)
    check('painel de pratica abre', pg.locator('#onair-academy-panel').count() == 1)
    check('bancada trocada pelo exercicio', pg.locator('#board .dev[data-uid="cam#1"]').count() == 1)
    check('nao duplicou equipamentos', pg.locator('#board .dev').count() == 2, str(pg.locator('#board .dev').count()))
    pg.screenshot(path=os.path.join(OUT, 'academia-exercicio.png'))

    pg.click('#acCheck'); pg.wait_for_timeout(200)
    bad = pg.locator('#onair-academy-panel .ac-reqs li.bad').count()
    check('verificacao aponta falha', bad >= 1, str(bad))
    pg.click('.port[data-uid="tomada#1"][data-port="out-ac-1"]'); pg.wait_for_timeout(100)
    pg.click('.port[data-uid="cam#1"][data-port="in-ac-1"]'); pg.wait_for_timeout(200)
    pg.click('#acCheck'); pg.wait_for_timeout(250)
    ok = pg.locator('#onair-academy-panel .ac-reqs li.ok').count()
    check('solucaoreference aprovada', ok >= 1, str(ok))
    progress = pg.evaluate("JSON.parse(localStorage.getItem('onair-academia-v1')||'{}')")
    check('progresso salvo', 'energia-camera' in (progress.get('completed') or {}))
    pg.screenshot(path=os.path.join(OUT, 'academia-concluida.png'))

    pg.click('#acExit'); pg.wait_for_timeout(250)
    check('painel fechado ao sair', pg.locator('#onair-academy-panel').count() == 0)
    check('campanha restaurada', pg.locator('#board .dev:not(.fixed)').count() == before, str(before))
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
