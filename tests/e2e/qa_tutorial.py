"""QA do tutorial do assistente: briefing guiado, montagem e promoção.
Uso: python tests/e2e/qa_tutorial.py (lê homologacao/server.port) ou QA_PORT=<porta>."""
import os, sys
from playwright.sync_api import sync_playwright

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


def add(pg, term, item_id):
    pg.fill('#catQ', term)
    pg.wait_for_timeout(180)
    pg.click(f'#cat .item[data-add="{item_id}"]')
    pg.wait_for_timeout(250)
    pg.fill('#catQ', '')
    pg.wait_for_timeout(120)


def pair(pg, a, b):
    pg.click(a)
    pg.wait_for_timeout(120)
    pg.click(b)
    pg.wait_for_timeout(180)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(400)

    if not page.locator('#fases.show').count():
        page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    check('tutorial aparece em Comece por aqui', 'Primeiro dia como assistente' in page.inner_text('#fasesBody'))
    page.screenshot(path=os.path.join(OUT, 'tutorial-fases.png'), full_page=True)

    page.evaluate("document.querySelector('[data-play=\"f0-tutorial\"]').click()")
    page.wait_for_selector('#brief.show')
    check('briefing mostra passo a passo', 'Passo a passo do primeiro dia' in page.inner_text('#brief'))
    check('briefing explica a promoção', 'operador de montagem' in page.inner_text('#brief').lower())
    page.screenshot(path=os.path.join(OUT, 'tutorial-briefing.png'), full_page=True)
    page.evaluate("document.getElementById('bStart').click()")
    page.wait_for_timeout(300)
    check('tutorial entra na bancada', 'Tutorial' in page.inner_text('#phase'))
    check('botão de teste está ativo', page.is_visible('#bTest'))
    check('dificuldade travada no tutorial', page.eval_on_selector('#bDiff', 'el => el.disabled'))

    page.reload()
    page.wait_for_timeout(500)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(200)
    check('tutorial retoma após recarregar', 'Tutorial' in page.inner_text('#phase'))

    add(page, 'Computador de produção', 'pc')
    add(page, 'lente fixa', 'cam-fixa')
    add(page, 'Captura USB', 'cap-usb')
    add(page, 'Tripé de vídeo', 'tripe')
    add(page, 'Monitor 24', 'monitor')

    pair(page, '[data-uid^="local-tomada#"][data-port="out-ac-1"]', '[data-uid^="pc#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="local-tomada#"][data-port="out-ac-2"]', '[data-uid^="cam-fixa#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="cam-fixa#"][data-port="out-hdmi-1"]', '[data-uid^="cap-usb#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="cap-usb#"][data-port="out-usb-1"]', '[data-uid^="pc#"][data-port="in-usb-1"]')
    pair(page, '[data-uid^="pc#"][data-port="out-hdmi-1"]', '[data-uid^="monitor#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="local-tomada#"][data-port="out-ac-3"]', '[data-uid^="monitor#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="pc#"][data-port="out-rj45-1"]', '[data-uid^="local-internet#"][data-port="in-rj45-1"]')

    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(250)
    res = page.inner_text('#resBody')
    check('tutorial é concluído', 'No ar!' in res)
    check('promoção aparece no resultado', 'Promovido a Operador de montagem' in res)
    page.screenshot(path=os.path.join(OUT, 'tutorial-promocao.png'), full_page=True)

    page.evaluate("document.querySelector('#rClose').click()")
    page.wait_for_timeout(200)
    page.evaluate("document.getElementById('bCareer').click()")
    page.wait_for_selector('#career.show')
    check('carreira mostra Operador de montagem', 'Operador de montagem' in page.inner_text('#careerBody'))
    check('tutorial aparece no progresso da carreira', 'Primeiro dia como assistente' in page.inner_text('#careerBody'))
    check('cabeçalho carrega o cargo', page.get_attribute('#bCareer', 'title') == 'Operador de montagem')

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
