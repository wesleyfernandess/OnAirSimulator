"""QA do cronômetro de montagem (#12) e do seletor de idioma (#10)."""
import os, sys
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


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    seed_intro(page)
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(600)
    page.evaluate("localStorage.setItem('onair-fase-atual','f1-forum')")
    page.reload()
    page.wait_for_timeout(700)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(250)

    check('cronômetro aparece no cabeçalho', page.is_visible('#assemblyTimer'))
    check('cronômetro começa em 00:00', '00:00' in page.inner_text('#assemblyTimer'))
    page.fill('#catQ', 'tripé')
    page.wait_for_timeout(250)
    page.click('#cat .item[data-add="tripe"]')
    page.wait_for_timeout(1400)
    text = page.inner_text('#assemblyTimer')
    check('cronômetro anda após o primeiro equipamento', '00:00' not in text, text)
    check('cronômetro usa o rótulo Montagem', 'Montagem' in text, text)
    page.screenshot(path=os.path.join(OUT, 'timer-montagem.png'))

    check('seletor de idioma existe', page.is_visible('#bLang'))
    page.select_option('#bLang', 'en')
    page.wait_for_timeout(250)
    check('idioma muda o html lang', page.get_attribute('html', 'lang') == 'en', page.get_attribute('html', 'lang'))
    check('idioma fica salvo', page.evaluate("localStorage.getItem('onair-lang')") == 'en')
    page.reload()
    page.wait_for_timeout(600)
    check('idioma persiste no reload', page.get_attribute('html', 'lang') == 'en')
    check('seletor restaura EN', page.input_value('#bLang') == 'en')
    page.click('#bFases')
    page.wait_for_timeout(350)
    fases_text = page.inner_text('#fasesBody')
    check('lista de fases traduz para inglês', 'phase 1' in fases_text.lower() or 'keynote' in fases_text.lower(), fases_text[:90])
    page.keyboard.press('Escape')
    page.wait_for_timeout(200)
    page.click('#bBrief')
    page.wait_for_timeout(300)
    brief_text = page.inner_text('#briefBody')
    check('briefing traduz para inglês', 'phase 1' in brief_text.lower() or 'keynote' in brief_text.lower(), brief_text[:90])
    page.keyboard.press('Escape')
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(OUT, 'idioma-en.png'))
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
