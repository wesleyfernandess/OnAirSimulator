"""QA real no navegador da composição local do motor esportivo (PR #33).

Sobe um servidor HTTP local temporário na raiz do repositivo, monta a demo em uma
página em branco da mesma origem e verifica câmeras, corte, gol, IN/OUT, replay
em outro ângulo, câmera lenta, GC, playlist, falha/recuperação, retorno ao vivo,
console limpo e 390 px. Nenhuma partida externa é carregada e nada é publicado.

Uso: python tests/e2e/qa_sports_engine.py
"""
import functools
import http.server
import json
import os
import sys
import threading

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('Playwright não instalado; instale playwright + chromium para rodar este QA.')
    sys.exit(2)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


server = Server(('127.0.0.1', 0), functools.partial(QuietHandler, directory=ROOT))
BASE = f'http://127.0.0.1:{server.server_address[1]}'
threading.Thread(target=server.serve_forever, daemon=True).start()

RESULTS, CONSOLE = [], []
BLANK = """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>QA Sports Engine</title><style>body{margin:0;background:#0d1216}</style></head>
<body><div id="host"></div></body></html>"""


def check(name, cond, info=''):
    RESULTS.append({'name': name, 'ok': bool(cond), 'info': str(info)})
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def data_url(selector):
    return page.evaluate("s => document.querySelector(s).toDataURL()", selector)


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.route('**/favicon.ico', lambda route: route.fulfill(status=204, body=''))
        page.route(f'{BASE}/qa-sports-engine/',
                   lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=BLANK))
        page.goto(f'{BASE}/qa-sports-engine/')
        page.wait_for_timeout(120)

        # 1) Módulos carregam na origem da página; sem login/carreira envolvidos.
        mounted = page.evaluate("""async () => {
            const ui = await import('/src/ui/sports-demo.js');
            const bridge = await import('/src/data/sports-engine-bridge.js');
            const host = document.getElementById('host');
            const handle = ui.mountSportsDemo({ doc: document, win: window, host, seed: 'qa-sports-engine' });
            window.__demo = handle;
            window.__bridgeModule = bridge;
            return {
                demo: ui.SPORTS_DEMO_CONTRACT,
                bridge: handle.bridgeContract,
                cameras: bridge.CAMERA_IDS.length,
                label: handle.label,
                rootLabel: host.querySelector('[data-osd="label"]').textContent,
                storage: Object.keys(localStorage).filter(k => /carreira|supabase|auth/.test(k))
            };
        }""")
        check('módulos da demo e da ponte carregam no navegador',
              mounted['demo'] == 'onair.sports.demo/1' and mounted['bridge'] == 'onair.replay.integration/2',
              f"{mounted['demo']} / {mounted['bridge']}")
        check('demo monta com rótulo de não mesclado e sem login/carreira',
              'PR #33, não mesclado' in mounted['label'] and
              mounted['label'] == mounted['rootLabel'] and mounted['storage'] == [],
              mounted['label'])

        # 2) DOM/canvas: programa, preview e 8 câmeras reais.
        dom = page.evaluate("""() => {
            const q = s => document.querySelectorAll(s).length;
            const tiles = [...document.querySelectorAll('[data-osd="cam-select"]')];
            return {
                root: q('[data-osd="root"]'), program: q('[data-osd="program"]'),
                preview: q('[data-osd="preview"]'), tiles: tiles.length,
                tileCanvases: q('[data-osd="cam-canvas"]'),
                ids: tiles.map(t => t.getAttribute('data-cam')),
                images: [...document.querySelectorAll('[data-osd="cam-canvas"]')]
                    .map(c => c.toDataURL())
            };
        }""")
        check('demo monta canvas de programa e preview',
              dom['root'] == 1 and dom['program'] == 1 and dom['preview'] == 1, str(dom)[:100])
        check('oito câmeras aparecem com imagens próprias',
              dom['tiles'] == 8 and dom['tileCanvases'] == 8 and
              dom['ids'] == [f'cam-{i}' for i in range(1, 9)] and
              len(set(dom['images'])) == 8,
              f"{dom['tiles']} tiles, {len(set(dom['images']))} imagens distintas")

        # 3) Trocar câmera muda a imagem do preview (com a simulação pausada).
        page.evaluate('__demo.pause()')
        before_preview = data_url('[data-osd="preview"]')
        page.click('[data-osd="cam-select"][data-cam="cam-4"]')
        after_preview = data_url('[data-osd="preview"]')
        selected = page.get_attribute('[data-osd="cam-select"][data-cam="cam-4"]', 'data-selected')
        check('trocar câmera muda a imagem do preview',
              before_preview != after_preview and selected == 'true', f'selected={selected}')

        # 4) O corte leva o preview para o programa e muda a imagem exibida.
        before_program = data_url('[data-osd="program"]')
        page.click('[data-osd="cut"]')
        after_program = data_url('[data-osd="program"]')
        program_source = page.evaluate('__demo.bridge.switcher.program')
        check('corte muda a imagem do programa',
              before_program != after_program and program_source == 'cam-4', program_source)

        # 5) Gol determinístico gera placar, evento e GC automático.
        page.evaluate('__demo.resume()')
        page.wait_for_function('window.__demo && window.__demo.bridge.match.score.blue >= 1', timeout=20000)
        goal = page.evaluate("""() => ({
            score: document.querySelector('[data-osd="score"]').textContent,
            gc: document.querySelector('[data-osd="gc-text"]').textContent,
            gcVisible: !document.querySelector('[data-osd="gc-text"]').hidden,
            events: __demo.bridge.bus.byType('GOAL').map(e => ({ tick: e.tick, score: e.score })),
            gcScore: __demo.bridge.graphics.score
        })""")
        check('gol gera marcador, evento único e GC',
              'AZUL 1' in goal['score'] and len(goal['events']) == 1 and
              goal['gcScore']['blue'] == 1 and 'GOL' in goal['gc'] and goal['gcVisible'],
              f"{goal['score']} · tick {goal['events'][0]['tick']}")

        # 6) IN/OUT gravados no player A pela interface.
        page.evaluate('__demo.pause()')
        page.click('[data-osd="mark-in"]')
        page.evaluate('__demo.tick(33); __demo.tick(33)')
        page.click('[data-osd="mark-out"]')
        marks = page.evaluate("""() => {
            const p = __demo.bridge.replay.get('A');
            return { inTick: p.inTick, outTick: p.outTick,
                     text: document.querySelector('[data-osd="status"]').textContent };
        }""")
        check('marcação IN/OUT aparece no jogador e no status',
              marks['inTick'] is not None and marks['outTick'] > marks['inTick'] and
              'IN ' in marks['text'], f"IN {marks['inTick']} / OUT {marks['outTick']}")

        # 7) Preparar em outro ângulo e colocar replay no ar muda o programa.
        page.evaluate("__demo.bridge.replay.setCamera('A', 'cam-3')")
        live_program = data_url('[data-osd="program"]')
        page.click('[data-osd="prepare"]')
        prepared = page.evaluate("""() => {
            const p = __demo.bridge.replay.get('A');
            return { cameraId: p.cameraId, mode: p.mode, inTick: p.inTick, outTick: p.outTick };
        }""")
        page.click('[data-osd="put-air"]')
        replay_program = data_url('[data-osd="program"]')
        put_on_air = page.evaluate("""() => ({
            program: __demo.bridge.switcher.program,
            output: __demo.bridge.replay.outputSource,
            tally: document.querySelector('[data-osd="program-name"]').textContent
        })""")
        check('replay preparado em outro ângulo (cam-3)',
              prepared['mode'] == 'event' and prepared['cameraId'] == 'cam-3' and
              prepared['outTick'] > prepared['inTick'], str(prepared))
        check('replay no ar troca fonte e imagem do programa',
              put_on_air['program'] == 'replay-a' and put_on_air['output'] == 'A' and
              live_program != replay_program, str(put_on_air))

        # 8) Câmera lenta: velocidade altera o avanço real do playhead.
        # Re prepara o gol com a janela completa (a marcação manual era curta).
        page.evaluate("""() => {
            window.__bridgeModule.prepareReplay(__demo.bridge, {
                playerId: 'A', goal: true, cameraId: 'cam-3', speed: 0.5
            });
            __demo.render();
        }""")
        page.select_option('[data-osd="speed"]', '0.5')
        page.click('[data-osd="play"]')
        page.evaluate('__demo.resume()')
        start = page.evaluate("""() => ({ tick: __demo.bridge.match.tick,
            playhead: __demo.bridge.replay.get('A').playhead,
            speed: __demo.bridge.replay.get('A').speed })""")
        page.wait_for_timeout(700)
        end = page.evaluate("""() => ({ tick: __demo.bridge.match.tick,
            playhead: __demo.bridge.replay.get('A').playhead,
            speed: __demo.bridge.replay.get('A').speed })""")
        d_tick = end['tick'] - start['tick']
        d_head = end['playhead'] - start['playhead']
        check('slow motion a 50% avança o playhead mais devagar que o relógio',
              start['speed'] == 0.5 and d_tick > 0 and d_head > 0 and d_head < d_tick * 0.75,
              f'playhead +{d_head:.2f} / tick +{d_tick}')

        # 9) Playlist local fixa eventos no buffer compartilhado.
        page.evaluate('__demo.pause()')
        pins_before = page.evaluate('__demo.bridge.buffer.pinned.size')
        page.click('[data-osd="save"]')
        playlist = page.evaluate("""() => ({
            items: document.querySelectorAll('[data-osd="playlist-item"]').length,
            pins: __demo.bridge.buffer.pinned.size,
            manual: __demo.bridge.bus.byType('MANUAL').length
        })""")
        check('playlist salva evento e fixa quadros no buffer',
              playlist['items'] >= 1 and playlist['pins'] > pins_before and playlist['manual'] >= 1,
              str(playlist))

        # 10) GC pode ser escondido/reexibido pelo operador.
        gc_before = page.evaluate('__demo.bridge.graphics.lowerThird.visible')
        page.click('[data-osd="gc"]')
        gc_after = page.evaluate("""() => ({
            visible: __demo.bridge.graphics.lowerThird.visible,
            hidden: document.querySelector('[data-osd="gc-text"]').hidden
        })""")
        check('botão de GC alterna lower third',
              gc_before != gc_after['visible'] and gc_after['hidden'] == (not gc_after['visible']),
              f"{gc_before} -> {gc_after}")

        # 11) Falha e recuperação da transmissão simulada.
        page.click('[data-osd="fault"]')
        fault = page.evaluate("""() => ({
            state: __demo.bridge.streaming.state,
            delivering: __demo.bridge.streaming.isDelivering,
            chip: document.querySelector('[data-osd="stream"]').getAttribute('data-state')
        })""")
        page.click('[data-osd="recover"]')
        recovered = page.evaluate("""() => ({
            state: __demo.bridge.streaming.state,
            delivering: __demo.bridge.streaming.isDelivering,
            recovered: __demo.bridge.streaming.actions.faultsRecovered
        })""")
        check('falha de streaming é injetada e recuperada',
              fault['state'] == 'error' and not fault['delivering'] and fault['chip'] == 'error' and
              recovered['state'] == 'live' and recovered['delivering'] and recovered['recovered'] >= 1,
              f"{fault} -> {recovered}")

        # 12) Volta ao vivo sem parar a partida.
        tick_before_live = page.evaluate('__demo.bridge.match.tick')
        page.click('[data-osd="return-live"]')
        live = page.evaluate("""() => ({
            program: __demo.bridge.switcher.program,
            output: __demo.bridge.replay.outputSource,
            score: { ...__demo.bridge.match.score }
        })""")
        page.evaluate('__demo.tick(33)')
        tick_after_live = page.evaluate('__demo.bridge.match.tick')
        check('retorno ao vivo restaura câmera 1 sem interromper a partida',
              live['program'] == 'cam-1' and live['output'] == 'live' and
              tick_after_live > tick_before_live, f"{live} tick {tick_before_live}->{tick_after_live}")

        # 13) Multiview pode ser recolhido.
        grid_before = page.is_visible('[data-osd="multiview-grid"]')
        page.click('[data-osd="multiview"]')
        grid_after = page.is_visible('[data-osd="multiview-grid"]')
        check('multiview alterna exibição', grid_before and not grid_after, f'{grid_before} -> {grid_after}')

        # Reabre o multiview para a evidência mostrar as oito fontes.
        page.click('[data-osd="multiview"]')
        page.evaluate('__demo.resume()')
        page.wait_for_timeout(250)
        page.screenshot(path=os.path.join(OUT, 'sports-engine-demo-desktop.png'), full_page=True)

        # 14) Console limpo e 390 px sem rolagem horizontal.
        check('sem erro de console ou exceção de página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(180)
        overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('390 px sem rolagem horizontal', overflow <= 1, f'{overflow}px')
        page.screenshot(path=os.path.join(OUT, 'sports-engine-demo-mobile-390.png'), full_page=True)
        check('sem erro de console após redimensionar', not CONSOLE, ' | '.join(CONSOLE[:3]))

        browser.close()
finally:
    server.shutdown()
    server.server_close()

with open(os.path.join(OUT, 'qa-sports-engine.json'), 'w', encoding='utf-8') as fh:
    json.dump({'checks': RESULTS, 'consoleErrors': CONSOLE}, fh, ensure_ascii=False, indent=2)

falhas = [item for item in RESULTS if not item['ok']]
print(f"\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; evidências em {OUT}")
sys.exit(1 if falhas else 0)
