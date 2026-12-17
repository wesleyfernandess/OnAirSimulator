"""Playtest do rastreador de sinal com Playwright/Chromium.

Uso: python -m http.server 8801 (na raiz) e depois QA_PORT=8801 python tests/e2e/qa_signal_trace.py
Monta um caminho de verdade (câmera -> mesa de corte -> internet) arrastando os cabos na bancada,
abre o rastreio pelo botão da câmera e confere o caminho marcas na tela. Sem cliques via evaluate.
Screenshots em %TEMP%/qa-signal-trace/. Sai com 1 se algo falhar.
"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(os.environ.get('TEMP', '/tmp'), 'qa-signal-trace') + os.sep
os.makedirs(OUT, exist_ok=True)
R, E = [], []

def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''), flush=True)

def dot(pg, uid, port):
    sel = f'.port[data-uid="{uid}"][data-port="{port}"] i'
    pg.locator(sel).scroll_into_view_if_needed(); pg.wait_for_timeout(80)
    b = pg.locator(sel).bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

def drag(pg, a, b):
    x1, y1 = dot(pg, *a); x2, y2 = dot(pg, *b)
    pg.mouse.move(x1, y1); pg.mouse.down()
    pg.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=6)
    pg.mouse.move(x2, y2, steps=8); pg.mouse.up(); pg.wait_for_timeout(250)

def add(pg, eq):
    it = pg.locator(f'[data-add="{eq}"]')
    dept = it.evaluate("e=>e.closest('details')?.dataset.dept || null")
    if dept:
        det = pg.locator(f'details[data-dept="{dept}"]')
        if not det.evaluate('d=>d.open'):
            sm = det.locator('summary'); sm.scroll_into_view_if_needed(); sm.click(); pg.wait_for_timeout(250)
    it.scroll_into_view_if_needed(); it.click(); pg.wait_for_timeout(250)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    ctx.add_init_script("localStorage.clear();localStorage.setItem('onair-carreira-v1',"
                        "JSON.stringify({version:3,xp:9000,money:0,cards:1,phases:{}}));"
                        "localStorage.setItem('onair-fase-atual','f4-culto-completo')")
    pg = ctx.new_page()
    pg.on('console', lambda m: m.type == 'error' and E.append((m.text, (m.location or {}).get('url', ''))))
    pg.on('pageerror', lambda e: E.append(('pageerror', str(e))))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(900)
    if pg.locator('#brief.show').count(): pg.click('#bStart'); pg.wait_for_timeout(300)

    add(pg, 'cam-fixa'); add(pg, 'switcher')
    tomada = pg.locator('.dev.fixed .port[data-type="ac"][data-dir="out"]').first.get_attribute('data-uid')
    cam = pg.locator('.dev[data-uid^="cam-fixa"]').get_attribute('data-uid')
    sw = pg.locator('.dev[data-uid^="switcher"]').first.get_attribute('data-uid')
    net = pg.locator('.dev.fixed .port[data-type="rj45"][data-dir="in"]').first.get_attribute('data-uid')
    netport = pg.locator(f'.port[data-uid="{net}"][data-type="rj45"][data-dir="in"]').first.get_attribute('data-port')
    drag(pg, (tomada, 'out-ac-1'), (cam, 'in-ac-1'))
    drag(pg, (tomada, 'out-ac-2'), (sw, 'in-ac-1'))
    drag(pg, (cam, 'out-hdmi-1'), (sw, 'in-hdmi-1'))
    drag(pg, (sw, 'out-rj45-1'), (net, netport))

    check('botao de rastreio existe no card', pg.locator(f'.dev[data-uid="{cam}"] [data-trace]').count() == 1)
    pg.locator(f'.dev[data-uid="{cam}"] [data-trace]').click(); pg.wait_for_timeout(400)
    check('painel de rastreio abre', pg.locator('#onair-signal-trace.show').count() == 1)
    check('a camera clicada ja vem selecionada', pg.locator('#traceBody select').input_value() == cam)
    res = pg.locator('#traceBody .trace-result').inner_text()
    check('acha o caminho da camera ate a internet', 'Internet' in res and 'Mesa de corte' in res, res.replace('\n', ' | ')[:150])
    marked = pg.eval_on_selector_all('#board .dev.trace-node', 'els=>els.map(e=>e.dataset.uid)')
    check('marca equipamentos do caminho', cam in marked and len(marked) >= 3, marked)
    check('marca os cabos do caminho', pg.locator('#wires path.trace-cable').count() >= 2)
    pg.screenshot(path=OUT + '01-rastreio.png')
    pg.locator('#traceClose').click(); pg.wait_for_timeout(250)
    check('fecha pelo botao e limpa as marcas', pg.locator('#onair-signal-trace.show').count() == 0 and pg.locator('.trace-node,.trace-cable').count() == 0)
    pg.locator(f'.dev[data-uid="{cam}"] [data-trace]').click(); pg.wait_for_timeout(300)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    check('Escape fecha', pg.locator('#onair-signal-trace.show').count() == 0)
    check('sem erro de pagina', not E, ' | '.join(str(e) for e in E[:2]))
    b.close()

print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
