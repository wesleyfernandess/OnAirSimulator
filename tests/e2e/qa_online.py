"""QA do modo online sem Supabase configurado: visitante, aviso honesto e rankings vazios.
Uso: python tests/e2e/qa_online.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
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
    page.wait_for_timeout(700)

    check('botão Online visível', page.is_visible('#bOnline'))
    check('tela de fases oferece Conta online', page.is_visible('#fOnline'))
    page.click('#fOnline')
    page.wait_for_selector('#onlineModal.show')
    page.wait_for_timeout(250)
    texto = page.inner_text('#onlineBody')
    check('modal de conta abre', 'Conta online' in texto)
    check('declara modo visitante', 'modo visitante' in texto.lower())
    check('não finge login configurado', 'supabase ainda não foi configurado' in texto.lower())
    check('não exige e-mail sem configuração', page.locator('#onlineEmail').count() == 0)
    page.screenshot(path=os.path.join(OUT, 'online-visitante.png'), full_page=True)

    page.click('#onlineRank')
    page.wait_for_timeout(250)
    rank = page.inner_text('#onlineBody')
    check('rankings abrem', 'Rankings' in rank)
    check('rankings não inventam dados', 'ainda não estão disponíveis' in rank.lower())
    page.screenshot(path=os.path.join(OUT, 'online-rankings-vazio.png'), full_page=True)

    page.click('#onlineGuest')
    page.wait_for_timeout(200)
    check('continuar como visitante fecha', page.locator('#onlineModal.show').count() == 0)
    check('jogo continua jogável', page.is_visible('#bFases'))
    page.click('#bOnline')
    page.wait_for_selector('#onlineModal.show')
    check('botão do cabeçalho também abre', 'modo visitante' in page.inner_text('#onlineBody').lower())
    page.click('#onlineGuest')
    page.wait_for_timeout(150)

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(f'{BASE}/index.html')
    mobile.wait_for_timeout(600)
    check('mobile: acesso online fica na tela de fases', mobile.is_visible('#fOnline'))
    mobile.click('#fOnline')
    mobile.wait_for_selector('#onlineModal.show')
    mobile.wait_for_timeout(200)
    check('mobile: aviso visitante abre', 'modo visitante' in mobile.inner_text('#onlineBody').lower())
    mobile.screenshot(path=os.path.join(OUT, 'online-mobile.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
