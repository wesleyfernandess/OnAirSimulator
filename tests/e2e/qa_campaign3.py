"""QA das fases C7–C12: cards, briefing e catálogo completo.
Uso: python tests/e2e/qa_campaign3.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
import os, sys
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


BASE_IDS = ['f1-forum', 'c1-esports', 'c2-aula-magna', 'c3-feira-negocios', 'c4-show-acustico', 'c5-podcast-plateia', 'c6-treinamento-encoder',
            'c7-telejornal-gc', 'c8-festival-led', 'c9-movel-esportiva', 'c10-externa-4g', 'c11-formatura-telao']
CAREER = {'version': 2, 'xp': 7000, 'money': 0, 'cards': 1,
          'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in INTRO + OPERATOR + BASE_IDS}}

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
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
    titulos = ['Telejornal com GC, playback e teleprompter', 'Festival com painel LED, PA e retorno',
               'Unidade móvel esportiva com replay e GC', 'Live externa com transmissão por 4G',
               'Formatura com telão e câmera longe', 'Podcast de estúdio com IFB e gravação']
    for t in titulos:
        check(f'card novo: {t}', t in fases)
    for cid in ['c7-telejornal-gc', 'c8-festival-led', 'c9-movel-esportiva', 'c10-externa-4g', 'c11-formatura-telao', 'c12-podcast-ifb']:
        check(f'jogável: {cid}', page.locator(f'[data-play="{cid}"]').count() == 1)
    page.screenshot(path=os.path.join(OUT, 'campanha3-fases.png'), full_page=True)

    page.evaluate("document.querySelector('[data-play=\"c7-telejornal-gc\"]').click()")
    page.wait_for_selector('#brief.show')
    brief = page.inner_text('#brief')
    check('C7 abre briefing', 'Telejornal com GC' in brief)
    check('C7 explica teleprompter', 'teleprompter' in brief.lower())
    page.evaluate("document.getElementById('bStart').click()")
    page.wait_for_timeout(350)
    check('C7 entra na bancada', 'C7' in page.inner_text('#phase'))
    check('C7 não é fase guiada', not page.eval_on_selector('#bDiff', 'el => el.disabled'))
    check('C7 usa catálogo completo', 'etapa' not in page.inner_text('#catCount'))
    page.screenshot(path=os.path.join(OUT, 'campanha3-c7-bancada.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
