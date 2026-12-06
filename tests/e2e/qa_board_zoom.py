"""QA do zoom independente da bancada 2D."""
import os, re, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def level(page):
    return int(re.sub(r'\D', '', page.inner_text('#zoomLevel')) or '0')


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.evaluate('localStorage.clear()')
    page.reload()
    page.wait_for_timeout(400)
    page.evaluate("document.querySelectorAll('.modal.show').forEach(el => el.classList.remove('show'))")
    page.evaluate("document.querySelector('[data-play=\"f1-forum\"]')?.click()")
    page.wait_for_timeout(200)
    page.evaluate("document.getElementById('bStart')?.click()")
    page.wait_for_timeout(250)
    for item in ['cam-fixa', 'monitor', 'local-tomada'][:3]:
        if page.locator(f'#cat .item[data-add="{item}"]').count():
            page.click(f'#cat .item[data-add="{item}"]')
            page.wait_for_timeout(80)

    check('controles de zoom presentes', all(page.locator(f'#{i}').count() == 1
          for i in ['bZoomIn', 'bZoomOut', 'bFitAll', 'bFitSelection', 'bZoomReset', 'zoomLevel']))
    check('zoom inicial 100%', level(page) == 100, str(level(page)))
    width0 = page.evaluate("document.getElementById('board').getBoundingClientRect().width")
    page.click('#bZoomIn')
    page.wait_for_timeout(150)
    check('botão + aumenta o zoom', level(page) == 120, str(level(page)))
    width1 = page.evaluate("document.getElementById('board').getBoundingClientRect().width")
    check('tabuleiro cresce junto', width1 > width0, f'{round(width0)}→{round(width1)}')
    page.click('#bZoomOut')
    page.wait_for_timeout(150)
    check('botão − volta a 100%', level(page) == 100, str(level(page)))

    # Coordenadas de ponteiro precisam ser convertidas: 60 px na tela = 40 px no tabuleiro a 150%.
    page.click('#bZoomIn'); page.click('#bZoomIn'); page.wait_for_timeout(120)
    check('zoom 140%', level(page) == 140, str(level(page)))
    dev = page.locator('#board .dev:not(.fixed)').first
    page.evaluate("document.getElementById('stage').scrollTo(0, 0)")
    page.wait_for_timeout(100)
    uid = dev.get_attribute('data-uid')
    before = page.evaluate("uid => window.OnAirBench.state.devices.find(d => d.uid === uid)?.x || 0", uid)
    head = dev.locator('.hd').bounding_box()
    page.mouse.move(head['x'] + 30, head['y'] + 22)
    page.mouse.down()
    page.mouse.move(head['x'] + 86, head['y'] + 22, steps=8)
    page.mouse.up()
    page.wait_for_timeout(200)
    after = page.evaluate("uid => window.OnAirBench.state.devices.find(d => d.uid === uid)?.x || 0", uid)
    check('arrasto respeita o zoom', 20 <= (after - before) <= 40, f'{before}→{after}')

    page.click('#bFitAll'); page.wait_for_timeout(150)
    check('enquadrar tudo mantém zoom válido', 50 <= level(page) <= 200, str(level(page)))
    page.click('#bZoomReset'); page.wait_for_timeout(150)
    check('reset volta a 100%', level(page) == 100, str(level(page)))
    page.keyboard.press('+'); page.wait_for_timeout(120)
    check('atalho + aumenta', level(page) == 120, str(level(page)))
    page.keyboard.press('0'); page.wait_for_timeout(120)
    check('atalho 0 restaura', level(page) == 100, str(level(page)))

    page.click('#bZoomIn'); page.wait_for_timeout(100)
    page.reload(); page.wait_for_timeout(500)
    check('zoom persiste após recarregar', level(page) == 120, str(level(page)))
    page.screenshot(path=os.path.join(OUT, 'bancada-zoom.png'), full_page=True)
    page.close()

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    mobile.goto(f'{BASE}/index.html')
    mobile.wait_for_timeout(400)
    check('mobile: controles visíveis', mobile.is_visible('#bZoomIn') and mobile.is_visible('#bZoomOut'))
    check('mobile: sem overflow', mobile.evaluate('document.documentElement.scrollWidth') <= 390)
    mobile.close()
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
