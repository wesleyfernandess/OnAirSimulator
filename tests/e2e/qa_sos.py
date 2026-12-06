"""QA do Plantão SOS: abrir chamado, diagnosticar, corrigir, avançar e sair.
Uso: python tests/e2e/qa_sos.py (lê homologacao/server.port) ou QA_PORT=<porta>."""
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
    career_before = page.evaluate("localStorage.getItem('onair-carreira-v1')")

    open_nav(page)
    check('botão SOS visível', page.is_visible('#bSos'))
    page.evaluate("document.getElementById('bSos').click()")
    page.wait_for_selector('#sos.show')
    check('modal do SOS abre', page.locator('#sos.show').count() == 1)
    check('SOS lista vinte chamados', page.locator('[data-sos-start]').count() == 20)
    check('SOS anuncia os vinte chamados', '20 chamados' in page.inner_text('#sosBody'))
    page.screenshot(path=os.path.join(OUT, 'sos-lista.png'), full_page=True)

    page.evaluate("document.querySelector('[data-sos-start=\"cam-sem-energia\"]').click()")
    page.wait_for_timeout(350)
    check('chamado abre na bancada', 'Câmera apagada' in page.inner_text('#phase'))
    check('botão vira Testar atendimento', 'Testar atendimento' in page.inner_text('#bTest'))

    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(200)
    check('chamado começa com falha', 'Ainda tem falha no caminho' in page.inner_text('#resBody'))
    page.evaluate("document.querySelector('#soRetry').click()")

    page.click('[data-uid="tomada#1"][data-port="out-ac-1"]')
    page.wait_for_timeout(120)
    page.click('[data-uid="cam#1"][data-port="in-ac-1"]')
    page.wait_for_timeout(220)
    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(200)
    check('correção resolve o chamado', 'Chamado resolvido!' in page.inner_text('#resBody'))
    page.screenshot(path=os.path.join(OUT, 'sos-resolvido.png'), full_page=True)

    page.evaluate("document.querySelector('#soNext').click()")
    page.wait_for_timeout(350)
    check('próximo chamado abre', 'Sem imagem no corte' in page.inner_text('#phase'))

    page.evaluate("document.getElementById('bSos').click()")
    page.wait_for_selector('#sos.show')
    check('modal oferece sair do SOS', page.locator('#soExit').count() == 1)
    page.evaluate("document.querySelector('#soExit').click()")
    page.wait_for_timeout(250)
    check('sair volta para a campanha', 'Fase 1' in page.inner_text('#phase'))
    career_after = page.evaluate("localStorage.getItem('onair-carreira-v1')")
    check('SOS não altera a carreira', career_before == career_after)

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    seed_intro(mobile)
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(f'{BASE}/index.html')
    enter_bench(mobile)
    mobile.evaluate("document.getElementById('bSos').click()")
    mobile.wait_for_selector('#sos.show')
    check('mobile: SOS abre', mobile.locator('#sos.show').count() == 1)
    mobile.screenshot(path=os.path.join(OUT, 'sos-mobile.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
