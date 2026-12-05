"""QA do catálogo reorganizado: departamentos, Equipe separada e catálogo contextual do iniciante.
Uso: python tests/e2e/qa_catalogo.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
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


def start_f1(pg):
    pg.wait_for_timeout(500)
    if pg.locator('#fases.show').count():
        pg.evaluate("document.querySelector('[data-play=\"f1-forum\"]').click()")
        pg.wait_for_selector('#brief.show')
        pg.evaluate("document.getElementById('bStart').click()")
        pg.wait_for_timeout(350)


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    seed_intro(page)
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    # QA de catálogo: cargo avançado para exercitar busca/variantes; o bloqueio
    # por cargo é verificado separadamente em qa_integracao.py.
    page.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({version:3,xp:100000,money:0,cards:3,phases:{},role:'Diretor técnico'}))")
    page.reload()
    page.wait_for_timeout(300)
    start_f1(page)

    check('catálogo tem abas Equipamentos e Equipe', page.is_visible('#catTabs'))
    check('aba Equipamentos começa ativa', 'on' in (page.get_attribute('#catTabs [data-catview="equip"]', 'class') or ''))
    cat = page.inner_text('#cat')
    check('departamento Vídeo e Broadcast aparece', 'Vídeo e Broadcast' in cat)
    check('departamento Áudio e Sonorização aparece', 'Áudio e Sonorização' in cat)
    check('categoria Câmeras aparece', 'câmeras' in cat.lower())
    check('categoria Mesas de áudio aparece', 'mesas de áudio' in cat.lower())
    check('profissionais não aparecem misturados nos equipamentos', 'Cinegrafista (diária)' not in cat)

    page.fill('#catQ', 'mesa digital 48')
    page.wait_for_timeout(250)
    check('busca acha a mesa de 48 canais', page.locator('#cat .item[data-add="mesa-digital-48"]').count() == 1)
    item = page.inner_text('#cat .item[data-add="mesa-digital-48"]')
    check('variante anuncia 48 entradas', '48 entradas' in item)
    check('variante anuncia o nível Broadcast', 'Broadcast' in item)
    before = page.locator('#board .dev').count()
    page.click('#cat .item[data-add="mesa-digital-48"]')
    page.wait_for_timeout(250)
    check('adicionar a mesa de 48 canais funciona', page.locator('#board .dev').count() == before + 1)
    page.fill('#catQ', '')
    page.wait_for_timeout(150)
    art = page.evaluate("""() => {
      const imgs = [...document.querySelectorAll('#cat .item img')];
      for (const img of imgs) { if (img.dataset.src) img.src = img.dataset.src; img.loading = 'eager'; }
      return imgs.length;
    }""")
    page.wait_for_timeout(900)
    loaded = page.evaluate("[...document.querySelectorAll('#cat .item img')].filter(i => i.complete && i.naturalWidth > 0).length")
    check('todas as artes do catálogo carregam', art >= 390 and loaded == art, f'{loaded}/{art}')
    page.screenshot(path=os.path.join(OUT, 'catalogo-departamentos.png'), full_page=True)

    page.click('#catTabs [data-catview="team"]')
    page.wait_for_timeout(250)
    team = page.inner_text('#cat')
    check('aba Equipe mostra profissionais', 'Equipe profissional' in team and 'Cinegrafista' in team)
    page.fill('#catQ', 'cinegrafista')
    page.wait_for_timeout(200)
    check('busca de profissional funciona', page.locator('#cat .item[data-add="cinegrafista"]').count() == 1)
    before = page.locator('#board .dev').count()
    page.click('#cat .item[data-add="cinegrafista"]')
    page.wait_for_timeout(250)
    check('contratar cinegrafista coloca na bancada', page.locator('#board .dev').count() == before + 1)
    page.screenshot(path=os.path.join(OUT, 'catalogo-equipe.png'), full_page=True)

    # Catálogo contextual: carreira vazia, primeira etapa A1.
    page.evaluate("localStorage.clear()")
    page.reload()
    page.wait_for_timeout(600)
    if page.locator('#fases.show').count():
        page.evaluate("document.querySelector('[data-play=\"f0-tutorial\"]').click()")
        page.wait_for_selector('#brief.show')
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(350)
    check('A1 abre com catálogo contextual', 'etapa' in page.inner_text('#catCount'))
    check('catálogo A1 tem poucos itens', page.locator('#cat .item').count() <= 10)
    check('A1 mostra a câmera', page.locator('#cat .item[data-add="cam-fixa"]').count() == 1)
    check('A1 não mostra mesa de 48 canais', page.locator('#cat .item[data-add="mesa-digital-48"]').count() == 0)
    page.click('#catTabs [data-catview="team"]')
    page.wait_for_timeout(200)
    check('A1 não contrata equipe', 'Nenhum profissional disponível' in page.inner_text('#cat'))
    page.screenshot(path=os.path.join(OUT, 'catalogo-contextual-a1.png'), full_page=True)

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(f'{BASE}/index.html')
    mobile.wait_for_timeout(600)
    if mobile.locator('#brief.show').count():
        mobile.evaluate("document.getElementById('bStart').click()")
        mobile.wait_for_timeout(250)
    check('mobile: abas do catálogo visíveis', mobile.is_visible('#catTabs'))
    check('mobile: departamentos empilhados', mobile.locator('#cat .dept').count() >= 1)
    mobile.screenshot(path=os.path.join(OUT, 'catalogo-mobile.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
