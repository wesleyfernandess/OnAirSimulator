// Ponte local e reversível para o motor esportivo da PR #33 (`debdcff`).
//
// Contrato versionado `onair.replay.integration/2`. A versão `/1` de
// `src/data/sports-adapter.js` é somente leitura/auditoria e NÃO é aceita aqui:
// ela descreve fontes indisponíveis e não cria partida. Esta ponte cria UMA
// partida determinística e compartilha relógio, placar, jogadores, bola,
// eventos e buffer entre Match / ReplayEngine / Switcher / GraphicsEngine /
// AudioMixer / StreamingStation.
//
// API pura: nenhum DOM, nenhum Math.random, nenhum Date.now. O renderizador só
// é chamado quando `frame.render(ctx)` recebe um canvas 2D injetado.

import {
  TICK_RATE as ENGINE_TICK_RATE,
  TICK_MS as ENGINE_TICK_MS,
  SNAPSHOT_STRIDE,
  DEFAULT_SEED
} from '../../integracao-replay/src/core/constants.js';
import { hashSeed } from '../../integracao-replay/src/core/rng.js';
import { EventBus } from '../../integracao-replay/src/events/event-bus.js';
import { Match, readBall, readMeta } from '../../integracao-replay/src/world/match.js';
import { SnapshotRingBuffer } from '../../integracao-replay/src/recording/ring-buffer.js';
import { ReplayEngine } from '../../integracao-replay/src/replay/replay-engine.js';
import { Switcher, buildSources } from '../../integracao-replay/src/production/switcher.js';
import { GraphicsEngine } from '../../integracao-replay/src/production/graphics.js';
import { AudioMixer } from '../../integracao-replay/src/production/audio.js';
import { StreamingStation } from '../../integracao-replay/src/production/streaming.js';
import { CAMERAS, getCamera, cameraState } from '../../integracao-replay/src/cameras/cameras.js';
import { renderCamera, formatTimecode } from '../../integracao-replay/src/cameras/renderer.js';

export const SPORTS_ENGINE_CONTRACT = 'onair.replay.integration/2';
export const LEGACY_REPLAY_CONTRACT = 'onair.replay.integration/1';
export const SOURCE_COMMIT = 'debdcff';
export const SOURCE_PR_URL = 'https://github.com/wesleyfernandess/OnAirSimulator/pull/33';
export const DEMO_LABEL = 'Demonstração · partida local do Sports Engine (PR #33, não mesclado)';
export const TICK_RATE = ENGINE_TICK_RATE;
export const TICK_MS = ENGINE_TICK_MS;
export const CAMERA_IDS = Object.freeze(CAMERAS.map((camera) => camera.id));
export const DEFAULT_SCENARIO = 'long-goal';
export const MAX_STEPS_PER_TICK = 8;

export function isSupportedContract(value) {
  return value === SPORTS_ENGINE_CONTRACT;
}

export function assertContract(value) {
  if (!isSupportedContract(value)) {
    throw new RangeError(
      `contrato incompatível: ${String(value)} — esperado ${SPORTS_ENGINE_CONTRACT}`
    );
  }
  return SPORTS_ENGINE_CONTRACT;
}

function assertBridge(bridge) {
  if (!bridge || bridge.contract !== SPORTS_ENGINE_CONTRACT) {
    throw new RangeError('ponte incompatível: use createMatchBridge com o contrato /2');
  }
  return bridge;
}

function playerIdOf(id) {
  return id === 'B' ? 'B' : 'A';
}

function sourceOfPlayer(id) {
  return playerIdOf(id) === 'B' ? 'replay-b' : 'replay-a';
}

export function listCameras() {
  return CAMERAS.map((camera) => ({
    id: camera.id, label: camera.label, name: camera.name, kind: camera.kind,
    description: camera.description, fov: camera.fov, follow: Boolean(camera.follow)
  }));
}

export function createMatchBridge({
  seed = DEFAULT_SEED,
  phaseId = 'demo-local',
  sport = 'futebol',
  scenario = DEFAULT_SCENARIO,
  contract = SPORTS_ENGINE_CONTRACT,
  bufferSeconds = 60,
  matchId = null
} = {}) {
  assertContract(contract);
  const safeSeed = String(seed ?? DEFAULT_SEED);
  const id = matchId || `match-${hashSeed(`${safeSeed}|${scenario}`).toString(16).padStart(8, '0')}`;
  const bus = new EventBus(id);
  const match = new Match({ seed: safeSeed, scenario, matchId: id, bus });
  const buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: bufferSeconds, tickRate: TICK_RATE });
  const replay = new ReplayEngine({ match, buffer, bus });
  const switcher = new Switcher([
    ...buildSources(),
    ...CAMERAS.filter((camera) => !['cam-1', 'cam-2', 'cam-3', 'cam-4'].includes(camera.id))
      .map((camera) => ({ id: camera.id, label: camera.label, kind: 'camera', cameraId: camera.id }))
  ]);
  const graphics = new GraphicsEngine();
  graphics.setMode('auto');
  const audio = new AudioMixer();
  const streaming = new StreamingStation();
  streaming.start();

  const bridge = {
    contract: SPORTS_ENGINE_CONTRACT,
    sourceCommit: SOURCE_COMMIT,
    sourcePrUrl: SOURCE_PR_URL,
    seed: safeSeed,
    phaseId: String(phaseId),
    sport: String(sport),
    scenario,
    bus,
    match,
    buffer,
    replay,
    switcher,
    graphics,
    audio,
    streaming,
    snapshot: null,
    accumulatorMs: 0,
    listeners: new Set(),
    cameras: CAMERA_IDS.slice(),
    // Fixação dos gols acontece DEPOIS de o quadro entrar no buffer: o gol
    // precisa estar no trecho fixado, não apenas os quadros anteriores a ele.
    pendingPins: []
  };

  bus.on('*', (event) => {
    graphics.onEvent(event);
    audio.onEvent(event);
    if (event.type === 'GOAL') bridge.pendingPins.push(event);
    for (const listener of bridge.listeners) listener(event);
  });

  bridge.snapshot = match.snapshot();
  buffer.push(match.tick, bridge.snapshot);
  return bridge;
}

export function subscribe(bridge, callback) {
  assertBridge(bridge);
  if (typeof callback !== 'function') throw new TypeError('callback de evento inválido');
  bridge.listeners.add(callback);
  return () => bridge.listeners.delete(callback);
}

function stepOnce(bridge) {
  const { match, buffer, replay, switcher, graphics, audio, streaming } = bridge;
  match.step();
  bridge.snapshot = match.snapshot();
  buffer.push(match.tick, bridge.snapshot);
  while (bridge.pendingPins.length) {
    const event = bridge.pendingPins.shift();
    const inTick = Math.max(event.tick - 45, buffer.oldestTick ?? event.tick - 45);
    const outTick = Math.max(inTick, Math.min(event.tick + 30, buffer.newestTick ?? event.tick + 30));
    buffer.pinEvent(event.id, inTick, outTick);
  }
  replay.step(TICK_MS);
  switcher.step(TICK_MS);
  graphics.step(TICK_MS);
  graphics.syncFromMatch(match);
  audio.step(TICK_MS, { outputSource: replay.outputSource });
  streaming.step(TICK_MS);
}

// Fila de fixação pendente vive no próprio barramento (uma partida, um estado).
function pendingPinsFor(bus) {
  if (!bus.__localPins) bus.__localPins = [];
  return bus.__localPins;
}

export function tickBridge(bridge, dt = TICK_MS) {
  assertBridge(bridge);
  const elapsed = Number.isFinite(dt) ? Math.max(0, Math.min(dt, TICK_MS * MAX_STEPS_PER_TICK)) : TICK_MS;
  bridge.accumulatorMs += elapsed;
  let steps = 0;
  while (bridge.accumulatorMs + 1e-9 >= TICK_MS && steps < MAX_STEPS_PER_TICK) {
    bridge.accumulatorMs -= TICK_MS;
    steps += 1;
    stepOnce(bridge);
  }
  if (bridge.accumulatorMs < 0) bridge.accumulatorMs = 0;
  return bridgeStatus(bridge);
}

export function markIn(bridge, tickOrOptions, playerId = 'A') {
  assertBridge(bridge);
  const options = typeof tickOrOptions === 'object' && tickOrOptions !== null ? tickOrOptions : {};
  const tick = typeof tickOrOptions === 'number'
    ? tickOrOptions
    : (options.tick ?? bridge.match.tick);
  const id = playerIdOf(options.playerId ?? playerId);
  return { ...bridge.replay.markIn(id, tick) };
}

export function markOut(bridge, tickOrOptions, playerId = 'A') {
  assertBridge(bridge);
  const options = typeof tickOrOptions === 'object' && tickOrOptions !== null ? tickOrOptions : {};
  const tick = typeof tickOrOptions === 'number'
    ? tickOrOptions
    : (options.tick ?? bridge.match.tick);
  const id = playerIdOf(options.playerId ?? playerId);
  return { ...bridge.replay.markOut(id, tick) };
}

export function createPlaylistEvent(bridge, { playerId = 'A', name = 'Lance marcado', notes = '' } = {}) {
  assertBridge(bridge);
  const event = bridge.replay.createEvent(playerIdOf(playerId), name, notes);
  return event ? { ...event } : null;
}

function goalWindow(event, bridge, name) {
  const inTick = Math.max(event.tick - 45, bridge.buffer.oldestTick ?? event.tick - 45);
  const outTick = Math.max(inTick, Math.min(event.tick + 30, bridge.buffer.newestTick ?? event.tick + 30));
  return {
    ...event,
    type: 'GOAL',
    name: name || 'Gol',
    inTick,
    outTick
  };
}

export function prepareReplay(bridge, {
  playerId = 'A',
  eventId = null,
  goal = false,
  cameraId = null,
  speed = null,
  name = null
} = {}) {
  assertBridge(bridge);
  const id = playerIdOf(playerId);
  const player = bridge.replay.get(id);
  let event = null;
  if (eventId) {
    const found = bridge.bus.events.find((item) => item.id === eventId) || null;
    event = found && found.type === 'GOAL' ? goalWindow(found, bridge, name) : found;
  } else if (goal) {
    const latest = bridge.bus.byType('GOAL').slice(-1)[0] || null;
    event = latest ? goalWindow(latest, bridge, name) : null;
  } else if (player.inTick != null && player.outTick != null && player.outTick > player.inTick) {
    event = {
      id: `manual-${id}-${bridge.match.tick}`,
      type: 'MANUAL',
      name: name || player.name || 'Lance marcado',
      tick: player.inTick,
      inTick: player.inTick,
      outTick: player.outTick,
      cameraId: cameraId || player.cameraId,
      speed: speed ?? player.speed
    };
  }
  if (!event) return null;
  const prepared = bridge.replay.prepare(id, event);
  if (cameraId) bridge.replay.setCamera(id, cameraId);
  if (speed != null) bridge.replay.setSpeed(id, speed);
  return {
    playerId: id,
    eventId: event.id,
    type: event.type,
    name: prepared.name,
    inTick: prepared.inTick,
    outTick: prepared.outTick,
    cameraId: prepared.cameraId,
    speed: prepared.speed,
    frames: bridge.buffer.pinned.get(event.id)?.ticks.length ?? 0
  };
}

export function playReplay(bridge, {
  playerId = 'A', speed = null, cameraId = null, onAir = false, loop = false
} = {}) {
  assertBridge(bridge);
  const id = playerIdOf(playerId);
  if (speed != null) bridge.replay.setSpeed(id, speed);
  if (cameraId) bridge.replay.setCamera(id, cameraId);
  bridge.replay.get(id).loop = Boolean(loop);
  bridge.replay.play(id);
  if (onAir) putReplayOnAir(bridge, id);
  return {
    playerId: id,
    speed: bridge.replay.get(id).speed,
    cameraId: bridge.replay.get(id).cameraId,
    playing: bridge.replay.get(id).playing,
    outputSource: bridge.replay.outputSource
  };
}

export function putReplayOnAir(bridge, playerId = 'A') {
  assertBridge(bridge);
  const id = playerIdOf(playerId);
  bridge.replay.onAir(id, bridge.replay.get(id).cameraId);
  bridge.switcher.select(sourceOfPlayer(id));
  bridge.switcher.cut();
  return bridgeStatus(bridge);
}

export function returnLive(bridge) {
  assertBridge(bridge);
  for (const id of ['A', 'B']) bridge.replay.goLive(id);
  bridge.replay.onAir('live');
  bridge.switcher.select('cam-1');
  bridge.switcher.cut();
  return bridgeStatus(bridge);
}

export function setLowerThird(bridge, title, subtitle = '') {
  assertBridge(bridge);
  bridge.graphics.setLowerThird(String(title ?? ''), String(subtitle ?? ''));
  return { ...bridge.graphics.lowerThird };
}

export function toggleLowerThird(bridge) {
  assertBridge(bridge);
  if (bridge.graphics.lowerThird.visible) bridge.graphics.hideLowerThird();
  else bridge.graphics.setLowerThird('Demonstração local', 'Sports Engine · PR #33');
  return { ...bridge.graphics.lowerThird };
}

export function injectFault(bridge, type = 'internet') {
  assertBridge(bridge);
  return bridge.streaming.injectFault(type);
}

export function recoverFault(bridge) {
  assertBridge(bridge);
  return bridge.streaming.recover();
}

export function cameraFrame(bridge, id = 'cam-1', { width = 640, height = 360 } = {}) {
  assertBridge(bridge);
  const camera = getCamera(id);
  const isReplay = bridge.replay.outputSource !== 'live';
  const snapshot = isReplay
    ? bridge.replay.snapshotFor(bridge.replay.outputSource)
    : (bridge.buffer.get(bridge.match.tick) || bridge.snapshot || bridge.match.snapshot());
  const state = cameraState(camera, snapshot, width, height);
  const meta = readMeta(snapshot);
  const ball = readBall(snapshot);
  const activeCamera = isReplay
    ? bridge.replay.outputCamera
    : (String(bridge.switcher.program).startsWith('cam-') ? bridge.switcher.program : 'cam-1');
  const options = {
    selected: camera.id === activeCamera,
    recording: bridge.streaming.state === 'live',
    score: { blue: meta.scoreBlue, orange: meta.scoreOrange },
    mode: isReplay
      ? `REPLAY ${bridge.replay.outputSource} · ${Math.round(bridge.replay.get(bridge.replay.outputSource).speed * 100)}%`
      : 'LIVE'
  };
  return {
    contract: SPORTS_ENGINE_CONTRACT,
    cameraId: camera.id,
    label: camera.label,
    name: camera.name,
    kind: camera.kind,
    width,
    height,
    snapshot,
    state,
    ball,
    meta,
    timecode: formatTimecode(meta.clockMs),
    replay: isReplay,
    preview: bridge.switcher.preview,
    program: bridge.switcher.program,
    activeCamera,
    render(ctx) { renderCamera(ctx, camera, snapshot, options); }
  };
}

export function bridgeStatus(bridge) {
  assertBridge(bridge);
  const { match, switcher, replay, buffer, graphics, audio, streaming, bus } = bridge;
  return {
    contract: bridge.contract,
    sourceCommit: bridge.sourceCommit,
    sourcePrUrl: bridge.sourcePrUrl,
    seed: bridge.seed,
    phaseId: bridge.phaseId,
    sport: bridge.sport,
    scenario: bridge.scenario,
    tick: match.tick,
    clockMs: Number(match.clockMs.toFixed(3)),
    timecode: formatTimecode(match.clockMs),
    state: match.state,
    period: match.period,
    score: { ...match.score },
    stats: { ...match.stats },
    cameras: CAMERA_IDS.slice(),
    cameraCount: CAMERA_IDS.length,
    preview: switcher.preview,
    program: switcher.program,
    replay: replay.status(),
    buffer: buffer.stats(),
    graphics: graphics.status(),
    audio: audio.status(),
    streaming: streaming.status(),
    events: bus.events.length,
    subscribers: bridge.listeners.size,
    timebase: {
      tickRate: TICK_RATE,
      tickMs: Number(TICK_MS.toFixed(3)),
      accumulatorMs: Number(Math.max(0, bridge.accumulatorMs).toFixed(3))
    }
  };
}
