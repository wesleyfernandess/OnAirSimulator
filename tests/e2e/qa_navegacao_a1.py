"""QA da correção estrutural da navegação na fase A1."""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


with sync_playwright() as p:
    browser = p.chromium.launch()
    for w, h, tag in [(1440, 900, 'desktop'), (390, 844, 'mobile')]:
        page = browser.new_page(locale='pt-BR', viewport={'width': w, 'height': h})
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.goto(f'{BASE}/index.html')
        page.wait_for_timeout(400)
        page.evaluate("document.querySelectorAll('.modal.show').forEach(el => el.classList.remove('show'))")
        page.evaluate("document.querySelector('[data-play=\"f0-tutorial\"]')?.click()")
        page.wait_for_timeout(200)
        page.evaluate("document.getElementById('bStart')?.click()")
        page.wait_for_timeout(300)

        check(f'{tag}: catálogo sem launchers', page.locator('#cat .catency, #cat .onair-nav__item').count() == 0)
        check(f'{tag}: anti-go botão Ferramentas', page.is_visible('#bFerramentas'))
        first = page.locator('#cat .item').first
        top = first.bounding_box()['y'] if first.count() else 9999
        check(f'{tag}: primeiro equipamento visível', top < h, str(round(top)))
        count = page.locator('#cat .item').count()
        check(f'{tag}: A1 mostra poucos equipamentos', 3 <= count <= 8, str(count))
        check(f'{tag}: sem overflow', page.evaluate('document.documentElement.scrollWidth') <= w + 1)
        page.screenshot(path=os.path.join(OUT, f'navegacao-a1-{tag}.png'), full_page=True)

        page.click('#bFerramentas')
        page.wait_for_timeout(120)
        groups = page.locator('#onair-nav-list [data-nav-group]').count()
        check(f'{tag}: drawer com áreas e ferramentas', groups >= 5, str(groups))
        check(f'{tag}: cinco áreas presentes', all(page.locator(f'#onair-nav-list [data-nav-group="{g}"]').count() == 1
              for g in ['Carreira', 'Academia', 'Simuladores', 'Produtora', 'Modo Livre']))
        page.click('#onair-nav-close')
        check(f'{tag}: drawer fecha', page.locator('#onair-nav-drawer').get_attribute('hidden') is not None)
        page.close()
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
