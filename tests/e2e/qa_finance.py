"""QA do fechamento financeiro no resultado (#16) e do recorde do cronômetro (#12)."""
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright
from _seed import seed_intro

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


def reference(phase):
    code = ("import {REFERENCES} from './src/data/solutions.js';"
            f"console.log(JSON.stringify(REFERENCES[{phase!r}]()))")
    out = subprocess.check_output(['node', '--input-type=module', '-e', code], cwd=ROOT, text=True)
    return json.loads(out)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    seed_intro(page)
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(600)
    bench = {'state': reference('f1-forum'), 'seen': True}
    page.evaluate("([b]) => { localStorage.setItem('onair-bancada-f1-forum', JSON.stringify(b)); localStorage.setItem('onair-fase-atual','f1-forum'); localStorage.setItem('onair-inventario-v1', JSON.stringify({version:1, items:[{id:'notebook', qty:1, unitValue:800}]})); }", [bench])
    page.reload()
    page.wait_for_timeout(700)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(250)
    check('bancada de referência carregada', page.locator('#board .dev').count() >= 5, f"{page.locator('#board .dev').count()} equipamentos")
    # Um equipamento novo inicia o cronômetro como no fluxo real do jogador.
    page.fill('#catQ', 'tripé')
    page.wait_for_timeout(250)
    page.click('#cat .item[data-add="tripe"]')
    page.wait_for_timeout(1200)
    page.click('#bTest')
    page.wait_for_timeout(2200)
    check('resultado da fase abre', page.locator('#result.show').count() == 1)
    body = page.inner_text('#resBody')
    check('fechamento financeiro aparece', 'Fechamento da produção' in body)
    check('receita do cachê aparece', 'Cachê do evento' in body)
    check('despesa de equipamento aparece', 'Equipamento locado' in body)
    check('lucro e margem aparecem', 'Lucro da produtora' in body and 'margem' in body)
    check('tempo de montagem aparece no resultado', 'Tempo de montagem' in body)
    check('patrimônio próprio reduz o custo', 'Patrimônio próprio' in body and 'Economia de' in body)
    page.screenshot(path=os.path.join(OUT, 'resultado-financeiro.png'), full_page=True)
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
