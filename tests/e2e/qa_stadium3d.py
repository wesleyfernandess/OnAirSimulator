"""QA real em Chromium do estádio 3D sobre a ponte do Sports Engine.

Sobe um servidor HTTP local temporário na raiz do repositório, monta o estádio
em uma página em branco da mesma origem e verifica WebGL, 8 câmeras, placar,
gol, replay (slow motion, troca de ângulo, volta ao vivo), GC, resolução
adaptativa, fallback 2D, 390 px, FPS e console limpo. Screenshots reais são
gravados em homologacao/evidencias/stadium3d-*.png.

Uso: python tests/e2e/qa_stadium3d.py
"""
import functools
import http.server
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
<title>QA Estádio 3D</title><style>body{margin:0;background:#0b1014}#host{width:100%}</style></head>
<body><div id="host"></div></body></html>"""


def check(name, cond, info=''):
    RESULTS.append({'name': name, 'ok': bool(cond), 'info': str(info)})
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def data_url(selector):
    return page.evaluate('s => document.querySelector(s).toDataURL()', selector)


MOUNT = """async () => {
  const ui = await import('/src/ui/stadium3d.js');
  const bm = await import('/src/data/sports-engine-bridge.js');
  const ad = await import('/src/data/sports-3d-adapter.js');
  const bridge = bm.createMatchBridge({ seed: 'qa-stadium3d' });
  const handle = ui.mountStadium3d({
    doc: document, win: window, host: document.getElementById('host'),
    bridge, autoStart: false
  });
  window.__st = handle; window.__bm = bm; window.__ad = ad;
  return {
    contract: handle.contract, adapter: handle.adapterContract,
    bridgeContract: handle.bridgeContract, renderer: handle.renderer,
    status: handle.status()
  };
}"""

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'])
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.route('**/favicon.ico', lambda route: route.fulfill(status=204, body=''))
        page.route(f'{BASE}/qa-stadium3d/',
                   lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=BLANK))
        page.goto(f'{BASE}/qa-stadium3d/')
        page.wait_for_timeout(120)

        # 1) Módulos e contratos na origem da página.
        mounted = page.evaluate(MOUNT)
        check('módulos montam com contratos /1 do estádio e /2 da ponte',
              mounted['contract'] == 'onair.stadium3d/1'
              and mounted['adapter'] == 'onair.sports.3d.adapter/1'
              and mounted['bridgeContract'] == 'onair.replay.integration/2',
              f"{mounted['contract']} / {mounted['adapter']}")
        check('renderizador WebGL ativo no Chromium',
              mounted['renderer'] == 'webgl' and mounted['status']['webgl'],
              str(mounted['renderer']))

        # 2) Canvas de programa/preview e 8 câmeras independentes.
        dom = page.evaluate("""() => {
          const q = s => document.querySelectorAll(s).length;
          const tiles = [...document.querySelectorAll('[data-st3d="cam-select"]')];
          return {
            root: q('[data-st3d="root"]'), program: q('[data-st3d="program"]'),
            preview: q('[data-st3d="preview"]'), tiles: tiles.length,
            canvases: q('[data-st3d="cam-canvas"]'),
            ids: tiles.map(t => t.getAttribute('data-cam')),
            images: [...document.querySelectorAll('[data-st3d="cam-canvas"]')].map(c => c.toDataURL())
          };
        }""")
        check('programa, preview e oito câmeras possuem canvas reais',
              dom['root'] == 1 and dom['program'] == 1 and dom['preview'] == 1
              and dom['tiles'] == 8 and dom['canvases'] == 8
              and dom['ids'] == [f'cam-{i}' for i in range(1, 9)],
              f"{dom['tiles']} câmeras")
        check('as oito câmeras produzem imagens distintas do mesmo mundo',
              len(set(dom['images'])) == 8
              and len(dom['images'][0]) > 4000,
              f"{len(set(dom['images']))} imagens únicas")
        check('canvas do programa não está em branco',
              len(data_url('[data-st3d="program"]')) > 4000,
              str(len(data_url('[data-st3d="program"]'))))

        # 3) Tally e troca de ângulo sem mexer no placar.
        tally = page.evaluate("""() => ({
          program: document.querySelector('[data-cam="cam-1"]').getAttribute('data-tally'),
          programLabel: document.querySelector('[data-st3d="program-name"]').textContent
        })""")
        check('tally de_programa marca a câmera no ar',
              tally['program'] == 'program' and 'CAM 1' in tally['programLabel'],
              str(tally))
        before_score = page.evaluate('__st.bridge.match.score.blue')
        preview_before = data_url('[data-st3d="preview"]')
        page.evaluate("__st.selectCamera('cam-4')")
        preview_after = data_url('[data-st3d="preview"]')
        switched = page.evaluate("""() => ({
          preview: document.querySelector('[data-st3d="preview-name"]').textContent,
          tally: document.querySelector('[data-cam="cam-4"]').getAttribute('data-tally'),
          score: __st.bridge.match.score.blue
        })""")
        check('trocar ângulo muda preview/tally e mantém o placar',
              preview_before != preview_after and switched['preview'] == 'CAM 4'
              and switched['tally'] == 'preview' and switched['score'] == before_score,
              str(switched) + f' imgIguais={preview_before == preview_after}')
        program_before = data_url('[data-st3d="program"]')
        page.click('[data-st3d="cut"]')
        cut = page.evaluate("""() => ({
          program: __st.bridge.switcher.program, tally: document.querySelector('[data-cam="cam-4"]').getAttribute('data-tally'),
          score: __st.bridge.match.score.blue
        })""")
        check('corte leva o preview ao programa sem alterar o placar',
              cut['program'] == 'cam-4' and cut['tally'] == 'program'
              and data_url('[data-st3d="program"]') != program_before
              and cut['score'] == before_score, str(cut))

        # 4) Mesmo tick em ângulos diferentes no adaptador puro.
        angles = page.evaluate("""() => {
          const b = __st.bridge, ad = __ad;
          const scenes = __bm.CAMERA_IDS.map(id => ({
            scene: ad.snapshotToScene(b, 70), pose: ad.cameraPose(b, id, { tick: 70 })
          }));
          return {
            same: scenes.every(s => JSON.stringify(s.scene) === JSON.stringify(scenes[0].scene)),
            poses: new Set(scenes.map(s => s.pose.viewMatrix.join(','))).size
          };
        }""")
        check('adaptador: mesmo tickidêntico em 8 ângulos com poses distintas',
              angles['same'] and angles['poses'] == 8, str(angles))

        # 5) Gol determinístico e GC.
        page.evaluate('__st.resume()')
        page.wait_for_function('window.__st && __st.bridge.match.score.blue >= 1', timeout=20000)
        goal = page.evaluate("""() => ({
          label: document.querySelector('[data-st3d="score"]').textContent,
          gc: document.querySelector('[data-st3d="gc-text"]').textContent,
          gcVisible: !document.querySelector('[data-st3d="gc-text"]').hidden,
          events: __st.bridge.bus.byType('GOAL').length,
          sceneScore: __st.getScene().score
        })""")
        check('gol atualiza placar 3D, GC e evento único da ponte',
              'AZUL 1' in goal['label'] and goal['gcVisible'] and 'GOL' in goal['gc']
              and goal['events'] == 1 and goal['sceneScore']['blue'] == 1,
              f"{goal['label']} · {goal['gc']}")
        page.screenshot(path=os.path.join(OUT, 'stadium3d-desktop.png'), full_page=True)

        # 6) IN/OUT manuais e replay preparado em outro ângulo.
        page.evaluate('__st.pause()')
        page.click('[data-st3d="mark-in"]')
        page.evaluate('__st.tick(33); __st.tick(33)')
        page.click('[data-st3d="mark-out"]')
        marks = page.evaluate("""() => {
          const p = __st.bridge.replay.get('A');
          return { inTick: p.inTick, outTick: p.outTick };
        }""")
        check('IN/OUT gravam ticks no player A',
              marks['inTick'] is not None and marks['outTick'] > marks['inTick'], str(marks))
        page.evaluate("__st.setReplayCamera('cam-3')")
        page.click('[data-st3d="prepare"]')
        page.click('[data-st3d="put-air"]')
        replay = page.evaluate("""() => ({
          mode: __st.bridge.replay.get('A').mode,
          camera: __st.bridge.replay.get('A').cameraId,
          output: __st.bridge.replay.outputSource,
          program: __st.bridge.switcher.program,
          modeText: document.querySelector('[data-st3d="mode"]').textContent,
          historicalScore: __st.getScene().score.blue,
          liveScore: __st.bridge.match.score.blue
        })""")
        check('replay em cam-3 vai ao ar; placar ao vivo intacto e cena histórica',
              replay['mode'] == 'event' and replay['camera'] == 'cam-3'
              and replay['output'] == 'A' and replay['program'] == 'replay-a'
              and 'REPLAY' in replay['modeText'] and replay['liveScore'] == 1
              and replay['historicalScore'] == 0, str(replay))
        page.screenshot(path=os.path.join(OUT, 'stadium3d-replay.png'), full_page=True)

        # 7) Slow motion: velocidade altera o avanço real do playhead.
        page.evaluate("__st.setSpeed(0.5)")
        page.click('[data-st3d="prepare"]')
        page.evaluate('__st.bridge.replay.get("A").playhead = __st.bridge.replay.get("A").inTick')
        page.click('[data-st3d="play"]')
        page.evaluate('__st.resume()')
        start = page.evaluate("""() => ({ tick: __st.bridge.match.tick,
          head: __st.bridge.replay.get('A').playhead, speed: __st.bridge.replay.get('A').speed })""")
        page.wait_for_timeout(700)
        end = page.evaluate("""() => ({ tick: __st.bridge.match.tick,
          head: __st.bridge.replay.get('A').playhead })""")
        d_tick, d_head = end['tick'] - start['tick'], end['head'] - start['head']
        check('câmera lenta a 50% avança o playhead mais devagar que o vivo',
              start['speed'] == 0.5 and d_tick > 0 and d_head > 0 and d_head < d_tick * 0.75,
              f'playhead +{d_head:.2f} / tick +{d_tick}')

        # 8) Trocar ângulo no replay preserva tick, bola e partida.
        page.evaluate('__st.pause()')
        changed = page.evaluate("""() => {
          const before = __st.getReplayView();
          const liveTick = __st.bridge.match.tick;
          __st.setReplayCamera('cam-7');
          const after = __st.getReplayView();
          return {
            beforeTick: before.tick, afterTick: after.tick,
            ballBefore: [before.ball.x, before.ball.y, before.ball.z],
            ballAfter: [after.ball.x, after.ball.y, after.ball.z],
            camera: after.camera.cameraId, liveTick, afterLive: __st.bridge.match.tick,
            score: __st.bridge.match.score.blue
          };
        }""")
        check('mudar ângulo no replay preserva tick/bola e não interrompe o vivo',
              changed['beforeTick'] == changed['afterTick']
              and changed['ballBefore'] == changed['ballAfter']
              and changed['camera'] == 'cam-7'
              and changed['liveTick'] == changed['afterLive'] and changed['score'] == 1,
              str(changed))

        # 9) GC e retorno ao vivo.
        gc_before = page.evaluate('__st.bridge.graphics.lowerThird.visible')
        page.click('[data-st3d="gc"]')
        gc_after = page.evaluate("""() => ({
          visible: __st.bridge.graphics.lowerThird.visible,
          hidden: document.querySelector('[data-st3d="gc-text"]').hidden
        })""")
        check('GC pode ser escondido pelo operador',
              gc_before != gc_after['visible'] and gc_after['hidden'] == (not gc_after['visible']),
              f'{gc_before} -> {gc_after}')
        page.click('[data-st3d="return-live"]')
        live = page.evaluate("""() => ({
          program: __st.bridge.switcher.program, output: __st.bridge.replay.outputSource,
          mode: document.querySelector('[data-st3d="mode"]').textContent,
          score: __st.bridge.match.score.blue, tick: __st.bridge.match.tick
        })""")
        page.evaluate('__st.tick(33)')
        after_tick = page.evaluate('__st.bridge.match.tick')
        check('volta ao vivo restaura CAM 1 sem parar a partida nem o placar',
              live['program'] == 'cam-1' and live['output'] == 'live'
              and 'LIVE' in live['mode'] and live['score'] == 1 and after_tick > live['tick'],
              f"{live} -> {after_tick}")

        # 10) Resolução adaptativa e FPS real.
        profile = page.evaluate("""() => {
          const p = __st.profileInfo();
          const w = s => document.querySelector(s).width;
          return { info: p, program: w('[data-st3d="program"]'), tile: w('[data-st3d="cam-canvas"]') };
        }""")
        check('fontes não selecionadas usam resolução menor',
              profile['program'] > profile['tile']
              and profile['info']['program']['width'] > profile['info']['tile']['width'],
              f"programa {profile['program']}px / tile {profile['tile']}px")
        page.evaluate('__st.resume()')
        page.wait_for_timeout(1400)
        perf = page.evaluate("""() => ({ fps: __st.status().fps,
          chip: document.querySelector('[data-st3d="fps"]').textContent,
          calls: __st.status().drawCalls })""")
        check('laço de renderização atinge FPS mensurável', perf['fps'] >= 15, str(perf))

        # 11) Console limpo e 390 px.
        check('sem erro de console ou exceção de página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(300)
        overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('390 px sem rolagem horizontal', overflow <= 1, f'{overflow}px')
        page.screenshot(path=os.path.join(OUT, 'stadium3d-mobile-390.png'), full_page=True)
        check('console limpo após redimensionar', not CONSOLE, ' | '.join(CONSOLE[:3]))

        # 12) Fallback real: WebGL indisponível usa cameraFrame 2D da ponte.
        fallback_console = []
        fb = browser.new_page(locale='pt-BR', viewport={'width': 1024, 'height': 768})
        fb.on('console', lambda m: fallback_console.append(m.text) if m.type == 'error' else None)
        fb.on('pageerror', lambda e: fallback_console.append(str(e)))
        fb.route('**/favicon.ico', lambda route: route.fulfill(status=204, body=''))
        fb.route(f'{BASE}/qa-stadium3d-fallback/',
                 lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=BLANK))
        fb.add_init_script("""
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
            if (/webgl/i.test(kind)) return null;
            return original.call(this, kind, ...args);
          };
        """)
        fb.goto(f'{BASE}/qa-stadium3d-fallback/')
        fb.wait_for_timeout(80)
        fallback = fb.evaluate("""async () => {
          const ui = await import('/src/ui/stadium3d.js');
          const bm = await import('/src/data/sports-engine-bridge.js');
          const bridge = bm.createMatchBridge({ seed: 'qa-fallback' });
          const handle = ui.mountStadium3d({
            doc: document, win: window, host: document.getElementById('host'),
            bridge, autoStart: false
          });
          window.__fb = handle;
          return {
            renderer: handle.renderer,
            attr: document.querySelector('[data-st3d="root"]').getAttribute('data-renderer'),
            image: document.querySelector('[data-st3d="program"]').toDataURL().length,
            notice: document.querySelector('[data-st3d="notice"]').textContent
          };
        }""")
        check('sem WebGL o fallback 2D desenha a partida e avisa o operador',
              fallback['renderer'] == '2d' and fallback['attr'] == '2d'
              and fallback['image'] > 4000 and '2D' in fallback['notice'],
              str(fallback))
        check('fallback 2D sem erro de console', not fallback_console, ' | '.join(fallback_console[:3]))
        fb.screenshot(path=os.path.join(OUT, 'stadium3d-fallback-2d.png'), full_page=True)
        fb.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()

falhas = [item for item in RESULTS if not item['ok']]
print(f"\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; evidências em {OUT}")
sys.exit(1 if falhas else 0)
