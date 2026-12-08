"""QA Playwright: importação real no navegador do contrato de fundação online.

Servidor HTTP local temporário (somente 127.0.0.1). Nenhum projeto Supabase,
credencial, SMTP ou rede externa é configurado. O jogo é carregado como visitante,
sem configuração online; o módulo puro é importado por URL local e exercitado com
e sem um validador injetado (dublê do contrato do PR #70).
"""

import functools
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HTML = b'<!doctype html><html lang="pt-BR"><body>qa-online-guard</body></html>'
FONTS = ('fonts.googleapis.com', 'fonts.gstatic.com')
UUID = '11111111-1111-4111-8111-111111111111'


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

        v = page.evaluate("""async (uuid) => {
          const g = await import('/src/data/online-guard.js');
          const calls = [];
          const validator = (value, options) => {
            calls.push(options);
            if (value && value.evil === true) return { ok: false, code: 'KEY_NOT_ALLOWED' };
            if (value && value.throws === true) throw new Error('boom');
            return { ok: true, value: JSON.parse(JSON.stringify(value)) };
          };
          const state = {
            devices: [{ uid: 'cam-1', type: 'camera' }],
            cables: [{ from: { uid: 'cam-1', port: 'hdmi-out' },
                       to: { uid: 'mix-1', port: 'hdmi-in' }, type: 'hdmi' }]
          };
          const base = { phaseId: 'f1-forum', gameVersionId: 'v0.6.0',
                         mode: 'campaign', difficulty: 'normal', state };
          const compInput = { ...base, scope: 'competitive', seasonId: 's1', clientSubmissionId: uuid };
          const offline = g.resolveRuntimeMode();
          const secret = g.resolveRuntimeMode({
            url: 'https://proj.supabase.co', publicKey: 'service_role_falso'
          });
          const local = g.createSubmissionEnvelope(base);
          const comp = g.createSubmissionEnvelope(compInput);
          const tamperedInput = g.createSubmissionEnvelope({ ...base, stars: 3 });
          const authority = g.validateAuthority(comp.value);
          const tampered = g.validateAuthority({ ...comp.value, difficulty: 'profissional' });
          const injected = g.createSubmissionEnvelope(compInput, { validateImportedJson: validator });
          const injectedCalls = calls.length;
          const injectedBad = g.createSubmissionEnvelope({ ...base, evil: true },
                                                         { validateImportedJson: validator });
          const training = g.classifyResult({ mode: 'sandbox', scope: 'competitive',
            phaseId: 'f1-forum', gameVersionId: 'v0.6.0' });
          const key = g.createRankingKey({ seasonId: 's1', phaseId: 'f1-forum', mode: 'campaign',
            difficulty: 'normal', gameVersionId: 'v0.6.0' });
          const keyOther = g.createRankingKey({ seasonId: 's1', phaseId: 'f1-forum', mode: 'campaign',
            difficulty: 'facil', gameVersionId: 'v0.6.0' });
          const save = { version: 1, xp: 1250, money: 40, cards: 2,
                         phases: { 'f1-forum': { stars: 3 } }, lang: 'pt-BR' };
          const legacy = g.preserveLocalSave(save);
          return {
            contract: g.ONLINE_GUARD_CONTRACT,
            requiresOnline: g.describeContract().requiresOnline,
            offline: offline.value,
            secretCode: secret.code,
            localScope: local.value.scope,
            localRankingKey: local.value.rankingKey,
            localSeason: local.value.seasonId,
            compScope: comp.value.scope,
            compKey: comp.value.rankingKey,
            untrustedCode: tamperedInput.code,
            authority: authority.value && authority.value.authority,
            authorityOk: authority.ok,
            tamperedCode: tampered.code,
            injectedOk: injected.ok,
            injectedCalls,
            injectedKeys: calls[0] && calls[0].allowedKeys.includes('state.*'),
            injectedBadCode: injectedBad.code,
            trainingCode: training.code,
            key: key.value,
            keyOther: keyOther.value,
            legacyOk: legacy.ok,
            legacyEqual: legacy.value && JSON.stringify(legacy.value.save) === JSON.stringify(save),
            legacyOnline: legacy.value && legacy.value.requiresOnline,
            pt: g.errorMessage('UNTRUSTED_FIELD', 'pt'),
            en: g.errorMessage('UNTRUSTED_FIELD', 'en'),
            es: g.errorMessage('UNTRUSTED_FIELD', 'es')
          };
        }""", UUID)

        check('import no navegador sem erro', not E, ' | '.join(E[:2]))
        check('contrato carregado', v['contract'] == 'onair.online.guard/1', v['contract'])
        check('modo offline sem configuração', v['offline']['mode'] == 'offline'
              and v['offline']['requiresOnline'] is False and v['requiresOnline'] is False,
              str(v['offline']))
        check('chave administrativa recusada', v['secretCode'] == 'SECRET_LIKE_KEY', v['secretCode'])
        check('submissão local não competitiva', v['localScope'] == 'local'
              and v['localRankingKey'] is None and v['localSeason'] is None, str(v['localScope']))
        check('submissão competitiva com chave de ranking', v['compScope'] == 'competitive'
              and v['compKey'] == 's1|f1-forum|campaign|normal|v0.6.0', str(v['compKey']))
        check('campo de autoridade rejeitado', v['untrustedCode'] == 'UNTRUSTED_FIELD', v['untrustedCode'])
        check('autoridade do servidor confirmada', v['authorityOk'] and v['authority'] == 'server',
              str(v['authority']))
        check('envelope alterado rejeitado', v['tamperedCode'] == 'ENVELOPE_TAMPERED', v['tamperedCode'])
        check('validador injetado usado no navegador', v['injectedOk'] and v['injectedCalls'] == 1
              and v['injectedKeys'] is True, str(v['injectedCalls']))
        check('recusa do validador mapeada', v['injectedBadCode'] == 'VALIDATOR_REJECTED',
              v['injectedBadCode'])
        check('treino não entra no ranking', v['trainingCode'] == 'NON_COMPETITIVE_MODE',
              v['trainingCode'])
        check('chaves de ranking separadas por dificuldade', v['key'] != v['keyOther'],
              f"{v['key']} / {v['keyOther']}")
        check('save antigo preservado sem online', v['legacyOk'] and v['legacyEqual']
              and v['legacyOnline'] is False, str(v['legacyOk']))
        check('mensagens pt/en/es presentes e distintas',
              bool(v['pt']) and bool(v['en']) and bool(v['es'])
              and len({v['pt'], v['en'], v['es']}) == 3, '')

        # O jogo real carrega como visitante, sem nenhuma configuração online.
        REQUESTS.clear()
        page.goto(BASE + '/index.html', wait_until='networkidle')
        page.wait_for_timeout(4000)
        try:
            page.wait_for_function(
                "() => document.querySelectorAll('#cat > *').length > 0 "
                "&& (document.body.innerText || '').length > 100", timeout=15000)
        except Exception:
            pass
        dom = page.evaluate("""() => ({
          title: document.title,
          board: !!document.getElementById('board'),
          buttons: document.querySelectorAll('button').length,
          cards: document.querySelectorAll('#cat > *').length,
          bodyLen: (document.body.innerText || '').length,
          onlineGlobals: ['supabase', 'supabaseConfig', 'SUPABASE_URL', 'ONLINE_CONFIG']
            .filter((k) => k in window)
        })""")
        check('jogo carrega sem config online', not E and dom['board'] and dom['buttons'] > 0
              and dom['bodyLen'] > 100, ' | '.join(E[:2]) or str(dom)[:160])
        check('catálogo renderizado no modo visitante', dom['cards'] > 0, str(dom['cards']))
        check('nenhum global online exigido', not dom['onlineGlobals'], str(dom['onlineGlobals']))

        online_requests = [u for u in REQUESTS if 'supabase' in u.lower()]
        external = [u for u in REQUESTS
                    if not u.startswith(BASE) and not any(h in u for h in FONTS)]
        check('nenhuma requisição Supabase', not online_requests, ' | '.join(online_requests[:2]))
        check('nenhuma requisição externa além das fontes já existentes', not external,
              ' | '.join(external[:2]))

        # O módulo pode ser importado depois do jogo sem exigir config nem gerar erro.
        after = page.evaluate("""async () => {
          const g = await import('/src/data/online-guard.js');
          const r = g.createSubmissionEnvelope({
            phaseId: 'f1-forum', gameVersionId: 'v0.6.0', state: { devices: [], cables: [] }
          });
          return { ok: r.ok, scope: r.value && r.value.scope };
        }""")
        check('import após o jogo não altera o modo', not E and after['ok']
              and after['scope'] == 'local', ' | '.join(E[:2]) or str(after))

        browser.close()
finally:
    server.shutdown()
    server.server_close()

print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
