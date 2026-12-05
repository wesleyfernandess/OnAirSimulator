import test from 'node:test';
import assert from 'node:assert/strict';
import { MockAdapter, VmixMock, ObsMock } from '../simulador-replay/src/integrations/adapters.js';
import { ACTIONS, applyAction } from '../simulador-replay/src/integrations/contracts.js';
import { Match } from '../simulador-replay/src/world/match.js';
import { SnapshotRingBuffer } from '../simulador-replay/src/recording/ring-buffer.js';
import { ReplayEngine } from '../simulador-replay/src/replay/replay-engine.js';
import { Switcher, buildSources } from '../simulador-replay/src/production/switcher.js';
import { GraphicsEngine } from '../simulador-replay/src/production/graphics.js';
import { SNAPSHOT_STRIDE } from '../simulador-replay/src/core/constants.js';

function session() {
  const match = new Match({ seed: 'integracoes-qa', scenario: 'long-goal' });
  const buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 60, tickRate: 30 });
  buffer.push(match.tick, match.snapshot());
  for (let i = 0; i < 120; i += 1) { match.step(); buffer.push(match.tick, match.snapshot()); }
  const engine = new ReplayEngine({ match, buffer, bus: match.bus });
  return { match, buffer, engine, switcher: new Switcher(buildSources()), graphics: new GraphicsEngine() };
}

test('adaptador mock começa desconectado e rejeita comandos', () => {
  const adapter = new MockAdapter({
    id: 'mock', label: 'Mock', destination: 'mock://local',
    commands: ['Ping'], onCommand: () => ({ ok: true })
  });
  assert.equal(adapter.connected, false);
  assert.deepEqual(adapter.send('Ping'), { ok: false, error: 'adaptador desconectado' });
  adapter.connect();
  assert.equal(adapter.send('Ping').ok, true);
  assert.equal(adapter.send('Desconhecido').ok, false);
  adapter.disconnect();
  assert.equal(adapter.connected, false);
});

test('logs de comandos não registram segredos', () => {
  const adapter = new MockAdapter({
    id: 'mock', label: 'Mock', destination: 'mock://local',
    commands: ['Auth'], onCommand: () => ({ ok: true })
  });
  adapter.connect();
  adapter.send('Auth', { password: 'super-secreto', input: 'cam-2' });
  const text = JSON.stringify(adapter.status().log);
  assert.ok(!text.includes('super-secreto'));
  assert.ok(text.includes('[redacted]'));
  assert.ok(text.includes('cam-2'));
});

test('vMix e OBS expõem apenas comandos documentados e autorização explícita', () => {
  const vmix = new VmixMock(() => ({ ok: true }));
  const obs = new ObsMock(() => ({ ok: true }));
  assert.ok(vmix.commands.includes('GetReplayEvents'));
  assert.ok(obs.commands.includes('GetSceneList'));
  assert.equal(vmix.send('StartStreaming').ok, false);
  vmix.connect();
  assert.equal(vmix.send('StartStreaming').ok, false, 'comando fora da lista');
  assert.equal(vmix.send('GetInputs').ok, true);
  assert.equal(vmix.authorize('GetInputs'), true);
  vmix.authorize('ActiveInput');
  assert.equal(vmix.send('GetInputs').ok, true);
  assert.equal(vmix.send('PreviewInput').ok, false, 'comando não autorizado');
});

test('camada comum de ações altera estado real da sessão', () => {
  const s = session();
  assert.equal(ACTIONS.length, 15);
  assert.equal(applyAction('CameraSelect', s, { cameraId: 'cam-3' }).ok, true);
  assert.equal(s.engine.get().cameraId, 'cam-3');
  assert.equal(s.switcher.preview, 'cam-3');
  applyAction('MarkIn', s, { tick: 40 });
  applyAction('MarkOut', s, { tick: 90 });
  assert.equal(s.engine.get().inTick, 40);
  assert.equal(s.engine.get().outTick, 90);
  applyAction('GraphicsShow', s, { title: 'Gol' });
  assert.equal(s.graphics.lowerThird.visible, true);
  s.switcher.select('cam-2');
  applyAction('Cut', s);
  assert.equal(s.switcher.program, 'cam-2');
  assert.equal(applyAction('ComandoInexistente', s).ok, false);
});

test('ação de replay pela camada comum prepara e reproduz gol real', () => {
  const s = session();
  for (let i = 0; i < 120; i += 1) { s.match.step(); s.buffer.push(s.match.tick, s.match.snapshot()); }
  const goal = s.engine.bus.latest('GOAL', 1)[0];
  assert.ok(goal);
  const result = applyAction('ReplayPlay', s, { player: 'A' });
  assert.equal(result.ok, true);
  assert.equal(s.engine.get('A').mode, 'event');
  assert.equal(s.engine.get('A').playing, true);
});
