"""QA das seis fases novas de campanha (C1–C6): cards, briefing e catálogo completo.
Uso: python tests/e2e/qa_campaign2.py (lê homologacao/server.port) ou QA_PORT=<porta>.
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


EXTRA = ['f1-forum', 'c1-esports', 'c2-aula-magna', 'c3-feira-negocios', 'c4-show-acustico', 'c5-podcast-plateia']
CAREER = {
    'version': 2, 'xp': 6000, 'money': 0, 'cards': 1,
    'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in INTRO + OPERATOR + EXTRA},
}

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(500)
    page.evaluate("(c) => localStorage.setItem('onair-carreira-v1', JSON.stringify(c));", CAREER)
    page.reload()
    page.wait_for_timeout(700)

    if not page.locator('#fases.show').count():
        page.evaluate("document.getElementById('bFases').click()")
        page.wait_for_selector('#fases.show')
        page.wait_for_timeout(250)
    fases = page.inner_text('#fasesBody')
    titulos = ['E-sports com game feed e POV', 'Aula magna com telão e slides', 'Feira de negócios no pavilhão',
               'Show acústico com PA e gravador', 'Podcast ao vivo com plateia', 'Treinamento corporativo com encoder separado']
    for t in titulos:
        check(f'card novo: {t}', t in fases)
    for cid in ['c1-esports', 'c2-aula-magna', 'c3-feira-negocios', 'c4-show-acustico', 'c5-podcast-plateia', 'c6-treinamento-encoder']:
        check(f'jogável: {cid}', page.locator(f'[data-play="{cid}"]').count() == 1)
    page.screenshot(path=os.path.join(OUT, 'campanha2-fases.png'), full_page=True)

    page.evaluate("document.querySelector('[data-play=\"c1-esports\"]').click()")
    page.wait_for_selector('#brief.show')
    brief = page.inner_text('#brief')
    check('C1 abre briefing', 'E-sports com game feed e POV' in brief)
    check('C1 explica game feed', 'game feed' in brief.lower())
    page.evaluate("document.getElementById('bStart').click()")
    page.wait_for_timeout(350)
    check('C1 entra na bancada', 'C1' in page.inner_text('#phase'))
    check('C1 não é fase guiada', not page.eval_on_selector('#bDiff', 'el => el.disabled'))
    catcount = page.inner_text('#catCount')
    check('C1 tem catálogo completo', 'equipamentos' in catcount and 'etapa' not in catcount)
    page.fill('#catQ', 'POV')
    page.wait_for_timeout(250)
    check('C1 oferece câmera POV', page.locator('#cat .item[data-add="cam-pov"]').count() == 1)
    page.fill('#catQ', '')
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(OUT, 'campanha2-c1-bancada.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
