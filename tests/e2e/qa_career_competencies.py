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
      const c = await import('/src/data/career.js');
      const cert = await import('/src/data/certifications.js');
      const i = await import('/src/data/intro.js');
      const list = cert.CERTIFICATIONS || cert.CERTIFICATES || [];
      const internal = list.every((x) => x.internal === true || x.scope === 'internal');
      const disclaimer = list.every((x) => x.disclaimer && x.disclaimer.pt && x.disclaimer.en && x.disclaimer.es);
      return { roles:c.CAREER_ROLES.length, certs:list.length, internal, disclaimer,
               intro:(i.INTRO || i.INTRO_PHASES || []).length, launcher:!!document.getElementById('bCarreira') };
    }""")
    check('cargos carregados', v['roles'] == 6, str(v['roles']))
    check('certificações internas', v['certs'] == 10 and v['internal'], str(v['certs']))
    check('aviso pt/en/es', v['disclaimer'])
    check('intro A1-A8 presente', v['intro'] == 8, str(v['intro']))
    check('sem launcher próprio', not v['launcher'])
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
