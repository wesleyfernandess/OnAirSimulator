"""QA da Enciclopédia de equipamentos: consulta derivada do mesmo catálogo.

Uso: python -m http.server 8791 (na raiz) e python tests/e2e/qa_encyclopedia.py.
Variáveis: QA_PORT (padrão 8791), QA_OUT (padrão temp/qa-encyclopedia).
As capturas usadas como evidência são gravadas em homologacao/evidencias/.
"""
import os, json, tempfile
from playwright.sync_api import sync_playwright
from _nav import open_nav
from _seed import seed_intro

PORT = os.environ.get('QA_PORT', '8791')
BASE = f'http://localhost:{PORT}/'
OUT = os.environ.get('QA_OUT', os.path.join(tempfile.gettempdir(), 'qa-encyclopedia'))
EVID = os.path.join(os.path.dirname(__file__), '..', '..', 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
os.makedirs(EVID, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA = json.load(open(os.path.join(ROOT, 'homologacao', 'data.json'), encoding='utf-8'))
TOTAL_EQ = DATA['counts']['equipment']
SEL_EQ = DATA['counts']['selectable']
FIXED_EQ = DATA['counts']['fixed']
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def enter_bench(pg):
    """Fecha a tela inicial de fases pelo fluxo real: escolhe a Fase 1 e começa."""
    pg.wait_for_timeout(400)
    if pg.locator('#fases.show').count():
        pg.evaluate("document.querySelector('[data-play=\"f1-forum\"]').click()")
        pg.wait_for_selector('#brief.show')
        pg.evaluate("document.getElementById('bStart').click()")
        pg.wait_for_timeout(300)


def open_encyclopedia(pg):
    pg.evaluate("document.getElementById('bEncy').click()")
    pg.wait_for_selector('#encyclopedia.show')
    pg.wait_for_timeout(150)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    seed_intro(page)
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(BASE)
    enter_bench(page)

    open_nav(page)
    check('botão Enciclopédia no painel de navegação', page.is_visible('#bEncy'))
    open_encyclopedia(page)
    check('modal da enciclopédia abre', page.locator('#encyclopedia.show').count() == 1)

    total = page.evaluate("document.querySelectorAll('#eList [data-pick]').length")
    check('lista tem uma ficha por equipamento do catálogo', total == TOTAL_EQ, f'{total} fichas')
    check('contador confirma a mesma base do catálogo', f'{TOTAL_EQ} de {TOTAL_EQ}' in page.inner_text('#eCount'))
    note = page.inner_text('.ec-note')
    check('nota declara base única e itens fixos', str(TOTAL_EQ) in note and str(SEL_EQ) in note and str(FIXED_EQ) in note and 'segunda base' in note, note[:90])

    card = page.inner_text('#eCard').lower()
    check('ficha mostra papéis e portas', 'papéis no jogo' in card and 'portas e conexões' in card)
    check('ficha tem as três seções didáticas', page.locator('#eCard h4').count() == 3)
    check('ficha inicial traz diária de referência', 'diária de referência' in card or 'sem diária' in card)

    page.fill('#eSearch', 'teleprompter')
    page.wait_for_timeout(200)
    n = page.locator('#eList [data-pick]').count()
    check('busca por nome filtra a lista', 0 < n < total, f'{n} resultados')
    check('busca por nome acha o Teleprompter', 'Teleprompter' in page.inner_text('#eList'))

    page.fill('#eSearch', 'sdi')
    page.wait_for_timeout(200)
    check('busca por tipo de cabo devolve itens com SDI', page.locator('#eList [data-pick]').count() >= 1)
    page.fill('#eSearch', 'zzz-inexistente')
    page.wait_for_timeout(200)
    check('busca sem resultado mostra aviso', page.locator('#eEmpty').is_visible())

    page.fill('#eSearch', '')
    page.select_option('#eCat', 'Vídeo')
    page.wait_for_timeout(200)
    check('filtro de categoria reduz a lista', 0 < page.locator('#eList [data-pick]').count() < total)
    page.select_option('#eCat', 'all')
    page.select_option('#eType', 'xlr')
    page.wait_for_timeout(200)
    xlr_count = page.locator('#eList [data-pick]').count()
    check('filtro por porta XLR reduz a lista', 0 < xlr_count < total, f'{xlr_count} itens')
    check('tripé (sem XLR) fica fora do filtro XLR', 'Tripé' not in page.inner_text('#eList'))
    page.select_option('#eType', 'all')
    page.wait_for_timeout(200)

    # Seleciona um item com porta obrigatória e confere a ficha.
    page.evaluate("document.querySelector('#eList [data-pick=\"cam-ptz\"]').click()")
    page.wait_for_timeout(150)
    ptz = page.inner_text('#eCard')
    check('clicar na lista troca a ficha', 'Câmera PTZ' in ptz)
    check('ficha explica portas e destinos possíveis', 'SAI' in ptz and ('Liga em' in ptz or 'Recebe de' in ptz))

    gloss = page.evaluate("document.querySelectorAll('.ec-gloss li').length")
    port_types = len(json.load(open(os.path.join(EVID, '..', 'data.json'), encoding='utf-8'))['ports'])
    check('glossário cobre todos os tipos de porta', gloss == port_types, f'{gloss} de {port_types}')

    page.keyboard.press('Escape')
    page.wait_for_timeout(150)
    check('Escape fecha a enciclopédia', page.locator('#encyclopedia.show').count() == 0)
    focused = page.evaluate("document.activeElement && document.activeElement.id")
    # O botão de origem agora vive no drawer; se o drawer fechou, o foco
    # acessível é o botão Ferramentas que o reabre.
    check('foco volta à navegação de origem', focused in ('bEncy', 'bFerramentas'), str(focused))

    open_encyclopedia(page)
    page.screenshot(path=os.path.join(EVID, 'encyclopedia-desktop.png'))
    page.mouse.click(6, 6)
    page.wait_for_timeout(150)
    check('clique no fundo fecha a enciclopédia', page.locator('#encyclopedia.show').count() == 0)

    # Estado da consulta é preservado na reabertura (mesma sessão).
    open_encyclopedia(page)
    check('reabrir mantém a última ficha escolhida', 'Câmera PTZ' in page.inner_text('#eCard'))

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    seed_intro(mobile)
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(BASE)
    enter_bench(mobile)
    open_encyclopedia(mobile)
    check('mobile: enciclopédia abre', mobile.locator('#encyclopedia.show').count() == 1)
    cols = mobile.evaluate("getComputedStyle(document.querySelector('.ec-body')).gridTemplateColumns")
    check('mobile: lista e ficha empilham em uma coluna', ' ' not in cols.strip(), cols)
    mobile.fill('#eSearch', 'receptor')
    mobile.wait_for_timeout(200)
    check('mobile: busca funciona', mobile.locator('#eList [data-pick]').count() >= 1)
    overflow = mobile.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check('mobile: sem rolagem horizontal', overflow <= 1, f'{overflow}px')
    mobile.screenshot(path=os.path.join(EVID, 'encyclopedia-mobile.png'), full_page=False)
    mobile.keyboard.press('Escape')
    mobile.wait_for_timeout(150)
    check('mobile: Escape fecha', mobile.locator('#encyclopedia.show').count() == 0)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    page.screenshot(path=os.path.join(OUT, 'desktop-final.png'))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
summary = {
    'suite': 'encyclopedia',
    'pass': len(RESULTS) - len(falhas),
    'fail': len(falhas),
    'checks': [{'ok': ok, 'name': name, 'info': info} for ok, name, info in RESULTS],
    'evidence': ['homologacao/evidencias/encyclopedia-desktop.png', 'homologacao/evidencias/encyclopedia-mobile.png'],
    'base': BASE,
}
with open(os.path.join(OUT, 'results.json'), 'w', encoding='utf-8') as fh:
    json.dump(summary, fh, ensure_ascii=False, indent=2)
print(f'\n{summary["pass"]}/{len(RESULTS)} verificações OK; resultados em {OUT}')
raise SystemExit(1 if falhas else 0)
