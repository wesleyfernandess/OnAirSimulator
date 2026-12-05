"""QA do lote 1: catálogo expandido, busca e fases 5–10.
Uso: python -m http.server 8791 (na raiz) e python tests/e2e/qa_lote1.py.
Screenshots em $QA_OUT (padrão: temp/qa-lote1)."""
import json, os, tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA_PATH = os.path.join(ROOT, 'homologacao', 'data.json')
DATA = json.load(open(DATA_PATH, encoding='utf-8')) if os.path.exists(DATA_PATH) else {}
SELECTABLE = DATA.get('counts', {}).get('catalog', DATA.get('counts', {}).get('selectable', 82))

PORT = os.environ.get('QA_PORT', '8791')
BASE = f'http://localhost:{PORT}/'
OUT = os.environ.get('QA_OUT', os.path.join(tempfile.gettempdir(), 'qa-lote1'))
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


INTRO = ['f0-tutorial', 'f0-02-energia', 'f0-03-imagem', 'f0-04-audio',
         'f0-05-conversor', 'f0-06-captura', 'f0-07-transmissao', 'f0-08-avaliacao',
         'b1-gravacao', 'b2-reuniao']
INTRO_CAREER = {
    'version': 2, 'xp': 3000, 'money': 0, 'cards': 1,
    'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in INTRO},
}


def seed_intro(pg):
    """O QA do lote 1 não é o QA do iniciante: começa com o primeiro dia concluído."""
    pg.add_init_script("localStorage.setItem('onair-carreira-v1', %s);" % json.dumps(json.dumps(INTRO_CAREER)))


def enter_bench(pg):
    """Fecha a tela inicial de fases pelo fluxo real: escolhe a Fase 1 e começa."""
    pg.wait_for_timeout(400)
    if pg.locator('#fases.show').count():
        pg.evaluate("document.querySelector('[data-play=\"f1-forum\"]').click()")
        pg.wait_for_selector('#brief.show')
        pg.evaluate("document.getElementById('bStart').click()")
        pg.wait_for_timeout(300)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    seed_intro(page)
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(BASE)
    enter_bench(page)

    check('seletor de dificuldade visível', page.is_visible('#bDiff'))
    page.select_option('#bDiff', 'facil')
    page.wait_for_timeout(250)
    check('dificuldade fácil aplica verba', '4.200' in page.inner_text('#tot'))
    page.select_option('#bDiff', 'profissional')
    page.wait_for_timeout(250)
    check('dificuldade profissional aplica verba', '3.880' in page.inner_text('#tot'))
    page.select_option('#bDiff', 'normal')
    page.wait_for_timeout(250)
    check('dificuldade normal restaura verba', '4.000' in page.inner_text('#tot'))

    check(f'catálogo mostra {SELECTABLE} equipamentos', f'{SELECTABLE} equipamentos' in page.inner_text('#catCount'))
    check('busca visível', page.is_visible('#catQ'))
    page.fill('#catQ', 'ptz')
    page.wait_for_timeout(200)
    check('busca ptz devolve resultado', page.locator('#cat .item').count() >= 1)
    check('busca ptz mostra a câmera certa', 'Câmera PTZ' in page.inner_text('#cat'))
    page.click('#cat .item')
    page.wait_for_timeout(300)
    check('adicionar equipamento depois da busca', page.locator('#board .dev').count() >= 3)
    page.screenshot(path=os.path.join(OUT, 'catalogo-busca-ptz.png'))

    page.fill('#catQ', 'mesa digital')
    page.wait_for_timeout(200)
    check('busca mesa digital devolve as variantes', page.locator('#cat .item').count() >= 3)

    page.fill('#catQ', 'zzz')
    page.wait_for_timeout(200)
    check('busca sem resultado mostra aviso', page.locator('#cat .catEmpty').count() == 1)
    page.fill('#catQ', '')
    page.wait_for_timeout(200)
    check(f'limpar busca volta aos {SELECTABLE}', page.locator('#cat .item').count() == SELECTABLE)

    page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    page.wait_for_timeout(300)
    fases = page.inner_text('#fasesBody')
    check('fase 5 aparece na lista', 'Show com câmeras longe da house mix' in fases)
    check('fase 10 aparece na lista', 'Debate eleitoral' in fases)
    page.screenshot(path=os.path.join(OUT, 'fases-1-10.png'))

    page.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({version:1,xp:3000,money:0,cards:1,phases:{}}))")
    page.reload()
    page.wait_for_timeout(500)
    page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    page.wait_for_timeout(300)
    page.evaluate("document.querySelector('[data-play=\"f5-show\"]').click()")
    page.wait_for_selector('#brief.show')
    page.wait_for_timeout(300)
    check('fase 5 abre o briefing', 'Show de 3 horas' in page.inner_text('#brief'))
    page.screenshot(path=os.path.join(OUT, 'fase5-briefing.png'))

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    seed_intro(mobile)
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(BASE)
    enter_bench(mobile)
    check('mobile: busca visível', mobile.is_visible('#catQ'))
    mobile.fill('#catQ', 'receptor')
    mobile.wait_for_timeout(200)
    check('mobile: busca funciona', mobile.locator('#cat .item').count() >= 1)
    mobile.screenshot(path=os.path.join(OUT, 'mobile-catalogo.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
