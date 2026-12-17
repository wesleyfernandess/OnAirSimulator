import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(200)
    for item in ['cam-fixa','monitor','local-tomada'][:3]:
        if pg.locator(f'#cat .item[data-add={item}]').count(): pg.click(f'#cat .item[data-add={item}]'); pg.wait_for_timeout(80)
    check('botao de rastreio existe', pg.locator('#board .dev [data-trace]').count() >= 1)
    pg.evaluate("document.querySelector('#board .dev [data-trace]').click()"); pg.wait_for_timeout(250)
    check('painel de rastreio abre', pg.locator('#onair-signal-trace.show').count() == 1)
    text = pg.inner_text('#onair-signal-trace')
    check('mostra resultado ou falta de caminho', 'internet' in text.lower(), text[:90])
    pg.evaluate("document.getElementById('traceClose').click()"); pg.wait_for_timeout(120)
    check('painel fecha', pg.locator('#onair-signal-trace.show').count() == 0)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
