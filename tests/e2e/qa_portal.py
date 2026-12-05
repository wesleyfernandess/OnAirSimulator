"""QA do portal de homologacao com Playwright/Chromium.
Uso: python -m http.server <porta> (raiz) e QA_PORT=<porta> python tests/e2e/qa_portal.py.
Grava screenshots em homologacao/evidencias/."""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA = json.load(open(os.path.join(ROOT, 'homologacao', 'data.json'), encoding='utf-8'))
EQ = DATA['counts']['equipment']
PHASES = DATA['counts']['phases']
TESTS = f"{DATA['tests']['pass']}/{DATA['tests']['pass'] + DATA['tests']['fail']}"
PORT = os.environ.get('QA_PORT')
if not PORT:
    port_file = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(port_file):
        PORT = open(port_file, encoding='utf-8').read().strip()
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
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 1000})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/homologacao/index.html')
    page.wait_for_selector('#metrics .metric')
    page.wait_for_timeout(500)

    check('portal carrega', 'Homologação' in page.title())
    metrics = page.inner_text('#metrics')
    check('métrica de equipamentos', str(EQ) in metrics)
    check('métrica de fases', str(PHASES) in metrics)
    check('métrica de certificações', 'certificações' in metrics.lower())
    check('métrica de portas do motor', 'portas' in metrics.lower())
    check(f'testes {TESTS}', TESTS in metrics)
    page.screenshot(path=os.path.join(OUT, 'portal-desktop.png'), full_page=True)

    page.click('button[data-tab="equipment"]')
    page.wait_for_timeout(250)
    check('aba equipamentos abre', page.is_visible('#equipGrid'))
    check('filtro de departamentos existe', page.is_visible('#equipDept'))
    check('resumo mostra departamentos', 'departamentos' in page.inner_text('#equipSummary').lower())
    page.select_option('#equipKind', 'professional')
    page.wait_for_timeout(250)
    eq = page.inner_text('#equipGrid')
    check('filtro Equipe separa profissionais', 'Cinegrafista' in eq and 'Câmera PTZ' not in eq)
    page.select_option('#equipKind', 'all')
    page.select_option('#equipDept', 'video')
    page.wait_for_timeout(250)
    eq = page.inner_text('#equipGrid')
    check('filtro Vídeo e Broadcast', 'Câmera PTZ' in eq and 'Técnico de áudio' not in eq)
    page.fill('#equipSearch', 'ptz')
    page.wait_for_timeout(250)
    eq = page.inner_text('#equipGrid')
    check('busca do portal encontra PTZ', 'Câmera PTZ' in eq)
    check('contador filtra', f'de {EQ}' in page.inner_text('#equipCount').lower())
    page.screenshot(path=os.path.join(OUT, 'portal-equipamentos.png'), full_page=True)
    page.fill('#equipSearch', '')
    page.select_option('#equipDept', 'all')
    page.wait_for_timeout(250)
    page.screenshot(path=os.path.join(OUT, 'portal-inventario.png'), full_page=True)

    page.click('button[data-tab="phases"]')
    page.wait_for_timeout(250)
    phases = page.inner_text('#phaseGrid')
    check('fase 5 no portal', 'Show com câmeras longe da house mix' in phases)
    check('fase 10 no portal', 'Debate eleitoral' in phases)
    check('referência validada', 'referência ok' in phases.lower())
    page.screenshot(path=os.path.join(OUT, 'portal-fases.png'), full_page=True)

    page.click('button[data-tab="issues"]')
    page.wait_for_timeout(500)
    issues = page.inner_text('#issuesBody')
    check('aba issues oficiais abre', page.is_visible('#issuesBody') and 'Issues oficiais' in page.inner_text('#tab-issues'))
    check('matriz mostra as 12 issues', all(f'#{n}' in issues for n in range(2, 29) if n in [2,4,5,10,12,16,17,20,22,23,26,28]))
    check('issue PTZ/NDI/PoE aparece', '#22' in issues and 'PTZ' in issues)
    check('link da issue oficial existe', page.locator('#issuesBody a[href*="github.com/wesleyfernandess/OnAirSimulator/issues/"]').count() >= 12)
    page.screenshot(path=os.path.join(OUT, 'portal-issues.png'), full_page=True)

    page.click('button[data-tab="tests"]')
    page.wait_for_timeout(400)
    check('aba testes mostra node', str(DATA['tests']['pass']) in page.inner_text('#nodeTests'))
    check('evidência visual carregada', page.locator('#evidenceGrid img').first.evaluate('img => img.complete && img.naturalWidth > 0'))

    page.click('button[data-tab="dev"]')
    page.wait_for_timeout(250)
    check('backlog aparece', 'AUTO-001' in page.inner_text('#backlogBody'))

    page.click('button[data-tab="review"]')
    page.wait_for_timeout(200)
    page.check('[data-review="game"]')
    check('checklist local responde', '1/7' in page.inner_text('#reviewState'))

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(f'{BASE}/homologacao/index.html')
    mobile.wait_for_selector('#metrics .metric')
    mobile.wait_for_timeout(300)
    check('mobile: portal carrega', mobile.is_visible('#metrics'))
    check('mobile: tabs visíveis', mobile.is_visible('button[data-tab="equipment"]'))
    mobile.screenshot(path=os.path.join(OUT, 'portal-mobile.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
