// Clean-extraction test suite for the deterministic Sports Engine + Instant Replay.
// Pure Node tests: no browser, no network, no database, no external packages.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Match, readMeta } from '../src/data/sports-engine-match.js';
import { SnapshotRingBuffer } from '../src/data/sports-engine-buffer.js';
import { ReplayEngine } from '../src/data/sports-engine-replay.js';
import { CAMERAS, cameraState, project2D, getCamera } from '../src/data/sports-engine-cameras.js';
import { Playlist } from '../src/data/sports-engine-playlist.js';
import { EventBus } from '../src/data/sports-engine-events.js';
import { createRng, hashSeed } from '../src/data/sports-engine-rng.js';
import { SNAPSHOT_STRIDE, TICK_MS, SPEEDS } from '../src/data/sports-engine-constants.js';
import { REPLAY_TEXTS, tReplay, txReplay, parseReplayCommand } from '../src/data/sports-engine-texts.js';

function setup(scenario = 'long-goal', seed = 'engine-qa') {
  const match = new Match({ seed, scenario });
  const buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 60, tickRate: 30 });
  buffer.push(match.tick, match.snapshot());
  for (let i = 0; i < 240; i += 1) {
    match.step();
    buffer.push(match.tick, match.snapshot());
  }
  return { match, buffer, engine: new ReplayEngine({ match, buffer, bus: match.bus }) };
}

test('same seed + same scenario + same ticks produces the same world and events', () => {
  const a = setup();
  const b = setup();
  assert.deepEqual(Array.from(a.match.snapshot()), Array.from(b.match.snapshot()));
  assert.deepEqual(JSON.parse(JSON.stringify(a.match.bus.events)), JSON.parse(JSON.stringify(b.match.bus.events)));
  assert.ok(a.match.bus.byType('GOAL').length >= 1, 'scripted scenario must score');
  assert.deepEqual(Array.from(a.buffer.get(100)), Array.from(b.buffer.get(100)));
});

test('RNG is seed-stable and does not rely on Math.random', () => {
  const r1 = createRng('seed-x');
  const r2 = createRng('seed-x');
  const r3 = createRng('seed-y');
  const s1 = [r1(), r1(), r1()];
  assert.deepEqual(s1, [r2(), r2(), r2()]);
  assert.notDeepEqual(s1, [r3(), r3(), r3()]);
  assert.equal(hashSeed('seed-x'), hashSeed('seed-x'));
});

test('core pure modules contain no clock or random calls', () => {
  const dir = fileURLToPath(new URL('../src/data/', import.meta.url));
  const files = readdirSync(dir).filter((name) => name.startsWith('sports-engine-') && name.endsWith('.js'));
  assert.ok(files.length >= 8);
  for (const file of files) {
    const source = readFileSync(`${dir}${file}`, 'utf8');
    assert.doesNotMatch(source, /Math\.random\s*\(/);
    assert.doesNotMatch(source, /Date\.now\s*\(/);
    assert.doesNotMatch(source, /['"](?:three|@supabase[^'"]*|babylonjs|simulador-replay[^'"]*)['"]/i);
  }
  const uiDir = fileURLToPath(new URL('../src/ui/', import.meta.url));
  for (const file of readdirSync(uiDir).filter((name) => name.endsWith('.js'))) {
    const source = readFileSync(`${uiDir}${file}`, 'utf8');
    assert.doesNotMatch(source, /['"](?:three|@supabase[^'"]*|babylonjs|simulador-replay[^'"]*)['"]/i);
  }
});

test('ring buffer expires old states and keeps pinned event frames', () => {
  const buffer = new SnapshotRingBuffer({ stride: 3, seconds: 2, tickRate: 3 });
  assert.equal(buffer.capacity, 6);
  for (let tick = 1; tick <= 10; tick += 1) {
    const frame = new Float32Array(3);
    frame[0] = tick;
    buffer.push(tick, frame);
  }
  assert.equal(buffer.oldestTick, 5);
  assert.equal(buffer.newestTick, 10);
  assert.equal(buffer.get(4), null);
  assert.equal(buffer.get(5)[0], 5);
  const pinned = buffer.pinEvent('event-goal', 5, 7);
  assert.equal(pinned.ticks.length, 3);
  for (let tick = 9; tick <= 30; tick += 1) {
    const frame = new Float32Array(3);
    frame[0] = tick;
    buffer.push(tick, frame);
  }
  assert.equal(buffer.get(6), null);
  assert.deepEqual(Array.from(buffer.getPinned('event-goal', 6).slice(0, 1)), [6]);
  assert.equal(buffer.getPinned('event-goal', 8), null);
  assert.equal(buffer.stats().pinnedEvents, 1);
  assert.equal(buffer.clearPinned('event-goal'), true);
  assert.equal(buffer.getPinned('event-goal', 6), null);
});

test('buffer rejects an incompatible snapshot stride', () => {
  const buffer = new SnapshotRingBuffer({ stride: 5, seconds: 1, tickRate: 30 });
  assert.throws(() => buffer.push(1, new Float32Array(4)), /stride/i);
});

test('IN/OUT marks create a pinned clip and seek stays inside it', () => {
  const { engine } = setup();
  const player = engine.markIn('A', 100);
  engine.markOut('A', 150);
  assert.equal(player.inTick, 100);
  assert.equal(player.outTick, 150);
  const event = engine.createEvent('A', { nameKey: 'clip.default' });
  assert.equal(event.inTick, 100);
  assert.equal(event.outTick, 150);
  assert.equal(event.frameCount, 51);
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

test('jog steps one frame and slow motion changes the real playhead advance', () => {
  const { engine, match } = setup();
  const goal = engine.bus.latest('GOAL', 1)[0];
  engine.prepareGoal('A', goal);
  engine.jog('A', 2);
  const afterJog = Math.round(engine.get('A').playhead);
  assert.equal(afterJog, Math.round(goal.tick - 45) + 2);
  engine.setSpeed('A', 0.5);
  engine.play('A');
  const before = engine.get('A').playhead;
  const liveBefore = match.tick;
  engine.step(300);
  assert.ok(Math.abs((engine.get('A').playhead - before) - 4.5) < 0.001);
  assert.equal(match.tick, liveBefore, 'replay.step must not advance the live match');
  assert.equal(engine.get('A').speed, 0.5);
  assert.equal(engine.actions.slowMotion, true);
});

test('players A and B are independent', () => {
  const { engine } = setup();
  engine.markIn('A', 30);
  engine.markOut('A', 80);
  engine.markIn('B', 40);
  engine.markOut('B', 90);
  const eventA = engine.createEvent('A', { nameKey: 'clip.default' });
  const eventB = engine.createEvent('B', { nameKey: 'clip.default' });
  assert.ok(eventA && eventB);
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
  engine.goLive('A');
  assert.equal(engine.get('A').mode, 'live');
  assert.equal(engine.get('B').mode, 'event');
});

test('all virtual cameras rebuild the same historical tick', () => {
  const { engine } = setup();
  const goal = engine.bus.latest('GOAL', 1)[0];
  engine.prepareGoal('A', goal);
  const tick = goal.tick - 2;
  engine.get('A').playhead = tick;
  const snapshots = [];
  for (const camera of CAMERAS.slice(0, 4)) {
    engine.setCamera('A', camera.id);
    snapshots.push(engine.snapshotFor('A'));
  }
  assert.equal(snapshots.length, 4);
  for (const snapshot of snapshots) assert.equal(readMeta(snapshot).tick, tick);
  const state = cameraState(getCamera('cam-1'), snapshots[0], 640, 320);
  const center = project2D(state, { x: state.pos.x, y: state.pos.y });
  assert.equal(center.x, 320);
  assert.equal(center.y, 160);
  assert.deepEqual(cameraState(getCamera('cam-1'), snapshots[0], 640, 320), state);
  engine.onAir('A', 'cam-3');
  assert.equal(engine.outputSource, 'A');
  assert.equal(engine.outputCamera, 'cam-3');
});

test('playlist stores clips deterministically and survives JSON round-trip', () => {
  const { engine } = setup();
  engine.markIn('A', 90);
  engine.markOut('A', 140);
  const event = engine.createEvent('A', { nameKey: 'clip.default' });
  assert.equal(engine.playlist.size(), 1);
  assert.equal(engine.playlist.get(event.id).inTick, 90);
  engine.playlist.add({ id: 'clip-x', nameKey: 'clip.goal', inTick: 10, outTick: 20 });
  assert.equal(engine.playlist.move('clip-x', 0), true);
  assert.equal(engine.playlist.list()[0].id, 'clip-x');
  const restored = Playlist.fromJSON(JSON.parse(JSON.stringify(engine.playlist.toJSON())));
  assert.deepEqual(restored.list(), engine.playlist.list());
  assert.equal(engine.playlist.remove('clip-x'), true);
  assert.equal(engine.playlist.size(), 1);
});

test('semantic director commands return translation keys, not prose', () => {
  const { engine } = setup();
  assert.deepEqual(engine.command('prepareGoal'), { ok: true, key: 'reply.goalReady', vars: { player: 'A' } });
  assert.equal(engine.command('setCamera', { cameraId: 'cam-7' }).key, 'reply.camera');
  assert.equal(engine.get().cameraId, 'cam-7');
  const speed = engine.command('setSpeed', { speed: 0.5 });
  assert.equal(speed.key, 'reply.speed');
  assert.equal(speed.vars.n, 50);
  assert.equal(engine.command('play').key, 'reply.play');
  assert.equal(engine.outputSource, 'A');
  assert.equal(engine.command('live').key, 'reply.live');
  assert.equal(engine.outputSource, 'live');
  assert.equal(engine.command('nope').key, 'reply.unknown');
});

test('every visible text key has pt, en and es entries', () => {
  const keys = Object.keys(REPLAY_TEXTS);
  assert.ok(keys.length > 40);
  for (const key of keys) {
    const entry = REPLAY_TEXTS[key];
    for (const lang of ['pt', 'en', 'es']) assert.equal(typeof entry[lang], 'string', `${key} missing ${lang}`);
    assert.ok(entry.pt && entry.en && entry.es, `${key} has an empty translation`);
  }
  assert.equal(tReplay('reply.speed', { n: 50, player: 'A' }, 'en'), 'Speed 50% on player A.');
  assert.equal(txReplay({ pt: 'Azul', en: 'Blue', es: 'Azul' }, 'en'), 'Blue');
  assert.equal(txReplay({ pt: 'Azul', en: 'Blue' }, 'es'), 'Blue');
});

test('director command parser is data-driven and language neutral at the UI layer', () => {
  assert.equal(parseReplayCommand('volta ao vivo', 'pt').intent, 'live');
  assert.equal(parseReplayCommand('back to live', 'en').intent, 'live');
  assert.equal(parseReplayCommand('volver a en vivo', 'es').intent, 'live');
  assert.deepEqual(parseReplayCommand('câmera 3', 'pt').args, { cameraId: 'cam-3' });
  assert.deepEqual(parseReplayCommand('camera 8', 'en').args, { cameraId: 'cam-8' });
  assert.deepEqual(parseReplayCommand('roda a 50%', 'pt'), { intent: 'play', args: { speed: 0.5 } });
  assert.equal(parseReplayCommand('', 'pt').intent, 'empty');
  assert.ok(SPEEDS.includes(0.1) && SPEEDS.includes(2));
  assert.equal(TICK_MS, 1000 / 30);
});

test('event bus and services stay dependency-free', () => {
  const bus = new EventBus('m1');
  const seen = [];
  const off = bus.on('GOAL', (event) => seen.push(event.id));
  const goal = bus.emit({ type: 'GOAL', tick: 7 });
  assert.equal(goal.id, 'event-001');
  assert.deepEqual(seen, ['event-001']);
  off();
  bus.emit({ type: 'GOAL', tick: 8 });
  assert.equal(seen.length, 1);
  assert.equal(bus.latest('GOAL', 1)[0].tick, 8);
});
