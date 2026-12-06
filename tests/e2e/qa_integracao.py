"""QA de integração real: comparador, editor e evidência do ciclo."""
import json, os, subprocess, sys
SAMPLE = subprocess.check_output(
    ['node', '--input-type=module', '-e',
     "import {sampleScenario} from './src/data/scenario-schema.js'; process.stdout.write(JSON.stringify(sampleScenario()))"],
    cwd=os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')), encoding='utf-8').strip()
from playwright.sync_api import sync_playwright
from _nav import open_nav

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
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
    # Carreira com fase concluída libera a referência no comparador.
    page.evaluate("localStorage.setItem('onair-fase-atual', 'f1-forum')")
    page.evaluate("""() => localStorage.setItem('onair-carreira-v1', JSON.stringify({
      version: 3, xp: 1000, money: 100, cards: 3, phases: { 'f1-forum': { bestStars: 3, bestProfit: 100, plays: 1 } }
    }))""")
    page.reload()
    page.wait_for_timeout(400)
    if page.locator('#fases.show').count():
        page.evaluate("document.querySelector('#fClose')?.click()")
    if page.locator('#brief.show').count():
        page.evaluate("document.querySelector('#bStart')?.click()")
    page.wait_for_timeout(150)

    open_nav(page)
    page.click('#bComparador')
    page.wait_for_selector('#onair-comparator')
    options = page.locator('#onair-comparator select option').count()
    check('comparador oferece soluções de referência', options > 0, str(options))
    page.select_option('#onair-comparator select', index=0)
    filled = page.input_value('#onair-comparator [data-side="b"]')
    check('selecionar referência preenche o lado B', len(filled) > 50, str(len(filled)))
    page.click('#onair-comparator [data-act="compare"]')
    page.wait_for_timeout(200)
    check('comparação mostra requisitos da fase', 'Requisitos' in page.inner_text('#onair-comparator [data-role="out"]'))

    page.locator('#onair-extra-module > button').first.click()
    open_nav(page)
    page.click('#bEditor')
    page.wait_for_selector('#ed-test')
    page.fill('#ed-io', SAMPLE)
    page.click('#ed-import')
    page.wait_for_timeout(250)
    career_before = page.evaluate("localStorage.getItem('onair-carreira-v1')")
    page.click('#ed-test')
    page.wait_for_timeout(250)
    applied = page.evaluate("JSON.parse(localStorage.getItem('onair-bancada-' + localStorage.getItem('onair-fase-atual')) || 'null')")
    check('editor aplica cenário à bancada', bool(applied and applied.get('noCareer')), json.dumps(applied)[:160] if applied else 'null')
    check('editor não concede recompensa oficial', career_before == page.evaluate("localStorage.getItem('onair-carreira-v1')"))
    check('editor mostra ação de recarregar', 'Recarregar para jogar' in page.inner_text('body'))

    page.locator('#onair-extra-module > button').first.click()
    open_nav(page)
    page.click('#bCiclo')
    page.wait_for_selector('#eventCycle')
    page.fill('#eventCycle [data-ec-evidence="briefing"]', 'briefing lido')
    page.click('#eventCycle [data-ec-advance="briefing"]')
    page.wait_for_timeout(150)
    page.fill('#eventCycle [data-ec-evidence="visita"]', 'visita feita no papel')
    page.click('#eventCycle [data-ec-advance="visita"]')
    page.wait_for_timeout(150)
    text = page.inner_text('#eventCycle')
    check('ciclo recusa evidência manual em etapa de contrato', 'evidência do módulo responsável' in text)
    page.screenshot(path=os.path.join(OUT, 'integracao-modulos.png'), full_page=True)
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
