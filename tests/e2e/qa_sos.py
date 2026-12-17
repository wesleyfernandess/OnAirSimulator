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
        pg.click('#formationMenu [data-formation=sos]'); pg.wait_for_timeout(200)
        check('acessivel pelo hub de formacao', True)
    else:
        check('botao SOS injetado', pg.locator('#bSos').count() == 1 and pg.is_visible('#bSos'))
        pg.click('#bSos'); pg.wait_for_timeout(200)
    check('modal SOS abre', pg.locator('#sos.show').count() == 1)
    cards = pg.locator('#sos .sos-card').count()
    check('vinte chamados', cards == 20, str(cards))
    pg.screenshot(path=os.path.join(OUT, 'sos-lista.png'))

    pg.locator('#sos [data-start="cam-sem-energia"]').click(); pg.wait_for_timeout(250)
    check('painel de chamado abre', pg.locator('#onair-sos-panel').count() == 1)
    check('bancada do chamado', pg.locator('#board .dev[data-uid="cam#1"]').count() == 1)
    check('cabos plantados preservados', pg.locator('#wires path[data-cable]').count() >= 2)
    pg.screenshot(path=os.path.join(OUT, 'sos-chamado.png'))

    pg.click('#sCheck'); pg.wait_for_timeout(200)
    check('falha diagnosticada', pg.locator('#onair-sos-panel .reqs li.bad').count() >= 1)
    pg.click('.port[data-uid="tomada#1"][data-port="out-ac-1"]'); pg.wait_for_timeout(100)
    pg.click('.port[data-uid="cam#1"][data-port="in-ac-1"]'); pg.wait_for_timeout(200)
    pg.click('#sCheck'); pg.wait_for_timeout(250)
    check('correcao aprovada', pg.locator('#onair-sos-panel .reqs li.ok').count() >= 2)
    progress = pg.evaluate("JSON.parse(localStorage.getItem('onair-sos-v1')||'{}')")
    check('progresso salvo', 'cam-sem-energia' in (progress.get('completed') or {}))
    pg.screenshot(path=os.path.join(OUT, 'sos-resolvido.png'))

    pg.click('#sExit'); pg.wait_for_timeout(250)
    check('campanha restaurada', pg.locator('#board .dev:not(.fixed)').count() == before)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
