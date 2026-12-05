"""QA do lote de esportes: F17-F20 aparecem na campanha e abrem briefing.
Uso: python tests/e2e/qa_sports.py (lê homologacao/server.port) ou QA_PORT=<porta>."""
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


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(400)
    if not page.locator('#fases.show').count():
        page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    page.wait_for_timeout(300)
    body = page.inner_text('#fasesBody')
    check('capítulo Esportes aparece', 'Esportes' in body)
    for title in ['Vôlei no ginásio', 'Basquete com placar', 'Futebol regional', 'Kart no circuito']:
        check(f'card: {title}', title in body)
    page.screenshot(path=os.path.join(OUT, 'sports-fases.png'), full_page=True)

    page.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({version:1,xp:4000,money:0,cards:1,phases:{}}))")
    page.reload()
    page.wait_for_timeout(500)
    if not page.locator('#fases.show').count():
        page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    page.evaluate("document.querySelector('[data-play=\"f17-volei\"]').click()")
    page.wait_for_selector('#brief.show')
    brief = page.inner_text('#brief')
    check('F17 abre briefing', 'Vôlei no ginásio' in brief)
    check('F17 explica a TV da arbitragem', 'arbitragem' in brief.lower())
    page.screenshot(path=os.path.join(OUT, 'sports-f17.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
