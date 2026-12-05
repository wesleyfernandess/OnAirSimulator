"""QA do ensaio com injeção de falhas (#4)."""
import os, sys
from playwright.sync_api import sync_playwright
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


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    seed_intro(page)
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(600)
    page.evaluate("localStorage.setItem('onair-fase-atual','f1-forum')")
    page.reload()
    page.wait_for_timeout(700)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(250)
    page.click('#bRehearsal')
    page.wait_for_timeout(300)
    check('painel de ensaio abre', page.is_visible('#rehearsalPanel'))
    check('relatório de base aparece', 'Ensaio de estabilidade' in page.inner_text('#rehearsalPanel'))
    boxes = page.locator('#rehearsalPanel [data-failure]')
    check('seis falhas podem ser injetadas', boxes.count() == 6, str(boxes.count()))
    page.locator('#rehearsalPanel [data-failure="bateria"]').check()
    page.wait_for_timeout(350)
    text = page.inner_text('#rehearsalPanel')
    check('falha injetada aparece no ensaio', page.locator('#rehearsalPanel').get_attribute('data-injected') == 'bateria', page.locator('#rehearsalPanel').get_attribute('data-injected'))
    check('ensaio informativo não altera estrelas', 'não muda estrelas' in text)
    page.screenshot(path=os.path.join(OUT, 'ensaio-falhas.png'), full_page=True)
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
