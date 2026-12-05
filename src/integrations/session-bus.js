// P4/P5 — Barramento de sessão preparado e simulado.
// Contrato único de fonte, sessão, estado, evento, comando, tally e heartbeat.
// Nenhuma integração real é aberta aqui: o transporte é injectado pelo chamador
// (BroadcastChannel quando disponível e na MESMA origem; localStorage + eventos
// storage como fallback; isolamento explícito quando a origem é opaca).
//
// IMPORTANTE (limitação): um Browser Source do OBS/vMix NÃO compartilha contexto
// automaticamente. Só há troca de mensagens se a página estiver na mesma origem
// http(s) da sessão. File://, about:blank, origens diferentes e iframes opacos
// ficam em modo 'isolated'. Ver docs/contratos/integracoes-externas.md.

export const SESSION_BUS_PROTOCOL = 'onair.integrations.session-bus/1';
export const CONTRACT_VERSION = SESSION_BUS_PROTOCOL;

// Contrato descritivo: cada mensagem carrega estes papéis. Não é um protocolo de rede.
export const INTEGRATION_CONTRACT = Object.freeze({
  version: CONTRACT_VERSION,
  source: Object.freeze(['id', 'label', 'kind', 'output', 'available', 'transparent']),
  session: Object.freeze(['id', 'origin', 'contract', 'createdBy', 'started']),
  state: Object.freeze(['sessionId', 'source', 'program', 'preview', 'sources', 'tally', 'gc', 'clockMs', 'revision', 'at']),
  event: Object.freeze(['seq', 'type', 'at', 'source', 'payload']),
  command: Object.freeze(['id', 'type', 'source', 'at', 'payload']),
  tally: Object.freeze(['program', 'preview', 'mode', 'official', 'at']),
  heartbeat: Object.freeze(['source', 'sessionId', 'at'])
});

// Saídas individuais suportadas pela página operacao/fontes.html.
export const OUTPUT_SOURCES = Object.freeze([
  'cam1', 'cam2', 'cam3', 'cam4', 'replayA', 'replayB', 'program', 'preview', 'gc'
]);
export const OUTPUT_LABEL = Object.freeze({
  cam1: 'Câmera 1', cam2: 'Câmera 2', cam3: 'Câmera 3', cam4: 'Câmera 4',
  replayA: 'Replay A', replayB: 'Replay B',
  program: 'PROGRAM', preview: 'PREVIEW', gc: 'GC'
});

// Comandos que o barramento aceita. O gateway usa a mesma lista como permissão máxima.
export const SESSION_COMMANDS = Object.freeze([
  'cut', 'take', 'preview:set', 'replay:mark', 'replay:play', 'replay:return',
  'gc:in', 'gc:out', 'record:toggle', 'stream:toggle', 'audio:mute',
  'tally:sync', 'ping'
]);

const clampInt = (value, fallback, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};

// Uma origem é compartilhável apenas se for http(s) explícita. 'null', file:,
// about: e origens opacas são tratadas como contexto isolado — nunca presumimos
// que o navegador incorporado do OBS/vMix esteja na mesma origem do jogo.
export function isShareableOrigin(origin) {
  if (typeof origin !== 'string' || !/^https?:\/\//i.test(origin)) return false;
  try { return new URL(origin).origin === origin; } catch { return false; }
}

export function isValidOutput(source) {
  return OUTPUT_SOURCES.includes(source);
}

/**
 * Cria um barramento de sessão. Tudo o que toca o navegador é injectável para
 * que o Node teste o contrato sem DOM. Não cria sessão, não inicia relógio,
 * não carrega bancada e não inicia partida.
 */
export function createSessionBus({
  sessionId = null,
  source = 'program',
  origin,
  channelFactory,
  storage,
  eventTarget,
  now = () => Date.now(),
  heartbeatIntervalMs = 1000,
  heartbeatTtlMs = 4000,
  autoHeartbeat = false
} = {}) {
  const g = typeof globalThis !== 'undefined' ? globalThis : {};
  const resolvedOrigin = origin === undefined ? (g.location?.origin ?? 'null') : origin;
  const factory = channelFactory === undefined ? g.BroadcastChannel : channelFactory;
  const store = storage === undefined ? g.localStorage : storage;
  const target = eventTarget === undefined ? (typeof window !== 'undefined' ? window : g) : eventTarget;
  const shareable = isShareableOrigin(resolvedOrigin);
  const hasChannel = Boolean(shareable && typeof factory === 'function');
  const hasStorage = Boolean(shareable && store && typeof store.getItem === 'function'
    && typeof store.setItem === 'function');
  const mode = hasChannel ? 'broadcast' : (hasStorage ? 'storage' : 'isolated');
  const sharedContext = hasChannel || hasStorage;
  const sid = String(sessionId || 'local');
  const output = isValidOutput(source) || source === 'controller' || source === 'qa'
    ? source
    : 'program';
  const base = `onair:integrations:${sid}`;
  const stateKey = `${base}:state`;
  const peersKey = `${base}:peers`;
  const signalKey = (type) => `${base}:signal:${type}`;

  let channel = null;
  let timer = null;
  let seq = 0;
  let revision = 0;
  let currentState = null;
  let closed = false;
  const listeners = new Map();
  const seen = new Map();
  const limitation = sharedContext
    ? ''
    : 'Origem opaca ou diferente: Browser Source do OBS/vMix não compartilha contexto automaticamente.';

  function safeNow() {
    const value = Number(now());
    return Number.isFinite(value) ? value : Date.now();
  }

  function notify(type, payload) {
    if (closed) return;
    for (const listener of listeners.get(type) || []) {
      try { listener(payload); } catch { /* listener com falha não derruba o barramento */ }
    }
  }

  function envelope(type, payload) {
    seq += 1;
    return {
      protocol: SESSION_BUS_PROTOCOL,
      sessionId: sid,
      source: output,
      origin: resolvedOrigin,
      type,
      payload,
      at: safeNow(),
      seq
    };
  }

  function readJson(key) {
    if (!hasStorage) return null;
    try {
      const raw = store.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function writeJson(key, value) {
    if (!hasStorage) return false;
    try { store.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }

  function remember(message) {
    if (!message || typeof message.source !== 'string') return;
    const at = Number(message.at);
    if (!Number.isFinite(at)) return;
    const previous = seen.get(message.source);
    if (!previous || at >= previous) seen.set(message.source, at);
  }

  function receive(message) {
    if (closed || !message || typeof message !== 'object') return false;
    if (message.protocol !== SESSION_BUS_PROTOCOL || message.sessionId !== sid) return false;
    // Mesmo recebendo de um transporte, a origem tem que ser exatamente a mesma.
    if (typeof message.origin === 'string' && message.origin !== resolvedOrigin) return false;
    if (typeof message.type !== 'string') return false;
    remember(message);
    if (message.type === 'state') currentState = message.payload || null;
    notify(message.type, message.payload);
    return true;
  }

  try {
    if (hasChannel) {
      channel = new factory(`${base}:channel`);
      channel.onmessage = (event) => receive(event?.data);
    }
  } catch { channel = null; }

  function onStorage(event) {
    if (closed || !event) return;
    if (event.origin && event.origin !== resolvedOrigin) return;
    if (event.key === stateKey) {
      const state = readJson(stateKey);
      if (state && state.sessionId === sid) { currentState = state; notify('state', state); }
      return;
    }
    if (event.key === peersKey) return; // lido diretamente em peers()
    const match = /^onair:integrations:(.+):signal:(.+)$/.exec(String(event.key || ''));
    if (!match || match[1] !== sid) return;
    const message = readJson(event.key);
    if (message) receive(message);
  }

  if (hasStorage && target && typeof target.addEventListener === 'function') {
    target.addEventListener('storage', onStorage);
  }

  function publish(type, payload) {
    if (closed) return false;
    const message = envelope(type, payload);
    if (channel && typeof channel.postMessage === 'function') {
      try { channel.postMessage(message); } catch { /* transporte indisponível */ }
    }
    if (hasStorage) {
      if (type === 'state') writeJson(stateKey, message.payload);
      else if (type === 'heartbeat') {
        const peers = readJson(peersKey) || {};
        peers[output] = message.at;
        writeJson(peersKey, peers);
      } else writeJson(signalKey(type), message);
    }
    notify(type, message.payload);
    return true;
  }

  function heartbeat() {
    const payload = { source: output, sessionId: sid, at: safeNow() };
    seen.set(output, payload.at);
    publish('heartbeat', payload);
    return payload;
  }

  const bus = {
    protocol: SESSION_BUS_PROTOCOL,
    sessionId: sid,
    source: output,
    origin: resolvedOrigin,
    mode,
    sameOrigin: shareable,
    sharedContext,
    limitation,
    heartbeatTtlMs,
    get revision() { return revision; },
    get currentState() { return currentState; },

    // Estado: publicação local + difusão. Nunca cria uma sessão nova.
    publishState(state) {
      if (closed || !state || typeof state !== 'object') return { ok: false, reason: 'Estado inválido' };
      if (state.sessionId && state.sessionId !== sid) {
        return { ok: false, reason: 'Estado pertence a outra sessão' };
      }
      revision += 1;
      const snapshot = {
        ...state,
        sessionId: sid,
        contract: SESSION_BUS_PROTOCOL,
        revision,
        at: safeNow()
      };
      currentState = snapshot;
      publish('state', snapshot);
      return { ok: true, revision };
    },

    getState() {
      if (currentState) return currentState;
      const stored = readJson(stateKey);
      if (stored && stored.sessionId === sid) { currentState = stored; return stored; }
      return null;
    },

    // Eventos de sessão (seq/at/source) e comandos com whitelist.
    publishEvent(type, payload = {}) {
      if (typeof type !== 'string' || !type) return { ok: false, reason: 'Tipo de evento inválido' };
      seq += 1;
      const event = { seq, type, at: safeNow(), source: output, payload };
      publish('event', event);
      return { ok: true, event };
    },

    sendCommand(command) {
      if (closed || !command || typeof command.type !== 'string') {
        return { ok: false, reason: 'Comando inválido' };
      }
      if (!SESSION_COMMANDS.includes(command.type)) {
        return { ok: false, reason: `Comando ${command.type} não permitido` };
      }
      seq += 1;
      const message = { id: `${output}-${seq}`, type: command.type, source: output, at: safeNow(), payload: command };
      publish('command', message);
      return { ok: true, id: message.id };
    },

    publishTally(tally) {
      if (!tally || typeof tally !== 'object') return { ok: false, reason: 'Tally inválido' };
      publish('tally', { ...tally, at: safeNow(), source: output });
      return { ok: true };
    },

    heartbeat,

    startHeartbeat(intervalMs) {
      if (closed || !sharedContext || timer) return false;
      const delay = clampInt(intervalMs, heartbeatIntervalMs, 100, 60000);
      heartbeat();
      timer = setInterval(heartbeat, delay);
      return true;
    },

    stopHeartbeat() {
      if (!timer) return false;
      clearInterval(timer);
      timer = null;
      return true;
    },

    peers(nowMs = safeNow(), includeSelf = false) {
      const all = new Map(seen);
      if (hasStorage) {
        const stored = readJson(peersKey) || {};
        for (const [name, at] of Object.entries(stored)) {
          if (typeof at === 'number' && (!all.has(name) || at > all.get(name))) all.set(name, at);
        }
      }
      const t = Number(nowMs);
      const result = [];
      for (const [name, at] of all) {
        if (!includeSelf && name === output) continue;
        if (Number.isFinite(t) && Math.abs(t - at) > heartbeatTtlMs) continue;
        result.push({ source: name, lastSeen: at });
      }
      return result.sort((a, b) => a.source.localeCompare(b.source));
    },

    on(type, listener) {
      if (typeof listener !== 'function') return () => {};
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
      return () => listeners.get(type)?.delete(listener);
    },
    onState(listener) { return bus.on('state', listener); },
    onCommand(listener) { return bus.on('command', listener); },
    onTally(listener) { return bus.on('tally', listener); },
    onEvent(listener) { return bus.on('event', listener); },
    onHeartbeat(listener) { return bus.on('heartbeat', listener); },

    // Transporte: introspecção para QA, sem expor canais ou credenciais.
    describe() {
      return {
        mode, sharedContext, sameOrigin: shareable, origin: resolvedOrigin,
        sessionId: sid, source: output, limitation,
        transport: hasChannel ? 'BroadcastChannel' : (hasStorage ? 'localStorage+storage' : 'none')
      };
    },

    close() {
      if (closed) return false;
      closed = true;
      bus.stopHeartbeat();
      if (target && typeof target.removeEventListener === 'function') target.removeEventListener('storage', onStorage);
      if (channel && typeof channel.close === 'function') { try { channel.close(); } catch { /* noop */ } }
      listeners.clear();
      return true;
    }
  };
  if (autoHeartbeat) bus.startHeartbeat();
  return bus;
}

/* ---------- projeção de estado (somente leitura) ---------- */
// Converte a sessão das estações num snapshot do contrato. Não muta a sessão,
// não chama dispatch, não inicia relógio e não cria partida.
export function projectSession(session = {}, output = 'program') {
  const operation = session?.operation || {};
  const sources = Array.isArray(operation.sources) ? operation.sources : [];
  return {
    sessionId: session?.id || null,
    contract: SESSION_BUS_PROTOCOL,
    source: isValidOutput(output) ? output : 'program',
    clockMs: Number(session?.clock?.elapsed) || 0,
    program: operation.program || null,
    preview: operation.preview || null,
    sources: sources.map((item) => ({
      id: item.id, label: item.label || item.id, kind: item.kind || 'camera',
      available: Boolean(item.available), live: Boolean(item.live), synthetic: Boolean(item.synthetic)
    })),
    tally: {
      mode: session?.tally?.mode || 'local',
      official: session?.tally?.mode === 'oficial',
      program: operation.program || null,
      preview: operation.preview || null
    },
    gc: {
      active: Boolean(session?.gc?.onAir ?? operation?.gc?.active),
      template: session?.gc?.program?.template || session?.gc?.template || operation?.gc?.name || '',
      fields: { ...(session?.gc?.program?.fields || session?.gc?.fields || {}) },
      name: String(session?.gc?.program?.fields?.name || operation?.gc?.name || ''),
      role: String(session?.gc?.program?.fields?.role || operation?.gc?.role || '')
    }
  };
}

export function resolveSourceId(state, output) {
  if (!state || typeof state !== 'object') return null;
  const sources = Array.isArray(state.sources) ? state.sources : [];
  if (output === 'program') return state.program || null;
  if (output === 'preview') return state.preview || null;
  if (output === 'gc') return 'gc';
  if (/^cam[1-4]$/.test(output)) {
    return sources.filter((item) => item.kind === 'camera')[Number(output.slice(3)) - 1]?.id || null;
  }
  if (output === 'replayA' || output === 'replayB') {
    return sources.filter((item) => item.kind === 'replay')[output === 'replayA' ? 0 : 1]?.id || null;
  }
  return null;
}

function gcText(gc) {
  if (!gc || !gc.active) return '';
  const fields = gc.fields || {};
  const parts = [
    fields.name || fields.title || fields.home || fields.brand || fields.label,
    fields.role || fields.subtitle || fields.score || fields.message || fields.rows
  ].filter((value) => String(value || '').trim());
  return parts.join(' · ').slice(0, 200);
}

// Vista final da saída individual. 'gc' é sempre overlay transparente: quando
// inativo não desenha fundo nem texto; quando ativo só desenha a tarja.
export function deriveOutputState(state, output = 'program') {
  const source = isValidOutput(output) ? output : 'program';
  const resolved = resolveSourceId(state, source);
  const sources = Array.isArray(state?.sources) ? state.sources : [];
  const item = sources.find((entry) => entry.id === resolved) || null;
  const isProgram = Boolean(resolved && state?.program === resolved);
  const isPreview = Boolean(resolved && state?.preview === resolved);
  const tally = source === 'program' ? 'PROGRAM'
    : source === 'preview' ? 'PREVIEW'
      : isProgram ? 'PROGRAM' : (isPreview ? 'PREVIEW' : '');
  const gc = {
    active: Boolean(state?.gc?.active),
    text: String(state?.gc?.text || gcText(state?.gc) || '').slice(0, 200)
  };
  return {
    output: source,
    label: item?.label || OUTPUT_LABEL[source],
    sourceId: resolved,
    kind: item?.kind || (source === 'gc' ? 'graphics' : null),
    available: source === 'gc' ? gc.active : Boolean(item && item.available),
    tally,
    clockMs: Number(state?.clockMs) || 0,
    sessionId: state?.sessionId || null,
    revision: Number(state?.revision) || 0,
    gc,
    transparent: source === 'gc',
    message: state ? (source === 'gc' ? (gc.active ? '' : 'GC FORA DO AR') : (item && item.available ? '' : 'SEM SINAL')) : 'AGUARDANDO SESSÃO'
  };
}
