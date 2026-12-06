"""QA do modo Academia: abrir, errar, corrigir, concluir, avançar e sair.
Uso: python tests/e2e/qa_academy.py (lê homologacao/server.port) ou QA_PORT=<porta>.
Screenshots em homologacao/evidencias/."""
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


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    seed_intro(page)
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    enter_bench(page)

    open_nav(page)
    check('botão Academia visível', page.is_visible('#bAcademy'))
    page.evaluate("document.getElementById('bAcademy').click()")
    page.wait_for_selector('#academy.show')
    check('modal da Academia abre', page.locator('#academy.show').count() == 1)
    check('Academia lista os 21 exercícios', page.locator('[data-start]').count() == 21,
          f"{page.locator('[data-start]').count()} exercícios")
    check('contador começa em 0/21', '0/21 concluídos' in page.inner_text('#academyBody'))
    page.screenshot(path=os.path.join(OUT, 'academia-lista.png'), full_page=True)

    page.evaluate("document.querySelector('[data-start=\"energia-camera\"]').click()")
    page.wait_for_timeout(400)
    check('exercício entra na bancada', 'Energia antes do sinal' in page.inner_text('#phase'))
    check('botão vira Conferir exercício', 'Conferir exercício' in page.inner_text('#bTest'))

    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(200)
    check('teste inicial reprova', 'Ainda falta um passo' in page.inner_text('#resBody'))
    page.evaluate("document.querySelector('#aRetry').click()")

    page.click('[data-uid="tomada#1"][data-port="out-ac-1"]')
    page.wait_for_timeout(150)
    page.click('[data-uid="cam#1"][data-port="in-ac-1"]')
    page.wait_for_timeout(250)
    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(200)
    check('solução aprova o exercício', 'Exercício concluído!' in page.inner_text('#resBody'))
    page.screenshot(path=os.path.join(OUT, 'academia-concluida.png'), full_page=True)

    page.evaluate("document.querySelector('#aNext').click()")
    page.wait_for_timeout(400)
    check('próximo exercício abre', 'Da câmera ao corte' in page.inner_text('#phase'))

    page.evaluate("document.getElementById('bAcademy').click()")
    page.wait_for_selector('#academy.show')
    check('contador avança para 1/21', '1/21 concluídos' in page.inner_text('#academyBody'))
    check('modal oferece sair da Academia', page.locator('#aExit').count() == 1)
    page.evaluate("document.querySelector('#aExit').click()")
    page.wait_for_timeout(300)
    check('sair volta para a fase da campanha', 'Fase 1' in page.inner_text('#phase'))

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    seed_intro(mobile)
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(f'{BASE}/index.html')
    enter_bench(mobile)
    mobile.evaluate("document.getElementById('bAcademy').click()")
    mobile.wait_for_selector('#academy.show')
    check('mobile: Academia abre', mobile.locator('#academy.show').count() == 1)
    mobile.screenshot(path=os.path.join(OUT, 'academia-mobile.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
