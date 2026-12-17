"""Playtest do Sandbox (modo livre) com Playwright/Chromium.

Uso: python -m http.server 8802 (na raiz) e depois QA_PORT=8802 python tests/e2e/qa_sandbox_mode.py
Entra e sai do Sandbox clicando nos botoes, monta um equipamento pelo catalogo e confere que a
carreira (XP, dinheiro, cartas, fases) nao muda. Screenshots em %TEMP%/qa-sandbox-mode/.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(os.environ.get('TEMP', '/tmp'), 'qa-sandbox-mode') + os.sep
os.makedirs(OUT, exist_ok=True)
R, E = [], []

def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''), flush=True)

def ls(pg, k):
    v = pg.evaluate("k=>localStorage.getItem(k)", k)
    try: return json.loads(v) if v else None
    except Exception: return v

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    ctx.add_init_script("localStorage.clear();localStorage.setItem('onair-carreira-v1',"
                        "JSON.stringify({version:3,xp:9000,money:1000,cards:2,phases:{}}));"
                        "localStorage.setItem('onair-fase-atual','f1-forum')")
    pg = ctx.new_page()
    pg.on('console', lambda m: m.type == 'error' and E.append((m.text, (m.location or {}).get('url', ''))))
    pg.on('pageerror', lambda e: E.append(('pageerror', str(e))))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(900)
    if pg.locator('#brief.show').count(): pg.click('#bStart'); pg.wait_for_timeout(300)

    car0 = ls(pg, 'onair-carreira-v1')
    n0 = pg.locator('.dev').count()
    pg.click('#bSandbox'); pg.wait_for_timeout(300)
    check('botao Livre abre a janela do Sandbox', pg.locator('#sandbox.show').count() == 1)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
    check('Escape fecha', pg.locator('#sandbox.show').count() == 0)
    pg.click('#bSandbox'); pg.wait_for_timeout(250); pg.click('#sStart'); pg.wait_for_timeout(400)
    check('entra so com os fixos do local', pg.locator('.dev').count() == 2, pg.locator('.dev').count())
    check('checklist vira o diagnostico do Sandbox', len(pg.locator('#reqs li').all()) == 2)
    check('sem comparacao de verba no Sandbox', pg.locator('#costBar').is_hidden())
    item = pg.locator('[data-add="cam-fixa"]')
    dept = item.evaluate("e=>e.closest('details')?.dataset.dept")
    det = pg.locator(f'details[data-dept="{dept}"]')
    if not det.evaluate('d=>d.open'): det.locator('summary').scroll_into_view_if_needed(); det.locator('summary').click(); pg.wait_for_timeout(250)
    item.scroll_into_view_if_needed(); item.click(); pg.wait_for_timeout(300)
    check('catalogo livre adiciona equipamento', pg.locator('.dev').count() == 3)
    pg.click('#bCard'); pg.wait_for_timeout(300)
    check('carta de ajuda nao gasta no Sandbox', ls(pg, 'onair-carreira-v1')['cards'] == car0['cards'])
    pg.click('#bTest'); pg.wait_for_timeout(2000)
    car1 = ls(pg, 'onair-carreira-v1')
    body = pg.locator('#resBody').inner_text()
    check('Testar mostra o painel do modo livre', 'Modo livre' in body, body.replace('\n', ' | ')[:110])
    check('Testar nao muda XP, dinheiro, cartas nem fases', car1['xp'] == car0['xp'] and car1['money'] == car0['money']
          and car1['cards'] == car0['cards'] and not car1['phases'], f"xp {car1['xp']} money {car1['money']} cartas {car1['cards']}")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + '01-sandbox.png')
    pg.click('#bSandbox'); pg.wait_for_timeout(250); pg.click('#sExit'); pg.wait_for_timeout(400)
    check('sair restaura a bancada da fase', pg.locator('.dev').count() == n0)
    pg.click('#bSandbox'); pg.wait_for_timeout(250); pg.click('#sStart'); pg.wait_for_timeout(400)
    check('reentrar retoma a bancada salva do Sandbox', pg.locator('.dev').count() == 3)
    check('sem erro de pagina', not E, ' | '.join(str(e) for e in E[:2]))
    b.close()

print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)

