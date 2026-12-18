import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(150)
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(150)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("document.getElementById('bFases').click()"); pg.wait_for_timeout(120)
    inside = True
    for _ in range(20):
        pg.keyboard.press('Tab')
        if not pg.evaluate("Boolean(document.activeElement.closest('#fases.show'))"):
            inside = False; break
    check('foco preso no modal', inside)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
    check('Escape fecha o modal', pg.locator('#fases.show').count() == 0)
    pg.evaluate("document.getElementById('bBrief').click()"); pg.wait_for_timeout(120)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(120)
    check('Escape fecha briefing', pg.locator('#brief.show').count() == 0)
    focused = pg.evaluate("document.activeElement && document.activeElement.id")
    check('foco restaurado', focused == 'bFases', str(focused))
    m = b.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    m.goto(BASE + '/index.html'); m.wait_for_timeout(400)
    small = m.evaluate("""() => [...document.querySelectorAll('.catency,.cattabs button,#catQ,.info,.btool,.langsel select,.diffsel select')]
      .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43; })
      .map(el => (el.id || el.className) + ':' + Math.round(el.getBoundingClientRect().height)).slice(0,5)""")
    check('alvos de toque', not small, ' | '.join(small))
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
