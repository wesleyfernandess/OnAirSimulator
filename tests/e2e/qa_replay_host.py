"""QA de navegador da integração/auditoria de replay (PR #33).

Sobe um servidor HTTP local temporário, abre uma página em branco na mesma origem
e verifica o host, o contrato puro e a adaptação para as estações existentes.
Não cria partida, não incorpora `simulador-replay/` e não grava evidências novas.

Uso: python tests/e2e/qa_replay_host.py
"""
import functools
import http.server
import re
import sys
import threading

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('Playwright não instalado; instale playwright + chromium para rodar este QA.')
    sys.exit(2)

import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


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
<title>QA Replay Host</title><style>body{margin:0}</style></head>
<body><div id="host"></div><div id="host2"></div></body></html>"""


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 900})
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.route(f'{BASE}/qa-replay-host/',
                   lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=BLANK))
        page.goto(f'{BASE}/qa-replay-host/')
        page.wait_for_timeout(150)

        # 1) Servidor local e módulos carregam na origem da página.
        modules = page.evaluate("""async () => {
            const m = await import('/src/ui/replay-host.js');
            const a = await import('/src/data/sports-adapter.js');
            window.__qa = { m, a, ctx: { seed: 'qa-replay', sessionId: 'sessao-qa' } };
            return { host: m.HOST_CONTRACT, adapter: a.REPLAY_CONTRACT, pr: m.REPLAY_PR_URL };
        }""")
        check('módulos do host e do contrato carregam no navegador',
              modules['adapter'] == 'onair.replay.integration/1' and
              modules['host'] == 'onair.replay.host/1', str(modules))
        check('link canônico aponta para o PR #33', modules['pr'].endswith('/pull/33'), modules['pr'])

        # 2) Ausência tratada com elegância, sem requisitar a frente de verdade.
        absent = page.evaluate("""async () => {
            const { m, ctx } = window.__qa;
            const probe = await m.probeReplayFront({
                fetchImpl: async () => ({ ok: false, status: 404 }), baseUrl: location.href
            });
            return { status: probe.status, reason: probe.reason, marker: probe.marker };
        }""")
        check('sonda trata ausência sem exceção', absent['status'] == 'absent' and absent['marker'] is False,
              str(absent))

        mounted = page.evaluate("""async () => {
            const { m, ctx } = window.__qa;
            const host = document.getElementById('host');
            const view = await m.mountReplayHost({
                mount: host, document, baseUrl: location.href,
                fetchImpl: async () => ({ ok: false, status: 404 }), nonceContext: ctx
            });
            return {
                status: view.status, integrated: view.integrated, message: view.message,
                text: host.innerText, href: host.querySelector('a')?.getAttribute('href'),
                target: host.querySelector('a')?.getAttribute('target'),
                rel: host.querySelector('a')?.getAttribute('rel'),
                canvases: host.querySelectorAll('canvas').length,
                iframes: host.querySelectorAll('iframe').length,
                data: host.firstElementChild?.getAttribute('data-integrated')
            };
        }""")
        check('host mostra o estado honesto de frente não incorporada',
              mounted['status'] == 'absent' and mounted['integrated'] is False and
              mounted['message'] == 'frente externa não incorporada nesta branch', mounted['message'])
        check('texto visível na página diz que a frente não está incorporada',
              'frente externa não incorporada nesta branch' in mounted['text'].lower(),
              mounted['text'][:90].replace('\n', ' | '))
        check('link do PR #33 é seguro (nova aba, noopener)',
              mounted['href'] == modules['pr'] and mounted['target'] == '_blank' and
              'noopener' in mounted['rel'], f"{mounted['href']} / {mounted['rel']}")
        check('host não cria canvas nem iframe (nenhuma segunda partida)',
              mounted['canvases'] == 0 and mounted['iframes'] == 0 and mounted['data'] == 'false',
              f"canvas={mounted['canvases']} iframe={mounted['iframes']}")

        # 3) Contrato puro: determinismo, nonce, fontes, marcadores e relógio.
        pure = page.evaluate("""() => {
            const a = window.__qa.a, ctx = window.__qa.ctx;
            const goal = { type: 'GOAL', tick: 80, timestampMs: 2666.66,
                score: { blue: 1, orange: 0 }, position: { x: 52.5, y: 1.1, z: 0.2 } };
            const first = a.normalizeReplayEvent(goal, ctx);
            const second = a.normalizeReplayEvent(goal, ctx);
            const other = a.normalizeReplayEvent(goal, { ...ctx, sessionId: 'outra' });
            const sources = a.cameraSourcesFromMatch({}, ctx);
            const markers = a.replayMarkers([
                { id: 'g1', type: 'GOAL', tick: 80 },
                { id: 'm1', type: 'MANUAL', tick: 140, inTick: 120, outTick: 170, cameraId: 'cam-3' }
            ], ctx);
            const clock = a.matchClock({ tick: 80, clockMs: 2666.66, state: 'goal',
                score: { blue: 1, orange: 0 } }, ctx);
            return {
                deterministic: JSON.stringify(first) === JSON.stringify(second),
                nonceChanged: first.nonce !== other.nonce && first.id !== other.id,
                tick: first.tick,
                sources: sources.length,
                sourceIds: sources.map(s => s.cameraId),
                sourcesUnavailable: sources.every(s => !s.available),
                markers: markers.length,
                goalIn: markers[0].in.tick, goalOut: markers[0].out.tick,
                manualIn: markers[1].in.tick, manualOut: markers[1].out.tick,
                timecode: clock.timecode, clockState: clock.state
            };
        }""")
        check('normalização de evento é determinística e isolada por nonce',
              pure['deterministic'] and pure['nonceChanged'] and pure['tick'] == 80, str(pure))
        check('quatro fontes derivadas da partida, marcadas como indisponíveis',
              pure['sources'] == 4 and pure['sourceIds'] == ['cam-1', 'cam-2', 'cam-3', 'cam-4']
              and pure['sourcesUnavailable'], str(pure['sourceIds']))
        check('marcadores IN/OUT de GOAL e MANUAL são derivados sem motor novo',
              pure['markers'] == 2 and pure['goalIn'] == 0 and pure['goalOut'] == 140 and
              pure['manualIn'] == 120 and pure['manualOut'] == 170,
              f"goal={pure['goalIn']}/{pure['goalOut']} manual={pure['manualIn']}/{pure['manualOut']}")
        check('relógio compartilhado gera timecode e estado',
              pure['timecode'] == '00:02:20' and pure['clockState'] == 'goal', pure['timecode'])

        # 4) Comandos e estações existentes (GC/áudio/streaming): só adaptação.
        commands = page.evaluate("""() => {
            const a = window.__qa.a, ctx = window.__qa.ctx;
            const gc = a.toStationCommand('GraphicsShow',
                { home: 'Azul', away: 'Laranja', score: '2 x 1' }, ctx);
            const ignored = a.toStationCommand('ReplaySpeed', { speed: 0.5 }, ctx);
            const calls = [];
            const applied = window.__qa.m.applyReplayAction({}, 'GraphicsShow',
                { name: 'Marina', role: 'Apresentadora' }, {
                    nonceContext: ctx,
                    dispatch: (session, command) => { calls.push(command.type); return { ok: true }; }
                });
            return { type: gc.type, template: gc.template,
                chain: gc.then.map(s => s.type), ignored: ignored === null,
                applied: applied.ok, calls };
        }""")
        check('GC mapeado para eventos existentes, em ordem',
              commands['type'] == 'gc:template' and commands['template'] == 'placar' and
              commands['chain'] == ['gc:field', 'gc:field', 'gc:field', 'gc:in'] and
              commands['applied'] and
              commands['calls'] == ['gc:template', 'gc:field', 'gc:field', 'gc:in'],
              f"chain={commands['chain']} calls={commands['calls']}")
        check('ação do motor sem equivalente na estação é recusada, não reimplementada',
              commands['ignored'], 'ReplaySpeed -> null')

        stations = page.evaluate("""async () => {
            const { a, m, ctx } = window.__qa;
            const { createStationSession } = await import('/src/ui/operation-stations.js');
            const { BRIEFINGS } = await import('/src/data/briefings.js');
            const types = ['gerador-caracteres', 'mesa-som', 'mic-fio', 'pc-encoder'];
            const devices = [], cables = [];
            types.forEach((type, i) => {
                const uid = type + '#1', outlet = 'local-tomada#' + (i + 1);
                devices.push({ uid, type, x: 0, y: 0 });
                devices.push({ uid: outlet, type: 'local-tomada', x: 0, y: 0 });
                cables.push({ id: 'ac-' + i, from: { uid: outlet, port: 'out-ac-1' },
                    to: { uid, port: 'in-ac-1' }, type: 'ac' });
            });
            const session = createStationSession({ bench: { devices, cables },
                phase: BRIEFINGS.find(b => b.id === 'f1-forum'), phaseId: 'f1-forum', level: 6 });
            const g = m.applyReplayAction(session, 'GraphicsShow',
                { home: 'Azul', away: 'Laranja', score: '2 x 1' }, { nonceContext: ctx });
            const channelId = session.operation.audio.channels[0].id;
            const au = m.applyReplayAction(session, 'AudioMute', { channelId }, { nonceContext: ctx });
            const sf = m.applyReplayAction(session, 'StreamFault', { fault: 'dropped' }, { nonceContext: ctx });
            const faultsDuring = [...session.stream.faults];
            const rec = m.applyReplayAction(session, 'StreamRecover',
                { action: 'lower-bitrate' }, { nonceContext: ctx });
            return {
                graphics: g.ok, gcOnAir: session.gc.onAir,
                template: session.gc.program && session.gc.program.template,
                score: session.gc.program && session.gc.program.fields.score,
                audio: au.ok, muted: session.operation.audio.channels[0].mute,
                fault: sf.ok, faults: faultsDuring,
                recover: rec.ok, faultsAfter: [...session.stream.faults]
            };
        }""")
        check('GC real entra no ar usando operation-stations',
              stations['graphics'] and stations['gcOnAir'] and stations['template'] == 'placar'
              and stations['score'] == '2 x 1', str(stations))
        check('mute de áudio e falha/recuperação de streaming usam as estações reais',
              stations['audio'] and stations['muted'] and stations['fault'] and
              stations['faults'] == ['dropped'] and stations['recover'] and
              stations['faultsAfter'] == [], str(stations))

        # 5) Presença local detectada: detectar arquivos não é integrar.
        page.route(re.compile(r'/simulador-replay/index\.html$'),
                   lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8',
                                               body='<!doctype html><title>OnAir · Sports Engine — Replay ISO</title>'))
        present = page.evaluate("""async () => {
            const { m, ctx } = window.__qa;
            const host = document.getElementById('host2');
            const view = await m.mountReplayHost({
                mount: host, document, baseUrl: location.href, nonceContext: ctx
            });
            return { status: view.status, integrated: view.integrated,
                frontLink: view.frontLink && view.frontLink.href,
                prLink: view.link.href, canvases: host.querySelectorAll('canvas').length };
        }""")
        check('presença local é detectada pela marca da frente',
              present['status'] == 'available' and
              present['frontLink'].endswith('/simulador-replay/index.html'), str(present))
        check('detecção local NÃO é declarada como integração ativa',
              present['integrated'] is False and present['canvases'] == 0 and
              present['prLink'].endswith('/pull/33'), str(present))

        # 6) CSS e responsividade; console permanece limpo.
        page.add_style_tag(url=f'{BASE}/src/ui/replay-host.css')
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(120)
        overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('390 px sem rolagem horizontal', overflow <= 1, f'{overflow}px')
        check('sem erro de console ou exceção de página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        browser.close()
finally:
    server.shutdown()
    server.server_close()

falhas = [item for item in RESULTS if not item[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
