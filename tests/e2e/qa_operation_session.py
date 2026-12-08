"""QA da sessão operacional no navegador (módulos puros, sem DOM)."""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

SCRIPT = """async () => {
  const st = await import('/src/data/operation-stations.js');
  const sol = await import('/src/data/solutions.js');
  const br = await import('/src/data/briefings.js');
  const bench = sol.REFERENCES['f1-forum']();
  const s = st.createStationSession({ bench, phase: br.BRIEFINGS[0], phaseId: 'f1-forum', level: 3 });
  st.startClock(s); st.tick(s, 1000);
  const src = s.sources.find((x) => x.available);
  const preview = st.dispatch(s, { type: 'preview:set', sourceId: src.id });
  const cut = st.dispatch(s, { type: 'cut' });
  return {
    contract: s.contract,
    sources: s.sources.length,
    elapsed: s.clock.elapsed,
    preview: preview.ok,
    cut: cut.ok,
    program: s.operation.program,
    result: !!st.sessionResult(s),
    stations: st.STATION_IDS.length,
    levels: st.LEVEL_IDS.length,
    noReplay: typeof globalThis.onairSportsBridge === 'undefined',
  };
}"""

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 800})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    v = pg.evaluate(SCRIPT)
    check('contrato carregado no navegador', v['contract'] == 'onair.operation.stations/1', v['contract'])
    check('fontes derivadas da bancada', v['sources'] > 0, str(v['sources']))
    check('relógio operacional', v['elapsed'] > 0, str(v['elapsed']))
    check('preview e CUT', v['preview'] and v['cut'] and v['program'])
    check('resultado disponível', v['result'])
    check('11 módulos sem replay externo', v['stations'] == 7 and v['levels'] == 6 and v['noReplay'])
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
