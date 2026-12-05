"""QA da página de Operação: bancada derivada, multiview, CUT, áudio, GC, replay, PTZ e tally.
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

# Equipamentos que precisam de energia na bancada de QA. Microfone com fio não precisa;
# o mic sem fio recebe pilhas. A câmera PTZ aceita AC (alternativa ao PoE).
AC_DEVICES = {
    'cam-fixa', 'cam-ptz-ndi', 'mesa-som', 'stagebox-analogico', 'caixa-ativa',
    'gerador-caracteres', 'servidor-replay', 'tally-controller',
}


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def bench(cameras=2):
    """Bancada mínima: tomada do local + câmeras ligadas na energia (sem áudio/GC/replay)."""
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


def full_bench():
    """Bancada da operação completa: 2 câmeras (uma PTZ), 2 mics, mesa, stagebox, PA,
    GC, replay e central de tally, tudo com energia."""
    spec = [
        'cam-fixa', 'cam-ptz-ndi', 'mic-fio', 'mic-sf', 'mesa-som',
        'stagebox-analogico', 'caixa-ativa', 'gerador-caracteres',
        'servidor-replay', 'tally-controller',
    ]
    devices, cables, counts = [], [], {}
    tomada, port = 0, 0

    def add(kind):
        counts[kind] = counts.get(kind, 0) + 1
        uid = f'{kind}#{counts[kind]}'
        devices.append({'uid': uid, 'type': kind, 'x': 0, 'y': 0})
        return uid

    for kind in spec:
        uid = add(kind)
        if kind in AC_DEVICES:
            if port == 0:
                tomada += 1
                devices.append({'uid': f'local-tomada#{tomada}', 'type': 'local-tomada', 'x': 0, 'y': 0})
            cables.append({
                'id': f'ac-{uid}',
                'from': {'uid': f'local-tomada#{tomada}', 'port': f'out-ac-{port + 1}'},
                'to': {'uid': uid, 'port': 'in-ac-1'},
                'type': 'ac',
            })
            port = (port + 1) % 3
        if kind == 'mic-sf':
            pilhas = add('pilhas')
            cables.append({
                'id': f'pilha-{uid}',
                'from': {'uid': pilhas, 'port': 'out-pilha-1'},
                'to': {'uid': uid, 'port': 'in-pilha-1'},
                'type': 'pilha',
            })
    return {'devices': devices, 'cables': cables}


def seed(page, data):
    page.evaluate(
        "([b, id]) => { localStorage.setItem('onair-bancada-f1-forum', JSON.stringify(b));"
        " localStorage.setItem('onair-fase-atual', id); }",
        [data, 'f1-forum'],
    )


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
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

    # 3) Bancada só com câmeras: recursos da bancada ficam indisponíveis.
    seed(page, bench(2))
    page.reload()
    page.wait_for_selector('#opMain:not([hidden])')
    page.wait_for_timeout(300)
    check('sem áudio, o painel explica que falta a mesa',
          'SEM ÁUDIO' in page.inner_text('#audioStatus') and page.locator('#audioChannels .ch').count() == 0,
          page.inner_text('#audioStatus'))
    check('GC indisponível sem gerador de caracteres', page.locator('#gcBtn').is_disabled())
    check('replay indisponível sem servidor de replay', page.locator('#replayBtn').is_disabled())
    check('PTZ não aparece sem câmera PTZ', page.locator('#ptzPanel').is_hidden())
    check('tally é local sem central', 'local' in page.inner_text('#tallyMode').lower(), page.inner_text('#tallyMode'))
    page.locator('#sources .tile').nth(0).click()
    page.locator('#cut').click()
    page.wait_for_timeout(150)
    check('PGM sem caminho de áudio mostra SEM ÁUDIO',
          page.locator('#pgmAudio').is_visible() and page.inner_text('#pgmAudio') == 'SEM ÁUDIO',
          page.inner_text('#pgmAudio'))
    page.screenshot(path=os.path.join(OUT, 'operacao-sem-audio.png'), full_page=True)

    # 4) Bancada completa: câmeras, áudio, GC, replay, PTZ e tally derivados da montagem.
    seed(page, full_bench())
    page.reload()
    page.wait_for_selector('#opMain:not([hidden])')
    page.wait_for_timeout(300)
    check('carrega bancada semeada da fase', page.locator('#opMain').is_visible())
    tiles = page.locator('#sources .tile')
    check('multiview mostra as 2 câmeras da bancada', tiles.count() == 2, f'{tiles.count()} tiles')
    check('GC e replay não viram tiles independentes', tiles.count() == 2)

    # 5) Áudio derivado: 2 mics + mesa = pelo menos 2 faders e master funcionando.
    channels = page.locator('#audioChannels .ch')
    check('painel de áudio deriva os canais da bancada', channels.count() >= 2, f'{channels.count()} canais')
    check('painel de áudio lista microfone e música',
          'Microfone' in page.inner_text('#audioChannels') and 'Música' in page.inner_text('#audioChannels'))
    page.evaluate("""() => {
        const master = document.querySelector('#masterFader');
        master.value = '35';
        master.dispatchEvent(new Event('input', { bubbles: true }));
    }""")
    page.wait_for_timeout(80)
    check('fader master muda o valor e o áudio',
          page.inner_text('#masterVal') == '35' and 'NO AR' in page.inner_text('#audioStatus'),
          page.inner_text('#masterVal'))

    # 6) PTZ: aparece com a câmera PTZ e muda o enquadramento do tile.
    check('PTZ aparece com câmera PTZ na bancada', page.locator('#ptzPanel').is_visible())
    check('PTZ aponta para a câmera PTZ', page.inner_text('#ptzTarget') == 'Câmera 2',
          page.inner_text('#ptzTarget'))
    page.evaluate("""() => {
        const tile = [...document.querySelectorAll('#sources .tile')]
          .find((item) => item.dataset.id.includes('cam-ptz-ndi'));
        window.__ptzBefore = tile.querySelector('canvas').toDataURL();
    }""")
    page.evaluate("""() => {
        const pan = document.querySelector('#ptzPan');
        pan.value = '70';
        pan.dispatchEvent(new Event('input', { bubbles: true }));
    }""")
    page.wait_for_timeout(100)
    ptz_changed = page.evaluate("""() => {
        const tile = [...document.querySelectorAll('#sources .tile')]
          .find((item) => item.dataset.id.includes('cam-ptz-ndi'));
        return tile.querySelector('canvas').toDataURL() !== window.__ptzBefore;
    }""")
    check('PTZ muda o enquadramento simulado do tile',
          page.inner_text('#ptzPanVal') == '70' and ptz_changed,
          f'pan={page.inner_text("#ptzPanVal")}')

    # 7) Preview, CUT, tally no PGM e áudio no ar.
    check('program começa no preto', page.inner_text('#pgmName') == 'PRETO')
    tiles.nth(0).click()
    page.wait_for_timeout(120)
    check('clicar na fonte seleciona o preview', page.inner_text('#pvwName') == 'Câmera 1')
    page.locator('#cut').click()
    page.wait_for_timeout(150)
    check('CUT muda o program', page.inner_text('#pgmName') == 'Câmera 1')
    check('tile do program fica marcado', 'pgm' in (tiles.nth(0).get_attribute('class') or ''))
    check('tile da câmera no PGM mostra NO AR',
          'onair-camera' in (tiles.nth(0).get_attribute('class') or '') and
          page.locator('#sources .tile').nth(0).locator('.tally.noar').is_visible())
    check('PGM com mesa e mic ativos tem áudio', 'ÁUDIO' in page.inner_text('#pgmAudio'),
          page.inner_text('#pgmAudio'))
    check('tally oficial com central na bancada', 'oficial' in page.inner_text('#tallyMode').lower(),
          page.inner_text('#tallyMode'))

    # 8) GC abre, recebe nome/função e sobrepõe o programa.
    check('botão GC disponível com gerador ativo', page.locator('#gcBtn').is_enabled())
    page.locator('#gcBtn').click()
    page.wait_for_timeout(100)
    check('GC abre o painel de nome e função', page.locator('#gcPanel').is_visible())
    page.locator('#gcName').fill('Marina Costa')
    page.locator('#gcRole').fill('Apresentadora')
    page.locator('#gcApply').click()
    page.wait_for_timeout(150)
    check('GC sobrepõe o PGM com o nome',
          page.locator('#pgmGcOverlay').is_visible() and 'Marina Costa' in page.inner_text('#pgmGcName'),
          page.inner_text('#pgmGcName'))
    check('GC continua fora do multiview', page.locator('#sources .tile').count() == 2)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(80)
    page.screenshot(path=os.path.join(OUT, 'operacao-gc.png'), full_page=True)
    page.locator('#gcClose').click()
    page.wait_for_timeout(80)

    # 9) Replay: marca o último corte, entra no preview, toca e volta.
    page.locator('#replayBtn').click()
    page.wait_for_timeout(120)
    check('replay marca o último corte no preview', page.inner_text('#pvwName').startswith('Replay'),
          page.inner_text('#pvwName'))
    page.locator('#cut').click()
    page.wait_for_timeout(150)
    check('replay entra no PGM', page.inner_text('#pgmName').startswith('Replay'),
          page.inner_text('#pgmName'))
    page.wait_for_timeout(3300)
    check('replay toca uma vez e volta para a câmera', page.inner_text('#pgmName') == 'Câmera 1',
          page.inner_text('#pgmName'))

    # 10) O diretor chama um comando e o corte correto conta acerto.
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

    # 11) Resultado: acelera os tempos do diretor e confere os novos campos.
    page.evaluate("""() => {
        const original = window.setTimeout;
        window.setTimeout = (fn, ms, ...args) => original(fn, Math.min(ms || 0, 80), ...args);
    }""")
    page.locator('#start').click()
    page.wait_for_selector('#result:not([hidden])', timeout=15000)
    page.wait_for_timeout(120)
    result_assembly = page.inner_text('#resAssembly')
    check('resultado mostra a linha Operação veio da montagem',
          'Operação veio da montagem' in result_assembly, result_assembly)
    check('resultado mostra áudio no ar e tally oficial',
          page.inner_text('#resAudio') != '—' and 'oficial' in page.inner_text('#resTally').lower(),
          f"áudio={page.inner_text('#resAudio')} tally={page.inner_text('#resTally')}")
    check('resultado tem GC, replay e comandos perdidos',
          page.locator('#resGc').is_visible() and
          page.locator('#resReplay').is_visible() and
          page.locator('#resMissed').is_visible())
    page.screenshot(path=os.path.join(OUT, 'operacao-resultado.png'), full_page=True)

    # 12) Mobile: 390 px sem rolagem horizontal e com os novos painéis na tela.
    page.set_viewport_size({'width': 390, 'height': 844})
    page.reload()
    page.wait_for_selector('#opMain:not([hidden])')
    page.wait_for_timeout(300)
    overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check('layout de 390 px não estoura na horizontal', overflow <= 1, f'{overflow}px')
    check('CUT continua visível no celular', page.locator('#cut').is_visible())
    check('multiview continua com 2 fontes no celular', page.locator('#sources .tile').count() == 2)
    check('painel de áudio aparece no celular', page.locator('#audioChannels .ch').count() >= 2)
    check('GC, replay e PTZ continuam visíveis no celular',
          page.locator('#gcBtn').is_visible() and
          page.locator('#replayBtn').is_visible() and
          page.locator('#ptzPanel').is_visible())
    page.screenshot(path=os.path.join(OUT, 'operacao-mobile.png'), full_page=True)

    # 13) Com o localStorage bloqueado, a página não quebra e explica o motivo.
    blocked = browser.new_context(locale='pt-BR', viewport={'width': 1100, 'height': 800})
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
