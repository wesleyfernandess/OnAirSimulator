"""QA das integrações preparadas e simuladas (P4/P5).

Valida saídas individuais em abas (cam1..gc), sincronização por BroadcastChannel,
GC transparente, adaptadores vMix/OBS em MOCK, perfil de controladores, contrato
do gateway local, celular 390 px e console limpo. Nada conecta a software real.

Uso: QA_PORT=<porta> python tests/e2e/qa_integracoes.py
(ou lê homologacao/server.port, como as demais suítes de QA).
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    path = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(path):
        PORT = open(path, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)

BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []

AC = {
    'cam-fixa', 'cam-ptz-ndi', 'notebook', 'mesa-som', 'gerador-caracteres',
    'servidor-replay', 'pc-encoder', 'gravador-2ch', 'modem-4g', 'tally-controller'
}


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def full_bench():
    spec = [
        'cam-fixa', 'cam-ptz-ndi', 'notebook', 'mic-fio', 'mic-sf', 'mesa-som',
        'gerador-caracteres', 'servidor-replay', 'pc-encoder', 'gravador-2ch',
        'modem-4g', 'tally-controller'
    ]
    devices, cables, counts = [], [], {}
    sockets = 0
    for kind in spec:
        counts[kind] = counts.get(kind, 0) + 1
        uid = f'{kind}#{counts[kind]}'
        devices.append({'uid': uid, 'type': kind, 'x': 0, 'y': 0})
        if kind == 'mic-sf':
            counts['pilhas'] = counts.get('pilhas', 0) + 1
            bat = f"pilhas#{counts['pilhas']}"
            devices.append({'uid': bat, 'type': 'pilhas', 'x': 0, 'y': 0})
            cables.append({'id': f'bat-{uid}', 'from': {'uid': bat, 'port': 'out-pilha-1'},
                           'to': {'uid': uid, 'port': 'in-pilha-1'}, 'type': 'pilha'})
        if kind in AC:
            if sockets % 3 == 0:
                devices.append({'uid': f'local-tomada#{sockets // 3 + 1}',
                                'type': 'local-tomada', 'x': 0, 'y': 0})
            cables.append({
                'id': f'ac-{uid}',
                'from': {'uid': f'local-tomada#{sockets // 3 + 1}', 'port': f"out-ac-{sockets % 3 + 1}"},
                'to': {'uid': uid, 'port': 'in-ac-1'}, 'type': 'ac'
            })
            sockets += 1
    return {'devices': devices, 'cables': cables}


def state_payload(program='camera:a', preview='camera:b', gc=None):
    return {
        'clockMs': 9000,
        'program': program,
        'preview': preview,
        'sources': [
            {'id': 'camera:a', 'label': 'Câmera 1', 'kind': 'camera', 'available': True},
            {'id': 'camera:b', 'label': 'Câmera 2', 'kind': 'camera', 'available': True},
            {'id': 'replay:clip', 'label': 'Replay A', 'kind': 'replay', 'available': True}
        ],
        'tally': {'program': program, 'preview': preview, 'official': True},
        'gc': gc or {'active': False, 'text': ''}
    }


def publish(page, payload):
    """Publica um snapshot já existente; a página de saída não cria sessão."""
    return page.evaluate("(state) => window.OnAirIntegrations.bus.publishState(state)", payload)


with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(locale='pt-BR', viewport={'width': 1280, 'height': 900})
    page = context.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/')
    CONSOLE.clear()  # a raiz carrega recursos externos; não faz parte desta suíte

    # A sessão viva das estações define o ID compartilhado pelas saídas.
    stations = context.new_page()
    stations.goto(f'{BASE}/operacao/estacoes.html')
    stations.evaluate("""(bench) => {
      localStorage.setItem('onair-bancada-f1-forum', JSON.stringify(bench));
      localStorage.setItem('onair-fase-atual', 'f1-forum');
      localStorage.setItem('onair-estacoes-nivel', '6');
    }""", full_bench())
    stations.reload()
    stations.wait_for_timeout(500)
    sid = stations.evaluate('window.OnAirStations.session.id')
    page.evaluate("(sid) => localStorage.setItem('onair-integrations-session', sid)", sid)

    # 1) Página de saída abre, expõe o contrato e não inicia partida.
    page.goto(f'{BASE}/operacao/fontes.html?source=program')
    page.wait_for_timeout(200)
    check('página de saída abre com contrato', 'Fonte de saída' in page.title(), page.title())
    info = page.evaluate("({output: OnAirIntegrations.output, started: OnAirIntegrations.startedSession, n: OnAirIntegrations.outputSources.length, stations: 'OnAirStations' in window})")
    check('nove saídas e nenhuma partida iniciada', info['n'] == 9 and info['started'] is False
          and info['stations'] is False, json.dumps(info))
    check('links de navegação das nove saídas', page.locator('#sourceNav a').count() == 9)
    check('canalBroadcastChannel na mesma origem',
          page.evaluate("OnAirIntegrations.describe().mode") == 'broadcast',
          page.evaluate("OnAirIntegrations.describe().transport"))

    # 2) Estado vazio e parâmetro inválido não inventa fonte.
    check('sem estado mostra aguardando sessão', 'AGUARDANDO' in page.inner_text('#stateMessage'),
          page.inner_text('#stateMessage'))
    bad = context.new_page()
    bad.goto(f'{BASE}/operacao/fontes.html?source=inexistente')
    bad.wait_for_timeout(150)
    check('fonte inválida cai em program', bad.evaluate('OnAirIntegrations.output') == 'program')
    bad.close()

    # 3) GC transparente: sem fundo e sem overlay quando fora do ar.
    gc_page = context.new_page()
    gc_page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    gc_page.goto(f'{BASE}/operacao/fontes.html?source=gc')
    gc_page.wait_for_timeout(150)
    check('GC transparente e sem texto fora do ar',
          gc_page.evaluate("document.body.classList.contains('transparent')")
          and gc_page.locator('#gcOverlay').is_hidden())
    gc_page.screenshot(path=os.path.join(OUT, 'fontes-gc-transparente.png'), full_page=True)

    # 4) Sincronização entre duas abas da mesma sessão.
    cam2 = context.new_page()
    cam2.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    cam2.on('pageerror', lambda e: CONSOLE.append(str(e)))
    cam2.goto(f'{BASE}/operacao/fontes.html?source=cam2')
    cam2.wait_for_timeout(150)
    publish(page, state_payload())
    cam2.wait_for_timeout(250)
    check('program recebe estado da mesma sessão',
          page.inner_text('#sourceLabel') == 'Câmera 1' and 'NO AR' in page.inner_text('#tally'),
          f'{page.inner_text("#sourceLabel")} / {page.inner_text("#tally")}')
    check('câmera 2 lê o mesmo estado na segunda aba',
          cam2.inner_text('#sourceLabel') == 'Câmera 2' and 'PVW' in cam2.inner_text('#tally'),
          f'{cam2.inner_text("#sourceLabel")} / {cam2.inner_text("#tally")}')
    publish(page, state_payload(program='camera:b', preview='camera:a'))
    cam2.wait_for_timeout(250)
    check('troca de program/preview propaga entre abas',
          cam2.inner_text('#tally') == 'NO AR' and page.inner_text('#sourceLabel') == 'Câmera 2',
          f'cam2={cam2.inner_text("#tally")} program={page.inner_text("#sourceLabel")}')
    check('relógio compartilhado aparece nas saídas', page.inner_text('#clock') == '00:09',
          page.inner_text('#clock'))

    # 5) Heartbeat e peers da sessão.
    page.evaluate('OnAirIntegrations.bus.heartbeat()')
    cam2.evaluate('OnAirIntegrations.bus.heartbeat()')
    peers_program = page.evaluate("OnAirIntegrations.bus.peers().map(p => p.source)")
    peers_cam2 = cam2.evaluate("OnAirIntegrations.bus.peers().map(p => p.source)")
    check('heartbeat registra peers nas duas abas',
          'cam2' in peers_program and 'program' in peers_cam2,
          f'{peers_program} / {peers_cam2}')

    # 6) GC entra/sai do ar sem deixar de ser transparente.
    publish(page, state_payload(gc={'active': True, 'text': 'Marina Costa · Apresentadora'}))
    cam2.wait_for_timeout(250)
    check('GC no ar aparece na saída gc e no program',
          'Marina Costa' in gc_page.inner_text('#gcText')
          and gc_page.locator('#gcOverlay').is_visible()
          and page.locator('#gcOverlay').is_visible(),
          gc_page.inner_text('#gcText'))
    check('GC continua transparente no ar',
          gc_page.evaluate("document.body.classList.contains('transparent')"))
    gc_page.screenshot(path=os.path.join(OUT, 'fontes-gc-no-ar.png'), full_page=True)
    publish(page, state_payload(gc={'active': False, 'text': ''}))
    cam2.wait_for_timeout(250)
    check('saída do GC esconde o overlay', gc_page.locator('#gcOverlay').is_hidden())

    # 7) Replay A/B resolvem a fonte de replay do estado recebido.
    replay = context.new_page()
    replay.goto(f'{BASE}/operacao/fontes.html?source=replayA')
    replay.wait_for_timeout(150)
    publish(page, state_payload())
    replay.wait_for_timeout(250)
    check('saída replayA mostra o clipe', replay.inner_text('#sourceLabel') == 'Replay A',
          replay.inner_text('#sourceLabel'))
    replay.close()

    # 8) Limitação explícita: Browser Source com origem opaca não compartilha.
    isolated = page.evaluate("""async () => {
      const m = await import('/src/integrations/session-bus.js');
      const bus = m.createSessionBus({ sessionId: 'ses-qa-e2e', origin: 'file:///C:/obs/source.html' });
      const view = bus.describe();
      bus.close();
      return view;
    }""")
    check('Browser Source com origem file:// fica isolado',
          isolated['mode'] == 'isolated' and isolated['sharedContext'] is False
          and 'não compartilha contexto' in isolated['limitation'], json.dumps(isolated))

    # 9) Adaptadores MOCK desconectados, autorização local e operações simuladas.
    adapters = page.evaluate("""async () => {
      const a = await import('/src/integrations/adapters.js');
      const vm = a.createAdapter('vmix', { service_role: 'segredo', password: 'x' });
      const initial = { connected: vm.connected, denied: vm.cut().ok };
      const refused = vm.connect({ local: true }).ok;
      vm.connect({ local: true, authorized: true });
      const inputs = vm.listInputs().inputs.map(i => i.id);
      vm.setPreview('cam2'); vm.cut();
      const program = vm.status().program;
      vm.setPreview('cam3'); vm.transition('fade');
      const afterTransition = vm.status().program;
      const leak = JSON.stringify(vm.status()).includes('segredo');
      const obs = a.createAdapter('obs');
      obs.connect({ local: true, authorized: true });
      const scenes = obs.listScenes().scenes.length;
      obs.setRecording(true); obs.setStreaming(true);
      const rec = obs.status().recording && obs.status().streaming;
      obs.replay('mark', { label: 'Lance' }); obs.replay('play');
      const replayProgram = obs.status().program;
      const transport = a.transportInfo('obs').realConnection;
      return { initial, refused, inputs, program, afterTransition, leak, scenes, rec, replayProgram, transport };
    }""")
    check('adaptadores começam desconectados e recusam comandos',
          adapters['initial']['connected'] is False and adapters['initial']['denied'] is False,
          json.dumps(adapters['initial']))
    check('connect exige autorização local e não expõe service_role',
          adapters['refused'] is False and adapters['leak'] is False)
    check('vMix mock: inputs, CUT e transição',
          adapters['inputs'][:4] == ['cam1', 'cam2', 'cam3', 'cam4']
          and adapters['program'] == 'cam2' and adapters['afterTransition'] == 'cam3',
          json.dumps(adapters))
    check('OBS mock: cenas, gravação/streaming e replay, sem conexão real',
          adapters['scenes'] >= 7 and adapters['rec'] is True
          and adapters['replayProgram'] == 'replayA' and adapters['transport'] is False)

    # 10) Perfil universal de controladores.
    controllers = page.evaluate("""async () => {
      const c = await import('/src/integrations/controllers.js');
      const profile = c.createProfile('QA');
      c.mapCommand(profile, { device: 'keyboard', code: 'Space', command: 'cut' });
      const conflict = c.mapCommand(profile, { device: 'keyboard', code: 'Space', command: 'gc:in' }).ok;
      const forced = c.mapCommand(profile, { device: 'keyboard', code: 'Space', command: 'gc:in' }, { force: true }).ok;
      const json = c.exportProfile(profile);
      const back = c.importProfile(json);
      const simulated = c.testSimulated(profile, { device: 'keyboard', code: 'Space' });
      const hardware = c.testHardware(profile, { device: 'keyboard', code: 'Space' }, { authorized: true });
      return { conflict, forced, devices: c.DEVICE_KINDS.length, back: back.ok,
               command: simulated.command, hwOk: hardware.ok, hwTouched: hardware.hardwareTouched };
    }""")
    check('perfil cobre seis dispositivos e detecta conflito',
          controllers['devices'] == 6 and controllers['conflict'] is False and controllers['forced'] is True,
          json.dumps(controllers))
    check('export/import e teste simulado funcionam; hardware recusado',
          controllers['back'] is True and controllers['command'] == 'gc:in'
          and controllers['hwOk'] is False and controllers['hwTouched'] is False,
          json.dumps(controllers))

    # 11) Gateway local opcional: contrato, não servidor.
    gateway = page.evaluate("""async () => {
      const g = await import('/src/integrations/gateway-contract.js');
      const c = g.createGatewayContract();
      let publicBind = false;
      try { g.createGatewayContract({ bind: '0.0.0.0' }); } catch (e) { publicBind = true; }
      const enabled = g.createGatewayContract({ enabled: true });
      const allowed = g.authorizeCommand(enabled, { type: 'cut' }, ['write:command']).ok;
      const denied = g.authorizeCommand(enabled, { type: 'cut', service_role: 'x' }, ['write:command']).ok;
      return { enabled: c.enabled, bind: c.bind, transport: c.transport, server: c.serverStarted,
               publicBind, allowed, denied, env: c.auth.envVar };
    }""")
    check('gateway desligado, loopback e contract-only',
          gateway['enabled'] is False and gateway['bind'] == '127.0.0.1'
          and gateway['transport'] == 'contract-only' and gateway['server'] is False
          and gateway['publicBind'] is True, json.dumps(gateway))
    check('gateway autoriza comando permitido e recusa credencial',
          gateway['allowed'] is True and gateway['denied'] is False
          and gateway['env'] == 'ONAIR_GATEWAY_TOKEN')

    # 12) Ponte real: a saída lê a sessão viva das estações, sem criar outra partida.
    stations.evaluate("""async (sid) => {
      const m = await import('/src/integrations/session-bus.js');
      const bus = m.createSessionBus({ sessionId: sid, source: 'controller' });
      window.__qaBus = bus;
      window.__qaTimer = setInterval(() => {
        if (window.OnAirStations?.session) bus.publishState(m.projectSession(window.OnAirStations.session));
      }, 150);
    }""", sid)
    cam2.wait_for_timeout(500)
    live = cam2.evaluate("OnAirIntegrations.state?.sessionId || ''")
    check('saída recebe o estado da sessão viva das estações', bool(live), live)
    source_id = stations.evaluate("window.OnAirStations.session.sources.find(s => s.available && s.kind === 'camera')?.id || ''")
    stations.evaluate("""(id) => {
      window.OnAirStations.dispatch({ type: 'preview:set', sourceId: id });
      window.OnAirStations.dispatch({ type: 'cut' });
    }""", source_id)
    page.wait_for_timeout(600)
    check('CUT na estação aparece na saída da mesma sessão',
          page.inner_text('#tally') == 'NO AR' and page.inner_text('#sourceMeta').endswith(source_id),
          f'{page.inner_text("#sourceLabel")} / {page.inner_text("#sourceMeta")} / esperado {source_id}')
    page.screenshot(path=os.path.join(OUT, 'fontes-sincronizada.png'), full_page=True)
    stations.evaluate('clearInterval(window.__qaTimer); window.__qaBus.close()')
    stations.close()

    # 13) Celular 390 px e console limpo.
    page.set_viewport_size({'width': 390, 'height': 844})
    page.reload()
    page.wait_for_timeout(150)
    overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check('390 px sem rolagem horizontal', overflow <= 1, f'{overflow}px')
    check('saída visível no celular', page.locator('#sourceLabel').is_visible())
    page.screenshot(path=os.path.join(OUT, 'fontes-mobile.png'), full_page=True)
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))

    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
