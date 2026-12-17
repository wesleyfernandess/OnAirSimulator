"""QA Playwright do ciclo de produção: importação real no navegador + jornada controlada.

INTERAÇÃO REAL (verificada de fato):
  - servidor HTTP efêmero em 127.0.0.1 sirvendo o repositório;
  - `import('/src/data/production-cycle.js')` executado pelo navegador;
  - `fetch()` do código-fonte do módulo pela mesma origem;
  - chamadas reais a createProductionSession/advanceStage/runProductionCycle/sessionState;
  - erros de página e requisições externas observados pelo Playwright.

INJEÇÃO (estado controlado, marcada abaixo como [INJEÇÃO]):
  - bancada fictícia e o mock de `operationCore.benchSetup` (#66);
  - evidências fictícias de briefings, planejamento, motor/grafo, saves, replay,
    operação, browser sources e avaliação; nenhum módulo de produção é carregado.

Nada é gravado em localStorage, nem tocado em app.js/briefings.js/solutions.js/graph.js.
"""

import functools
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HTML = b'<!doctype html><html lang="pt-BR"><body>qa-production-cycle</body></html>'


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?', 1)[0] == '/__qa__':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(HTML)))
            self.end_headers()
            self.wfile.write(HTML)
            return
        return super().do_GET()

    def log_message(self, *_args):
        pass


handler = functools.partial(Handler, directory=ROOT)
server = socketserver.TCPServer(('127.0.0.1', 0), handler)
port = server.server_address[1]
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{port}'

R, E, REQUESTS = [], [], []


def check(kind, name, condition, detail=''):
    R.append(bool(condition))
    print(('OK    ' if condition else 'FALHA ') + f'[{kind}] ' + name + (f'  [{detail}]' if detail else ''))


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 800})
        page.on('pageerror', lambda error: E.append(str(error)))
        page.on('request', lambda request: REQUESTS.append(request.url))
        page.goto(BASE + '/__qa__')

        v = page.evaluate("""async () => {
          // INTERAÇÃO REAL: módulo servido por HTTP e importado como ES module.
          const m = await import('/src/data/production-cycle.js');
          const source = await (await fetch('/src/data/production-cycle.js')).text();

          // [INJEÇÃO] bancada controlada e contrato #66 simulado (função injetada).
          const bench = { devices: [
            { uid: 'cam-1', type: 'camera-broadcast' },
            { uid: 'cam-off', type: 'camera-mirrorless' },
            { uid: 'slides-1', type: 'slides-computer' },
            { uid: 'server-replay', type: 'replay-server' }
          ], cables: [] };
          const mkSources = (withReplay) => [
            { id: 'camera:cam-1', kind: 'camera', deviceUid: 'cam-1', available: true, live: true },
            { id: 'camera:cam-off', kind: 'camera', deviceUid: 'cam-off', available: false, live: false },
            { id: 'slides:slides-1', kind: 'slides', deviceUid: 'slides-1', available: true, live: true },
            ...(withReplay ? [{ id: 'replay:clip', kind: 'replay', deviceUid: 'server-replay',
              synthetic: true, available: true, clipOf: 'camera:cam-1' }] : [])
          ];
          const core = (withReplay) => ({ benchSetup(b) {
            if (b !== bench) throw new Error('bancada diferente da controlada');
            return { sources: mkSources(withReplay), replay: { available: withReplay,
              serverUid: withReplay ? 'server-replay' : null } };
          } });
          const contracts = (withReplay) => ({ operationCore: core(withReplay) });

          // [INJEÇÃO] evidências controladas, uma por módulo correspondente.
          const journey = [
            { stage: 'briefing', evidence: { briefing: { id: 'qa-fase', title: 'Jornada QA' } } },
            { stage: 'planejamento', evidence: { planning: { kind: 'visit-validation', ok: true } } },
            { stage: 'montagem', evidence: { assembly: { allOk: true, onAir: true } }, bench },
            { stage: 'validacao', evidence: { validation: { ok: true, errors: [], version: 3 } } },
            { stage: 'ensaio', evidence: { rehearsal: {
              status: { contract: 'onair.replay.station/1', available: true,
                replayInstalled: true, hasMatch: true },
              sources: [mkSources(true).find((s) => s.id === 'replay:clip')]
            } } },
            { stage: 'operacao', evidence: { operation: { contract: 'onair.operation.stations/1',
              station: 'cortar', sources: ['camera:cam-1', 'slides:slides-1', 'replay:clip'] } } },
            { stage: 'transmissao', evidence: { transmission: { contract: 'onair.browser.sources/1',
              mock: true, connected: true, status: 'active' } } },
            { stage: 'avaliacao', evidence: { evaluation: { ok: true, stars: 3 } } },
            { stage: 'encerramento', evidence: { closing: { ok: true, reason: 'QA' } } }
          ];

          // INTERAÇÃO REAL: execução das funções do módulo no navegador.
          const session = m.createProductionSession({ idSeed: 'qa-browser', phaseId: 'qa-fase' });
          const startState = m.sessionState(session);
          const result = m.runProductionCycle(session, journey, { contracts: contracts(true), bench });
          const state = m.sessionState(result.session);
          const ids = [...state.sourceIds];

          // [INJEÇÃO + INTERAÇÃO REAL] negativos executados no módulo real.
          const skipped = m.createProductionSession({ idSeed: 'qa-skip' });
          const skip = m.advanceStage(skipped, 'operacao', { bench, contracts: contracts(true) });
          const skipKept = skip.session === skipped && skipped.stageIndex === -1;

          const partial = m.runProductionCycle(
            m.createProductionSession({ idSeed: 'qa-bad' }), journey.slice(0, 5),
            { contracts: contracts(true), bench }
          );
          const badSource = m.advanceStage(partial.session, 'operacao', {
            evidence: { operation: { contract: 'onair.operation.stations/1',
              station: 'cortar', sources: ['camera:cam-off'] } }
          });

          const noReplay = m.runProductionCycle(
            m.createProductionSession({ idSeed: 'qa-noreplay' }), journey.slice(0, 4),
            { contracts: contracts(false), bench }
          );
          const replayStep = m.advanceStage(noReplay.session, 'ensaio', {
            evidence: { rehearsal: journey[4].evidence.rehearsal }
          });
          const replayIds = [...m.sessionState(noReplay.session).sourceIds];

          const beforeSave = m.runProductionCycle(
            m.createProductionSession({ idSeed: 'qa-save' }), journey.slice(0, 3),
            { contracts: contracts(true), bench }
          );
          const corrupt = m.advanceStage(beforeSave.session, 'validacao', {
            evidence: { validation: { ok: false, errors: [{ code: 'CORRUPTED_STRUCTURE' }] } }
          });

          return {
            contract: m.CYCLE_CONTRACT,
            stages: [...m.PRODUCTION_STAGES],
            status: m.SESSION_STATUS,
            startState,
            ok: result.ok,
            reason: result.reason,
            id: result.session.id,
            stage: result.session.stage,
            steps: result.session.steps.map((s) => s.stage),
            sources: ids,
            replayAvailable: state.replayAvailable,
            finalStatus: state.status,
            pureCode: !/Date\\.now|new Date\\(|setTimeout|setInterval|performance\\.now|Math\\.random|WebGL|THREE|from ['\"]\\.\\/(briefings|graph|operacao-core)/.test(source),
            skipCode: skip.code, skipKept,
            badCode: badSource.code, badKept: badSource.session === partial.session,
            noReplayAvailable: noReplay.session.replay.available,
            replayIds,
            replayCode: replayStep.code,
            corruptCode: corrupt.code,
            corruptKept: corrupt.session === beforeSave.session
          };
        }""")

        check('REAL', 'import no navegador sem erro de página', not E, ' | '.join(E[:2]))
        check('REAL', 'contrato carregado', v['contract'] == 'onair.production.cycle/1', v['contract'])
        check('REAL', 'nove etapas canônicas', len(v['stages']) == 9 and v['stages'][0] == 'briefing'
              and v['stages'][-1] == 'encerramento')
        check('REAL', 'código servido é puro (sem relógio/aleatoriedade/3D/import de contrato)',
              v['pureCode'])
        check('REAL', 'sessão inicial em-curso sem fontes', v['startState']['status'] == 'em-curso'
              and len(v['startState']['sourceIds']) == 0)
        check('REAL', 'jornada completa executada no navegador', v['ok'] and len(v['steps']) == 9,
              v['reason'])
        check('REAL', 'estado final canônico encerrado', v['finalStatus'] == 'encerrada'
              and v['stage'] == 'encerramento', v['finalStatus'])
        check('INJEÇÃO', 'bancada efetiva gerou apenas fontes válidas',
              v['sources'] == ['camera:cam-1', 'slides:slides-1', 'replay:clip'], ','.join(v['sources']))
        check('INJEÇÃO', 'replay da bancada apareceu na jornada', v['replayAvailable'] is True)
        check('INJEÇÃO', 'pular etapa recusado sem mutar sessão',
              v['skipCode'] == 'STAGE_OUT_OF_ORDER' and v['skipKept'], v['skipCode'])
        check('INJEÇÃO', 'câmera desligada recusada como fonte',
              v['badCode'] == 'SOURCE_INVALID' and v['badKept'], v['badCode'])
        check('INJEÇÃO', 'replay ausente não aparece e bloqueia ensaio',
              v['noReplayAvailable'] is False and 'replay:clip' not in v['replayIds']
              and v['replayCode'] == 'REPLAY_UNAVAILABLE', v['replayCode'])
        check('INJEÇÃO', 'save corrompido recusado sem mutar sessão',
              v['corruptCode'] == 'SAVE_INVALID' and v['corruptKept'], v['corruptCode'])
        external = [u for u in REQUESTS if not u.startswith(BASE)]
        check('REAL', 'nenhuma requisição externa', not external, ' | '.join(external[:2]))
        browser.close()
finally:
    server.shutdown()
    server.server_close()

print(f'\n{sum(R)}/{len(R)} verificações OK (REAL = interação no navegador; INJEÇÃO = estado controlado)')
sys.exit(0 if all(R) else 1)
