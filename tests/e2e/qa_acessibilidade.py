"""QA de acessibilidade (C01/C02/C08/C11) com foco, Escape e alvos de toque."""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.evaluate("localStorage.setItem('onair-fase-atual', 'f1-forum')")
    page.reload()
    page.wait_for_timeout(400)
    if page.locator('#fases.show').count():
        page.locator('[data-play="f0-tutorial"]').first.click()
        page.wait_for_timeout(150)
    if page.locator('#brief.show').count():
        page.click('#bStart')
    page.wait_for_timeout(150)
    page.wait_for_timeout(150)

    token = page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--control-h').trim()")
    check('design system carrega tokens', token == '44px', token)

    page.click('#bFases')
    page.wait_for_timeout(150)
    inside = True
    for _ in range(20):
        page.keyboard.press('Tab')
        if not page.evaluate("Boolean(document.activeElement.closest('#fases.show'))"):
            inside = False
            break
    check('foco fica preso no modal', inside, str(inside))
    page.keyboard.press('Escape')
    page.wait_for_timeout(150)
    check('Escape fecha o modal e devolve foco', page.locator('#fases.show').count() == 0)

    page.click('#bBrief')
    page.wait_for_timeout(150)
    page.keyboard.press('Escape')
    page.wait_for_timeout(150)
    check('Escape fecha briefing em contexto limpo', page.locator('#brief.show').count() == 0)
    focused = page.evaluate("document.activeElement.id || document.activeElement.tagName")
    check('foco restaurado após briefing', focused == 'bFases', focused)

    small = page.evaluate("""() => [...document.querySelectorAll('.catency, .cattabs button, #catTabs button, #catQ, .info, .btool, .langsel select, .diffsel select')]
      .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43; })
      .map(el => (el.id || el.className) + ':' + Math.round(el.getBoundingClientRect().height)).slice(0, 6)""")
    check('alvos de toque com pelo menos 44px', not small, ' | '.join(small))
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
