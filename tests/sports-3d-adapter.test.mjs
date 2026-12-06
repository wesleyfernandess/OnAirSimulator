// Testes do adaptador visual 3D sobre a ponte do Sports Engine.
// node --test tests/sports-3d-adapter.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  SPORTS_ENGINE_CONTRACT, TICK_MS, CAMERA_IDS,
  createMatchBridge, tickBridge, bridgeStatus,
  prepareReplay, playReplay, putReplayOnAir, returnLive, markIn, markOut
} from '../src/data/sports-engine-bridge.js';
import {
  SPORTS_3D_ADAPTER_CONTRACT, SCORE_AUTHORITY, ADAPTER_EXPORTS,
  snapshotToScene, cameraPose, replayPose, applyVisualState,
  resolveSnapshot, cameraSelection, sceneSignature, projectPoint,
  toRenderSpace, lookAtMatrix, perspectiveMatrix
} from '../src/data/sports-3d-adapter.js';
import { cameraState, getCamera } from '../integracao-replay/src/cameras/cameras.js';
import { readBall, readMeta } from '../integracao-replay/src/world/match.js';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const bridgeOf = (seed = 'adapter', options = {}) => createMatchBridge({ seed, ...options });
const advance = (bridge, ticks) => {
  for (let i = 0; i < ticks; i += 1) tickBridge(bridge, TICK_MS);
  return bridge;
};

test('contrato e API pública do adaptador são estáveis', () => {
  assert.equal(SPORTS_3D_ADAPTER_CONTRACT, 'onair.sports.3d.adapter/1');
  assert.equal(SCORE_AUTHORITY, 'bridge.match');
  assert.deepEqual(ADAPTER_EXPORTS.slice(), [
    'snapshotToScene', 'cameraPose', 'replayPose', 'applyVisualState',
    'resolveSnapshot', 'cameraSelection', 'projectPoint', 'sceneSignature',
    'toRenderSpace', 'lookAtMatrix', 'perspectiveMatrix'
  ]);
  const implemented = {
    snapshotToScene, cameraPose, replayPose, applyVisualState,
    resolveSnapshot, cameraSelection, projectPoint, sceneSignature,
    toRenderSpace, lookAtMatrix, perspectiveMatrix
  };
  for (const name of ADAPTER_EXPORTS) assert.equal(typeof implemented[name], 'function', name);
});

test('adaptador rejeita bridge de contrato diferente', () => {
  assert.throws(() => snapshotToScene({ contract: 'onair.replay.integration/1' }), RangeError);
  assert.throws(() => cameraPose(null), RangeError);
  assert.throws(() => replayPose({}, 10), RangeError);
  assert.throws(() => cameraSelection({ contract: SPORTS_ENGINE_CONTRACT }), RangeError);
});

test('cena é determinística: mesmo seed/tick produz primitivas idênticas', () => {
  const a = snapshotToScene(advance(bridgeOf('determinismo-a'), 95));
  const b = snapshotToScene(advance(bridgeOf('determinismo-a'), 95));
  assert.deepEqual(a, b);
  assert.equal(a.tick, 95);
  assert.equal(a.players.length, 22);
  assert.ok(a.players.every((p) => p.id && p.team && p.role && Number.isFinite(p.x)));
});

test('sementes diferentes divergem e nenhum runtime aleatório é usado', () => {
  const a = snapshotToScene(advance(bridgeOf('semente-x'), 95));
  const b = snapshotToScene(advance(bridgeOf('semente-y'), 95));
  assert.notDeepEqual(a.players.map((p) => [p.x, p.y]), b.players.map((p) => [p.x, p.y]));
  const source = readFileSync(`${ROOT}/src/data/sports-3d-adapter.js`, 'utf8');
  assert.equal(/\bMath\.random\s*\(|\bDate\.now\s*\(/.test(source), false);
});

test('mesmo tick em ângulos diferentes mantém bola, placar e jogadores idênticos', () => {
  const bridge = advance(bridgeOf('angulos'), 100);
  const scenes = CAMERA_IDS.map((id) => ({
    scene: snapshotToScene(bridge, 80),
    pose: cameraPose(bridge, id, { tick: 80, width: 320, height: 180 })
  }));
  for (const item of scenes) assert.deepEqual(item.scene, scenes[0].scene);
  assert.equal(new Set(scenes.map((s) => s.pose.cameraId)).size, 8);
  assert.equal(new Set(scenes.map((s) => s.pose.pos.join(','))).size, 8);
  assert.equal(new Set(scenes.map((s) => s.pose.viewMatrix.join(','))).size, 8);
});

test('cameraPose usa cameraState do motor e converte para espaço WebGL', () => {
  const bridge = advance(bridgeOf('camera-contrato'), 70);
  const pose = cameraPose(bridge, 'cam-4', { tick: 70 });
  const engine = cameraState(getCamera('cam-4'), bridge.buffer.get(70), 640, 360);
  assert.deepEqual(toRenderSpace(engine.pos), pose.pos);
  assert.deepEqual(toRenderSpace(engine.target), pose.target);
  assert.equal(pose.focal, engine.focal);
  assert.equal(pose.viewMatrix.length, 16);
  assert.equal(pose.projectionMatrix.length, 16);
  assert.ok(pose.viewMatrix.every(Number.isFinite));
  assert.ok(pose.projectionMatrix.every(Number.isFinite));
});

test('matrizes de visão e projeção são determinísticas e projects usam o motor', () => {
  const bridge = bridgeOf('matrizes');
  const a = cameraPose(bridge, 'cam-1');
  const b = cameraPose(bridge, 'cam-1');
  assert.deepEqual(a.viewMatrix, b.viewMatrix);
  assert.deepEqual(a.projectionMatrix, b.projectionMatrix);
  assert.ok(Math.abs(a.projectionMatrix[0] - a.projectionMatrix[5] * (360 / 640)) < 1e-9);
  const projected = projectPoint(a, { x: 0, y: 0, z: 0 });
  assert.ok(Number.isFinite(projected.x) && Number.isFinite(projected.y));
  assert.deepEqual(lookAtMatrix([0, 0, 5], [0, 0, 0], [0, 1, 0]).length, 16);
  assert.ok(perspectiveMatrix(Math.PI / 4, 16 / 9).every(Number.isFinite));
});

test('replayPose reconstrói posição histórica sem alterar a partida ao vivo', () => {
  const bridge = advance(bridgeOf('replay-historico'), 100);
  prepareReplay(bridge, { goal: true, cameraId: 'cam-3' });
  playReplay(bridge, { playerId: 'A', speed: 0.5 });
  advance(bridge, 12);
  const player = bridge.replay.get('A');
  const liveTick = bridge.match.tick;
  const score = { ...bridge.match.score };
  const view = replayPose(bridge, player.playhead, 'cam-3');
  const frameBall = readBall(bridge.replay.snapshotFor('A'));
  assert.equal(view.replayAvailable, true);
  assert.equal(view.source, 'replay');
  assert.equal(view.camera.cameraId, 'cam-3');
  assert.equal(view.ball.x, frameBall.x);
  assert.equal(view.ball.y, frameBall.y);
  assert.equal(view.ball.z, frameBall.z);
  assert.equal(bridge.match.tick, liveTick);
  assert.deepEqual(bridge.match.score, score);
});

test('replayPose preserva tick/bola ao trocar somente o ângulo', () => {
  const bridge = advance(bridgeOf('angulo-replay'), 100);
  prepareReplay(bridge, { goal: true, cameraId: 'cam-2' });
  playReplay(bridge);
  const playhead = bridge.replay.get('A').playhead;
  const before = replayPose(bridge, playhead, 'cam-2');
  bridge.replay.setCamera('A', 'cam-7');
  const after = replayPose(bridge, playhead, 'cam-7');
  assert.equal(after.camera.cameraId, 'cam-7');
  assert.equal(after.tick, before.tick);
  assert.deepEqual([after.ball.x, after.ball.y, after.ball.z],
    [before.ball.x, before.ball.y, before.ball.z]);
  assert.equal(sceneSignature(after), sceneSignature(before));
  assert.notDeepEqual(after.camera.viewMatrix, before.camera.viewMatrix);
});

test('quadros fixados sobrevivem ao avanço do buffer circular', () => {
  const bridge = advance(bridgeOf('pinned'), 100);
  const prepared = prepareReplay(bridge, { goal: true, cameraId: 'cam-5' });
  assert.ok(prepared.frames > 0);
  advance(bridge, 1900);
  assert.equal(bridge.buffer.get(prepared.inTick), null);
  const resolved = resolveSnapshot(bridge, prepared.inTick, { playerId: 'A' });
  assert.equal(resolved.source, 'pinned');
  assert.equal(resolved.exact, true);
  const view = replayPose(bridge, prepared.inTick, 'cam-5');
  assert.equal(view.replayAvailable, true);
  assert.equal(view.source, 'replay');
  assert.equal(view.camera.cameraId, 'cam-5');
  assert.ok(snapshotToScene(bridge, 80).events.some((event) => event.type === 'GOAL'));
});

test('câmera fora do ar continua com pose válida e selection sinaliza preview', () => {
  const bridge = advance(bridgeOf('fora-do-ar'), 60);
  bridge.switcher.preview = 'cam-4';
  bridge.switcher.program = 'cam-1';
  const selection = cameraSelection(bridge);
  assert.equal(selection.preview, 'cam-4');
  assert.equal(selection.onAirCamera, 'cam-1');
  assert.equal(selection.previewOnAir, false);
  const pose = cameraPose(bridge, selection.preview);
  assert.equal(pose.cameraId, 'cam-4');
  assert.ok(pose.pos.every(Number.isFinite));
});

test('cameraSelection reflete replay no ar e o retorno ao vivo', () => {
  const bridge = advance(bridgeOf('selection-replay'), 100);
  prepareReplay(bridge, { goal: true, cameraId: 'cam-2' });
  playReplay(bridge);
  putReplayOnAir(bridge);
  const replaySelection = cameraSelection(bridge);
  assert.equal(replaySelection.live, false);
  assert.equal(replaySelection.onAirCamera, 'cam-2');
  assert.equal(replaySelection.program, 'replay-a');
  returnLive(bridge);
  const liveSelection = cameraSelection(bridge);
  assert.equal(liveSelection.live, true);
  assert.equal(liveSelection.onAirCamera, 'cam-1');
});

test('placar da cena é copia congelada e o renderer não altera a autoridade', () => {
  const bridge = advance(bridgeOf('autoridade'), 100);
  const before = { ...bridge.match.score };
  const scene = snapshotToScene(bridge);
  assert.equal(Object.isFrozen(scene.score), true);
  assert.equal(Object.isFrozen(scene.scoreboard), true);
  assert.equal(scene.scoreboard.authority, SCORE_AUTHORITY);
  assert.deepEqual(scene.score, before);
  const mutated = applyVisualState({ update(patch) { Object.assign(this, patch); } }, scene);
  mutated.score.blue = 99;
  mutated.scoreboard.orange = 99;
  assert.deepEqual(bridge.match.score, before);
  assert.deepEqual(bridgeStatus(bridge).score, before);
  assert.deepEqual(snapshotToScene(bridge).score, before);
});

test('applyVisualState respeita contratos update/applyVisualState/objeto simples', () => {
  const scene = snapshotToScene(advance(bridgeOf('apply-state'), 80));
  const plain = applyVisualState({}, scene);
  assert.equal(plain.tick, scene.tick);
  assert.equal(plain.players.length, 22);
  assert.notEqual(plain.players[0], scene.players[0]);

  let received = null;
  const custom = {
    applyVisualState(patch) { received = patch; return 'aplicado'; }
  };
  assert.equal(applyVisualState(custom, scene), 'aplicado');
  assert.equal(received.tick, scene.tick);
  assert.equal(received.cameraId, null);
  assert.throws(() => applyVisualState({}, { contract: 'x' }), TypeError);
});

test('fallback para quadro atual quando o tick pedido não está no buffer', () => {
  const bridge = advance(bridgeOf('fallback'), 30);
  const resolved = resolveSnapshot(bridge, -50);
  assert.equal(resolved.source, 'fallback');
  assert.equal(resolved.exact, false);
  assert.equal(resolved.requestedTick, -50);
  const scene = snapshotToScene(bridge, -50);
  assert.equal(scene.exact, false);
  assert.equal(scene.tick, bridge.match.tick);
  assert.equal(scene.source, 'fallback');
  assert.equal(bridge.match.tick, 30);
});

test('eventos da cena são recorte determinístico do barramento da ponte', () => {
  const bridge = advance(bridgeOf('eventos'), 100);
  const scene = snapshotToScene(bridge);
  const goal = bridge.bus.byType('GOAL')[0];
  assert.ok(goal);
  const visual = scene.events.find((event) => event.type === 'GOAL');
  assert.ok(visual);
  assert.equal(visual.id, goal.id);
  assert.equal(visual.tick, goal.tick);
  assert.deepEqual(visual.score, goal.score);
  assert.equal(Object.isFrozen(visual.score), true);
  assert.ok(scene.events.every((event) => event.tick <= scene.tick && event.tick >= scene.tick - 45));
});

test('poses dos jogadores são classificadas a partir de velocidade/bola/estado', () => {
  const kickoff = snapshotToScene(bridgeOf('poses'), 0);
  assert.ok(kickoff.players.every((p) => ['idle', 'run', 'kick', 'celebrate'].includes(p.pose)));
  assert.ok(kickoff.players.some((p) => p.pose === 'idle'));
  const goalScene = snapshotToScene(advance(bridgeOf('poses-gol'), 100), 80);
  assert.ok(goalScene.players.some((p) => p.pose === 'celebrate'));
  assert.ok(goalScene.players.every((p) => Number.isFinite(p.stridePhase)));
});

test('relógio e timecode vêm da meta do snapshot', () => {
  const bridge = advance(bridgeOf('relocio'), 42);
  const scene = snapshotToScene(bridge);
  assert.ok(Math.abs(scene.clockMs - bridge.match.clockMs) < 0.01);
  assert.match(scene.timecode, /^00:00:01:/);
  assert.equal(scene.scoreboard.timecode, scene.timecode);
  assert.equal(scene.period, bridge.match.period);
  assert.equal(scene.restartTimer, bridge.match.restartTimer);
});

test('sceneSignature muda com o tick e ignora o ângulo da câmera', () => {
  const bridge = advance(bridgeOf('assinatura'), 70);
  const a = sceneSignature(snapshotToScene(bridge, 60));
  const b = sceneSignature(snapshotToScene(bridge, 65));
  assert.notEqual(a, b);
  const poseA = cameraPose(bridge, 'cam-1', { tick: 60 });
  const poseB = cameraPose(bridge, 'cam-8', { tick: 60 });
  assert.notDeepEqual(poseA.viewMatrix, poseB.viewMatrix);
  assert.equal(sceneSignature({ ...snapshotToScene(bridge, 60), camera: poseB }), a);
});

test('IN/OUT manuais também reconstruem cena a partir do trecho fixado', () => {
  const bridge = advance(bridgeOf('manual'), 90);
  markIn(bridge, 50);
  markOut(bridge, 80);
  const event = bridge.replay.createEvent('A', 'Lance de teste');
  assert.ok(event);
  const view = replayPose(bridge, 65, 'cam-6');
  assert.equal(view.replayAvailable, true);
  assert.equal(view.ball.x, readBall(bridge.buffer.get(65)).x);
  assert.equal(view.tick, 65);
});

test('replay em câmera lenta não altera o placar nem o tick ao vivo', () => {
  const bridge = advance(bridgeOf('lenta'), 100);
  prepareReplay(bridge, { goal: true, cameraId: 'cam-3', speed: 0.25 });
  playReplay(bridge, { speed: 0.25 });
  const startTick = bridge.match.tick;
  const startScore = { ...bridge.match.score };
  advance(bridge, 20);
  const player = bridge.replay.get('A');
  const view = replayPose(bridge, player.playhead, 'cam-3');
  assert.ok(player.playhead - player.inTick < 6);
  assert.deepEqual(bridge.match.score, startScore);
  const historical = bridge.buffer.getPinned(player.eventId, view.tick);
  assert.equal(view.score.blue, readMeta(historical).scoreBlue);
  assert.equal(view.score.orange, readMeta(historical).scoreOrange);
  assert.ok(bridge.match.tick > startTick);
});
