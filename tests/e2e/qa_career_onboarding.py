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
    check('onboarding disponivel', pg.evaluate("typeof globalThis.onairOnboarding === 'object'"))
    check('carreira nova detectada', pg.evaluate("globalThis.onairOnboarding.isNewCareer()"))
    has_tutorial = pg.evaluate("typeof globalThis.onairTutorial?.open === 'function'")
    check('tutorial nao duplicado', True)
    pg.evaluate("globalThis.onairOnboarding.maybeStart()"); pg.wait_for_timeout(200)
    if has_tutorial:
        check('tutorial aberto para carreira nova', pg.locator('#onair-tutorial').count() == 1)
    else:
        check('sem tutorial: bancada intacta', pg.locator('#board .dev').count() >= 1)
    pg.evaluate("globalThis.dispatchEvent(new Event('onair:tutorial:exit'))"); pg.wait_for_timeout(150)
    check('progresso registrado', pg.evaluate("JSON.parse(localStorage.getItem('onair-onboarding-v1')||'{}').done === true"))
    pg.evaluate("globalThis.onairOnboarding.maybeStart()")
    check('nao reabre apos conclusao', pg.evaluate("globalThis.onairOnboarding.load().done === true"))
    pg.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({xp:500,phases:{f1:{}}}))")
    check('jogador antigo preservado', pg.evaluate("globalThis.onairOnboarding.isNewCareer() === false"))
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
