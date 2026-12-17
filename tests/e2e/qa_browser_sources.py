"""QA Playwright: importação real no navegador do contrato de Browser Sources.

Servidor HTTP local temporário (somente 127.0.0.1), nenhuma integração real com
vMix, OBS, Companion ou rede externa. A comunicação é simulada por postMessage
local entre janelas da mesma origem; os mocks são explicitamente marcados.
"""

import functools
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HTML = b'<!doctype html><html lang="pt-BR"><body>qa-browser-sources</body></html>'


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


def check(name, condition, detail=''):
    R.append(bool(condition))
    print(('OK    ' if condition else 'FALHA ') + name + (f'  [{detail}]' if detail else ''))


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 800})
        page.on('pageerror', lambda error: E.append(str(error)))
        page.on('request', lambda request: REQUESTS.append(request.url))
        page.goto(BASE + '/__qa__')

        v = page.evaluate("""async () => {
          const bs = await import('/src/data/browser-sources.js');
          const val = await import('/src/data/input-validation.js');
          const origin = location.origin;
          const state = {
            contract: bs.OPERATION_SESSION_CONTRACT,
            sessionId: 'qa-sessao',
            source: 'program',
            program: 'cam-1',
            sources: [{ id: 'cam-1', label: 'Cam 1', kind: 'camera', available: true }]
          };
          const s = bs.createBrowserSourceSession({
            sessionId: 'qa-sessao', expectedOrigin: origin,
            validatePostMessage: val.validatePostMessage, now: () => 1000
          });
          const deliver = (m, o = origin) => s.handleMessage({ data: m, origin: o });
          const original = s.createMessage('session.hello', { state });
          const hello = deliver(original);
          const update = deliver(s.createMessage('session.state', {
            state: { ...state, program: 'cam-2' }
          }));
          const revisionAfterUpdate = s.describe().revision;
          const badSession = deliver({ ...original, session: 'outra-sessao' });
          const badOrigin = deliver(s.createMessage('session.bye', {}), 'http://evil.example');
          const malformed = deliver({
            protocol: 'onair', version: 1, session: 'qa-sessao',
            channel: 'local', type: 'session.state', ts: 1000
          });
          const network = deliver({ ...original, type: 'session.state', channel: 'network' });
          const byeResult = deliver(s.createMessage('session.bye', {}));
          const byeStatus = s.describe().status;
          const reconnect = s.reconnect();
          const back = deliver(reconnect.message);
          const other = bs.createBrowserSourceSession({
            sessionId: 'outra-producao', expectedOrigin: origin,
            validatePostMessage: val.validatePostMessage
          });
          const foreign = other.handleMessage({
            data: s.createMessage('session.state', { state }), origin
          });
          const isolated = bs.createBrowserSourceSession({
            sessionId: 'qa-isolado', expectedOrigin: 'null',
            validatePostMessage: val.validatePostMessage
          });
          return {
            contract: bs.BROWSER_SOURCES_CONTRACT,
            scope: bs.TRANSPORT_SCOPE.scope,
            mock: bs.TRANSPORT_SCOPE.mock,
            network: bs.TRANSPORT_SCOPE.network,
            label: bs.TRANSPORT_SCOPE.label,
            contracts: bs.SESSION_CONTRACTS,
            describe: s.describe(),
            hello: hello.ok,
            update: update.ok,
            program: s.getState().program,
            revisionAfterUpdate,
            badSession: badSession.reason,
            badOrigin: badOrigin.reason,
            malformed: malformed.reason,
            networkReason: network.reason,
            bye: byeStatus,
            byeOk: byeResult.ok,
            reconnectReason: reconnect.message.type,
            reconnects: s.describe().reconnects,
            back: back.ok,
            backStatus: s.describe().status,
            backProgram: s.getState().program,
            otherState: other.getState(),
            foreignReason: foreign.reason,
            isolated: isolated.describe().isolated,
            isolatedReason: isolated.handleMessage({
              data: isolated.createMessage('session.hello', { state }), origin: 'null'
            }).reason
          };
        }""")

        check('import no navegador sem erro', not E, ' | '.join(E[:2]))
        check('contrato carregado', v['contract'] == 'onair.browser.sources/1', v['contract'])
        check('escopo LOCAL e mock marcado', v['scope'] == 'local' and v['mock'] is True
              and 'mock' in v['label'].lower())
        check('rede não implementada', v['network'] == 'not-implemented')
        check('contratos reutilizados', v['contracts'] == [
            'onair.operation.stations/1', 'onair.replay.integration/1'])
        check('hello e estado aceitos', v['hello'] and v['update'] and v['program'] == 'cam-2')
        check('revisão incrementada uma vez', v['revisionAfterUpdate'] == 2,
              str(v['revisionAfterUpdate']))
        check('sessão errada recusada', v['badSession'] == 'SESSION_MISMATCH', v['badSession'])
        check('origem inválida recusada', v['badOrigin'] == 'ORIGIN_NOT_ALLOWED', v['badOrigin'])
        check('mensagem malformada recusada', v['malformed'] == 'MESSAGE_MALFORMED', v['malformed'])
        check('canal de rede bloqueado', v['networkReason'] == 'NETWORK_NOT_IMPLEMENTED',
              v['networkReason'])
        check('bye desconecta', v['byeOk'] and v['bye'] == 'waiting', v['bye'])
        check('reconeção explícita com hello', v['reconnectReason'] == 'session.hello'
              and v['reconnects'] == 1 and v['back'] and v['backStatus'] == 'active')
        check('estado preservado na reconexão', v['backProgram'] == 'cam-2', v['backProgram'])
        check('isolamento entre produções', v['otherState'] is None
              and v['foreignReason'] == 'SESSION_MISMATCH', v['foreignReason'])
        check('origem opaca isolada', v['isolated'] and v['isolatedReason'] == 'ISOLATED_ORIGIN',
              v['isolatedReason'])
        external = [u for u in REQUESTS if not u.startswith(BASE)]
        check('nenhuma requisição externa', not external, ' | '.join(external[:2]))
        browser.close()
finally:
    server.shutdown()
    server.server_close()

print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
