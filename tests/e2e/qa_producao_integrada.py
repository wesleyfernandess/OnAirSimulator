"""QA da produção integrada (P1)."""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(600)
    page.evaluate("""async () => {
      const mod = await import('/src/ui/production-flow.js');
      const host = document.createElement('section');
      host.id = 'qa-production-host';
      document.body.appendChild(host);
      window.__prod = mod.mountIntegratedProduction({ host, seed: 1, sport: 'futebol' });
    }""")
    page.wait_for_timeout(200)
    check('painel de produção integrada existe', page.locator('#onair-integrated-production').count() == 1)
    check('botão de demonstração aparece', 'Executar demonstração' in page.inner_text('#onair-integrated-production'))
    page.evaluate('window.__prod.run()')
    page.wait_for_timeout(300)
    text = page.inner_text('#onair-integrated-production')
    check('17 etapas ficam completas', page.locator('#onair-integrated-production .pf-step.ok').count() == 17,
          str(page.locator('#onair-integrated-production .pf-step.ok').count()))
    check('resultado técnico aparece', 'Estrelas' in text and 'Fontes' in text)
    check('fechamento financeiro aparece', 'Lucro' in text and '$' in text)
    check('competência aparece', 'Competência' in text)
    check('sem declarar integração externa real', 'Nenhuma integração externa real' in text)
    page.screenshot(path=os.path.join(OUT, 'producao-integrada-desktop.png'), full_page=True)

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    mobile.goto(f'{BASE}/index.html')
    mobile.wait_for_timeout(400)
    mobile.evaluate("""async () => {
      const mod = await import('/src/ui/production-flow.js');
      const host = document.createElement('section');
      document.body.appendChild(host);
      window.__prod = mod.mountIntegratedProduction({ host, seed: 1, sport: 'futsal' });
      window.__prod.run();
    }""")
    mobile.wait_for_timeout(250)
    check('mobile: painel sem overflow horizontal', mobile.evaluate('document.documentElement.scrollWidth') == 390,
          str(mobile.evaluate('document.documentElement.scrollWidth')))
    check('mobile: demo futsal passa', mobile.locator('.pf-step.ok').count() == 17,
          str(mobile.locator('.pf-step.ok').count()))
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
