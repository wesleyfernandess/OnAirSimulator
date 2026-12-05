import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, readMeta, readBall } from '../simulador-replay/src/world/match.js';
import { EventBus } from '../simulador-replay/src/events/event-bus.js';
import { CAMERAS, cameraState, project } from '../simulador-replay/src/cameras/cameras.js';
import { SNAPSHOT_STRIDE } from '../simulador-replay/src/core/constants.js';

function run(match, ticks) {
  for (let i = 0; i < ticks; i += 1) match.step();
}

test('simulação determinística: mesma semente produz o mesmo estado', () => {
  const a = new Match({ seed: 'qa-123', scenario: 'auto' });
  const b = new Match({ seed: 'qa-123', scenario: 'auto' });
  run(a, 600);
  run(b, 600);
  assert.deepEqual(Array.from(a.snapshot()), Array.from(b.snapshot()));
  assert.deepEqual(a.score, b.score);
  assert.deepEqual(a.bus.events.map((e) => [e.type, e.tick]), b.bus.events.map((e) => [e.type, e.tick]));
});

test('sementes diferentes produzem partidas diferentes', () => {
  const a = new Match({ seed: 'qa-A', scenario: 'auto' });
  const b = new Match({ seed: 'qa-B', scenario: 'auto' });
  run(a, 400);
  run(b, 400);
  assert.notDeepEqual(Array.from(a.snapshot()), Array.from(b.snapshot()));
});

test('snapshot compacto e restauração retomam exatamente a linha do tempo', () => {
  const a = new Match({ seed: 'restore', scenario: 'auto' });
  const b = new Match({ seed: 'restore', scenario: 'auto' });
  run(a, 120);
  const checkpoint = a.snapshot();
  assert.equal(checkpoint.length, SNAPSHOT_STRIDE);
  run(a, 180);
  run(b, 120);
  b.restore(checkpoint);
  assert.equal(b.tick, 120);
  run(b, 180);
  // Tolerância de Float32: snapshots são arrays tipados de 32 bits.
  const expected = Array.from(a.snapshot());
  const actual = Array.from(b.snapshot());
  let maxDiff = 0;
  for (let i = 0; i < expected.length; i += 1) maxDiff = Math.max(maxDiff, Math.abs(actual[i] - expected[i]));
  assert.ok(maxDiff < 0.01, `diferença máxima após restauração: ${maxDiff}`);
});

test('cenário de gol de longa distância gera um gol único e completo', () => {
  const match = new Match({ seed: 'goal-qa', scenario: 'long-goal' });
  run(match, 240);
  const goals = match.bus.byType('GOAL');
  assert.equal(goals.length, 1);
  assert.equal(goals[0].teamId, 'blue');
  assert.equal(match.score.blue, 1);
  assert.ok(goals[0].tick > 60 && goals[0].tick < 200);
  assert.ok(goals[0].timestampMs > 0);
  assert.ok(Number.isFinite(goals[0].position.x));
  assert.ok(match.bus.byType('SHOT').length >= 1);
});

test('cenário de defesa difícil registra SAVE sem gol', () => {
  const match = new Match({ seed: 'save-qa', scenario: 'save' });
  run(match, 200);
  assert.ok(match.bus.byType('SAVE').length >= 1);
  assert.equal(match.bus.byType('GOAL').length, 0);
});

test('event bus publica o mesmo evento para todos os assinantes uma única vez', () => {
  const bus = new EventBus('match-test');
  const seen = [];
  bus.on('GOAL', (event) => seen.push(['goal', event.id]));
  bus.on('*', (event) => seen.push(['all', event.id]));
  const emitted = bus.emit({ type: 'GOAL', tick: 10, timestampMs: 100, teamId: 'blue' });
  assert.equal(bus.byType('GOAL').length, 1);
  assert.deepEqual(seen, [['goal', emitted.id], ['all', emitted.id]]);
  assert.equal(emitted.matchId, 'match-test');
});

test('oito fontes virtuais projetam o mesmo tick com perspectivas distintas', () => {
  const match = new Match({ seed: 'cam8-qa', scenario: 'auto' });
  for (let i = 0; i < 90; i += 1) match.step();
  const snapshot = match.snapshot();
  const seen = new Set();
  for (const camera of CAMERAS) {
    const state = cameraState(camera, snapshot, 640, 360);
    const ball = readBall(snapshot);
    const point = project(state, { x: ball.x, y: ball.y, z: ball.z });
    assert.equal(readMeta(snapshot).tick, 90);
    assert.ok(point.depth > 0);
    seen.add(`${Math.round(point.x)},${Math.round(point.y)}`);
  }
  assert.equal(CAMERAS.length, 8);
  assert.equal(seen.size, 8);
});

test('quatro câmeras observam o MESMO tick, mas ângulos de projeção distintos', () => {
  const match = new Match({ seed: 'cam-qa', scenario: 'auto' });
  run(match, 90);
  const snapshot = match.snapshot();
  const meta = readMeta(snapshot);
  const ball = readBall(snapshot);
  const positions = [];
  for (const camera of CAMERAS.slice(0, 4)) {
    const state = cameraState(camera, snapshot, 640, 360);
    const projected = project(state, { x: ball.x, y: ball.y, z: ball.z });
    assert.equal(readMeta(snapshot).tick, meta.tick);
    assert.ok(Number.isFinite(projected.x) && Number.isFinite(projected.y));
    positions.push([Math.round(projected.x), Math.round(projected.y)]);
  }
  const unique = new Set(positions.map((p) => p.join(',')));
  assert.equal(unique.size, 4, `projeções esperadas distintas: ${JSON.stringify(positions)}`);
  const tracked = cameraState(CAMERAS[3], snapshot, 640, 360);
  assert.ok(Math.abs(tracked.target.x - ball.x) < 0.001);
});
