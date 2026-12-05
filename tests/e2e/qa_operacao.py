"""QA da página de Operação: bancada derivada, multiview, CUT e estado vazio.
Uso: python tests/e2e/qa_operacao.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
import json
import os
import sys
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


def bench(cameras=2):
    """Bancada mínima da F1: tomada do local + câmeras ligadas na energia."""
    devices = [{'uid': 'local-tomada#1', 'type': 'local-tomada', 'x': 0, 'y': 0}]
    cables = []
    for i in range(1, cameras + 1):
        devices.append({'uid': f'cam-fixa#{i}', 'type': 'cam-fixa', 'x': 0, 'y': 0})
        cables.append({
            'id': f'p{i}',
            'from': {'uid': 'local-tomada#1', 'port': f'out-ac-{i}'},
            'to': {'uid': f'cam-fixa#{i}', 'port': 'in-ac-1'},
            'type': 'ac',
        })
    return {'devices': devices, 'cables': cables}


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))

    # 1) A página abre e lista as fases oficiais.
    page.goto(f'{BASE}/operacao/')
    page.wait_for_timeout(500)
    check('página de Operação abre', 'Operação' in page.title())
    phase_options = page.locator('#phase option').count()
    check('seletor de fase lê ALL_PHASES', phase_options >= 40, f'{phase_options} opções')
    check('link Voltar ao jogo aponta para a raiz', page.locator('a#back').get_attribute('href') == '../index.html')

    # 2) Sem bancada salva, mostra o estado vazio explicando como montar.
    page.evaluate("localStorage.clear()")
    page.reload()
    page.wait_for_timeout(500)
    check('estado vazio sem bancada', page.locator('#emptyPanel').is_visible())
    empty_title = page.inner_text('#emptyTitle')
    check('estado vazio explica que precisa montar', 'montagem' in empty_title.lower(), empty_title)
    page.screenshot(path=os.path.join(OUT, 'operacao-vazio.png'), full_page=True)

    # 3) Semeia a bancada da F1 com 2 câmeras ligadas e recarrega.
    seeded = bench(2)
    page.evaluate(
        "([b, id]) => { localStorage.setItem('onair-bancada-f1-forum', JSON.stringify(b));"
        " localStorage.setItem('onair-fase-atual', id); }",
        [seeded, 'f1-forum'],
    )
    page.reload()
    page.wait_for_selector('#opMain:not([hidden])')
    page.wait_for_timeout(300)
    check('carrega bancada semeada da fase', page.locator('#opMain').is_visible())
    tiles = page.locator('#sources .tile')
    check('multiview mostra as 2 câmeras da bancada', tiles.count() == 2, f'{tiles.count()} tiles')

    # 4) Preview e CUT mudam o program.
    check('program começa no preto', page.inner_text('#pgmName') == 'PRETO')
    tiles.nth(0).click()
    page.wait_for_timeout(120)
    check('clicar na fonte seleciona o preview', page.inner_text('#pvwName') == 'Câmera 1')
    page.locator('#cut').click()
    page.wait_for_timeout(150)
    check('CUT muda o program', page.inner_text('#pgmName') == 'Câmera 1')
    check('tile do program fica marcado', 'pgm' in (tiles.nth(0).get_attribute('class') or ''))

    # 5) O diretor chama um comando e o corte correto conta acerto.
    page.locator('#start').click()
    page.wait_for_timeout(1750)
    cue_label = page.evaluate("document.querySelector('#cue b')?.textContent || ''")
    check('diretor chama um comando do rundown', bool(cue_label), cue_label)
    page.evaluate("""(label) => {
        const tile = [...document.querySelectorAll('#sources .tile')]
          .find((item) => item.querySelector('.tile-label')?.textContent === label);
        if (tile) tile.click();
    }""", cue_label)
    page.wait_for_timeout(100)
    page.locator('#cut').click()
    page.wait_for_timeout(500)
    check('corte correto conta acerto', page.inner_text('#hits') == '1', page.inner_text('#hits'))
    check('log do diretor registra o acerto', '✓' in page.inner_text('#log'))
    page.locator('#stop').click()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(OUT, 'operacao-desktop.png'), full_page=True)

    # 6) Mobile: 390 px sem rolagem horizontal e com os controles na tela.
    page.set_viewport_size({'width': 390, 'height': 844})
    page.reload()
    page.wait_for_selector('#opMain:not([hidden])')
    page.wait_for_timeout(300)
    overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check('layout de 390 px não estoura na horizontal', overflow <= 1, f'{overflow}px')
    check('CUT continua visível no celular', page.locator('#cut').is_visible())
    check('multiview continua com 2 fontes no celular', page.locator('#sources .tile').count() == 2)
    page.screenshot(path=os.path.join(OUT, 'operacao-mobile.png'), full_page=True)

    # 7) Com o localStorage bloqueado, a página não quebra e explica o motivo.
    blocked = browser.new_context(viewport={'width': 1100, 'height': 800})
    blocked.add_init_script(
        "Storage.prototype.getItem = function(){ throw new Error('blocked'); };"
        "Storage.prototype.setItem = function(){ throw new Error('blocked'); };"
    )
    blocked_page = blocked.new_page()
    blocked_page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    blocked_page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    blocked_page.goto(f'{BASE}/operacao/')
    blocked_page.wait_for_timeout(500)
    check('fallback quando o localStorage está bloqueado',
          blocked_page.locator('#emptyPanel').is_visible() and
          'bloqueou' in blocked_page.inner_text('#emptyTitle').lower(),
          blocked_page.inner_text('#emptyTitle'))
    blocked.close()

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
