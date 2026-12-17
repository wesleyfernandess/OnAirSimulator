// Browser Sources — contrato de sessão para comunicação LOCAL entre janelas.
// Módulo puro: sem DOM na importação, sem relógio, sem eventos e sem fontes próprias.
//
// Escopo explicitamente LOCAL: window.postMessage entre janelas da MESMA origem
// http(s). Rede (vMix/OBS/Companion, WebSocket, HTTP) NÃO é implementada aqui.
// O que existe é uma simulação local (mock) do transporte: o chamador entrega o
// envelope ao módulo; o módulo nunca chama postMessage nem abre canal.
//
// Reaproveita os contratos já existentes, sem criar sistemas concorrentes:
//   - onair.operation.stations/1 (#66): o snapshot de estação é apenas recebido.
//   - onair.replay.integration/1 (#33/#67): o snapshot de replay é apenas recebido.
//   - validatePostMessage de src/data/input-validation.js (#70): usado por padrão
//     e substituível por injeção opcional (`validatePostMessage`).
//
// Este módulo NÃO cria sessão de operação, não inicia relógio, não monta bancada,
// não gera eventos de partida e não duplica lista de fontes: apenas roteia o
// envelope validado e guarda o último snapshot aceito.

import {
  validatePostMessage as contractValidatePostMessage,
  PROTOCOL,
  PROTOCOL_VERSION,
  MESSAGE_TYPES,
  MESSAGE_CHANNELS
} from './input-validation.js';

export { PROTOCOL as MESSAGE_PROTOCOL, PROTOCOL_VERSION as MESSAGE_VERSION } from './input-validation.js';
export { MESSAGE_TYPES as SESSION_MESSAGE_TYPES, MESSAGE_CHANNELS as SESSION_MESSAGE_CHANNELS } from './input-validation.js';

export const BROWSER_SOURCES_CONTRACT = 'onair.browser.sources/1';
export const OPERATION_SESSION_CONTRACT = 'onair.operation.stations/1';
export const REPLAY_SESSION_CONTRACT = 'onair.replay.integration/1';
export const SESSION_CONTRACTS = Object.freeze([
  OPERATION_SESSION_CONTRACT,
  REPLAY_SESSION_CONTRACT
]);

export const LOCAL_CHANNEL = 'local';
export const NETWORK_CHANNEL = 'network';

// Fronteira da simulação: tudo aqui é mock local. Nenhuma integração real é aberta.
export const TRANSPORT_SCOPE = Object.freeze({
  scope: 'local',
  mechanism: 'window.postMessage',
  network: 'not-implemented',
  mock: true,
  label: 'SIMULAÇÃO LOCAL (mock)',
  realIntegrations: Object.freeze(['vMix', 'OBS', 'Companion'])
});

export const LOCAL_LIMITATION =
  'Somente janelas da mesma origem http(s). file://, origem opaca, iframes e ' +
  'Browser Sources de OBS/vMix não herdam contexto; rede não implementada.';

// Chaves extras aceitas dentro de `payload`. O validador de #70 já limita o
// envelope; aqui só declaramos o formato do snapshot que este contrato transporta.
export const PAYLOAD_KEYS = Object.freeze([
  'state.*', 'result.*', 'contract', 'source', 'revision', 'sessionId', 'nonce', 'reason'
]);

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const plainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const finiteNumber = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);

function shareableOrigin(origin) {
  if (typeof origin !== 'string' || !/^https?:\/\//i.test(origin)) return false;
  try { return new URL(origin).origin === origin; } catch { return false; }
}

/**
 * Cria um ponto de sessão para fontes de browser. Nenhum efeito externo: o
 * chamador é responsável por entregar `createMessage(...)` a outra janela.
 */
export function createBrowserSourceSession({
  sessionId = null,
  expectedOrigin = null,
  source = 'program',
  initialState = null,
  validatePostMessage = contractValidatePostMessage,
  now = () => Date.now()
} = {}) {
  if (typeof sessionId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(sessionId)) {
    throw new TypeError('sessionId inválido (use até 64 caracteres alfanuméricos, _ ou -)');
  }

  const isolated = !shareableOrigin(expectedOrigin);
  const validator = typeof validatePostMessage === 'function' ? validatePostMessage : null;
  const clock = typeof now === 'function' ? now : () => 0;

  let state = null;
  let lastResult = null;
  let status = isolated ? 'isolated' : 'waiting';
  let connected = false;
  let revision = 0;
  let reconnects = 0;
  let lastTs = -Infinity;
  let lastError = null;
  let closed = false;
  const counters = { accepted: 0, rejected: 0, hello: 0, state: 0, result: 0, bye: 0 };

  const fail = (reason, extra = {}) => {
    lastError = reason;
    counters.rejected += 1;
    return { ok: false, reason, ...extra };
  };

  function normalizeSnapshot(value) {
    if (!plainObject(value)) return { ok: false, reason: 'STATE_INVALID' };
    if (!SESSION_CONTRACTS.includes(value.contract)) {
      return { ok: false, reason: 'STATE_CONTRACT_UNSUPPORTED' };
    }
    const snapshotSession = value.sessionId ?? value.id ?? null;
    if (snapshotSession !== null && typeof snapshotSession !== 'string') {
      return { ok: false, reason: 'STATE_INVALID' };
    }
    if (snapshotSession && snapshotSession !== sessionId) {
      return { ok: false, reason: 'STATE_FOREIGN' };
    }
    return {
      ok: true,
      value: {
        ...value,
        sessionId: snapshotSession || sessionId,
        source: typeof value.source === 'string' ? value.source : null,
        revision: finiteNumber(value.revision) ?? revision
      }
    };
  }

  function adoptState(value, { incrementRevision = true } = {}) {
    const checked = normalizeSnapshot(value);
    if (!checked.ok) return fail(checked.reason);
    state = checked.value;
    if (incrementRevision) revision += 1;
    lastError = null;
    counters.accepted += 1;
    return { ok: true, state: { ...state } };
  }

  if (initialState !== null && initialState !== undefined) {
    const initial = adoptState(initialState, { incrementRevision: false });
    if (!initial.ok) lastError = `initial:${initial.reason}`;
  }

  function createMessage(type, payload = {}) {
    const stamped = finiteNumber(clock());
    return {
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      session: sessionId,
      channel: LOCAL_CHANNEL,
      type,
      payload: plainObject(payload) ? { ...payload } : {},
      ts: stamped === null ? 0 : stamped
    };
  }

  function handleMessage(event) {
    if (closed) return fail('SESSION_CLOSED');
    if (isolated) return fail('ISOLATED_ORIGIN');

    const data = plainObject(event) && hasOwn(event, 'data') ? event.data : event;
    const origin = plainObject(event) ? event.origin : undefined;

    // Barreiras do módulo: valem mesmo quando o validador é injetado.
    if (!plainObject(data)) return fail('MESSAGE_MALFORMED');
    if (data.channel === NETWORK_CHANNEL) return fail('NETWORK_NOT_IMPLEMENTED');
    if (data.channel !== LOCAL_CHANNEL) return fail('MESSAGE_CHANNEL_INVALID');
    if (origin !== expectedOrigin) return fail('ORIGIN_NOT_ALLOWED');
    if (data.session !== sessionId) return fail('SESSION_MISMATCH');

    if (!validator) return fail('VALIDATOR_MISSING');
    const checked = validator(data, {
      session: sessionId,
      origin,
      expectedOrigin,
      allowNetwork: false,
      allowedTypes: MESSAGE_TYPES,
      allowedPayloadKeys: PAYLOAD_KEYS
    });
    if (!checked || checked.ok !== true) {
      const code = checked && typeof checked.code === 'string' ? checked.code : 'VALIDATOR_REJECTED';
      return fail(code);
    }

    const message = plainObject(checked.value) ? checked.value : data;
    if (message.protocol !== PROTOCOL || message.version !== PROTOCOL_VERSION) {
      return fail('MESSAGE_MALFORMED');
    }
    if (!MESSAGE_TYPES.includes(message.type)) return fail('MESSAGE_TYPE_UNKNOWN');
    if (message.channel !== LOCAL_CHANNEL) return fail('CHANNEL_NOT_ALLOWED');
    if (message.session !== sessionId) return fail('SESSION_MISMATCH');
    const ts = finiteNumber(message.ts);
    if (ts !== null && ts < lastTs) return fail('STALE_MESSAGE');
    if (ts !== null) lastTs = ts;

    const payload = plainObject(message.payload) ? message.payload : {};
    switch (message.type) {
      case 'session.hello': {
        connected = true;
        status = 'active';
        counters.hello += 1;
        if (hasOwn(payload, 'state')) return adoptState(payload.state);
        lastError = null;
        counters.accepted += 1;
        return { ok: true, type: message.type, state: null };
      }
      case 'session.state': {
        connected = true;
        status = 'active';
        counters.state += 1;
        return adoptState(payload.state);
      }
      case 'session.result': {
        lastResult = plainObject(payload.result) ? { ...payload.result } : null;
        counters.result += 1;
        lastError = null;
        counters.accepted += 1;
        return { ok: true, type: message.type, result: lastResult };
      }
      case 'session.bye': {
        connected = false;
        status = 'waiting';
        counters.bye += 1;
        lastError = null;
        counters.accepted += 1;
        return { ok: true, type: message.type };
      }
      default:
        return fail('MESSAGE_TYPE_UNKNOWN');
    }
  }

  // Reconexão explícita: sem intervalo, sem heartbeat automático. Devolve o
  // envelope `session.hello` para o chamador entregar à outra janela.
  function reconnect() {
    if (closed) return { ok: false, reason: 'SESSION_CLOSED' };
    if (isolated) return { ok: false, reason: 'ISOLATED_ORIGIN' };
    reconnects += 1;
    connected = false;
    status = 'reconnecting';
    lastTs = -Infinity;
    const payload = { reason: 'reconnect' };
    if (state) payload.state = { ...state };
    return { ok: true, message: createMessage('session.hello', payload) };
  }

  function describe() {
    return {
      contract: BROWSER_SOURCES_CONTRACT,
      sessionId,
      source,
      expectedOrigin,
      channel: LOCAL_CHANNEL,
      protocol: PROTOCOL,
      version: PROTOCOL_VERSION,
      transport: TRANSPORT_SCOPE.mechanism,
      network: TRANSPORT_SCOPE.network,
      mock: TRANSPORT_SCOPE.mock,
      label: TRANSPORT_SCOPE.label,
      isolated,
      status,
      connected,
      revision,
      reconnects,
      stateContract: state ? state.contract : null,
      lastError,
      counters: { ...counters },
      limitation: LOCAL_LIMITATION
    };
  }

  return {
    contract: BROWSER_SOURCES_CONTRACT,
    sessionId,
    source,
    createMessage,
    handleMessage,
    reconnect,
    getState: () => (state ? { ...state } : null),
    getResult: () => (lastResult ? { ...lastResult } : null),
    describe,
    close() {
      if (closed) return false;
      closed = true;
      connected = false;
      status = 'closed';
      return true;
    }
  };
}

export default createBrowserSourceSession;
