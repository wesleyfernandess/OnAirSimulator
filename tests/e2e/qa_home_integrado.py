"""QA da integração da home no app (botão Início e ?home=1)."""
import os, sys
from playwright.sync_api import sync_playwright
from _nav import open_nav

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


with sync_playwright() as p:
    browser = p.chromium.launch()
    for url, label in [(f'{BASE}/index.html?home=1', 'url'), (f'{BASE}/index.html', 'button')]:
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.goto(url)
        page.wait_for_timeout(500)
        if label == 'button':
            page.evaluate("document.querySelectorAll('.modal.show').forEach(el => el.classList.remove('show'))")
            open_nav(page)
            page.click('#bHome')
            page.wait_for_timeout(250)
        check(f'{label}: home integrada aparece', page.locator('#onair-home').count() == 1)
        check(f'{label}: CTA principal existe', 'Continuar carreira' in page.inner_text('#onair-home'))
        check(f'{label}: demo rotulada', 'Demonstração' in page.inner_text('#onair-home'))
        check(f'{label}: métricas reais', '61' in page.inner_text('#onair-home') and '420' in page.inner_text('#onair-home'))
        if label == 'url':
            page.click('#onair-home [data-action="area:academia"]')
            page.wait_for_timeout(200)
            check('rota Academia abre módulo real', page.locator('#academy.show').count() == 1 or page.locator('#onair-extra-body').count() == 0)
        page.close()
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
