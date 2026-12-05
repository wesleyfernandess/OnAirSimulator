"""QA das certificações internas na tela de carreira.
Uso: python tests/e2e/qa_certifications.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
import json, os, sys
from playwright.sync_api import sync_playwright
from _seed import INTRO, OPERATOR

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
    return {'version': 2, 'xp': 0, 'money': 0, 'cards': 1,
            'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in ids}}


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(500)
    page.evaluate("(c) => localStorage.setItem('onair-carreira-v1', JSON.stringify(c))", career(INTRO))
    page.reload()
    page.wait_for_timeout(600)
    page.evaluate("document.getElementById('bCareer').click()")
    page.wait_for_selector('#career.show')
    page.wait_for_timeout(250)
    body = page.inner_text('#careerBody')
    check('carreira mostra certificações', 'Certificações internas' in body)
    check('certificação de montagem aparece', 'Montagem básica' in body)
    check('A1-A8 valem 8/8', '8/8' in body)
    check('operador ainda pendente', 'Operador de montagem' in body and '0/2' in body)
    page.screenshot(path=os.path.join(OUT, 'carreira-certificacoes.png'), full_page=True)

    page.evaluate("document.getElementById('cClose').click()")
    page.wait_for_timeout(150)
    page.evaluate("(c) => localStorage.setItem('onair-carreira-v1', JSON.stringify(c))", career([INTRO[0]]))
    page.reload()
    page.wait_for_timeout(600)
    page.evaluate("document.getElementById('bCareer').click()")
    page.wait_for_selector('#career.show')
    page.wait_for_timeout(200)
    body = page.inner_text('#careerBody')
    check('progresso parcial 1/8', '1/8' in body)
    check('certificação não é dada com uma fase', '8/8' not in body)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
