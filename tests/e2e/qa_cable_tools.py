"""Playtest das ferramentas de cabo (dobras, chicote, etiquetas) com Playwright/Chromium.

Uso: python -m http.server 8800 (na raiz) e depois QA_PORT=8800 python tests/e2e/qa_cable_tools.py
Tudo é feito como o jogador faz: clicando nos botões e nos cabos da bancada (sem evaluate de clique).
Screenshots em %TEMP%/qa-cable-tools/. Sai com 1 se algo falhar.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(os.environ.get('TEMP', '/tmp'), 'qa-cable-tools') + os.sep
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

def state(pg):
    v = pg.evaluate("localStorage.getItem('onair-bancada-f1-forum')")
    return json.loads(v)['state'] if v else None

def click_exposed(pg, cid):
    # clica num trecho exposto do traço do cabo (cabos se cruzam)
    pt = pg.evaluate("""cid=>{const e=document.querySelector(`path[data-cable='${cid}']`);if(!e)return null;
      const L=e.getTotalLength(),m=e.getScreenCTM();
      for(let f=0.05;f<=0.95;f+=0.05){const q=e.getPointAtLength(L*f);const x=q.x*m.a+q.y*m.c+m.e,y=q.x*m.b+q.y*m.d+m.f;
      const hit=document.elementFromPoint(x,y);if(hit&&(hit===e||e.contains(hit)))return [x,y]}return null}""", cid)
    if pt: pg.mouse.click(pt[0], pt[1]); pg.wait_for_timeout(300)
    return bool(pt)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    ctx.add_init_script("localStorage.clear();localStorage.setItem('onair-carreira-v1',"
                        "JSON.stringify({version:3,xp:9000,money:0,cards:1,phases:{}}));"
                        "localStorage.setItem('onair-fase-atual','f1-forum')")
    pg = ctx.new_page()
    pg.on('console', lambda m: m.type == 'error' and E.append((m.text, (m.location or {}).get('url', ''))))
    pg.on('pageerror', lambda e: E.append(('pageerror', str(e))))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(800)
    if pg.locator('#brief.show').count(): pg.click('#bStart'); pg.wait_for_timeout(300)

    check('barra de cabos existe', pg.locator('.cablebar').count() == 1)
    check('tres ferramentas', pg.locator('[data-cable-tool]').count() == 3)
    # adiciona uma mesa e liga a energia arrastando
    it = pg.locator('[data-add="mesa-som"]')
    dept = it.evaluate("e=>e.closest('details').dataset.dept")
    det = pg.locator(f'details[data-dept="{dept}"]')
    if not det.evaluate('d=>d.open'):
        det.locator('summary').scroll_into_view_if_needed(); det.locator('summary').click(); pg.wait_for_timeout(250)
    it.scroll_into_view_if_needed(); it.click(); pg.wait_for_timeout(300)
    tomada = pg.locator('.dev.fixed .port[data-type="ac"][data-dir="out"]').first.get_attribute('data-uid')
    mesa = pg.locator('.dev[data-uid^="mesa-som"]').get_attribute('data-uid')
    drag(pg, (tomada, 'out-ac-1'), (mesa, 'in-ac-1'))
    st = state(pg)
    check('cabo de energia criado', st and len(st['cables']) == 1, st and len(st['cables']))
    cid = st['cables'][0]['id']
    d0 = pg.get_attribute(f"path[data-cable='{cid}']", 'd')

    # etiquetas: clique de verdade no botao
    pg.locator('[data-cable-tool="labels"]').click(); pg.wait_for_timeout(250)
    check('etiquetas ligam e desenham o rotulo', pg.locator('#cableOverlay .cable-label').count() == 1)
    # dobras: clique no cabo cria a dobra e muda o desenho
    pg.locator('[data-cable-tool="folds"]').click(); pg.wait_for_timeout(250)
    check('modo dobras desenha a faixa clicavel', pg.locator('#cableOverlay .cable-hit').count() == 1)
    pt = pg.evaluate("""cid=>{const e=document.querySelector(`#cableOverlay path[data-cable='${cid}']`);
      const L=e.getTotalLength();const q=e.getPointAtLength(L/2);const m=e.getScreenCTM();
      return [q.x*m.a+q.y*m.c+m.e, q.x*m.b+q.y*m.d+m.f]}""", cid)
    pg.mouse.click(pt[0], pt[1]); pg.wait_for_timeout(300)
    st = state(pg); d1 = pg.get_attribute(f"path[data-cable='{cid}']", 'd')
    check('clique no cabo grava a dobra', bool(st['cables'][0].get('bend')), st['cables'][0].get('bend'))
    check('a dobra muda o desenho do cabo', d0 != d1, f'{d0[:30]} -> {d1[:30]}')
    folds = pg.locator('#cableOverlay .cable-fold').bounding_box()
    pg.mouse.click(folds['x'] + folds['width'] / 2, folds['y'] + folds['height'] / 2); pg.wait_for_timeout(300)
    st = state(pg)
    check('clique na dobra remove a dobra, nao o cabo', len(st['cables']) == 1 and not st['cables'][0].get('bend'), st['cables'])
    # desliga dobras: o clique volta a remover o cabo
    pg.locator('[data-cable-tool="folds"]').click(); pg.wait_for_timeout(200)
    check('com dobras desligadas, clique no cabo remove o cabo', click_exposed(pg, cid) and len(state(pg)['cables']) == 0)
    # i18n dos botoes
    for code, want in [('en', ['Folds', 'Harness', 'Labels']), ('es', ['Pliegues', 'Arnés', 'Etiquetas'])]:
        pg.select_option('#lang', code); pg.wait_for_timeout(400)
        got = pg.eval_on_selector_all('[data-cable-tool]', 'els=>els.map(e=>e.textContent)')
        check(f'[{code}] ferramentas traduzidas', got == want, got)
    pg.screenshot(path=OUT + '01-ferramentas.png')
    check('sem erro de pagina', not E, ' | '.join(str(e) for e in E[:2]))
    b.close()

print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
