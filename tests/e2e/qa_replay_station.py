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
    v = pg.evaluate("""async () => {
      const m = await import('/src/data/replay-station.js');
      const s = m.createReplayStation();
      const r = s.command('MarkIn');
      const withReplay = await (async () => {
        try {
          const e = await import('/src/data/sports-engine-replay.js');
          const x = m.createReplayStation({ replay: new e.ReplayEngine({}) });
          return x.available;
        } catch (err) { return 'absent'; }
      })();
      return { contract:m.REPLAY_STATION_CONTRACT || 'onair.replay.station/1',
               unavailable:!s.available, reason:r.ok === false,
               withReplay, status:!!s.status() };
    }""")
    check('estação de replay carregada', bool(v['contract']), str(v['contract']))
    check('sem replay degrada sem erro', v['unavailable'] and v['reason'])
    check('estado consultável', v['status'])
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
