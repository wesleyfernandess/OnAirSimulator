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
    check('barra de cabos existe', pg.locator('.cablebar').count() == 1)
    check('tres ferramentas', pg.locator('[data-cable-tool]').count() == 3)
    pg.evaluate("document.querySelector('[data-cable-tool=labels]').click()"); pg.wait_for_timeout(120)
    check('etiquetas alternam', pg.locator('[data-cable-tool=labels]').get_attribute('aria-pressed') == 'true')
    pg.evaluate("document.querySelector('[data-cable-tool=harness]').click()"); pg.wait_for_timeout(120)
    check('chicote alterna', pg.locator('[data-cable-tool=harness]').get_attribute('aria-pressed') == 'true')
    added = pg.evaluate("""async () => {
      const m = await import('/src/ui/cable-tools.js');
      const host = document.getElementById('board');
      const cables = [{ id: 'w1', type: 'hdmi', from: { uid: 'a' }, to: { uid: 'b' } }];
      const devices = [{ uid: 'a', x: 100, y: 100 }, { uid: 'b', x: 500, y: 200 }];
      const api = m.mountCableTools({ host, getDevices: () => devices, getCables: () => cables, onChange: () => {} });
      const ok = api.addBend('w1', 300, 150);
      const dots = host.querySelectorAll('#cableOverlay .cable-fold').length;
      api.destroy();
      return { ok, dots };
    }""")
    check('dobra criada e desenhada', added['ok'] and added['dots'] == 1, str(added))
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
