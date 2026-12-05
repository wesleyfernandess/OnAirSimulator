import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../simulador-replay/src/world/match.js';
import { SnapshotRingBuffer } from '../simulador-replay/src/recording/ring-buffer.js';
import { ReplayEngine } from '../simulador-replay/src/replay/replay-engine.js';
import { evaluateLevel } from '../simulador-replay/src/training/levels.js';
import { SNAPSHOT_STRIDE, TICK_MS } from '../simulador-replay/src/core/constants.js';

function setup(scenario = 'long-goal') {
  const match = new Match({ seed: 'engine-qa', scenario });
  const buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 60, tickRate: 30 });
  buffer.push(match.tick, match.snapshot());
  for (let i = 0; i < 240; i += 1) {
    match.step();
    buffer.push(match.tick, match.snapshot());
  }
  return { match, buffer, engine: new ReplayEngine({ match, buffer, bus: match.bus }) };
}

function mark(engine, id, from, to, name) {
  engine.markIn(id, from);
  engine.markOut(id, to);
  return engine.createEvent(id, name);
}

test('velocidade altera o avanço real do playhead, não apenas o rótulo', () => {
  const { engine } = setup();
  const goal = engine.bus.latest('GOAL', 1)[0];
  assert.ok(goal, 'cenário deve conter gol');
  engine.prepareGoal('A', goal);
  engine.setSpeed('A', 0.5);
  engine.play('A');
  const before = engine.get('A').playhead;
  engine.step(300); // 300 ms => 9 quadros a 100%; 4,5 quadros a 50%
  const after = engine.get('A').playhead;
  assert.ok(Math.abs((after - before) - 4.5) < 0.001, `avanço real: ${after - before}`);
  assert.equal(engine.get('A').speed, 0.5);
});

test('players A e B são independentes', () => {
  const { engine } = setup();
  const goal = engine.bus.latest('GOAL', 1)[0];
  const eventA = mark(engine, 'A', goal.tick - 30, goal.tick + 10, 'Gol A');
  const eventB = mark(engine, 'B', 40, 90, 'Outro lance');
  engine.prepare('A', eventA);
  engine.prepare('B', eventB);
  engine.setSpeed('A', 0.25);
  engine.setSpeed('B', 1.5);
  engine.play('A');
  assert.equal(engine.get('B').playing, false);
  assert.equal(engine.get('A').speed, 0.25);
  assert.equal(engine.get('B').speed, 1.5);
  engine.step(100);
  assert.ok(engine.get('A').playhead > engine.get('A').inTick);
  assert.equal(engine.get('B').playhead, engine.get('B').inTick);
});

test('marcação IN/OUT, quadro a quadro e retorno ao vivo', () => {
  const { engine } = setup();
  const player = engine.markIn('A', 100);
  engine.markOut('A', 150);
  assert.equal(player.inTick, 100);
  assert.equal(player.outTick, 150);
  engine.seek('A', 120);
  engine.frameStep('A', 1);
  assert.equal(Math.round(engine.get('A').playhead), 121);
  engine.frameStep('A', -2);
  assert.equal(Math.round(engine.get('A').playhead), 119);
  engine.goToOut('A');
  assert.equal(engine.get('A').playhead, 150);
  engine.goLive('A');
  assert.equal(engine.get('A').mode, 'live');
  assert.equal(engine.get('A').eventId, null);
  assert.equal(engine.actions.returnedLive, true);
});

test('comandos do diretor alteram estado observável', () => {
  const { engine } = setup();
  const replyGoal = engine.command('prepara o gol');
  assert.equal(replyGoal.ok, true);
  assert.equal(engine.get('A').mode, 'event');
  const replyCam = engine.command('câmera 3');
  assert.equal(replyCam.ok, true);
  assert.equal(engine.get('A').cameraId, 'cam-3');
  const replySpeed = engine.command('roda a 50%');
  assert.equal(replySpeed.ok, true);
  assert.equal(engine.get('A').speed, 0.5);
  assert.equal(engine.get('A').playing, true);
  assert.equal(engine.outputSource, 'A');
  engine.command('volta ao vivo');
  assert.equal(engine.outputSource, 'live');
  assert.equal(engine.get('A').mode, 'live');
});

test('o gol pode ser reproduzido nos quatro ângulos no mesmo instante', () => {
  const { engine } = setup();
  const goal = engine.bus.latest('GOAL', 1)[0];
  engine.prepareGoal('A', goal);
  engine.setSpeed('A', 0.25);
  const tick = goal.tick - 2;
  engine.get('A').playhead = tick;
  const snapshots = [];
  for (const camera of ['cam-1', 'cam-2', 'cam-3', 'cam-4']) {
    engine.setCamera('A', camera);
    const snapshot = engine.snapshotFor('A');
    snapshots.push(snapshot);
  }
  assert.equal(snapshots.length, 4);
  for (const snapshot of snapshots) assert.equal(snapshot[140], tick);
  assert.ok(snapshots.every((snapshot) => snapshot === snapshots[0] || snapshot.length === snapshots[0].length));
});

test('avaliação de nível 1 usa ações reais do motor', () => {
  const { engine } = setup();
  const goal = engine.bus.latest('GOAL', 1)[0];
  engine.markIn('A', goal.tick - 20);
  engine.markOut('A', goal.tick + 10);
  const event = engine.createEvent('A', 'Gol para nível 1');
  engine.prepare('A', event);
  engine.setSpeed('A', 0.5);
  engine.play('A');
  engine.goLive('A');
  const result = evaluateLevel(1, { actions: engine.actions, bus: engine.bus, engine });
  assert.equal(result.passed, true);
  assert.equal(result.score, 100);
});

test('tempo de replay em câmera lenta não depende do relógio da partida ao vivo', () => {
  const { match, engine } = setup();
  const goal = engine.bus.latest('GOAL', 1)[0];
  engine.prepareGoal('A', goal);
  engine.play('A');
  const liveBefore = match.tick;
  const replayBefore = engine.get('A').playhead;
  engine.step(100);
  assert.equal(match.tick, liveBefore, 'engine.step não deve avançar a partida');
  assert.ok(engine.get('A').playhead > replayBefore);
  match.step();
  assert.equal(match.tick, liveBefore + 1);
  assert.equal(TICK_MS, 1000 / 30);
});
