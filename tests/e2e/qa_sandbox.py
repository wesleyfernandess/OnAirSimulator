"""QA do Sandbox: entrar, montar câmera + corte, chegar na internet, sair sem carreira.
Uso: python tests/e2e/qa_sandbox.py (lê homologacao/server.port) ou QA_PORT=<porta>."""
import os, sys
from playwright.sync_api import sync_playwright
from _nav import open_nav
from _seed import seed_intro

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)

BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def enter_bench(pg):
    pg.wait_for_timeout(400)
    if pg.locator('#fases.show').count():
        pg.evaluate("document.querySelector('[data-play=\"f1-forum\"]').click()")
        pg.wait_for_selector('#brief.show')
        pg.evaluate("document.getElementById('bStart').click()")
        pg.wait_for_timeout(300)


def pair(pg, a, b):
    pg.click(a)
    pg.wait_for_timeout(120)
    pg.click(b)
    pg.wait_for_timeout(180)


def add(pg, term):
    pg.fill('#catQ', term)
    pg.wait_for_timeout(180)
    pg.click('#cat .item')
    pg.wait_for_timeout(250)
    pg.fill('#catQ', '')
    pg.wait_for_timeout(120)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    seed_intro(page)
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    enter_bench(page)
    career_before = page.evaluate("localStorage.getItem('onair-carreira-v1')")

    open_nav(page)
    check('botão Sandbox visível', page.is_visible('#bSandbox'))
    page.evaluate("document.getElementById('bSandbox').click()")
    page.wait_for_selector('#sandbox.show')
    check('modal do Sandbox abre', page.locator('#sandbox.show').count() == 1)
    page.evaluate("document.querySelector('#sStart').click()")
    page.wait_for_timeout(350)
    check('Sandbox entra na bancada', 'Sandbox' in page.inner_text('#phase'))
    check('botão vira Testar montagem', 'Testar montagem' in page.inner_text('#bTest'))

    add(page, 'lente fixa')
    add(page, 'Mesa de corte 4')
    check('câmera adicionada ao sandbox', page.locator('[data-uid^="cam-fixa#"]').count() >= 1)
    check('corte adicionado ao sandbox', page.locator('[data-uid^="switcher#"]').count() >= 1)

    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-1"]', '[data-uid^="cam-fixa#"][data-port="in-ac-1"]')
    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-2"]', '[data-uid^="switcher#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="cam-fixa#"][data-port="out-hdmi-1"]', '[data-uid^="switcher#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="switcher#"][data-port="out-rj45-1"]', '[data-uid="local-internet#2"][data-port="in-rj45-1"]')

    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(250)
    check('diagnóstico aprova a montagem', 'Sinal chegando na internet' in page.inner_text('#resBody'))
    page.screenshot(path=os.path.join(OUT, 'sandbox-diagnostico.png'), full_page=True)

    page.evaluate("document.querySelector('#sToCampaign').click()")
    page.wait_for_timeout(300)
    check('sair volta para a campanha', 'Fase 1' in page.inner_text('#phase'))
    career_after = page.evaluate("localStorage.getItem('onair-carreira-v1')")
    check('sandbox não altera a carreira', career_before == career_after)
    check('bancada do sandbox é salva à parte', page.evaluate("!!localStorage.getItem('onair-sandbox-bancada-v1')"))

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    seed_intro(mobile)
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(f'{BASE}/index.html')
    enter_bench(mobile)
    mobile.evaluate("document.getElementById('bSandbox').click()")
    mobile.wait_for_selector('#sandbox.show')
    check('mobile: Sandbox abre', mobile.locator('#sandbox.show').count() == 1)
    mobile.screenshot(path=os.path.join(OUT, 'sandbox-mobile.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
