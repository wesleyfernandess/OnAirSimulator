"""QA do capítulo Operador de montagem: B1 (gravação local, sem internet) e B2 (reunião híbrida).
Uso: python tests/e2e/qa_operador.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
import json, os, sys
from playwright.sync_api import sync_playwright
from _seed import seed_intro, INTRO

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


def add(pg, term, item_id):
    pg.fill('#catQ', term)
    pg.wait_for_timeout(160)
    pg.click(f'#cat .item[data-add="{item_id}"]')
    pg.wait_for_timeout(180)
    pg.fill('#catQ', '')
    pg.wait_for_timeout(80)


def pair(pg, a, b):
    pg.click(a)
    pg.wait_for_timeout(90)
    pg.click(b)
    pg.wait_for_timeout(120)


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))

    career = {'version': 2, 'xp': 0, 'money': 0, 'cards': 1,
              'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in INTRO}}
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(500)
    page.evaluate("""(c) => {
        localStorage.setItem('onair-carreira-v1', JSON.stringify(c));
        localStorage.setItem('onair-fase-atual', 'b1-gravacao');
    }""", career)
    page.reload()
    page.wait_for_timeout(700)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(300)

    check('B1 carrega como fase guiada', 'B1' in page.inner_text('#phase'))
    check('B1 trava a dificuldade em guiado', page.eval_on_selector('#bDiff', 'el => el.disabled'))
    check('B1 chama conferência de gravação', 'Conferir gravação' in page.inner_text('#bTest'))
    check('B1 mostra instrutor', page.is_visible('#coach') and 'Gravador de vídeo' in page.inner_text('#coach'))
    page.screenshot(path=os.path.join(OUT, 'operador-b1-bancada.png'), full_page=True)

    add(page, 'Régua de energia', 'regua')
    add(page, 'Régua de energia', 'regua')
    add(page, 'lente fixa', 'cam-fixa')
    add(page, 'Tripé de vídeo', 'tripe')
    add(page, 'Distribuidor HDMI', 'dist-hdmi')
    add(page, 'Gravador SDI', 'gravador-sdi')
    add(page, 'Monitor 24', 'monitor')
    add(page, 'Mesa de som 8', 'mesa-som')
    add(page, 'Microfone com fio', 'mic-fio')
    add(page, 'Gravador de áudio', 'gravador-audio')

    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-1"]', '[data-uid="regua#3"][data-port="in-ac-1"]')
    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-2"]', '[data-uid="regua#4"][data-port="in-ac-1"]')
    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-3"]', '[data-uid^="cam-fixa#"][data-port="in-ac-1"]')
    pair(page, '[data-uid="regua#3"][data-port="out-ac-1"]', '[data-uid^="dist-hdmi#"][data-port="in-ac-1"]')
    pair(page, '[data-uid="regua#3"][data-port="out-ac-2"]', '[data-uid^="gravador-sdi#"][data-port="in-ac-1"]')
    pair(page, '[data-uid="regua#3"][data-port="out-ac-3"]', '[data-uid^="monitor#"][data-port="in-ac-1"]')
    pair(page, '[data-uid="regua#3"][data-port="out-ac-4"]', '[data-uid^="mesa-som#"][data-port="in-ac-1"]')
    pair(page, '[data-uid="regua#4"][data-port="out-ac-1"]', '[data-uid^="gravador-audio#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="cam-fixa#"][data-port="out-hdmi-1"]', '[data-uid^="dist-hdmi#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="dist-hdmi#"][data-port="out-hdmi-1"]', '[data-uid^="gravador-sdi#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="dist-hdmi#"][data-port="out-hdmi-2"]', '[data-uid^="monitor#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="mic-fio#"][data-port="out-xlr-1"]', '[data-uid^="mesa-som#"][data-port="in-xlr-1"]')
    pair(page, '[data-uid^="mesa-som#"][data-port="out-xlr-1"]', '[data-uid^="gravador-audio#"][data-port="in-xlr-1"]')

    check('B1 fecha em 7/7', page.inner_text('#reqCount').strip() == '7/7')
    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(300)
    res = page.inner_text('#resBody')
    check('B1 conclui gravação local', 'Gravação concluída!' in res and 'No ar!' not in res)
    check('B1 libera a B2', 'B2 · Reunião híbrida' in res)
    page.screenshot(path=os.path.join(OUT, 'operador-b1-concluida.png'), full_page=True)
    page.evaluate("document.querySelector('#rClose').click()")
    page.wait_for_timeout(150)
    page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    page.wait_for_timeout(250)
    check('B2 aparece jogável', page.locator('[data-play="b2-reuniao"]').count() == 1)
    check('F1 ainda espera a B2', 'Conclua B2' in page.inner_text('#fasesBody'))

    # Agora B2, com a carreira já contendo a B1.
    career['phases']['b1-gravacao'] = {'bestStars': 3, 'bestProfit': 0, 'plays': 1}
    page.evaluate("""(c) => {
        localStorage.setItem('onair-carreira-v1', JSON.stringify(c));
        localStorage.setItem('onair-fase-atual', 'b2-reuniao');
    }""", career)
    page.reload()
    page.wait_for_timeout(700)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(300)
    check('B2 carrega como fase guiada', 'B2' in page.inner_text('#phase'))
    check('B2 pede transmissão', 'Testar transmissão' in page.inner_text('#bTest'))
    check('B2 mostra o primeiro passo do instrutor', 'Câmera chegando na internet' in page.inner_text('#coach'))

    add(page, 'Régua de energia', 'regua')
    add(page, 'Computador de produção', 'pc')
    add(page, 'lente fixa', 'cam-fixa')
    add(page, 'Captura USB', 'cap-usb')
    add(page, 'Tripé de vídeo', 'tripe')
    add(page, 'Interface de áudio 4', 'interface')
    add(page, 'Microfone com fio', 'mic-fio')
    add(page, 'Monitor 24', 'monitor')

    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-1"]', '[data-uid^="regua#"][data-port="in-ac-1"]')
    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-2"]', '[data-uid^="cam-fixa#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="regua#"][data-port="out-ac-1"]', '[data-uid^="pc#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="regua#"][data-port="out-ac-2"]', '[data-uid^="interface#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="regua#"][data-port="out-ac-3"]', '[data-uid^="monitor#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="cam-fixa#"][data-port="out-hdmi-1"]', '[data-uid^="cap-usb#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="cap-usb#"][data-port="out-usb-1"]', '[data-uid^="pc#"][data-port="in-usb-1"]')
    pair(page, '[data-uid^="mic-fio#"][data-port="out-xlr-1"]', '[data-uid^="interface#"][data-port="in-xlr-1"]')
    pair(page, '[data-uid^="interface#"][data-port="out-usb-1"]', '[data-uid^="pc#"][data-port="in-usb-2"]')
    pair(page, '[data-uid^="pc#"][data-port="out-hdmi-1"]', '[data-uid^="local-telao#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="pc#"][data-port="out-hdmi-2"]', '[data-uid^="monitor#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="pc#"][data-port="out-rj45-1"]', '[data-uid="local-internet#2"][data-port="in-rj45-1"]')

    check('B2 fecha em 8/8', page.inner_text('#reqCount').strip() == '8/8')
    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(300)
    res = page.inner_text('#resBody')
    check('B2 conclui no ar', 'No ar!' in res)
    check('B2 libera a F1', 'Fase 1 · Fórum com palestra' in res)
    page.screenshot(path=os.path.join(OUT, 'operador-b2-concluida.png'), full_page=True)
    page.evaluate("document.querySelector('#rClose').click()")
    page.wait_for_timeout(150)
    page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    page.wait_for_timeout(250)
    check('F1 ganha botão de jogar', page.locator('[data-play="f1-forum"]').count() == 1)
    check('capítulo Fundamentos aparece', 'Fundamentos' in page.inner_text('#fasesBody'))

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
