// P4/P5 — Adaptadores vMix/OBS em modo MOCK.
// Estado desconectado por padrão. connect() só aceita configuração local
// autorizada ({ local: true, authorized: true }) e NÃO abre socket, HTTP ou
// WebSocket: o transporte real é apenas um esqueleto documentado abaixo.
// Nenhuma credencial (service_role, token, senha, api key) é guardada ou exposta.
import { redactSecrets } from './gateway-contract.js';

export const ADAPTER_KINDS = Object.freeze(['vmix', 'obs']);
export const ADAPTER_MODE = 'mock';
export const TRANSITIONS = Object.freeze(['cut', 'fade', 'dip', 'wipe', 'zoom']);
export const REPLAY_ACTIONS = Object.freeze(['mark', 'play', 'return', 'list']);

// Esqueleto de transporte: metadados para documentação futura. Nada é conectado.
export const TRANSPORT_SKELETON = Object.freeze({
  vmix: Object.freeze({
    label: 'vMix',
    http: Object.freeze({
      host: '127.0.0.1', port: 8088, basePath: '/api/',
      note: 'vMix HTTP API local — somente descrição; nenhuma requisição é feita neste pacote'
    }),
    tcp: Object.freeze({
      host: '127.0.0.1', port: 8099,
      note: 'vMix TCP API local — somente descrição; nenhum socket é aberto neste pacote'
    }),
    realConnection: false
  }),
  obs: Object.freeze({
    label: 'OBS Studio',
    websocket: Object.freeze({
      url: 'ws://127.0.0.1:4455', version: 5,
      note: 'OBS WebSocket v5 local — somente descrição; nenhum WebSocket é aberto neste pacote'
    }),
    realConnection: false
  })
});

export function transportInfo(kind) {
  const spec = TRANSPORT_SKELETON[kind];
  return spec ? JSON.parse(JSON.stringify(spec)) : null;
}

export function sanitizeAdapterConfig(config) {
  return redactSecrets(config && typeof config === 'object' ? config : {});
}

function initialEntries(kind) {
  const base = [
    { id: 'cam1', label: 'Câmera 1', kind: 'camera' },
    { id: 'cam2', label: 'Câmera 2', kind: 'camera' },
    { id: 'cam3', label: 'Câmera 3', kind: 'camera' },
    { id: 'cam4', label: 'Câmera 4', kind: 'camera' },
    { id: 'replayA', label: 'Replay A', kind: 'replay' },
    { id: 'replayB', label: 'Replay B', kind: 'replay' },
    { id: 'gc', label: 'GC', kind: 'graphics' }
  ];
  return base.map((item) => ({ ...item, type: kind === 'vmix' ? 'input' : 'scene' }));
}

/**
 * Cria um adaptador mock. `config` é sanitizado: chaves sensíveis viram
 * '[REDACTED]' e nunca são usadas para conectar.
 */
export function createAdapter(kind, config = {}) {
  if (!ADAPTER_KINDS.includes(kind)) throw new Error(`Adaptador desconhecido: ${kind}`);
  const sanitized = sanitizeAdapterConfig(config);
  const safe = sanitized.safe;
  const entries = initialEntries(kind);
  const state = {
    kind,
    mode: ADAPTER_MODE,
    connected: false,
    config: safe,
    redactedKeys: [...new Set(sanitized.redacted)],
    preview: null,
    program: null,
    recording: false,
    streaming: false,
    replayClips: [],
    replayReturn: null,
    log: [],
    seq: 0
  };

  function record(type, payload = {}) {
    state.seq += 1;
    state.log.push({ seq: state.seq, type, payload, at: state.seq, mode: ADAPTER_MODE });
    if (state.log.length > 100) state.log.shift();
    return state.log[state.log.length - 1];
  }

  function denied(action) {
    return {
      ok: false,
      reason: `Adaptador ${kind} desconectado: ${action} recusado`,
      mode: ADAPTER_MODE,
      connected: false
    };
  }

  function guard(action, fn) {
    if (!state.connected) return denied(action);
    return fn();
  }

  const findEntry = (id) => entries.find((entry) => entry.id === id) || null;

  const adapter = {
    get kind() { return state.kind; },
    get mode() { return state.mode; },
    get connected() { return state.connected; },
    get redactedKeys() { return [...state.redactedKeys]; },
    get log() { return state.log.map((entry) => ({ ...entry, payload: { ...entry.payload } })); },

    // Nenhuma conexão real. A autorização local é explícita e por chamada.
    connect(options = {}) {
      const local = options.local !== undefined ? options.local : safe.local;
      const authorized = options.authorized !== undefined ? options.authorized : safe.authorized;
      if (local !== true || authorized !== true) {
        return {
          ok: false,
          reason: 'connect() exige { local: true, authorized: true } com configuração local autorizada',
          mode: ADAPTER_MODE,
          connected: false
        };
      }
      if (state.connected) return { ok: true, already: true, mode: ADAPTER_MODE, kind };
      state.connected = true;
      record('connect', { local: true, authorized: true, redactedKeys: state.redactedKeys });
      return {
        ok: true, mode: ADAPTER_MODE, kind, connected: true,
        note: 'Modo mock: nenhuma conexão real foi aberta'
      };
    },

    disconnect() {
      state.connected = false;
      record('disconnect', {});
      return { ok: true, mode: ADAPTER_MODE, connected: false };
    },

    status() {
      return {
        kind,
        mode: ADAPTER_MODE,
        connected: state.connected,
        preview: state.preview,
        program: state.program,
        recording: state.recording,
        streaming: state.streaming,
        replayClips: state.replayClips.map((clip) => ({ ...clip })),
        redactedKeys: [...state.redactedKeys],
        transport: transportInfo(kind),
        config: { ...safe }
      };
    },

    listInputs() {
      return guard('listInputs', () => {
        const list = kind === 'vmix' ? entries : [];
        const result = list.map((entry) => ({ ...entry }));
        record('list:inputs', { count: result.length });
        return { ok: true, inputs: result };
      });
    },

    listScenes() {
      return guard('listScenes', () => {
        const list = kind === 'obs' ? entries : [];
        const result = list.map((entry) => ({ ...entry }));
        record('list:scenes', { count: result.length });
        return { ok: true, scenes: result };
      });
    },

    setPreview(id) {
      return guard('setPreview', () => {
        if (!findEntry(id)) return { ok: false, reason: `Fonte ${id} inexistente no mock`, mode: ADAPTER_MODE };
        state.preview = id;
        record('preview:set', { id });
        return { ok: true, preview: id };
      });
    },

    cut() {
      return guard('cut', () => {
        if (!state.preview) return { ok: false, reason: 'Selecione uma fonte no preview', mode: ADAPTER_MODE };
        const previous = state.program;
        state.program = state.preview;
        state.preview = previous && findEntry(previous) ? previous : null;
        record('cut', { program: state.program, preview: state.preview });
        return { ok: true, program: state.program, preview: state.preview, mode: ADAPTER_MODE };
      });
    },

    transition(type = 'cut') {
      return guard('transition', () => {
        if (!TRANSITIONS.includes(type)) {
          return { ok: false, reason: `Transição ${type} desconhecida`, mode: ADAPTER_MODE };
        }
        if (!state.preview) return { ok: false, reason: 'Selecione uma fonte no preview', mode: ADAPTER_MODE };
        const previous = state.program;
        state.program = state.preview;
        state.preview = previous && findEntry(previous) ? previous : null;
        record('transition', { type, program: state.program });
        return { ok: true, type, program: state.program, preview: state.preview, mode: ADAPTER_MODE };
      });
    },

    setRecording(enabled) {
      return guard('setRecording', () => {
        state.recording = Boolean(enabled);
        record('record:toggle', { recording: state.recording });
        return { ok: true, recording: state.recording, mode: ADAPTER_MODE };
      });
    },

    setStreaming(enabled) {
      return guard('setStreaming', () => {
        state.streaming = Boolean(enabled);
        record('stream:toggle', { streaming: state.streaming });
        return { ok: true, streaming: state.streaming, mode: ADAPTER_MODE };
      });
    },

    replay(action = 'list', payload = {}) {
      return guard('replay', () => {
        if (!REPLAY_ACTIONS.includes(action)) {
          return { ok: false, reason: `Ação de replay ${action} desconhecida`, mode: ADAPTER_MODE };
        }
        if (action === 'list') return { ok: true, clips: state.replayClips.map((clip) => ({ ...clip })) };
        if (action === 'mark') {
          const clip = {
            id: `clip-${state.replayClips.length + 1}`,
            label: String(payload.label || `Replay ${state.replayClips.length + 1}`).slice(0, 80),
            sourceId: payload.sourceId || state.program || 'cam1'
          };
          state.replayClips.push(clip);
          record('replay:mark', { clip });
          return { ok: true, clip };
        }
        if (action === 'play') {
          if (!state.replayClips.length) return { ok: false, reason: 'Sem clipe marcado', mode: ADAPTER_MODE };
          state.replayReturn = state.program;
          state.program = 'replayA';
          record('replay:play', { program: state.program });
          return { ok: true, program: state.program };
        }
        if (!state.replayReturn) return { ok: false, reason: 'Sem programa anterior', mode: ADAPTER_MODE };
        state.program = state.replayReturn;
        state.replayReturn = null;
        record('replay:return', { program: state.program });
        return { ok: true, program: state.program };
      });
    },

    // Despacho genérico usado pelo contrato de gateway (somente mientras desconectado).
    command(type, payload = {}) {
      switch (type) {
        case 'status': return { ok: true, status: adapter.status() };
        case 'list:inputs': return adapter.listInputs();
        case 'list:scenes': return adapter.listScenes();
        case 'preview:set': return adapter.setPreview(payload.id ?? payload.sourceId);
        case 'cut': return adapter.cut();
        case 'transition': return adapter.transition(payload.type || 'cut');
        case 'record:toggle': return adapter.setRecording(payload.enabled ?? !state.recording);
        case 'stream:toggle': return adapter.setStreaming(payload.enabled ?? !state.streaming);
        case 'replay:mark': return adapter.replay('mark', payload);
        case 'replay:play': return adapter.replay('play', payload);
        case 'replay:return': return adapter.replay('return', payload);
        default: return { ok: false, reason: `Comando ${type} não suportado pelo adaptador`, mode: ADAPTER_MODE };
      }
    }
  };
  return adapter;
}

export function adapterEvents(adapter) {
  return Array.isArray(adapter?.log) ? adapter.log.map((entry) => ({ ...entry })) : [];
}
