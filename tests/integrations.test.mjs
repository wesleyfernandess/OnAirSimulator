// P4/P5 — Integrações preparadas e simuladas: sessão compartilhada, saídas,
// adaptadores mock, controladores e contrato do gateway local. Sem DOM, rede,
// hardware, WebSocket, servidor ou credenciais reais.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SESSION_BUS_PROTOCOL, CONTRACT_VERSION, INTEGRATION_CONTRACT, OUTPUT_SOURCES,
  SESSION_COMMANDS, isShareableOrigin, createSessionBus, projectSession,
  resolveSourceId, deriveOutputState
} from '../src/integrations/session-bus.js';
import {
  ADAPTER_KINDS, TRANSPORT_SKELETON, REPLAY_ACTIONS,
  createAdapter, transportInfo, sanitizeAdapterConfig, adapterEvents
} from '../src/integrations/adapters.js';
import {
  DEVICE_KINDS, UNIVERSAL_COMMANDS, createProfile, validateBinding, detectConflict,
  mapCommand, exportProfile, importProfile, testSimulated, testHardware
} from '../src/integrations/controllers.js';
import {
  GATEWAY_CONTRACT_VERSION, REDACTED, isLoopbackHost, createGatewayContract,
  describeGateway, authorizeCommand, redactLog, reconnectDelay
} from '../src/integrations/gateway-contract.js';

const ORIGIN = 'http://localhost:8080';

function channelPair() {
  const all = [];
  class MockChannel {
    constructor(name) { this.name = name; this.messages = []; this.onmessage = null; this.closed = false; all.push(this); }
    postMessage(message) {
      this.messages.push(message);
      for (const peer of all) {
        if (peer !== this && !peer.closed && peer.name === this.name && typeof peer.onmessage === 'function') {
          peer.onmessage({ data: JSON.parse(JSON.stringify(message)) });
        }
      }
    }
    close() { this.closed = true; }
  }
  return { factory: MockChannel, all };
}

function mockStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    _map: map
  };
}

function mockTarget() {
  const listeners = new Set();
  return {
    addEventListener: (type, fn) => { if (type === 'storage') listeners.add(fn); },
    removeEventListener: (type, fn) => listeners.delete(fn),
    fire: (event) => { for (const fn of [...listeners]) fn(event); },
    get size() { return listeners.size; }
  };
}

function sampleState() {
  return {
    sessionId: 'ses-qa',
    contract: SESSION_BUS_PROTOCOL,
    clockMs: 1500,
    program: 'camera:a',
    preview: 'camera:b',
    sources: [
      { id: 'camera:a', label: 'Câmera 1', kind: 'camera', available: true },
      { id: 'camera:b', label: 'Câmera 2', kind: 'camera', available: true },
      { id: 'replay:clip', label: 'Replay A', kind: 'replay', available: true },
      { id: 'gc', label: 'GC', kind: 'graphics', available: true }
    ],
    tally: { mode: 'oficial', official: true, program: 'camera:a', preview: 'camera:b' },
    gc: { active: true, text: 'Ana Souza · Apresentadora' }
  };
}

function sampleSession() {
  return {
    id: 'ses-1',
    contract: 'onair.operation.stations/1',
    clock: { elapsed: 4200 },
    tally: { mode: 'oficial' },
    gc: { onAir: true, template: 'lowerThird', fields: { name: 'Marina Costa', role: 'Apresentadora' } },
    operation: {
      program: 'camera:a', preview: 'camera:b',
      sources: [
        { id: 'camera:a', label: 'Câmera 1', kind: 'camera', available: true },
        { id: 'camera:b', label: 'Câmera 2', kind: 'camera', available: true },
        { id: 'replay:clip', label: 'Replay A', kind: 'replay', available: true }
      ]
    }
  };
}

/* ---------- sessão e saídas ---------- */

test('contrato: fonte, sessão, estado, evento, comando, tally e heartbeat têm versão única', () => {
  assert.equal(CONTRACT_VERSION, 'onair.integrations.session-bus/1');
  assert.deepEqual(Object.keys(INTEGRATION_CONTRACT).sort(),
    ['command', 'event', 'heartbeat', 'session', 'source', 'state', 'tally', 'version'].sort());
  for (const key of ['source', 'session', 'state', 'event', 'command', 'tally']) {
    assert.ok(INTEGRATION_CONTRACT[key].length >= 4, key);
  }
  assert.equal(isShareableOrigin(ORIGIN), true);
  assert.equal(isShareableOrigin('file://C:/obs/source.html'), false);
  assert.equal(isShareableOrigin('null'), false);
});

test('saídas: nove páginas individuais, GC transparente e tally por saída', () => {
  assert.deepEqual(OUTPUT_SOURCES,
    ['cam1', 'cam2', 'cam3', 'cam4', 'replayA', 'replayB', 'program', 'preview', 'gc']);
  const state = sampleState();
  const cam1 = deriveOutputState(state, 'cam1');
  const cam2 = deriveOutputState(state, 'cam2');
  const pgm = deriveOutputState(state, 'program');
  const pvw = deriveOutputState(state, 'preview');
  const gc = deriveOutputState(state, 'gc');
  assert.equal(cam1.label, 'Câmera 1');
  assert.equal(cam1.tally, 'PROGRAM');
  assert.equal(cam2.tally, 'PREVIEW');
  assert.equal(pgm.label, 'Câmera 1');
  assert.equal(pvw.label, 'Câmera 2');
  assert.equal(gc.transparent, true);
  assert.equal(gc.gc.text, 'Ana Souza · Apresentadora');
  assert.equal(deriveOutputState(null, 'cam1').message, 'AGUARDANDO SESSÃO');
  assert.equal(deriveOutputState(state, 'cam4').message, 'SEM SINAL');
});

test('BroadcastChannel é preferido quando há mesma origem', () => {
  const { factory, all } = channelPair();
  const a = createSessionBus({ sessionId: 'ses-qa', source: 'controller', origin: ORIGIN, channelFactory: factory });
  const b = createSessionBus({ sessionId: 'ses-qa', source: 'cam1', origin: ORIGIN, channelFactory: factory });
  let received = null;
  b.onState((state) => { received = state; });
  assert.equal(a.describe().transport, 'BroadcastChannel');
  assert.equal(b.mode, 'broadcast');
  assert.equal(a.publishState(sampleState()).ok, true);
  assert.equal(received?.sessionId, 'ses-qa');
  assert.equal(received?.revision, 1);
  assert.equal(all.length, 2);
  a.close(); b.close();
});

test('fallback: localStorage + evento storage quando BroadcastChannel não existe', () => {
  const storage = mockStorage();
  const targetA = mockTarget();
  const targetB = mockTarget();
  const a = createSessionBus({ sessionId: 'ses-qa', source: 'controller', origin: ORIGIN,
    channelFactory: null, storage, eventTarget: targetA });
  const b = createSessionBus({ sessionId: 'ses-qa', source: 'cam1', origin: ORIGIN,
    channelFactory: null, storage, eventTarget: targetB });
  assert.equal(a.describe().transport, 'localStorage+storage');
  let received = null;
  b.onState((state) => { received = state; });
  a.publishState(sampleState());
  targetB.fire({ key: 'onair:integrations:ses-qa:state', origin: ORIGIN });
  assert.equal(received?.program, 'camera:a');
  assert.equal(b.getState()?.sessionId, 'ses-qa');
  a.close(); b.close();
});

test('Browser Source do OBS/vMix não herda contexto: origem opaca/diferente fica isolada', () => {
  const { factory, all } = channelPair();
  const storage = mockStorage();
  const obs = createSessionBus({ sessionId: 'ses-qa', source: 'cam1',
    origin: 'file:///C:/obs/browser-source.html', channelFactory: factory, storage });
  assert.equal(obs.mode, 'isolated');
  assert.equal(obs.sharedContext, false);
  assert.ok(/não compartilha contexto/.test(obs.limitation));
  assert.equal(storage._map.size, 0);
  assert.equal(all.length, 0, 'origem opaca não cria canal BroadcastChannel');
  obs.publishState(sampleState());
  assert.equal(storage._map.size, 0, 'isolado não grava estado compartilhado');
  assert.equal(obs.getState()?.sessionId, 'ses-qa', 'o próprio publicador vê seu estado local');
  assert.equal(all.every((channel) => channel.messages.length === 0), true, 'ninguém recebe mensagem');

  const controller = createSessionBus({ sessionId: 'ses-qa', source: 'controller',
    origin: ORIGIN, channelFactory: factory });
  const different = createSessionBus({ sessionId: 'ses-qa', source: 'preview',
    origin: 'https://outro-dominio.example', channelFactory: factory });
  let crossed = 0;
  different.onState(() => { crossed += 1; });
  controller.publishState(sampleState());
  assert.equal(crossed, 0, 'mesmo canal, mas origem diferente: mensagem rejeitada');
  assert.equal(all.length, 2, 'origem opaca não cria canal BroadcastChannel');
  obs.close(); controller.close(); different.close();
});

test('heartbeat: peers vivos, expiração por TTL e parada', () => {
  let now = 1000;
  const { factory } = channelPair();
  const make = (source) => createSessionBus({ sessionId: 'ses-qa', source, origin: ORIGIN,
    channelFactory: factory, now: () => now, heartbeatTtlMs: 4000 });
  const a = make('controller');
  const b = make('cam1');
  assert.equal(a.startHeartbeat(1000), true);
  assert.deepEqual(b.peers(now).map((p) => p.source), ['controller']);
  b.heartbeat();
  assert.deepEqual(a.peers(now).map((p) => p.source), ['cam1']);
  now = 6000;
  assert.deepEqual(a.peers(now), []);
  assert.equal(a.stopHeartbeat(), true);
  a.close(); b.close();
});

test('barramento ignora sessão diferente, valida comandos e publica eventos/tally', () => {
  const { factory } = channelPair();
  const a = createSessionBus({ sessionId: 'ses-qa', source: 'controller', origin: ORIGIN, channelFactory: factory });
  const other = createSessionBus({ sessionId: 'outra', source: 'cam1', origin: ORIGIN, channelFactory: factory });
  let seen = 0;
  other.onState(() => { seen += 1; });
  a.publishState(sampleState());
  assert.equal(seen, 0);
  let command = null, event = null, tally = null;
  a.onCommand((value) => { command = value; });
  a.onEvent((value) => { event = value; });
  a.onTally((value) => { tally = value; });
  assert.equal(a.sendCommand({ type: 'cut' }).ok, true);
  assert.equal(command.type, 'cut');
  assert.equal(a.sendCommand({ type: 'delete-all' }).ok, false);
  assert.equal(a.publishEvent('cut', { sourceId: 'camera:a' }).ok, true);
  assert.equal(event.type, 'cut');
  assert.ok(event.seq > 0);
  assert.equal(a.publishTally({ program: 'camera:a' }).ok, true);
  assert.equal(tally.program, 'camera:a');
  a.close(); other.close();
});

test('projectSession deriva snapshot somente leitura sem iniciar partida', () => {
  const before = JSON.stringify(sampleSession());
  const projected = projectSession(sampleSession(), 'program');
  assert.equal(projected.sessionId, 'ses-1');
  assert.equal(projected.clockMs, 4200);
  assert.equal(projected.program, 'camera:a');
  assert.equal(projected.tally.official, true);
  assert.equal(deriveOutputState(projected, 'cam1').label, 'Câmera 1');
  assert.match(deriveOutputState(projected, 'gc').gc.text, /Marina Costa/);
  assert.equal(JSON.stringify(sampleSession()), before, 'session original intacta');
  assert.equal(resolveSourceId(projected, 'replayA'), 'replay:clip');
  assert.equal(resolveSourceId(projected, 'replayB'), null);
});

test('close() desliga transporte e listeners', () => {
  const { factory } = channelPair();
  const a = createSessionBus({ sessionId: 'ses-qa', source: 'controller', origin: ORIGIN, channelFactory: factory });
  const b = createSessionBus({ sessionId: 'ses-qa', source: 'cam1', origin: ORIGIN, channelFactory: factory });
  let count = 0;
  b.onState(() => { count += 1; });
  a.close();
  assert.equal(a.close(), false);
  assert.equal(a.publishState(sampleState()).ok, false);
  b.publishState(sampleState());
  assert.equal(count, 1, 'apenas publicação local de b');
  b.close();
});

/* ---------- adaptadores mock ---------- */

test('adaptadores começam desconectados e recusam qualquer comando', () => {
  assert.deepEqual(ADAPTER_KINDS, ['vmix', 'obs']);
  for (const kind of ADAPTER_KINDS) {
    const adapter = createAdapter(kind);
    assert.equal(adapter.connected, false);
    assert.equal(adapter.mode, 'mock');
    assert.equal(adapter.listInputs().ok, false);
    assert.equal(adapter.listScenes().ok, false);
    assert.equal(adapter.setPreview('cam1').ok, false);
    assert.equal(adapter.cut().ok, false);
    assert.equal(adapter.setRecording(true).ok, false);
    assert.equal(adapter.replay('list').ok, false);
  }
});

test('connect() exige autorização local e nunca guarda credenciais/service_role', () => {
  const config = sanitizeAdapterConfig({
    local: true, host: '127.0.0.1',
    service_role: 'super-secret', password: 'x', api_key: 'y', token: 'z'
  });
  assert.deepEqual(config.redacted.sort(), ['api_key', 'password', 'service_role', 'token']);
  for (const key of config.redacted) assert.equal(config.safe[key], REDACTED);
  const vmix = createAdapter('vmix', config.safe);
  assert.equal(vmix.connect().ok, false);
  assert.equal(vmix.connect({ local: true }).ok, false);
  assert.equal(vmix.connect({ local: true, authorized: true }).ok, true);
  const status = vmix.status();
  assert.equal(status.connected, true);
  assert.equal(JSON.stringify(status).includes('super-secret'), false);
  assert.ok(status.redactedKeys.includes('service_role'));
  vmix.disconnect();
  assert.equal(vmix.cut().ok, false);
});

test('vMix mock: lista de inputs, preview/program, CUT e transição', () => {
  const vmix = createAdapter('vmix');
  vmix.connect({ local: true, authorized: true });
  const inputs = vmix.listInputs();
  assert.equal(inputs.ok, true);
  assert.deepEqual(inputs.inputs.map((item) => item.id).slice(0, 4), ['cam1', 'cam2', 'cam3', 'cam4']);
  assert.ok(inputs.inputs.every((item) => item.type === 'input'));
  assert.equal(vmix.setPreview('cam2').ok, true);
  assert.equal(vmix.cut().ok, true);
  assert.equal(vmix.status().program, 'cam2');
  assert.equal(vmix.status().preview, null);
  assert.equal(vmix.setPreview('cam3').ok, true);
  assert.equal(vmix.transition('fade').ok, true);
  assert.equal(vmix.status().program, 'cam3');
  assert.equal(vmix.transition('invalida').ok, false);
  assert.ok(adapterEvents(vmix).some((entry) => entry.type === 'transition'));
});

test('OBS mock: cenas, gravação/streaming e replay com retorno ao programa', () => {
  const obs = createAdapter('obs');
  obs.connect({ local: true, authorized: true });
  const scenes = obs.listScenes();
  assert.equal(scenes.ok, true);
  assert.ok(scenes.scenes.every((item) => item.type === 'scene'));
  assert.equal(obs.setRecording(true).ok, true);
  assert.equal(obs.setStreaming(true).ok, true);
  assert.equal(obs.status().recording, true);
  assert.equal(obs.status().streaming, true);
  assert.equal(obs.replay('mark', { label: 'Lance do jogo' }).ok, true);
  assert.equal(obs.setPreview('cam1').ok, true);
  assert.equal(obs.cut().ok, true);
  assert.equal(obs.replay('play').ok, true);
  assert.equal(obs.status().program, 'replayA');
  assert.equal(obs.replay('return').ok, true);
  assert.equal(obs.status().program, 'cam1');
  assert.equal(obs.replay('list').clips[0].label, 'Lance do jogo');
  assert.equal(obs.replay('inventar').ok, false);
  assert.deepEqual(REPLAY_ACTIONS, ['mark', 'play', 'return', 'list']);
});

test('transporte é esqueleto documentado: loopback e nenhuma conexão real', () => {
  assert.equal(transportInfo('vmix').realConnection, false);
  assert.equal(transportInfo('obs').realConnection, false);
  assert.equal(transportInfo('vmix').http.host, '127.0.0.1');
  assert.equal(transportInfo('obs').websocket.url, 'ws://127.0.0.1:4455');
  const text = JSON.stringify(TRANSPORT_SKELETON);
  assert.equal(text.includes('fetch('), false);
  assert.equal(text.includes('new WebSocket'), false);
  const vmix = createAdapter('vmix');
  vmix.connect({ local: true, authorized: true });
  assert.equal(vmix.command('cut').ok, false, 'sem preview não corta');
  assert.equal(vmix.command('status').ok, true);
  assert.equal(vmix.command('desconhecido').ok, false);
});

/* ---------- controladores ---------- */

test('perfil universal cobre todos os dispositivos e comandos', () => {
  assert.deepEqual(DEVICE_KINDS, ['keyboard', 'streamdeck', 'midi', 'gamepad', 'jog', 'shuttle']);
  assert.ok(UNIVERSAL_COMMANDS.includes('cut') && UNIVERSAL_COMMANDS.includes('replay:play'));
  assert.deepEqual(createProfile('Teste').bindings, []);
  assert.equal(validateBinding({ device: 'teclado', code: 'a', command: 'cut' }).ok, false);
  assert.equal(validateBinding({ device: 'keyboard', code: 'a', command: 'cut' }).ok, true);
});

test('mapCommand aplica binding, detecta conflito e permite substituição explícita', () => {
  const profile = createProfile('Bancada');
  assert.equal(mapCommand(profile, { device: 'keyboard', code: 'Space', command: 'cut' }).ok, true);
  const conflict = mapCommand(profile, { device: 'keyboard', code: 'Space', command: 'replay:play' });
  assert.equal(conflict.ok, false);
  assert.equal(detectConflict(profile, { device: 'keyboard', code: 'Space', command: 'cut' }).length, 1);
  assert.equal(mapCommand(profile, { device: 'keyboard', code: 'Space', command: 'replay:play' }, { force: true }).ok, true);
  assert.equal(profile.bindings.length, 1);
  assert.equal(profile.bindings[0].command, 'replay:play');
  assert.equal(mapCommand(profile, { device: 'shuttle', code: 'right-1', command: 'cut' }).ok, true);
});

test('exportProfile/importProfile preservam o perfil e rejeitam dados inválidos', () => {
  const profile = createProfile('Diretor');
  mapCommand(profile, { device: 'streamdeck', code: 'key-1', command: 'cut', label: 'CORTAR' });
  mapCommand(profile, { device: 'gamepad', code: 'btn-a', command: 'replay:mark' });
  const json = exportProfile(profile);
  const back = importProfile(json);
  assert.equal(back.ok, true);
  assert.equal(back.profile.version, profile.version);
  assert.equal(back.profile.name, profile.name);
  assert.equal(back.profile.bindings.length, profile.bindings.length);
  assert.deepEqual([...back.profile.bindings].sort((a, b) => a.device.localeCompare(b.device)),
    [...profile.bindings].sort((a, b) => a.device.localeCompare(b.device)));
  assert.equal(importProfile('{').ok, false);
  assert.equal(importProfile({ version: 99, name: 'x', bindings: [] }).ok, false);
  assert.equal(importProfile({ version: 1, name: 'dup', bindings: [
    { device: 'midi', code: '60', command: 'cut' },
    { device: 'midi', code: '60', command: 'take' }
  ] }).ok, false);
});

test('testSimulated resolve o comando; testHardware recusa sem tocar hardware', () => {
  const profile = createProfile('Teclado');
  mapCommand(profile, { device: 'keyboard', code: 'F1', command: 'gc:in' });
  const simulated = testSimulated(profile, { device: 'keyboard', code: 'F1' });
  assert.equal(simulated.ok, true);
  assert.equal(simulated.command, 'gc:in');
  assert.equal(simulated.hardwareTouched, false);
  assert.equal(testSimulated(profile, { device: 'keyboard', code: 'F2' }).ok, false);
  const hardware = testHardware(profile, { device: 'keyboard', code: 'F1' }, { authorized: true });
  assert.equal(hardware.ok, false);
  assert.equal(hardware.hardwareTouched, false);
  assert.match(hardware.reason, /não implementado/i);
});

/* ---------- gateway local opcional ---------- */

test('gateway: desligado por padrão, contract-only e bind exclusivamente loopback', () => {
  const contract = createGatewayContract();
  assert.equal(contract.version, GATEWAY_CONTRACT_VERSION);
  assert.equal(contract.enabled, false);
  assert.equal(contract.transport, 'contract-only');
  assert.equal(contract.serverStarted, false);
  assert.equal(contract.session.allowCrossOrigin, false);
  assert.equal(contract.session.browserSourceInheritsContext, false);
  assert.equal(contract.auth.envVar, 'ONAIR_GATEWAY_TOKEN');
  assert.equal(contract.auth.token, REDACTED);
  assert.equal(isLoopbackHost('127.0.0.1'), true);
  assert.equal(isLoopbackHost('localhost'), true);
  assert.equal(isLoopbackHost('::1'), true);
  assert.equal(isLoopbackHost('0.0.0.0'), false);
  assert.equal(isLoopbackHost('192.168.1.10'), false);
  assert.throws(() => createGatewayContract({ bind: '0.0.0.0' }), /loopback/);
  assert.throws(() => createGatewayContract({ transport: 'tcp-public' }), /contract-only/);
});

test('gateway: autorização por permissão, lista de comandos e nenhuma credencial no payload', () => {
  const contract = createGatewayContract({ enabled: true, permissions: ['read:state', 'write:command'] });
  assert.equal(authorizeCommand(contract, { type: 'cut' }).ok, false, 'sem permissão');
  assert.equal(authorizeCommand(contract, { type: 'cut' }, ['write:command']).ok, true);
  assert.equal(authorizeCommand(contract, { type: 'service_role' }, ['write:command']).ok, false);
  assert.equal(authorizeCommand(contract, { type: 'delete-all' }, ['write:command']).ok, false);
  assert.equal(authorizeCommand(contract, { type: 'cut', password: 'x' }, ['write:command']).ok, false);
  const described = describeGateway(contract);
  assert.equal(described.serverStarted, false);
  assert.equal(JSON.stringify(described).includes('ONAIR_GATEWAY_TOKEN'), true, 'só o nome da env var');
  assert.equal(described.auth.token, REDACTED);
  assert.equal(JSON.stringify(described).includes('password'), false);
  assert.equal(createGatewayContract({ enabled: false }).enabled, false);
});

test('gateway: logs redigidos e reconexão exponencial limitada', () => {
  const contract = createGatewayContract();
  const log = redactLog(contract, { type: 'command', command: 'cut', api_key: 'segredo', nested: { token: 'abc' } });
  assert.equal(log.api_key, REDACTED);
  assert.equal(log.nested.token, REDACTED);
  assert.ok(log.redacted.includes('api_key') && log.redacted.includes('token'));
  assert.deepEqual([0, 1, 2, 3].map((attempt) => reconnectDelay(contract, attempt)), [500, 1000, 2000, 4000]);
  assert.equal(reconnectDelay(contract, 99), null);
  const off = createGatewayContract({ reconnect: { enabled: false } });
  assert.equal(reconnectDelay(off, 0), null);
});
