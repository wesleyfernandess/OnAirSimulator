"""QA do teste prático de corte: sem resultado aprovado o cargo fica travado.
Uso: python tests/e2e/qa_corte.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
import os, sys
from playwright.sync_api import sync_playwright
from _seed import INTRO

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


def career(ids):
    return {'version': 2, 'xp': 2000, 'money': 0, 'cards': 1,
            'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in ids}}


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(500)
    page.evaluate("localStorage.clear()")
    page.evaluate("(c) => localStorage.setItem('onair-carreira-v1', JSON.stringify(c))", career([*INTRO, 'f1-forum', 'f6-futsal']))
    page.reload()
    page.wait_for_timeout(600)
    page.evaluate("document.getElementById('bCareer').click()")
    page.wait_for_selector('#career.show')
    page.wait_for_timeout(250)
    body = page.inner_text('#careerBody')
    check('sem teste de corte o cargo fica em Operador de montagem', 'Operador de montagem' in body and 'Operador de corte' not in body.split('Próximo cargo:')[0])
    check('carreira mostra o teste de corte pendente', 'Teste de corte pendente' in body)
    check('carreira aponta o simulador de corte', page.locator('#careerBody a[href*="simulador-corte"]').count() == 1)
    page.screenshot(path=os.path.join(OUT, 'carreira-corte-pendente.png'), full_page=True)

    page.evaluate("localStorage.setItem('onair-corte-v1', JSON.stringify({version:1,bestPct:90,bestHits:9,scored:10,passed:true,attempts:1,at:'2026-12-05T22:00:00.000Z'}))")
    page.reload()
    page.wait_for_timeout(600)
    page.evaluate("document.getElementById('bCareer').click()")
    page.wait_for_selector('#career.show')
    page.wait_for_timeout(250)
    body = page.inner_text('#careerBody')
    check('teste aprovado libera Operador de corte', 'Operador de corte' in body)
    check('carreira mostra o resultado aprovado', 'Teste de corte aprovado' in body and '90%' in body)
    page.screenshot(path=os.path.join(OUT, 'carreira-corte-aprovado.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
