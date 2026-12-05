"""QA de navegador da frente de interface da bancada (#2, #20, #23).

Cobre: organizar por zonas, snap na grade, filtro visual de cabos, painel de conexão
recusada com dica progressiva, últimos erros e layout de 390 px.

Uso: python tests/e2e/qa_board.py (lê homologacao/server.port) ou QA_PORT=<porta>.
Screenshots e results.json em $QA_OUT (padrão: <temp>/qa-board).
"""
import json
import os
import sys
import tempfile

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(__file__))
from _seed import seed_intro  # noqa: E402

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass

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
OUT = os.environ.get('QA_OUT', os.path.join(tempfile.gettempdir(), 'qa-board'))
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def finish(browser=None):
    if browser is not None:
        browser.close()
    falhas = [r for r in RESULTS if not r[0]]
    summary = {
        'suite': 'board',
        'pass': len(RESULTS) - len(falhas),
        'fail': len(falhas),
        'checks': [{'ok': ok, 'name': name, 'info': info} for ok, name, info in RESULTS],
        'console': CONSOLE,
        'base': BASE,
    }
    with open(os.path.join(OUT, 'results.json'), 'w', encoding='utf-8') as fh:
        json.dump(summary, fh, ensure_ascii=False, indent=2)
    print(f'\n{summary["pass"]}/{len(RESULTS)} verificações OK; resultados em {OUT}')
    raise SystemExit(1 if falhas else 0)


def watch(page):
    page.on('console', lambda m: CONSOLE.append(f'{page.url}: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(f'{page.url}: {e}'))


def enter_bench(page):
    """Semeia a carreira (via seed_intro), escolhe a F1 pelo fluxo real e começa."""
    seed_intro(page)
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(700)
    if page.locator('#fases.show').count():
        page.locator('[data-play="f1-forum"]').click()
        page.wait_for_selector('#brief.show')
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(450)
    return page.inner_text('#phase')


def add_device(page, query, type_id):
    page.fill('#catQ', query)
    page.wait_for_timeout(220)
    item = page.locator(f'#cat .item[data-add="{type_id}"]')
    if item.count() != 1:
        raise AssertionError(f'catálogo não achou {type_id} para a busca {query!r}')
    item.click()
    page.wait_for_timeout(350)


def uids(page):
    return page.evaluate("Object.fromEntries(window.OnAirBench.state.devices.map(d => [d.type, d.uid]))")


def tap_port(page, uid, port):
    """Clique real na porta (pointerdown/up), limpando o toast que cobre o rodapé no celular."""
    sel = f'.port[data-uid="{uid}"][data-port="{port}"]'
    page.locator(sel).scroll_into_view_if_needed()
    page.locator(sel).click()
    page.wait_for_timeout(140)
    page.evaluate("document.getElementById('toast').classList.remove('show')")


def try_invalid(page, from_uid, from_port, to_uid, to_port):
    tap_port(page, from_uid, from_port)
    tap_port(page, to_uid, to_port)
    page.wait_for_selector('#connPanel:not([hidden])')
    page.wait_for_timeout(120)


def path_point(page, cable_id, frac=0.5):
    """Ponto em coordenadas de tela sobre o path SVG do cabo (fracao do comprimento)."""
    return page.evaluate("""([id, frac]) => {
      const p = document.querySelector(`#wires path[data-cable="${CSS.escape(id)}"]`);
      if (!p) return null;
      const q = p.getPointAtLength(p.getTotalLength() * frac);
      const b = document.getElementById('board').getBoundingClientRect();
      return [b.left + q.x, b.top + q.y];
    }""", [cable_id, frac])


def bend_of(page, cable_id):
    return page.evaluate("""(id) =>
      window.OnAirBench.state.cables.find(c => c.id === id)?.bend || null""", cable_id)


with sync_playwright() as p:
    browser = p.chromium.launch()

    # ---------- desktop ----------
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    watch(page)
    phase = enter_bench(page)
    check('F1 abre na bancada', 'Fórum' in phase or 'Forum' in phase, phase)

    check('barra da bancada existe', page.locator('#boardBar').is_visible())
    check('botão Organizar tem aria-label', 'Organizar' in (page.get_attribute('#bOrganize', 'aria-label') or ''))
    check('selo Acabamento visível', 'Acabamento' in page.inner_text('#finishBadge'), page.inner_text('#finishBadge'))
    check('rótulos de zona no tabuleiro', page.locator('#zones .zone').count() == 3
          and 'palco' in page.inner_text('#zones').lower() and 'saída' in page.inner_text('#zones').lower())

    before_devs = page.evaluate('window.OnAirBench.state.devices.length')
    add_device(page, 'camera de lente fixa', 'cam-fixa')
    add_device(page, 'monitor 24', 'monitor')
    add_device(page, 'monitor sdi', 'monitor-sdi')
    after_devs = page.evaluate('window.OnAirBench.state.devices.length')
    check('adiciona 2+ equipamentos pelo catálogo', after_devs - before_devs >= 2, f'{before_devs} -> {after_devs}')

    ids = uids(page)
    # Cabo HDMI válido: câmera -> monitor.
    tap_port(page, ids['cam-fixa'], 'out-hdmi-1')
    tap_port(page, ids['monitor'], 'in-hdmi-1')
    page.wait_for_timeout(300)
    cables_before = page.evaluate('window.OnAirBench.state.cables.length')
    check('cabo HDMI criado pela interface', cables_before == 1, f'cabos={cables_before}')

    # Organizar: muda x/y, preserva ids e cabos.
    pos_before = page.evaluate('window.OnAirBench.state.devices.map(d => ({uid:d.uid, type:d.type, x:d.x, y:d.y}))')
    cables_snapshot = page.evaluate('JSON.stringify(window.OnAirBench.state.cables)')
    page.click('#bOrganize')
    page.wait_for_timeout(450)
    pos_after = page.evaluate('window.OnAirBench.state.devices.map(d => ({uid:d.uid, type:d.type, x:d.x, y:d.y}))')
    cables_after = page.evaluate('JSON.stringify(window.OnAirBench.state.cables)')
    moved = any(a['x'] != b['x'] or a['y'] != b['y'] for a, b in zip(pos_before, pos_after))
    check('Organizar reposiciona equipamentos', moved)
    check('Organizar preserva ids e cabos',
          [d['uid'] for d in pos_before] == [d['uid'] for d in pos_after] and cables_snapshot == cables_after)
    cam = next(d for d in pos_after if d['type'] == 'cam-fixa')
    mon = next(d for d in pos_after if d['type'] == 'monitor')
    check('zonas: palco à esquerda da saída', cam['x'] < mon['x'], f"cam={cam['x']} monitor={mon['x']}")
    check('Organizar não criou overflow no tabuleiro', all(0 <= d['x'] <= 1990 for d in pos_after))
    # Seleção múltipla com Shift+clique e alinhamento à esquerda.
    heads = page.locator('.dev .hd')
    heads.nth(0).click(modifiers=['Shift'])
    heads.nth(1).click(modifiers=['Shift'])
    page.wait_for_timeout(200)
    check('Shift+clique seleciona dois equipamentos', '2 selecionados' in page.inner_text('#selCount'), page.inner_text('#selCount'))
    check('botões de alinhamento habilitam com seleção', page.is_enabled('#bAlignL') and page.is_enabled('#bDistX'))
    page.click('#bAlignL')
    page.wait_for_timeout(350)
    selected_x = page.evaluate("""() => {
      const ids = [...document.querySelectorAll('.dev.sel')].map(e => e.dataset.uid);
      return ids.map(uid => window.OnAirBench.state.devices.find(d => d.uid === uid).x);
    }""")
    check('Alinhar à esquerda iguala o x dos selecionados', len(set(selected_x)) == 1, str(selected_x))
    page.click('#bSelClear')
    page.wait_for_timeout(150)
    check('Limpar seleção zera a contagem', page.inner_text('#selCount') == '')
    page.evaluate('document.getElementById("stage").scrollTo(0, 0)')
    page.wait_for_timeout(250)
    page.screenshot(path=os.path.join(OUT, 'bancada-zonas.png'))

    # Filtro de cabos: esconde só no desenho, mantém o estado.
    page.click('[data-cable-filter="audio"]')
    page.wait_for_timeout(250)
    hidden_paths = page.locator('#wires path[data-cable]').count()
    state_cables = page.evaluate('window.OnAirBench.state.cables.length')
    check('filtro Áudio esconde cabo HDMI sem removê-lo', hidden_paths == 0 and state_cables == 1,
          f'paths={hidden_paths} cabos={state_cables}')
    page.click('[data-cable-filter="video"]')
    page.wait_for_timeout(250)
    check('filtro Vídeo volta a mostrar o cabo', page.locator('#wires path[data-cable]').count() == 1)
    check('filtro pressionado tem aria-pressed', page.get_attribute('[data-cable-filter="video"]', 'aria-pressed') == 'true')
    page.click('[data-cable-filter="all"]')
    page.wait_for_timeout(200)

    # Snap ao arrastar: a posição salva fica múltipla de 20.
    page.evaluate('document.getElementById("stage").scrollTo(0, 0)')
    header = page.locator(f'.dev[data-uid="{ids["cam-fixa"]}"] .hd')
    box = header.bounding_box()
    if box:
        page.mouse.move(box['x'] + 30, box['y'] + 22)
        page.mouse.down()
        page.mouse.move(box['x'] + 150, box['y'] + 102, steps=6)
        page.mouse.up()
        page.wait_for_timeout(300)
    dragged = page.evaluate("window.OnAirBench.state.devices.find(d => d.type === 'cam-fixa')")
    check('arrastar encaixa na grade de 20 px', dragged['x'] % 20 == 0 and dragged['y'] % 20 == 0,
          f"x={dragged['x']} y={dragged['y']}")

    # Erro HDMI -> SDI: primeira tentativa curta, segunda com explicação e sugestão.
    try_invalid(page, ids['cam-fixa'], 'out-hdmi-1', ids['monitor-sdi'], 'in-sdi-1')
    first_level = page.get_attribute('#connPanel', 'data-level')
    first_reason = page.inner_text('#cpReason')
    first_text = page.inner_text('#connPanel')
    check('erro mostra origem, destino e portas',
          'Câmera de lente fixa' in first_text and 'Monitor SDI' in first_text
          and 'HDMI' in first_text and 'SDI' in first_text)
    check('primeira tentativa mostra motivo curto', first_level == 'short'
          and 'hdmi' in first_reason.lower() and 'sdi' in first_reason.lower())
    check('primeira tentativa não entrega a sugestão', page.locator('#cpSuggestWrap').is_hidden())
    page.screenshot(path=os.path.join(OUT, 'erro-curto.png'))
    page.click('#cpClose')
    page.wait_for_timeout(120)

    try_invalid(page, ids['cam-fixa'], 'out-hdmi-1', ids['monitor-sdi'], 'in-sdi-1')
    long_text = page.inner_text('#connPanel')
    suggestion = page.inner_text('#cpSuggest')
    check('segunda tentativa igual mostra dica longa', page.get_attribute('#connPanel', 'data-level') == 'long'
          and len(page.inner_text('#cpLong')) > len(first_reason))
    check('dica longa sugere conversor HDMI -> SDI',
          'conversor' in suggestion.lower() and 'hdmi' in suggestion.lower() and 'sdi' in suggestion.lower(),
          suggestion)
    check('dica longa explica o padrão técnico', 'padrões diferentes' in page.inner_text('#cpLong'))
    check('últimos erros guarda as duas tentativas', page.locator('#lastErrors li').count() == 2)
    check('memória da bancada guarda os erros sem persistir', page.evaluate('window.OnAirBench.lastErrors.length') == 2)
    check('painel de erros tem título e contagem', 'Últimos erros (2)' in page.inner_text('#lastErrorsWrap'))
    check('erro não abre modal bloqueante', page.locator('.modal.show').count() == 0)
    page.screenshot(path=os.path.join(OUT, 'erro-longo.png'))
    page.click('#lastErrorsWrap summary')
    page.wait_for_timeout(200)
    page.screenshot(path=os.path.join(OUT, 'ultimos-erros.png'))
    page.click('#cpClose')
    page.wait_for_timeout(120)

    # A fase continua jogável: liga a saída SDI da câmera no monitor SDI.
    tap_port(page, ids['cam-fixa'], 'out-sdi-1')
    tap_port(page, ids['monitor-sdi'], 'in-sdi-1')
    page.wait_for_timeout(350)
    recovered = page.evaluate('window.OnAirBench.state.cables.length')
    check('jogador consegue corrigir e ligar após o erro', recovered == 2, f'cabos={recovered}')
    page.evaluate('document.getElementById("stage").scrollTo(0, 0)')
    page.wait_for_timeout(250)
    page.screenshot(path=os.path.join(OUT, 'bancada-final.png'))

    # ---------- dobra ajustável e chicote (#23), em contexto isolado ----------
    # Contexto próprio: as verificações abaixo não mexem na bancada usada pelos 40 checks anteriores.
    bctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    bp = bctx.new_page()
    watch(bp)
    enter_bench(bp)
    add_device(bp, 'camera de lente fixa', 'cam-fixa')
    add_device(bp, 'monitor 24', 'monitor')
    bids = uids(bp)
    tap_port(bp, bids['cam-fixa'], 'out-hdmi-1')
    tap_port(bp, bids['monitor'], 'in-hdmi-1')
    bp.wait_for_timeout(300)
    cable_id = bp.evaluate('window.OnAirBench.state.cables[0].id')
    path = bp.locator(f'#wires path[data-cable="{cable_id}"]')
    path.scroll_into_view_if_needed()
    point = path_point(bp, cable_id, 0.5)
    bp.mouse.dblclick(point[0], point[1])
    bp.wait_for_timeout(300)

    bend = bend_of(bp, cable_id)
    check('duplo clique no cabo cria dobra', isinstance(bend, dict)
          and all(isinstance(bend.get(k), (int, float)) for k in ('x', 'y')), str(bend))
    handle = bp.locator(f'#wires .bend-handle[data-bend="{cable_id}"]')
    check('alça da dobra visível e acessível', handle.count() == 1 and handle.is_visible()
          and handle.get_attribute('tabindex') == '0' and bool(handle.get_attribute('aria-label')),
          handle.get_attribute('aria-label') or 'sem aria-label')
    check('duplo clique não remove o cabo', bp.evaluate('window.OnAirBench.state.cables.length') == 1)

    box = handle.bounding_box()
    bp.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    bp.mouse.down()
    bp.mouse.move(box['x'] + box['width'] / 2 + 60, box['y'] + box['height'] / 2 + 40, steps=6)
    bp.mouse.up()
    bp.wait_for_timeout(250)
    moved = bend_of(bp, cable_id)
    check('arrastar a alça move a dobra', isinstance(moved, dict)
          and moved['x'] > bend['x'] + 40 and moved['y'] > bend['y'] + 25,
          f'{bend} -> {moved}')

    handle = bp.locator(f'#wires .bend-handle[data-bend="{cable_id}"]')
    handle.focus()
    bp.keyboard.press('ArrowRight')
    bp.wait_for_timeout(200)
    keyed = bend_of(bp, cable_id)
    check('seta direita move a dobra 20 px', keyed and abs(keyed['x'] - moved['x'] - 20) < 0.01,
          f'{moved} -> {keyed}')

    before_rearrange = bend_of(bp, cable_id)
    cables_before_rearrange = bp.evaluate('JSON.stringify(window.OnAirBench.state.cables)')
    bp.click('#bOrganize')
    bp.wait_for_timeout(350)
    header = bp.locator(f'.dev[data-uid="{bids["cam-fixa"]}"] .hd')
    hbox = header.bounding_box()
    if hbox:
        bp.mouse.move(hbox['x'] + 30, hbox['y'] + 22)
        bp.mouse.down()
        bp.mouse.move(hbox['x'] + 90, hbox['y'] + 62, steps=5)
        bp.mouse.up()
        bp.wait_for_timeout(250)
    check('Organizar e snap preservam a dobra',
          bend_of(bp, cable_id) == before_rearrange
          and bp.evaluate('JSON.stringify(window.OnAirBench.state.cables)') == cables_before_rearrange,
          str(bend_of(bp, cable_id)))

    handle = bp.locator(f'#wires .bend-handle[data-bend="{cable_id}"]')
    handle.focus()
    bp.keyboard.press('Delete')
    bp.wait_for_timeout(250)
    check('Delete remove a dobra', bend_of(bp, cable_id) is None
          and bp.locator(f'#wires .bend-handle[data-bend="{cable_id}"]').count() == 0)

    snapshot = bp.evaluate('JSON.stringify(window.OnAirBench.state.cables)')
    bp.click('#bHarness')
    bp.wait_for_timeout(250)
    check('Chicote liga e marca aria-pressed', bp.get_attribute('#bHarness', 'aria-pressed') == 'true')
    check('Chicote ligado não altera S.cables',
          bp.evaluate('JSON.stringify(window.OnAirBench.state.cables)') == snapshot)
    bp.click('#bHarness')
    bp.wait_for_timeout(250)
    check('Chicote desliga sem alterar S.cables',
          bp.get_attribute('#bHarness', 'aria-pressed') == 'false'
          and bp.evaluate('JSON.stringify(window.OnAirBench.state.cables)') == snapshot)

    path = bp.locator(f'#wires path[data-cable="{cable_id}"]')
    path.scroll_into_view_if_needed()
    point = path_point(bp, cable_id, 0.25)
    bp.mouse.dblclick(point[0], point[1])
    bp.wait_for_timeout(250)
    saved = bend_of(bp, cable_id)
    bp.reload()
    bp.wait_for_timeout(700)
    if bp.locator('#fases.show').count():
        bp.locator('[data-play="f1-forum"]').click()
        bp.wait_for_selector('#brief.show')
        bp.evaluate("document.getElementById('bStart').click()")
        bp.wait_for_timeout(450)
    bp.wait_for_timeout(250)
    check('save/recarrega preserva a dobra', isinstance(saved, dict) and bend_of(bp, cable_id) == saved,
          f'salvo={saved} recarregado={bend_of(bp, cable_id)}')
    bp.screenshot(path=os.path.join(OUT, 'dobra-chicote.png'))
    check('console limpo na bancada com dobras', not CONSOLE, ' | '.join(CONSOLE[:2]))
    bctx.close()

    check('console limpo no desktop', not CONSOLE, ' | '.join(CONSOLE[:2]))

    # ---------- mobile 390 px ----------
    mobile = browser.new_context(locale='pt-BR', viewport={'width': 390, 'height': 844})
    mp = mobile.new_page()
    watch(mp)
    enter_bench(mp)
    width_open = mp.evaluate('document.documentElement.scrollWidth')
    check('mobile 390: sem overflow com catálogo aberto', width_open <= 390, f'scrollWidth={width_open}')

    # Recolhe os painéis para a bancada ficar visível, como o jogador faria no celular.
    mp.click('#tCat')
    mp.wait_for_timeout(350)
    mp.click('#tSide')
    mp.wait_for_timeout(450)
    width_closed = mp.evaluate('document.documentElement.scrollWidth')
    bar_box = mp.locator('#boardBar').bounding_box()
    buttons = mp.evaluate("Array.from(document.querySelectorAll('#boardBar button')).map(b => Math.round(b.getBoundingClientRect().right))")
    check('mobile 390: sem overflow com painéis recolhidos', width_closed <= 390, f'scrollWidth={width_closed}')
    check('mobile 390: barra de ferramentas cabe na tela', bool(bar_box) and bar_box['x'] >= 0
          and bar_box['x'] + bar_box['width'] <= 391, str(bar_box))
    check('mobile 390: todos os botões da barra visíveis', bool(buttons) and max(buttons) <= 390, str(buttons))
    check('mobile 390: rótulos de zona presentes', mp.locator('#zones .zone').count() == 3)
    before_m = mp.evaluate('window.OnAirBench.state.devices.map(d => [d.x, d.y])')
    mp.click('#bOrganize')
    mp.wait_for_timeout(350)
    after_m = mp.evaluate('window.OnAirBench.state.devices.map(d => [d.x, d.y])')
    width_after_m = mp.evaluate('document.documentElement.scrollWidth')
    check('mobile 390: Organizar funciona sem overflow', before_m != after_m and width_after_m <= 390,
          f'scrollWidth={width_after_m}')
    mp.screenshot(path=os.path.join(OUT, 'mobile-390.png'))

    # Erro também no celular: painel não pode estourar a largura.
    mp.click('#tCat')
    mp.wait_for_timeout(350)
    add_device(mp, 'camera de lente fixa', 'cam-fixa')
    add_device(mp, 'monitor sdi', 'monitor-sdi')
    mp.click('#tCat')
    mp.wait_for_timeout(350)
    mids = uids(mp)
    try_invalid(mp, mids['cam-fixa'], 'out-hdmi-1', mids['monitor-sdi'], 'in-sdi-1')
    panel_box = mp.locator('#connPanel').bounding_box()
    width_error = mp.evaluate('document.documentElement.scrollWidth')
    check('mobile 390: painel de erro cabe na tela', bool(panel_box) and panel_box['x'] >= 0
          and panel_box['x'] + panel_box['width'] <= 391, str(panel_box))
    check('mobile 390: erro não cria overflow horizontal', width_error <= 390, f'scrollWidth={width_error}')
    mp.screenshot(path=os.path.join(OUT, 'mobile-390-erro.png'))

    check('console limpo no mobile', not CONSOLE, ' | '.join(CONSOLE[:2]))

    finish(browser)
