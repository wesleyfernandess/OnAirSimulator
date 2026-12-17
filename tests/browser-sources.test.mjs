import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BROWSER_SOURCES_CONTRACT,
  OPERATION_SESSION_CONTRACT,
  REPLAY_SESSION_CONTRACT,
  SESSION_CONTRACTS,
  LOCAL_CHANNEL,
  NETWORK_CHANNEL,
  TRANSPORT_SCOPE,
  MESSAGE_PROTOCOL,
  MESSAGE_VERSION,
  createBrowserSourceSession
} from '../src/data/browser-sources.js';
import { validatePostMessage } from '../src/data/input-validation.js';

const ORIGIN = 'http://127.0.0.1:8080';
const SID = 'producao-a';
const make = (overrides = {}) => createBrowserSourceSession({
  sessionId: SID,
  expectedOrigin: ORIGIN,
  source: 'program',
  now: () => 1000,
  validatePostMessage,
  ...overrides
});
const deliver = (session, message, origin = ORIGIN) => session.handleMessage({ data: message, origin });

const operationState = (sessionId = SID, program = 'cam-1') => ({
  contract: OPERATION_SESSION_CONTRACT,
  sessionId,
  source: 'program',
  revision: 3,
  program,
  preview: 'cam-2',
  clockMs: 45000,
  sources: [
    { id: 'cam-1', label: 'Câmera 1', kind: 'camera', available: true },
    { id: 'cam-2', label: 'Câmera 2', kind: 'camera', available: true }
  ],
  tally: { mode: 'local', program }
});

const replayState = (sessionId = SID) => ({
  contract: REPLAY_SESSION_CONTRACT,
  sessionId,
  source: 'replayA',
  nonce: 'rn-a1b2c3d4',
  matchId: 'match-onair-2026',
  tick: 90,
  clockMs: 3000
});

test('contrato declara escopo LOCAL e marca a simulação como mock', () => {
  assert.equal(BROWSER_SOURCES_CONTRACT, 'onair.browser.sources/1');
  assert.deepEqual(SESSION_CONTRACTS, [OPERATION_SESSION_CONTRACT, REPLAY_SESSION_CONTRACT]);
  assert.equal(OPERATION_SESSION_CONTRACT, 'onair.operation.stations/1');
  assert.equal(REPLAY_SESSION_CONTRACT, 'onair.replay.integration/1');
  assert.equal(LOCAL_CHANNEL, 'local');
  assert.equal(NETWORK_CHANNEL, 'network');
  assert.equal(TRANSPORT_SCOPE.scope, 'local');
  assert.equal(TRANSPORT_SCOPE.mock, true);
  assert.equal(TRANSPORT_SCOPE.network, 'not-implemented');
  assert.deepEqual([...TRANSPORT_SCOPE.realIntegrations], ['vMix', 'OBS', 'Companion']);

  const d = make().describe();
  assert.equal(d.contract, BROWSER_SOURCES_CONTRACT);
  assert.equal(d.protocol, MESSAGE_PROTOCOL);
  assert.equal(d.version, MESSAGE_VERSION);
  assert.equal(d.channel, LOCAL_CHANNEL);
  assert.equal(d.mock, true);
  assert.equal(d.network, 'not-implemented');
  assert.equal(d.isolated, false);
  assert.equal(d.status, 'waiting');
});

test('estado inicial é aceito e devolvido sem exposição do objeto interno', () => {
  const session = make({ initialState: operationState() });
  const state = session.getState();
  assert.equal(state.contract, OPERATION_SESSION_CONTRACT);
  assert.equal(state.program, 'cam-1');
  assert.equal(state.sessionId, SID);
  state.program = 'mutado';
  assert.equal(session.getState().program, 'cam-1');
  assert.equal(session.describe().revision, 0);
});

test('estado inicial de contrato desconhecido é recusado', () => {
  const session = make({ initialState: { contract: 'onair.outro/9', sessionId: SID } });
  assert.equal(session.getState(), null);
  assert.equal(session.describe().counters.rejected, 1);
});

test('hello e session.state atualizam o estado com o validador real do #70', () => {
  const session = make();
  const hello = session.createMessage('session.hello', { state: operationState() });
  assert.equal(hello.protocol, MESSAGE_PROTOCOL);
  assert.equal(hello.version, MESSAGE_VERSION);
  assert.equal(hello.session, SID);
  assert.equal(hello.channel, LOCAL_CHANNEL);
  assert.equal(hello.ts, 1000);

  assert.equal(deliver(session, hello).ok, true);
  assert.equal(session.describe().status, 'active');
  assert.equal(session.describe().connected, true);
  assert.equal(session.getState().program, 'cam-1');
  assert.equal(session.describe().revision, 1);

  const update = session.createMessage('session.state', {
    state: operationState(SID, 'cam-2')
  });
  assert.equal(deliver(session, update).ok, true);
  assert.equal(session.getState().program, 'cam-2');
  assert.equal(session.describe().revision, 2);
  assert.equal(session.describe().counters.state, 1);
});

test('snapshot de replay é aceito sem criar relógio, fontes ou eventos próprios', () => {
  const session = make();
  assert.equal(deliver(session, session.createMessage('session.hello', { state: replayState() })).ok, true);
  const state = session.getState();
  assert.equal(state.contract, REPLAY_SESSION_CONTRACT);
  assert.equal(state.nonce, 'rn-a1b2c3d4');
  assert.equal(state.tick, 90);
  const d = session.describe();
  assert.equal(d.stateContract, REPLAY_SESSION_CONTRACT);
  assert.equal(d.counters.hello, 1);
  assert.equal(d.counters.state, 0);
});

test('session.result é registrado sem substituir o estado', () => {
  const session = make({ initialState: operationState() });
  const result = deliver(session, session.createMessage('session.result', {
    result: { finished: true, total: 12 }
  }));
  assert.equal(result.ok, true);
  assert.deepEqual(session.getResult(), { finished: true, total: 12 });
  assert.equal(session.getState().program, 'cam-1');
});

test('bye desconecta e reconnect devolve hello com estado preservado', () => {
  const session = make({ initialState: operationState() });
  assert.equal(deliver(session, session.createMessage('session.bye', { reason: 'janela fechada' })).ok, true);
  assert.equal(session.describe().connected, false);
  assert.equal(session.describe().status, 'waiting');

  const reconnect = session.reconnect();
  assert.equal(reconnect.ok, true);
  assert.equal(reconnect.message.type, 'session.hello');
  assert.equal(reconnect.message.channel, LOCAL_CHANNEL);
  assert.equal(reconnect.message.payload.reason, 'reconnect');
  assert.equal(reconnect.message.payload.state.program, 'cam-1');
  assert.equal(session.describe().status, 'reconnecting');
  assert.equal(session.describe().reconnects, 1);

  assert.equal(deliver(session, reconnect.message).ok, true);
  assert.equal(session.describe().status, 'active');
  assert.equal(session.getState().program, 'cam-1');
  assert.equal(session.describe().reconnects, 1);
});

test('sessão errada é recusada sem alterar estado', () => {
  const session = make({ initialState: operationState() });
  const foreign = {
    ...session.createMessage('session.state', { state: operationState() }),
    session: 'producao-b'
  };
  const result = deliver(session, foreign);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'SESSION_MISMATCH');
  assert.equal(session.getState().program, 'cam-1');
});

test('estado de outra produção é recusado pelo sessionId interno', () => {
  const session = make();
  const message = session.createMessage('session.state', {
    state: operationState('producao-b', 'cam-2')
  });
  const result = deliver(session, message);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'STATE_FOREIGN');
  assert.equal(session.getState(), null);
  assert.equal(session.describe().counters.rejected, 1);
});

test('mensagens malformadas são recusadas pelo validador e pelo módulo', () => {
  const session = make({ initialState: operationState() });
  const valid = session.createMessage('session.state', { state: operationState() });
  const cases = [
    null,
    [],
    'texto',
    {},
    { ...valid, protocol: 'outro' },
    { ...valid, version: 2 },
    { ...valid, payload: null },
    { ...valid, type: 'desconhecido' },
    { ...valid, channel: 'network' },
    JSON.parse('{"__proto__":{"poluited":true},"protocol":"onair","version":1,"session":"producao-a","channel":"local","type":"session.state","payload":{},"ts":1000}')
  ];
  for (const message of cases) {
    const result = deliver(session, message);
    assert.equal(result.ok, false, `esperava recusa para ${JSON.stringify(message)}`);
    assert.equal(typeof result.reason, 'string');
  }
  assert.equal(session.getState().program, 'cam-1');
  assert.equal(session.describe().counters.rejected, cases.length);
});

test('origem inválida é recusada mesmo com envelope correto', () => {
  const session = make({ initialState: operationState() });
  const message = session.createMessage('session.state', { state: operationState(SID, 'cam-2') });
  for (const origin of ['http://127.0.0.1:9999', 'null', 'file:///C:/temp']) {
    const result = deliver(session, message, origin);
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'ORIGIN_NOT_ALLOWED');
  }
  const missing = session.handleMessage({ data: message });
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'ORIGIN_NOT_ALLOWED');
  assert.equal(session.getState().program, 'cam-1');
});

test('origem opaca isola a sessão: nenhuma mensagem é aceita', () => {
  const session = createBrowserSourceSession({
    sessionId: SID, expectedOrigin: 'null', validatePostMessage, now: () => 1000
  });
  assert.equal(session.describe().isolated, true);
  assert.equal(session.describe().status, 'isolated');
  const result = deliver(session, session.createMessage('session.hello', { state: operationState() }), 'null');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'ISOLATED_ORIGIN');
  assert.equal(session.getState(), null);
  assert.equal(session.reconnect().ok, false);
});

test('canal de rede nunca é implementado, mesmo com validador permissivo injetado', () => {
  const permissive = (data) => ({ ok: true, value: data });
  const session = make({ validatePostMessage: permissive });
  const network = { ...session.createMessage('session.state', { state: operationState() }), channel: NETWORK_CHANNEL };
  const result = deliver(session, network);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'NETWORK_NOT_IMPLEMENTED');
  assert.equal(session.getState(), null);
  assert.equal(session.describe().network, 'not-implemented');
});

test('validador injetado pode bloquear e o código de erro é preservado', () => {
  const blocking = () => ({ ok: false, code: 'BLOQUEIO_POLITICA', message: 'bloqueado' });
  const session = make({ validatePostMessage: blocking, initialState: operationState() });
  const result = deliver(session, session.createMessage('session.state', { state: operationState(SID, 'cam-2') }));
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'BLOQUEIO_POLITICA');
  assert.equal(session.getState().program, 'cam-1');
});

test('mensagem mais antiga que a última aceita é descartada', () => {
  const session = make({ now: () => 2000, initialState: operationState() });
  assert.equal(deliver(session, session.createMessage('session.hello', {})).ok, true);
  const stale = { ...session.createMessage('session.state', { state: operationState(SID, 'cam-2') }), ts: 1500 };
  const result = deliver(session, stale);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'STALE_MESSAGE');
  assert.equal(session.getState().program, 'cam-1');
});

test('produções diferentes ficam isoladas entre si', () => {
  const a = make({ initialState: operationState(SID, 'cam-1') });
  const b = make({ sessionId: 'producao-b', initialState: operationState('producao-b', 'cam-2') });
  const c = createBrowserSourceSession({
    sessionId: SID, expectedOrigin: 'http://outro.local:8080', validatePostMessage, now: () => 1000
  });

  assert.equal(deliver(a, b.createMessage('session.state', { state: operationState('producao-b', 'cam-2') })).ok, false);
  assert.equal(deliver(b, a.createMessage('session.state', { state: operationState(SID, 'cam-1') })).ok, false);
  assert.equal(deliver(c, a.createMessage('session.state', { state: operationState() })).ok, false);

  assert.equal(a.getState().program, 'cam-1');
  assert.equal(b.getState().program, 'cam-2');
  assert.equal(c.getState(), null);
});

test('close encerra a sessão sem efeitos posteriores', () => {
  const session = make({ initialState: operationState() });
  assert.equal(session.close(), true);
  assert.equal(session.close(), false);
  const result = deliver(session, session.createMessage('session.bye', {}));
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'SESSION_CLOSED');
  assert.equal(session.describe().status, 'closed');
});

test('sessionId inválido é rejeitado na criação', () => {
  assert.throws(() => createBrowserSourceSession({ sessionId: 'prod/a', expectedOrigin: ORIGIN }), TypeError);
});
