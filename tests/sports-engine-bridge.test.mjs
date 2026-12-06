// Testes da ponte local do motor esportivo (PR #33 @ debdcff).
// node --test tests/sports-engine-bridge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  SPORTS_ENGINE_CONTRACT, LEGACY_REPLAY_CONTRACT, SOURCE_COMMIT, SOURCE_PR_URL,
  TICK_RATE, TICK_MS, CAMERA_IDS, DEMO_LABEL, MAX_STEPS_PER_TICK,
  isSupportedContract, assertContract, listCameras, createMatchBridge,
  subscribe, tickBridge, bridgeStatus, cameraFrame, markIn, markOut,
  prepareReplay, playReplay, putReplayOnAir, returnLive, createPlaylistEvent,
  setLowerThird, toggleLowerThird, injectFault, recoverFault
} from '../src/data/sports-engine-bridge.js';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const bridgeOf = (seed = 'teste', options = {}) => createMatchBridge({ seed, ...options });
const advance = (bridge, ticks) => {
  for (let i = 0; i < ticks; i += 1) tickBridge(bridge, TICK_MS);
  return bridge;
};

test('contrato versionado /2 é o único aceito', () => {
  assert.equal(SPORTS_ENGINE_CONTRACT, 'onair.replay.integration/2');
  assert.equal(isSupportedContract(SPORTS_ENGINE_CONTRACT), true);
  assert.equal(isSupportedContract(LEGACY_REPLAY_CONTRACT), false);
  assert.equal(assertContract(SPORTS_ENGINE_CONTRACT), SPORTS_ENGINE_CONTRACT);
  assert.throws(() => assertContract(LEGACY_REPLAY_CONTRACT), RangeError);
});

test('createMatchBridge rejeita o contrato /1 da auditoria anterior', () => {
  assert.throws(
    () => createMatchBridge({ seed: 'teste', contract: LEGACY_REPLAY_CONTRACT }),
    (error) => error instanceof RangeError && /onair\.replay\.integration\/1/.test(error.message)
  );
  assert.throws(() => createMatchBridge({ contract: 'onair.replay.integration/3' }), RangeError);
  assert.throws(() => createMatchBridge({ contract: '' }), RangeError);
});

test('ponte rejeita objeto de contrato diferente nas operações', () => {
  const bridge = bridgeOf();
  assert.throws(() => tickBridge({ contract: LEGACY_REPLAY_CONTRACT }), RangeError);
  assert.throws(() => bridgeStatus(null), RangeError);
  assert.throws(() => cameraFrame({ contract: 'x' }), RangeError);
  assert.throws(() => subscribe(bridge, 'não é função'), TypeError);
});

test('origem e autoria ficam registradas na ponte', () => {
  const bridge = bridgeOf();
  assert.equal(bridge.sourceCommit, 'debdcff');
  assert.match(bridge.sourcePrUrl, /pull\/33$/);
  assert.equal(SOURCE_COMMIT, 'debdcff');
  assert.match(SOURCE_PR_URL, /OnAirSimulator\/pull\/33$/);
  assert.match(DEMO_LABEL, /PR #33, não mesclado/);
});

test('oito câmeras cam-1..cam-8 com metadados completos', () => {
  assert.equal(CAMERA_IDS.length, 8);
  assert.deepEqual([...CAMERA_IDS],
    ['cam-1', 'cam-2', 'cam-3', 'cam-4', 'cam-5', 'cam-6', 'cam-7', 'cam-8']);
  const cameras = listCameras();
  assert.equal(cameras.length, 8);
  assert.ok(cameras.every((camera) => camera.label && camera.fov > 0 && camera.kind === 'ISO'));
  const bridge = bridgeOf();
  assert.equal(bridgeStatus(bridge).cameraCount, 8);
  assert.equal(bridge.switcher.has('cam-8'), true);
});

test('relógio usa 30 Hz e um passo por TICK_MS', () => {
  const bridge = bridgeOf();
  assert.equal(TICK_RATE, 30);
  assert.equal(Math.round(TICK_MS), 33);
  assert.equal(bridgeStatus(bridge).timebase.tickRate, 30);
  tickBridge(bridge, TICK_MS);
  assert.equal(bridge.match.tick, 1);
  assert.equal(Math.round(bridge.match.clockMs), 33);
  tickBridge(bridge, TICK_MS / 2);
  assert.equal(bridge.match.tick, 1);
  tickBridge(bridge, TICK_MS / 2);
  assert.equal(bridge.match.tick, 2);
});

test('dt gigante é limitado a oito passos', () => {
  const bridge = bridgeOf();
  tickBridge(bridge, 100000);
  assert.equal(bridge.match.tick, MAX_STEPS_PER_TICK);
  assert.equal(bridgeStatus(bridge).timebase.accumulatorMs >= 0, true);
});

test('tick determinístico: mesma semente produz snapshots idênticos', () => {
  const a = advance(bridgeOf('determinismo'), 95);
  const b = advance(bridgeOf('determinismo'), 95);
  assert.equal(a.match.tick, b.match.tick);
  assert.deepEqual(Array.from(a.match.snapshot()), Array.from(b.match.snapshot()));
  assert.deepEqual(bridgeStatus(a).score, bridgeStatus(b).score);
  assert.deepEqual(a.bus.events.map((e) => [e.type, e.tick, e.id]),
    b.bus.events.map((e) => [e.type, e.tick, e.id]));
});

test('sementes diferentes divergem, sem Math.random', () => {
  const a = advance(bridgeOf('semente-a'), 120);
  const b = advance(bridgeOf('semente-b'), 120);
  assert.notDeepEqual(Array.from(a.match.snapshot()), Array.from(b.match.snapshot()));
  const source = readFileSync(join(ROOT, 'src/data/sports-engine-bridge.js'), 'utf8');
  assert.equal(/\bMath\.random\s*\(|\bDate\.now\s*\(/.test(source), false);
});

test('gol é emitido uma vez e atualiza placar/GC/áudio pelo mesmo evento', () => {
  const bridge = bridgeOf('gol-unico');
  const goals = [];
  subscribe(bridge, (event) => { if (event.type === 'GOAL') goals.push(event); });
  advance(bridge, 100);
  assert.equal(goals.length, 1);
  assert.equal(goals[0].tick, bridge.bus.byType('GOAL')[0].tick);
  assert.deepEqual(goals[0].score, { blue: 1, orange: 0 });
  assert.deepEqual(bridge.graphics.score, { blue: 1, orange: 0 });
  assert.ok(bridge.audio.crowdSpike >= 0);
  assert.equal(bridge.match.state, 'goal');
});

test('subscribe recebe eventos e devolve unsubscribe que funciona', () => {
  const bridge = bridgeOf('subscribe');
  const received = [];
  const off = subscribe(bridge, (event) => received.push(event.type));
  advance(bridge, 20);
  assert.ok(received.length > 0);
  assert.equal(bridgeStatus(bridge).subscribers, 1);
  const eventsAtUnsubscribe = bridge.bus.events.length;
  off();
  advance(bridge, 5);
  assert.equal(bridgeStatus(bridge).subscribers, 0);
  assert.equal(received.length, eventsAtUnsubscribe);
});

test('eventos e buffer são compartilhados por todos os módulos', () => {
  const bridge = advance(bridgeOf('compartilhado'), 100);
  assert.equal(bridge.bus.events, bridge.match.bus.events);
  assert.equal(bridge.replay.bus, bridge.bus);
  assert.equal(bridge.replay.buffer, bridge.buffer);
  assert.equal(bridge.buffer.newestTick, bridge.match.tick);
  assert.equal(bridge.buffer.isPinned(bridge.bus.byType('GOAL')[0].id), true);
  const pinned = bridge.buffer.pinned.get(bridge.bus.byType('GOAL')[0].id);
  assert.ok(pinned.ticks.includes(bridge.bus.byType('GOAL')[0].tick));
});

test('mark IN/OUT grava ticks no player selecionado', () => {
  const bridge = advance(bridgeOf('marcadores'), 90);
  markIn(bridge, 40);
  markOut(bridge, 95);
  const player = bridge.replay.get('A');
  assert.equal(player.inTick, 40);
  assert.equal(player.outTick, 95);
  assert.equal(bridge.replay.actions.markedIn, true);
  assert.equal(bridge.replay.actions.markedOut, true);
  markIn(bridge, { playerId: 'B', tick: 50 });
  assert.equal(bridge.replay.get('B').inTick, 50);
  assert.equal(bridge.replay.get('A').inTick, 40);
});

test('prepareReplay usa janela determinística do gol e outro ângulo', () => {
  const bridge = advance(bridgeOf('preparar'), 100);
  const prepared = prepareReplay(bridge, { goal: true, cameraId: 'cam-3', speed: 0.5 });
  assert.equal(prepared.type, 'GOAL');
  assert.equal(prepared.cameraId, 'cam-3');
  assert.equal(prepared.speed, 0.5);
  assert.ok(prepared.outTick > prepared.inTick);
  assert.ok(prepared.frames > 0);
  assert.equal(bridge.replay.actions.preparedPlayers, 1);
});

test('prepareReplay recusa velocidade fora da lista e retorna null sem evento', () => {
  const bridge = bridgeOf('velocidade-invalida');
  assert.equal(prepareReplay(bridge, { goal: true }), null);
  assert.throws(() => bridge.replay.setSpeed('A', 0.7), /velocidade inválida/);
});

test('playReplay aplica velocidade real ao avanço do playhead', () => {
  const slow = advance(bridgeOf('lenta'), 100);
  prepareReplay(slow, { goal: true });
  playReplay(slow, { playerId: 'A', speed: 0.5 });
  const before = slow.replay.get('A').playhead;
  advance(slow, 20);
  const deltaSlow = slow.replay.get('A').playhead - before;

  const normal = advance(bridgeOf('normal'), 100);
  prepareReplay(normal, { goal: true });
  playReplay(normal, { playerId: 'A', speed: 1 });
  const beforeNormal = normal.replay.get('A').playhead;
  advance(normal, 20);
  const deltaNormal = normal.replay.get('A').playhead - beforeNormal;

  assert.ok(deltaSlow > 0);
  assert.ok(Math.abs(deltaNormal / deltaSlow - 2) < 0.01, `${deltaNormal} / ${deltaSlow}`);
  assert.equal(slow.replay.actions.slowMotion, true);
});

test('replay no ar muda program/switcher sem parar a partida', () => {
  const bridge = advance(bridgeOf('no-ar'), 100);
  prepareReplay(bridge, { goal: true, cameraId: 'cam-2' });
  playReplay(bridge, { playerId: 'A', speed: 1 });
  const tickBefore = bridge.match.tick;
  putReplayOnAir(bridge, 'A');
  const status = bridgeStatus(bridge);
  assert.equal(status.replay.outputSource, 'A');
  assert.equal(status.program, 'replay-a');
  assert.equal(status.preview, 'replay-a');
  assert.equal(status.replay.outputCamera, 'cam-2');
  advance(bridge, 10);
  assert.ok(bridge.match.tick > tickBefore);
  assert.equal(bridge.replay.outputSource, 'A');
});

test('retorno ao vivo restaura fonte, players e placar segue evoluindo', () => {
  const bridge = advance(bridgeOf('retorno'), 100);
  prepareReplay(bridge, { goal: true });
  playReplay(bridge, { onAir: true });
  returnLive(bridge);
  const status = bridgeStatus(bridge);
  assert.equal(status.replay.outputSource, 'live');
  assert.equal(status.program, 'cam-1');
  assert.equal(status.replay.players.A.mode, 'live');
  assert.equal(status.replay.actions.returnedLive, true);
  const tick = bridge.match.tick;
  advance(bridge, 5);
  assert.equal(bridge.match.tick, tick + 5);
});

test('cameraFrame produz projeções diferentes para as oito câmeras no mesmo tick', () => {
  const bridge = advance(bridgeOf('cameras'), 70);
  const frames = CAMERA_IDS.map((id) => cameraFrame(bridge, id, { width: 320, height: 180 }));
  assert.equal(frames.length, 8);
  assert.deepEqual(frames.map((frame) => frame.cameraId), [...CAMERA_IDS]);
  const forwards = new Set(frames.map((frame) => JSON.stringify(frame.state.forward)));
  assert.equal(forwards.size, 8);
  assert.ok(frames.every((frame) => frame.state.focal > 0 && frame.width === 320 && frame.height === 180));
  assert.equal(frames[0].render instanceof Function, true);
});

test('cameraFrame expõe snapshot compartilhado, timecode e modo', () => {
  const bridge = advance(bridgeOf('frame'), 100);
  const live = cameraFrame(bridge, 'cam-1');
  assert.equal(live.replay, false);
  assert.equal(live.meta.scoreBlue, bridge.match.score.blue);
  assert.match(live.timecode, /^\d{2}:\d{2}:\d{2}:\d{2}$/);
  assert.equal(live.program, bridge.switcher.program);
  prepareReplay(bridge, { goal: true, cameraId: 'cam-4', speed: 0.5 });
  playReplay(bridge, { onAir: true });
  const replayFrame = cameraFrame(bridge, 'cam-4', { width: 320, height: 180 });
  assert.equal(replayFrame.replay, true);
  assert.equal(replayFrame.meta.tick, bridge.replay.get('A').playhead | 0);
  assert.equal(replayFrame.activeCamera, 'cam-4');
});

test('GC automático acompanha o gol e o GC manual alterna lower third', () => {
  const bridge = advance(bridgeOf('gc'), 100);
  assert.deepEqual(bridge.graphics.score, { blue: 1, orange: 0 });
  assert.equal(bridge.graphics.lowerThird.visible, true);
  assert.match(bridge.graphics.lowerThird.title, /GOL/);
  toggleLowerThird(bridge);
  assert.equal(bridge.graphics.lowerThird.visible, false);
  setLowerThird(bridge, 'Demonstração', 'PR #33');
  assert.equal(bridge.graphics.lowerThird.title, 'Demonstração');
  assert.equal(bridge.graphics.lowerThird.subtitle, 'PR #33');
});

test('áudio simulado responde ao gol e ao replay sem arquivos de som', () => {
  const bridge = advance(bridgeOf('audio'), 100);
  const audio = bridgeStatus(bridge).audio;
  assert.deepEqual(Object.keys(audio.channels), ['ambient', 'crowd', 'narration', 'replay']);
  assert.ok(audio.channels.crowd.meter > 0);
  prepareReplay(bridge, { goal: true });
  playReplay(bridge, { onAir: true });
  advance(bridge, 30);
  assert.ok(bridge.audio.actions.followVideo > 0);
  assert.ok(bridgeStatus(bridge).audio.channels.replay.meter > 0.05);
  assert.equal(bridge.audio.toggleMute('crowd'), true);
  assert.equal(bridgeStatus(bridge).audio.channels.crowd.mute, true);
});

test('streaming simulado: falha, entrega interrompida e recuperação', () => {
  const bridge = bridgeOf('stream');
  assert.equal(bridgeStatus(bridge).streaming.state, 'live');
  assert.equal(injectFault(bridge, 'internet'), true);
  assert.equal(bridgeStatus(bridge).streaming.state, 'error');
  assert.equal(bridge.streaming.isDelivering, false);
  advance(bridge, 3);
  assert.equal(bridgeStatus(bridge).streaming.stats.framesSent, 0);
  assert.equal(recoverFault(bridge), true);
  assert.equal(bridgeStatus(bridge).streaming.isDelivering, true);
  assert.equal(bridge.streaming.lastError, null);
  assert.ok(bridgeStatus(bridge).streaming.actions.faultsRecovered >= 1);
  assert.equal(injectFault(bridge, 'inexistente'), false);
});

test('playlist com players A e B independentes fixa eventos no buffer', () => {
  const bridge = advance(bridgeOf('playlist'), 100);
  markIn(bridge, 30);
  markOut(bridge, 95);
  const first = createPlaylistEvent(bridge, { playerId: 'A', name: 'Gol' });
  assert.equal(first.type, 'MANUAL');
  assert.ok(bridge.buffer.isPinned(first.id));
  markIn(bridge, { playerId: 'B', tick: 50 });
  markOut(bridge, { playerId: 'B', tick: 88 });
  const second = createPlaylistEvent(bridge, { playerId: 'B', name: 'Defesa' });
  assert.notEqual(first.id, second.id);
  assert.equal(bridge.buffer.stats().pinnedEvents >= 3, true);
  prepareReplay(bridge, { playerId: 'B', eventId: second.id, cameraId: 'cam-5' });
  assert.equal(bridge.replay.get('B').eventId, second.id);
  assert.equal(bridge.replay.get('B').cameraId, 'cam-5');
  assert.equal(bridge.replay.get('A').cameraId, 'cam-1');
});

test('status consolidado expõe tudo sem state global', () => {
  const a = bridgeStatus(advance(bridgeOf('status-a'), 60));
  const b = bridgeStatus(advance(bridgeOf('status-b'), 60));
  assert.notDeepEqual(a, b);
  const s = bridgeStatus(bridgeOf('status'));
  assert.equal(s.contract, SPORTS_ENGINE_CONTRACT);
  assert.equal(s.seed, 'status');
  assert.equal(s.phaseId, 'demo-local');
  assert.equal(s.sport, 'futebol');
  assert.deepEqual(s.score, { blue: 0, orange: 0 });
  assert.equal(s.events, 0);
  assert.ok(s.buffer.capacity === 1800);
  assert.ok(s.replay.players.A && s.replay.players.B);
  assert.ok(s.graphics && s.audio && s.streaming);
});

test('a cópia local preserva a árvore e não contém dependências externas', () => {
  const base = join(ROOT, 'integracao-replay/src');
  const expected = [
    'core/constants.js', 'core/rng.js', 'world/match.js',
    'cameras/cameras.js', 'cameras/renderer.js', 'replay/replay-engine.js',
    'recording/ring-buffer.js', 'events/event-bus.js',
    'production/switcher.js', 'production/graphics.js',
    'production/audio.js', 'production/streaming.js',
    'audio/synth.js', 'training/levels.js'
  ];
  for (const file of expected) {
    const content = readFileSync(join(base, file), 'utf8');
    assert.match(content, /PR #33 \/ eddy\/simulacao-replay @ debdcff/);
    assert.doesNotMatch(content, /\bfrom\s+['"](react|vue|three|lodash|@)/);
  }
  assert.deepEqual(readdirSync(base).sort(),
    ['audio', 'cameras', 'core', 'events', 'production', 'recording', 'replay', 'training', 'world']);
});
