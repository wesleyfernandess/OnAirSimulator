// Adaptador visual 3D sobre a ponte determinística do Sports Engine (/2).
//
// Este módulo é PURO: lê snapshots/buffer/switcher/replay da ponte e devolve
// primitivas de cena. Nunca escreve no motor, nunca decide gol/placar e nunca
// usa Math.random/Date.now. Toda reconstrução histórica vem dos quadros já
// gravados pelo bridge (o mesmo estado compartilhado por câmeras e replay).
//
// Contrato: onair.sports.3d.adapter/1

import {
  SPORTS_ENGINE_CONTRACT,
  CAMERA_IDS,
  TICK_MS,
  TICK_RATE
} from './sports-engine-bridge.js';
import {
  FIELD,
  TEAMS,
  ROLES,
  STATE_CODES,
  PLAYERS_PER_TEAM
} from '../../integracao-replay/src/core/constants.js';
import { readBall, readMeta, readPlayer } from '../../integracao-replay/src/world/match.js';
import {
  CAMERAS,
  getCamera,
  cameraState,
  project as projectEnginePoint
} from '../../integracao-replay/src/cameras/cameras.js';
import { formatTimecode } from '../../integracao-replay/src/cameras/renderer.js';

export const SPORTS_3D_ADAPTER_CONTRACT = 'onair.sports.3d.adapter/1';
export const SCORE_AUTHORITY = 'bridge.match';
export const DEFAULT_VIEW = Object.freeze({ width: 640, height: 360 });
export const PLAYER_HEIGHT_M = 1.8;
export const BALL_RADIUS_M = 0.11;
export const EVENT_WINDOW_TICKS = 45;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function assertBridge(bridge) {
  if (!bridge || bridge.contract !== SPORTS_ENGINE_CONTRACT || !bridge.match || !bridge.buffer) {
    throw new RangeError('adaptador 3D exige a ponte onair.replay.integration/2');
  }
  return bridge;
}

function snapshotTick(snapshot) {
  return readMeta(snapshot).tick | 0;
}

/**
 * Localiza o quadro a exibir. Nunca altera match/buffer/replay.
 * `exact: false` sinaliza que o tick pedido não estava disponível e que o
 * chamador deve usar o quadro atual como fallback (mesmo comportamento do
 * renderizador 2D quando o replay pede um quadro fora do buffer).
 */
export function resolveSnapshot(bridge, tick = null, options = {}) {
  assertBridge(bridge);
  if (tick == null || options.snapshot) {
    const snapshot = options.snapshot || bridge.snapshot || bridge.match.snapshot();
    return {
      snapshot,
      tick: snapshotTick(snapshot),
      requestedTick: tick == null ? null : Math.round(tick),
      source: options.source || 'live',
      exact: true
    };
  }
  const requested = Math.round(tick);
  if (options.eventId && bridge.buffer.isPinned(options.eventId)) {
    const pinned = bridge.buffer.getPinned(options.eventId, requested);
    if (pinned) return { snapshot: pinned, tick: requested, requestedTick: requested, source: 'pinned', exact: true };
  }
  const playerId = options.playerId || (bridge.replay.outputSource !== 'live'
    ? bridge.replay.outputSource
    : bridge.replay.selected);
  if (playerId && !options.eventId) {
    const player = bridge.replay.get(playerId);
    if (player && player.mode === 'event' && player.eventId && bridge.buffer.isPinned(player.eventId)) {
      const pinned = bridge.buffer.getPinned(player.eventId, requested);
      if (pinned) return { snapshot: pinned, tick: requested, requestedTick: requested, source: 'pinned', exact: true };
    }
  }
  // Eventos manuais fixados na playlist não trocam o mode do player; procura
  // pelo trecho fixado mais recente que cubra o tick pedido.
  if (!options.eventId) {
    const pinnedIds = Array.from(bridge.buffer.pinned.keys());
    for (let i = pinnedIds.length - 1; i >= 0; i -= 1) {
      const record = bridge.buffer.pinned.get(pinnedIds[i]);
      if (requested < record.fromTick || requested > record.toTick) continue;
      const pinned = bridge.buffer.getPinned(pinnedIds[i], requested);
      if (pinned) return { snapshot: pinned, tick: requested, requestedTick: requested, source: 'pinned', exact: true };
    }
  }
  const fromBuffer = bridge.buffer.get(requested);
  if (fromBuffer) {
    return { snapshot: fromBuffer, tick: requested, requestedTick: requested, source: 'buffer', exact: true };
  }
  const fallback = bridge.snapshot || bridge.match.snapshot();
  return {
    snapshot: fallback,
    tick: snapshotTick(fallback),
    requestedTick: requested,
    source: 'fallback',
    exact: false
  };
}

function poseOf(player, data, ball, state) {
  if (state === 'goal' && (player.role === 'FWD' || player.role === 'MID')) return 'celebrate';
  const touching = ball.lastTouchIndex === player.index + 1;
  if (touching && ball.vz > 0.2 && ball.z > 0.2) return 'kick';
  if (Math.hypot(data.vx, data.vy) > 1.2) return 'run';
  return 'idle';
}

// Árbitro é decorativo: caminho determinístico derivado apenas do tick, sem
// autoridade sobre eventos, falta ou posição de qualquer jogador da partida.
function refereeFor(tick) {
  const t = tick / 90;
  return {
    id: 'referee',
    x: Math.sin(t * 0.7) * 20,
    y: Math.cos(t * 0.53) * 12,
    z: 0,
    heading: Math.sin(t * 0.21) * 0.9,
    pose: 'run',
    role: 'REF',
    team: 'official'
  };
}

function eventsFor(bridge, tick) {
  const events = bridge.bus.events || [];
  const result = [];
  for (let i = 0; i < events.length; i += 1) {
    const event = events[i];
    if (event.tick > tick || event.tick < tick - EVENT_WINDOW_TICKS) continue;
    result.push({
      id: event.id,
      type: event.type,
      tick: event.tick,
      name: event.name || event.type,
      teamId: event.teamId || null,
      playerId: event.playerId || null,
      score: event.score ? Object.freeze({ ...event.score }) : null
    });
    if (result.length >= 12) break;
  }
  return result;
}

/**
 * Converte um snapshot (ou um tick histórico) em primitivas de cena.
 * O placar devolvido é uma CÓPIA congelada do snapshot: renderizadores podem
 * exibi-lo, mas não podem alterar a autoridade (`bridge.match.score`).
 */
export function snapshotToScene(bridge, tick = null, options = {}) {
  assertBridge(bridge);
  const resolved = resolveSnapshot(bridge, tick, options);
  const snapshot = resolved.snapshot;
  const meta = readMeta(snapshot);
  const ball = readBall(snapshot);
  const state = STATE_CODES[meta.stateCode] || 'playing';
  const matchPlayers = bridge.match.players || [];
  const players = [];

  for (let index = 0; index < Math.min(PLAYERS_PER_TEAM * 2, matchPlayers.length); index += 1) {
    const data = readPlayer(snapshot, index);
    const info = matchPlayers[index] || {};
    const pose = poseOf({ index, role: info.role }, data, ball, state);
    players.push({
      id: info.id || `player-${index + 1}`,
      index,
      team: info.team || (index < PLAYERS_PER_TEAM ? TEAMS[0].id : TEAMS[1].id),
      dir: info.dir ?? (index < PLAYERS_PER_TEAM ? 1 : -1),
      role: info.role || ROLES[index % ROLES.length],
      number: info.number ?? (index % PLAYERS_PER_TEAM) + 1,
      x: data.x, y: data.y, z: data.z,
      vx: data.vx, vy: data.vy,
      heading: data.heading,
      heightM: PLAYER_HEIGHT_M,
      pose,
      stridePhase: ((meta.tick * 0.55 + index * 0.73) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)
    });
  }

  const score = Object.freeze({ blue: meta.scoreBlue, orange: meta.scoreOrange });
  const scoreboard = Object.freeze({
    blue: score.blue,
    orange: score.orange,
    label: `AZUL ${score.blue} × ${score.orange} LARANJA`,
    clockMs: meta.clockMs,
    timecode: formatTimecode(meta.clockMs),
    period: meta.period,
    state,
    authority: SCORE_AUTHORITY
  });
  const ballView = Object.freeze({ ...ball, radiusM: BALL_RADIUS_M });

  return {
    contract: SPORTS_3D_ADAPTER_CONTRACT,
    tick: meta.tick,
    requestedTick: resolved.requestedTick,
    clockMs: meta.clockMs,
    timecode: scoreboard.timecode,
    state,
    period: meta.period,
    restartTimer: meta.restartTimer,
    source: resolved.source,
    exact: resolved.exact,
    score,
    scoreboard,
    field: FIELD,
    players,
    ball: ballView,
    referee: refereeFor(meta.tick),
    events: eventsFor(bridge, meta.tick),
    cameraIds: CAMERA_IDS.slice(),
    rendererAuthority: SCORE_AUTHORITY
  };
}

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
function norm3(v) {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

// do motor (x=comprimento, y=largura, z=altura) para WebGL (y=altura, -z=largura)
export function toRenderSpace({ x = 0, y = 0, z = 0 }) {
  return [x, z, -y];
}

export function lookAtMatrix(eye, center, up) {
  const f = norm3(sub3(center, eye));
  const s = norm3(cross3(f, up));
  const u = cross3(s, f);
  return [
    s[0], u[0], -f[0], 0,
    s[1], u[1], -f[1], 0,
    s[2], u[2], -f[2], 0,
    -dot3(s, eye), -dot3(u, eye), dot3(f, eye), 1
  ];
}

export function perspectiveMatrix(fovRad, aspect, near = 0.1, far = 600) {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return [
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0
  ];
}

/** Pose independente por câmera, derivada de `cameraState` do motor. */
export function cameraPose(bridge, cameraId = 'cam-1', options = {}) {
  assertBridge(bridge);
  const camera = getCamera(cameraId);
  const resolved = resolveSnapshot(bridge, options.tick ?? null, options);
  const width = options.width ?? DEFAULT_VIEW.width;
  const height = options.height ?? DEFAULT_VIEW.height;
  const engine = cameraState(camera, resolved.snapshot, width, height);
  const pos = toRenderSpace(engine.pos);
  const forward = toRenderSpace(engine.forward);
  const rawUp = toRenderSpace(engine.up);
  // Câmeras não-aéreas mantêm horizonte nivelado (+Y para cima no WebGL),
  // evitando inversão vertical em ângulos voltados para +X/+Z (cam-3, cam-7).
  const up = Math.abs(forward[1]) < 0.98
    ? [0, 1, 0]
    : rawUp;
  const right = norm3(cross3(forward, up));
  const center = [pos[0] + forward[0], pos[1] + forward[1], pos[2] + forward[2]];
  const fovRad = 2 * Math.atan(height / (2 * engine.focal));
  return {
    contract: SPORTS_3D_ADAPTER_CONTRACT,
    cameraId: camera.id,
    label: camera.label,
    name: camera.name,
    kind: camera.kind,
    description: camera.description,
    follow: Boolean(camera.follow),
    fovDeg: (fovRad * 180) / Math.PI,
    tick: snapshotTick(resolved.snapshot),
    source: resolved.source,
    width,
    height,
    pos,
    target: toRenderSpace(engine.target),
    forward,
    up,
    right,
    focal: engine.focal,
    viewMatrix: lookAtMatrix(pos, center, up),
    projectionMatrix: perspectiveMatrix(fovRad, width / height),
    engine: { ...engine }
  };
}

export function projectPoint(pose, point) {
  return projectEnginePoint(pose.engine, point);
}

/**
 * Reconstrói o estado visual de um tick passado SEM interromper a partida:
 * lê o quadro fixado do evento/replay ou o buffer e deriva também a pose da
 * câmera daquele tick (câmeras que seguem a bola dependem do snapshot).
 */
export function replayPose(bridge, tick, cameraId = 'cam-1', options = {}) {
  assertBridge(bridge);
  if (!Number.isFinite(tick)) throw new TypeError('tick de replay inválido');
  const requested = Math.round(tick);
  const explicitPlayer = options.playerId || (bridge.replay.outputSource !== 'live' ? bridge.replay.outputSource : null);
  const resolved = resolveSnapshot(bridge, requested, {
    playerId: explicitPlayer,
    eventId: options.eventId || null
  });
  const scene = snapshotToScene(bridge, resolved.tick, {
    snapshot: resolved.snapshot,
    source: resolved.source
  });
  const view = {
    ...scene,
    source: 'replay',
    requestedTick: requested,
    replayAvailable: resolved.exact,
    camera: cameraPose(bridge, cameraId, {
      tick: resolved.tick,
      snapshot: resolved.snapshot,
      width: options.width ?? DEFAULT_VIEW.width,
      height: options.height ?? DEFAULT_VIEW.height
    })
  };
  return view;
}

export function cameraSelection(bridge) {
  assertBridge(bridge);
  const outputSource = bridge.replay.outputSource;
  const player = outputSource !== 'live' ? bridge.replay.get(outputSource) : null;
  const replayCamera = player?.cameraId || bridge.replay.outputCamera;
  const onAirCamera = outputSource !== 'live'
    ? replayCamera
    : (String(bridge.switcher.program).startsWith('cam-') ? bridge.switcher.program : 'cam-1');
  return {
    live: outputSource === 'live',
    outputSource,
    preview: bridge.switcher.preview,
    program: bridge.switcher.program,
    onAirCamera,
    replayCamera,
    previewOnAir: bridge.switcher.preview === bridge.switcher.program,
    cameras: CAMERA_IDS.slice()
  };
}

/**
 * Aplica primitivas a um scene-state externo (contrato mínimo documentado em
 * docs/entrega/estadio-3d.md). Se o objeto não implementar `update`, recebe
 * um patch simples. Nunca toca no bridge.
 */
export function applyVisualState(state, scene) {
  if (!scene || scene.contract !== SPORTS_3D_ADAPTER_CONTRACT) {
    throw new TypeError('cena inválida para applyVisualState');
  }
  const patch = {
    tick: scene.tick,
    source: scene.source,
    state: scene.state,
    score: { ...scene.score },
    scoreboard: { ...scene.scoreboard },
    timecode: scene.timecode,
    players: scene.players.map((player) => ({ ...player })),
    ball: { ...scene.ball },
    referee: { ...scene.referee },
    events: scene.events.map((event) => ({ ...event })),
    cameraId: scene.camera?.cameraId || null
  };
  if (state && typeof state.applyVisualState === 'function') return state.applyVisualState(patch);
  if (state && typeof state.update === 'function') {
    state.update(patch);
    return state;
  }
  const target = state && typeof state === 'object' ? state : {};
  Object.assign(target, patch);
  return target;
}

export function sceneSignature(scene) {
  const ball = scene.ball;
  return [
    scene.tick,
    scene.score.blue,
    scene.score.orange,
    ball.x.toFixed(4),
    ball.y.toFixed(4),
    ball.z.toFixed(4)
  ].join('|');
}

export const TIMEBASE = Object.freeze({ tickRate: TICK_RATE, tickMs: TICK_MS });
export const CAMERA_METADATA = Object.freeze(CAMERAS.map((camera) => ({
  id: camera.id, label: camera.label, name: camera.name, kind: camera.kind,
  fov: camera.fov, follow: Boolean(camera.follow)
})));

export const ADAPTER_EXPORTS = Object.freeze([
  'snapshotToScene', 'cameraPose', 'replayPose', 'applyVisualState',
  'resolveSnapshot', 'cameraSelection', 'projectPoint', 'sceneSignature',
  'toRenderSpace', 'lookAtMatrix', 'perspectiveMatrix'
]);
