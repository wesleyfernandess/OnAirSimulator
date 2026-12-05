import test from 'node:test';
import assert from 'node:assert/strict';
import { Switcher, buildSources } from '../simulador-replay/src/production/switcher.js';
import { GraphicsEngine } from '../simulador-replay/src/production/graphics.js';
import { AudioMixer } from '../simulador-replay/src/production/audio.js';
import { StreamingStation } from '../simulador-replay/src/production/streaming.js';
import { Match } from '../simulador-replay/src/world/match.js';
import { ReplayEngine } from '../simulador-replay/src/replay/replay-engine.js';
import { evaluateLevel } from '../simulador-replay/src/training/levels.js';
import { SnapshotRingBuffer } from '../simulador-replay/src/recording/ring-buffer.js';
import { SNAPSHOT_STRIDE } from '../simulador-replay/src/core/constants.js';

function setupEngine() {
  const match = new Match({ seed: 'prod-qa', scenario: 'long-goal' });
  const buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 60, tickRate: 30 });
  buffer.push(match.tick, match.snapshot());
  for (let i = 0; i < 200; i += 1) { match.step(); buffer.push(match.tick, match.snapshot()); }
  return { match, buffer, engine: new ReplayEngine({ match, buffer, bus: match.bus }) };
}

test('switcher: nove fontes, CUT, MIX, DSK, FTB e contadores reais', () => {
  const switcher = new Switcher(buildSources());
  assert.equal(switcher.sources.length, 9);
  assert.ok(switcher.has('replay-a') && switcher.has('graphics') && switcher.has('black'));
  switcher.select('cam-3');
  switcher.cut();
  assert.equal(switcher.program, 'cam-3');
  assert.equal(switcher.actions.cuts, 1);
  switcher.select('replay-a');
  switcher.mix(100);
  assert.equal(switcher.transition, 'MIX');
  switcher.step(50);
  assert.ok(switcher.mixProgress < 1);
  switcher.step(100);
  assert.equal(switcher.mixProgress, 1);
  assert.equal(switcher.actions.mixes, 1);
  assert.equal(switcher.toggleDsk(), true);
  assert.equal(switcher.toggleFtb(), true);
  assert.equal(switcher.cut(), false, 'FTB bloqueia corte');
  assert.equal(switcher.actions.dskToggles, 1);
  assert.equal(switcher.status().sourcesUsed.includes('replay-a'), true);
});

test('grafismo manual não é atualizado pelo gol; automático é', () => {
  const match = new Match({ seed: 'gc-qa', scenario: 'long-goal' });
  for (let i = 0; i < 200; i += 1) match.step();
  const goal = match.bus.latest('GOAL', 1)[0];
  assert.ok(goal);
  const gc = new GraphicsEngine();
  gc.updateScore('blue', 1);
  gc.syncFromMatch(match);
  gc.onEvent(goal);
  assert.equal(gc.score.blue, 1, 'modo manual preserva o valor do operador');
  assert.equal(gc.lowerThird.visible, false);
  gc.setMode('auto');
  gc.syncFromMatch(match);
  assert.deepEqual(gc.score, match.score);
  gc.onEvent(goal);
  assert.equal(gc.lowerThird.visible, true);
  assert.match(gc.lowerThird.title, /GOL/);
  assert.equal(gc.actions.manualUpdates, 1);
});

test('áudio reage a gol e respeita mute', () => {
  const audio = new AudioMixer();
  audio.setGain('crowd', 1);
  const before = audio.channels.crowd.meter;
  audio.onEvent({ type: 'GOAL' });
  for (let i = 0; i < 10; i += 1) audio.step(100, { outputSource: 'live' });
  assert.ok(audio.channels.crowd.meter > before);
  audio.toggleMute('crowd');
  for (let i = 0; i < 30; i += 1) audio.step(100, { outputSource: 'live' });
  assert.ok(audio.channels.crowd.meter < 0.01);
  assert.equal(audio.actions.mutes, 1);
});

test('streaming simulado: falha interrompe entrega, recuperação restabelece', () => {
  const stream = new StreamingStation();
  stream.start();
  assert.equal(stream.isDelivering, true);
  stream.step(1000);
  assert.equal(stream.stats.framesSent, 30);
  stream.injectFault('internet');
  assert.equal(stream.state, 'error');
  assert.equal(stream.isDelivering, false);
  const sent = stream.stats.framesSent;
  stream.step(1000);
  assert.equal(stream.stats.framesSent, sent, 'com falha de internet nada é entregue');
  stream.recover();
  assert.equal(stream.isDelivering, true);
  assert.equal(stream.actions.faultsRecovered, 1);
  stream.injectFault('frame-drop');
  const dropped = stream.stats.droppedFrames;
  stream.step(1000);
  assert.ok(stream.stats.droppedFrames > dropped);
  stream.recover();
  stream.setConfig('bitrate', 9000);
  assert.equal(stream.config.bitrate, 9000);
  assert.equal(stream.setConfig('chave-inexistente', 1), false);
});

test('nível 6 usa ações reais de produção e replay', () => {
  const { match, engine } = setupEngine();
  const goal = engine.bus.latest('GOAL', 1)[0];
  engine.markIn('A', goal.tick - 20);
  engine.markOut('A', goal.tick + 10);
  engine.createEvent('A', 'Gol 1');
  engine.createEvent('A', 'Gol 2');
  engine.prepareGoal('A', goal);
  engine.setSpeed('A', 0.5);
  engine.setCamera('A', 'cam-2');
  engine.frameStep('A', 1);
  engine.frameStep('A', -1);
  engine.prepareGoal('B', goal);
  engine.command('prepara o gol');
  engine.play('A');
  engine.goLive('A');
  const production = {
    switcher: { cuts: 2 },
    graphics: { manualUpdates: 1 },
    streaming: { faultsRecovered: 1, faultsInjected: 1, starts: 1 },
    audio: { followVideo: 5 }
  };
  const result = evaluateLevel(6, { actions: engine.actions, bus: engine.bus, engine, production });
  assert.equal(result.passed, true, JSON.stringify(result.errors));
  assert.equal(result.score, 100);
  assert.equal(match.bus.byType('GOAL').length, 1);
});
