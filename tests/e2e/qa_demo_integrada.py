"""QA da integração local da demonstração esportiva no app."""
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
    for url, label in [(f'{BASE}/index.html?demo=production', 'url'), (f'{BASE}/index.html', 'button')]:
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.goto(url)
        page.wait_for_timeout(500)
        if label == 'button':
            page.evaluate("document.querySelectorAll('.modal.show').forEach(el => el.classList.remove('show'))")
            open_nav(page)
            page.click('#bSportsDemo')
            page.wait_for_timeout(400)
        check(f'{label}: demo esportiva aparece', page.locator('#onair-extra-module').count() == 1)
        text = page.inner_text('#onair-extra-module')
        check(f'{label}: rótulo de demonstração', 'Demonstração' in text or 'demo' in text.lower())
        check(f'{label}: câmeras e replay no painel', 'CAM' in text and 'replay' in text.lower())
        check(f'{label}: canvas renderiza', page.locator('#onair-extra-module canvas').count() >= 1)
        page.close()
    # A home deve abrir a mesma demo pelo card.
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.goto(f'{BASE}/index.html?home=1')
    page.wait_for_timeout(500)
    page.locator('#onair-home [data-action="demo"]').click()
    page.wait_for_timeout(400)
    check('home abre a demo esportiva', 'CAM' in page.inner_text('#onair-extra-module'))
    page.close()
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
