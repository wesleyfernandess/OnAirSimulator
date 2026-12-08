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
      const m = await import('/src/data/saves-integrity.js');
      const e = m.exportSave({ version:3, xp:10, money:0 });
      const i = m.importSave(e.text);
      const bad = m.importSave('{"version":3,');
      const evil = JSON.parse('{"__proto__":{"polluted":true},"version":3}');
      const val = m.validateSave(evil);
      return { exported:e.ok, imported:i.ok, xp:i.value?.xp,
               bad:!bad.ok, polluted:!val.ok || !Object.prototype.polluted,
               warn:!!m.issueMessage(val.warnings?.[0]||{code:'X','vars':{}},'es') };
    }""")
    check('exporta e importa', v['exported'] and v['imported'] and v['xp'] == 10)
    check('JSON truncado rejeitado', v['bad'])
    check('prototype pollution bloqueada', v['polluted'])
    check('aviso traduzido', v['warn'])
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
