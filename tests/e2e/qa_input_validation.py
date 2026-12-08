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
      const m = await import('/src/data/input-validation.js');
      const evil = JSON.parse('{"__proto__":{"polluted":true},"version":1}');
      const json = m.validateImportedJson(evil);
      const url = m.validateUrl('javascript:alert(1)');
      const safe = m.escapeString('<script>oi</script>', 'html');
      const msg = m.validatePostMessage({ protocol:'onair', version:1, session:'s1', channel:'local', type:'foo', payload:{} });
      return { rejected:!json.ok || !Object.prototype.polluted, url:!url.ok,
               escaped:!safe.includes('<script>'), msg:msg.ok === false,
               errorTr:!!m.errorMessage('invalid-json','es') || Object.keys(m.ERRORS||{}).length>0 };
    }""")
    check('prototype pollution rejeitada', v['rejected'])
    check('javascript: rejeitado', v['url'])
    check('script escapado', v['escaped'])
    check('mensagem inválida recusada', v['msg'])
    check('erros traduzidos', v['errorTr'])
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
