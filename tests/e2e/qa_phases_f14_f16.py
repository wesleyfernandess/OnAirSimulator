import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 800})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(350)
    pg.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({version:2,xp:30000,money:0,cards:1,phases:{}}))")
    pg.reload(); pg.wait_for_timeout(500)
    pg.evaluate("document.getElementById('bFases')?.click()"); pg.wait_for_timeout(200)
    for pid in ['f14-entrevista', 'f15-podcast-4', 'f16-congresso']:
        check(f'{pid} jogável', pg.locator(f'[data-play={pid}]').count() == 1)
    v = pg.evaluate("""async () => {
      const p = await import('/src/data/phases-f14-f16.js');
      const s = await import('/src/data/solutions-f14-f16.js');
      const b = await import('/src/data/briefings.js');
      const ids = p.PHASES_F14_F16.map(x => x.id);
      const i18n = p.PHASES_F14_F16.every(x => ['pt','en','es'].every(c =>
        x.title[c] && x.summary[c] && x.rundown.every(r => r[1][c] && r[2][c]) &&
        x.requirements.every(r => r.label[c] && r.hint[c])));
      return { ids:i18n, list:ids.join(','), refs:Object.keys(s.SOLUTIONS_F14_F16).length,
               inBriefings:ids.every(id => b.BRIEFINGS.some(x => x.id === id)),
               upcoming:b.UPCOMING.map(x => x.id).join(',') };
    }""")
    check('i18n completo', v['ids'])
    check('três referências', v['refs'] == 3, str(v['refs']))
    check('registradas nos briefings', v['inBriefings'])
    check('UPCOMING sem fase anunciada', len(pg.evaluate("() => (window.__upcoming||[])")) == 0)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
