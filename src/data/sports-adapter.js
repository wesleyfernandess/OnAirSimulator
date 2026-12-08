// Contrato comum entre a produção do OnAirSimulator e a frente externa de replay
// (`simulador-replay/`, PR #33). Camada PURA: não importa o motor esportivo, não
// cria partida, não mexe em DOM, não usa Math.random/Date.now e não guarda estado.
//
// A frente externa NÃO é incorporada por este arquivo. Ele apenas converte o que
// já existe (evento, câmeras, relógio e estado de partida) para o vocabulário das
// estações de operação em src/ui/operation-stations.js. Nenhuma função aqui
// simula gols, jogadores ou renderização: isso pertence ao motor da outra branch.
//
// Determinismo: todo resultado depende só dos argumentos. O nonce de sessão é
// derivado de seed/sessionId/salt explícitos (FNV-1a); chamas iguais com o mesmo
// nonce produzem idênticos objetos, e sessões distintas nunca colidem nos ids.

export const REPLAY_CONTRACT = 'onair.replay.integration/1';
export const REPLAY_FRONT_PATH = 'simulador-replay/index.html';
export const REPLAY_PR_URL = 'https://github.com/wesleyfernandess/OnAirSimulator/pull/33';
export const REPLAY_ABSENT_MESSAGE = 'frente externa não incorporada nesta branch';

export const TICK_MS = 1000 / 30;
export const TICK_RATE = 30;

// Tipos do EventBus canônico da frente de replay (docs/replay/world-contract.md).
export const REPLAY_EVENT_TYPES = Object.freeze([
  'KICKOFF', 'POSSESSION', 'PASS', 'SHOT', 'SAVE', 'GOAL', 'FOUL', 'OUT', 'MANUAL'
]);

// As 15 ações já implementadas pela camada comum da frente (integrations/contracts.js).
export const REPLAY_BRANCH_ACTIONS = Object.freeze([
  'CameraSelect', 'MarkIn', 'MarkOut', 'ReplayPlay', 'ReplayStop', 'ReplayLive',
  'ReplaySpeed', 'Jog', 'Shuttle', 'PlayerA', 'PlayerB', 'Cut', 'Mix',
  'GraphicsShow', 'GraphicsHide'
]);

// Ações adicionais desta integração: apenas adaptam eventos para as estações GC,
// áudio e streaming que já existem em operation-stations.js. Não são comandos do
// motor de replay e não reimplementam fader, mute, GC ou encoder.
export const STATION_ONLY_ACTIONS = Object.freeze([
  'AudioMute', 'AudioFader', 'StreamFault', 'StreamRecover'
]);

export const REPLAY_ACTIONS = Object.freeze([...REPLAY_BRANCH_ACTIONS, ...STATION_ONLY_ACTIONS]);

// Metadados das quatro câmeras documentados em docs/replay/camera-contract.md.
// Isto é contrato de fonte, não transformação de câmera nem código do motor.
export const CAMERA_CONTRACT = Object.freeze([
  { id: 'cam-1', label: 'CAM 1', name: 'Principal', kind: 'ISO', fov: 34, follow: false },
  { id: 'cam-2', label: 'CAM 2', name: 'Gol direito', kind: 'ISO', fov: 54, follow: false },
  { id: 'cam-3', label: 'CAM 3', name: 'Gol esquerdo', kind: 'ISO', fov: 54, follow: false },
  { id: 'cam-4', label: 'CAM 4', name: 'Lateral móvel', kind: 'ISO', fov: 58, follow: true }
]);

export const GC_TEMPLATE_IDS = Object.freeze([
  'lowerThird', 'cartela', 'placar', 'cronometro', 'tabela', 'patrocinador'
]);
export const GC_FIELD_IDS = Object.freeze([
  'name', 'role', 'title', 'subtitle', 'home', 'away', 'score',
  'label', 'seconds', 'rows', 'brand', 'message'
]);

export const MARKER_PRE_ROLL_SECONDS = 3;
export const MARKER_POST_ROLL_SECONDS = 2;

const finite = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const tickOf = (value, fallback = 0) => Math.max(0, Math.floor(finite(value, fallback)));
const textOf = (value, fallback = '') => {
  const s = String(value ?? '').trim();
  return s || fallback;
};
const pad = (value) => String(Math.max(0, Math.floor(value))).padStart(2, '0');
const hash32 = (input) => {
  let hash = 2166136261;
  const source = String(input);
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
};

// Nonce explícito: a mesma sessão sempre gera o mesmo valor. Não há tempo real,
// aleatoriedade nem estado global — a chamada é segura em testes e no navegador.
export function sessionNonce(input = {}) {
  if (typeof input === 'string' && input.trim()) return `rn-${hash32(input)}`;
  if (input && typeof input === 'object' && textOf(input.nonce)) {
    return textOf(input.nonce).slice(0, 64);
  }
  const seed = textOf(input?.seed ?? input?.matchId, 'onair-2026');
  const sessionId = textOf(input?.sessionId ?? input?.id, 'local');
  const salt = textOf(input?.salt);
  return `rn-${hash32(`${seed}|${sessionId}|${salt}`)}`;
}

export function replayTimecode(tick) {
  const frames = tickOf(tick);
  const totalSeconds = Math.floor(frames / TICK_RATE);
  return `${pad(Math.floor(totalSeconds / 60))}:${pad(totalSeconds % 60)}:${pad(frames % TICK_RATE)}`;
}

// Evento canônico -> evento do contrato comum. Eventos inválidos são descartados
// (null) em vez de gerar exceção: a frente externa pode estar ausente ou mudar.
// O objeto de entrada nunca é alterado.
export function normalizeReplayEvent(event, context = {}) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return null;
  const type = textOf(event.type).toUpperCase();
  if (!REPLAY_EVENT_TYPES.includes(type)) return null;

  const nonce = sessionNonce(context);
  const seq = tickOf(context.seq ?? event.seq);
  const tick = tickOf(event.tick);
  const timestampMs = Math.max(0, Math.round(finite(event.timestampMs, tick * TICK_MS)));
  const fallbackId = `event-${hash32(`${nonce}|${type}|${tick}|${seq}`)}`;
  const position = event.position && typeof event.position === 'object'
    ? {
      x: finite(event.position.x),
      y: finite(event.position.y),
      z: finite(event.position.z)
    }
    : null;
  const score = event.score && typeof event.score === 'object'
    ? { blue: tickOf(event.score.blue), orange: tickOf(event.score.orange) }
    : null;
  const cameraId = CAMERA_CONTRACT.some((camera) => camera.id === event.cameraId)
    ? event.cameraId : null;
  const speed = Number(event.speed);
  const inTick = event.inTick == null ? null : tickOf(event.inTick);
  const outTick = event.outTick == null ? null : tickOf(event.outTick);
  const frameCount = event.frameCount == null ? null : tickOf(event.frameCount);

  return {
    contract: REPLAY_CONTRACT,
    nonce,
    matchId: textOf(event.matchId ?? context.matchId, 'match-onair'),
    id: textOf(event.id, fallbackId),
    seq,
    type,
    tick,
    timestampMs,
    period: Math.max(1, tickOf(event.period, 1)),
    source: textOf(event.source, 'engine'),
    teamId: textOf(event.teamId) || null,
    playerId: textOf(event.playerId) || null,
    position,
    score,
    cameraId,
    speed: Number.isFinite(speed) && speed > 0 ? speed : null,
    inTick,
    outTick,
    frameCount,
    name: textOf(event.name) || null,
    notes: textOf(event.notes) || null
  };
}

// Relógio único para replay e estações. Aceita tanto o estado da partida quanto
// o relógio da sessão de operação (clock.elapsed), sem inventar tempo decorrido.
export function matchClock(match = {}, context = {}) {
  const source = match && typeof match === 'object' ? match : {};
  const clockMs = Math.max(0, Math.round(finite(
    source.clockMs ?? source.simTimeMs ?? source.clock?.elapsed ?? source.elapsedMs,
    tickOf(source.tick) * TICK_MS
  )));
  const tick = tickOf(source.tick, Math.floor(clockMs / TICK_MS));
  const score = source.score && typeof source.score === 'object' ? source.score : {};
  return {
    contract: REPLAY_CONTRACT,
    nonce: sessionNonce(context),
    tick,
    elapsedMs: clockMs,
    timecode: replayTimecode(tick),
    period: Math.max(1, tickOf(source.period, 1)),
    state: textOf(source.state, 'kickoff'),
    score: { blue: tickOf(score.blue), orange: tickOf(score.orange) },
    origin: textOf(context.origin, 'replay')
  };
}

// As quatro fontes ISO derivadas das câmeras do estado da partida. Sem
// match.cameras elas existem só como descrição de contrato e ficam marcadas como
// indisponíveis — nunca são apresentadas como integração ativa.
export function cameraSourcesFromMatch(match = {}, context = {}) {
  const nonce = sessionNonce(context);
  const provided = Array.isArray(match?.cameras) ? match.cameras : [];
  return CAMERA_CONTRACT.map((def, index) => {
    const camera = provided.find((item) => item && (item.id === def.id || item.label === def.label)) || null;
    const available = Boolean(camera && camera.available !== false && camera.enabled !== false);
    const name = textOf(camera?.name, def.name);
    return {
      contract: REPLAY_CONTRACT,
      nonce,
      id: `camera:${def.id}`,
      cameraId: def.id,
      label: `${def.label} · ${name}`,
      kind: 'camera',
      deviceUid: def.id,
      deviceType: 'camera-virtual',
      deviceName: name,
      fov: Math.max(1, finite(camera?.fov, def.fov)),
      follow: camera?.follow == null ? def.follow : Boolean(camera.follow),
      available,
      live: false,
      ptz: false,
      reason: available ? '' : REPLAY_ABSENT_MESSAGE,
      slot: index + 1
    };
  });
}

// Eventos -> marcadores de replay com IN/OUT explícitos. GOAL ganha uma janela
// determinística (pre/post roll); MANUAL usa os ticks gravados pelo operador.
export function replayMarkers(events = [], context = {}) {
  const list = Array.isArray(events) ? events : [];
  const preTicks = Math.max(0, Math.round(finite(context.preRollSeconds, MARKER_PRE_ROLL_SECONDS) * TICK_RATE));
  const postTicks = Math.max(0, Math.round(finite(context.postRollSeconds, MARKER_POST_ROLL_SECONDS) * TICK_RATE));
  const seen = new Set();
  const markers = [];

  for (const raw of list) {
    const event = normalizeReplayEvent(raw, context);
    if (!event || seen.has(event.id)) continue;
    seen.add(event.id);

    let inTick;
    let outTick;
    if (event.type === 'MANUAL' && event.inTick != null && event.outTick != null) {
      inTick = Math.min(event.inTick, event.outTick);
      outTick = Math.max(event.inTick, event.outTick);
    } else {
      inTick = Math.max(0, event.tick - preTicks);
      outTick = event.tick + postTicks;
    }
    if (outTick <= inTick) outTick = inTick + 1;

    markers.push({
      contract: REPLAY_CONTRACT,
      nonce: event.nonce,
      id: `mk-${hash32(`${event.nonce}|${event.id}|${inTick}|${outTick}`)}`,
      eventId: event.id,
      type: event.type,
      name: event.name || (event.type === 'GOAL' ? 'Gol' : event.type),
      in: { tick: inTick, ms: Math.round(inTick * TICK_MS), timecode: replayTimecode(inTick) },
      out: { tick: outTick, ms: Math.round(outTick * TICK_MS), timecode: replayTimecode(outTick) },
      frames: outTick - inTick,
      durationMs: Math.round((outTick - inTick) * TICK_MS),
      cameraId: event.cameraId || 'cam-1',
      speed: event.speed ?? 1
    });
  }

  return markers.sort((a, b) => a.in.tick - b.in.tick || a.id.localeCompare(b.id));
}

const stationCommand = (name, nonce, type, extra = {}) => ({
  contract: REPLAY_CONTRACT,
  nonce,
  action: name,
  source: 'replay',
  type,
  ...extra
});

function graphicsFields(payload) {
  const fields = {};
  for (const field of GC_FIELD_IDS) {
    if (payload[field] !== undefined && payload[field] !== null) {
      fields[field] = String(payload[field]).slice(0, 80);
    }
  }
  let template = textOf(payload.template);
  if (!GC_TEMPLATE_IDS.includes(template)) {
    if (fields.score || fields.home || fields.away) template = 'placar';
    else if (fields.brand || fields.message) template = 'patrocinador';
    else if (fields.title || fields.subtitle) template = 'cartela';
    else template = 'lowerThird';
  }
  return { template, fields };
}

// Ação da frente -> comando (ou sequência de comandos) das estações existentes.
// `null` significa "sem equivalente na estação": nunca inventamos um handler novo.
// A estação decide se o comando é permitido no nível atual e se a fonte existe.
export function toStationCommand(action, payload = {}, context = {}) {
  const name = typeof action === 'string' ? action : textOf(action?.action);
  if (!REPLAY_ACTIONS.includes(name)) return null;
  const data = payload && typeof payload === 'object' ? payload : {};
  const nonce = sessionNonce(context);
  const cameraId = textOf(data.cameraId);

  switch (name) {
    case 'CameraSelect':
      return cameraId ? stationCommand(name, nonce, 'preview:set', { sourceId: `camera:${cameraId}` }) : null;
    case 'MarkIn':
      return stationCommand(name, nonce, 'replay:mark', { marker: 'in', tick: tickOf(data.tick) });
    case 'MarkOut':
      // A estação guarda um clipe único; o IN/OUT preciso continua no motor externo.
      return stationCommand(name, nonce, 'replay:mark', { marker: 'out', tick: tickOf(data.tick) });
    case 'ReplayPlay':
      return stationCommand(name, nonce, 'preview:set', {
        sourceId: 'replay:clip',
        then: [stationCommand(name, nonce, 'cut')]
      });
    case 'ReplayStop':
    case 'ReplayLive':
      return stationCommand(name, nonce, 'replay:return');
    case 'Cut':
      return stationCommand(name, nonce, 'cut');
    case 'Mix':
      return stationCommand(name, nonce, 'take', { mixMs: Math.max(0, Math.round(finite(data.ms, 500))) });
    case 'GraphicsShow': {
      const { template, fields } = graphicsFields(data);
      const entries = Object.entries(fields);
      if (!entries.length) return null;
      const steps = entries.map(([field, value]) => stationCommand(name, nonce, 'gc:field', { field, value }));
      steps.push(stationCommand(name, nonce, 'gc:in'));
      return stationCommand(name, nonce, 'gc:template', { template, then: steps });
    }
    case 'GraphicsHide':
      return stationCommand(name, nonce, 'gc:out');
    case 'AudioMute':
      return textOf(data.channelId)
        ? stationCommand(name, nonce, 'audio:mute', { channelId: textOf(data.channelId) }) : null;
    case 'AudioFader':
      return textOf(data.channelId) && data.value !== undefined
        ? stationCommand(name, nonce, 'audio:fader', {
          channelId: textOf(data.channelId), value: finite(data.value)
        }) : null;
    case 'StreamFault':
      return textOf(data.fault)
        ? stationCommand(name, nonce, 'stream:fault', { fault: textOf(data.fault) }) : null;
    case 'StreamRecover':
      return textOf(data.action)
        ? stationCommand(name, nonce, 'stream:recover', { action: textOf(data.action) }) : null;
    // ReplaySpeed, Jog, Shuttle, PlayerA e PlayerB não têm equivalente nas estações:
    // pertencem ao motor da frente externa, que não é duplicado aqui.
    default:
      return null;
  }
}
