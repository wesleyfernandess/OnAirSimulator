import test from 'node:test';
import assert from 'node:assert/strict';
import { SnapshotRingBuffer } from '../simulador-replay/src/recording/ring-buffer.js';

function fill(buffer, from, to) {
  for (let tick = from; tick <= to; tick += 1) {
    const frame = new Float32Array(buffer.stride);
    frame[0] = tick;
    buffer.push(tick, frame);
  }
}

test('buffer circular expira estados antigos e mantém os recentes', () => {
  const buffer = new SnapshotRingBuffer({ stride: 3, seconds: 2, tickRate: 3 });
  assert.equal(buffer.capacity, 6);
  fill(buffer, 1, 10);
  assert.equal(buffer.oldestTick, 5);
  assert.equal(buffer.newestTick, 10);
  assert.equal(buffer.get(4), null);
  assert.equal(buffer.get(5)[0], 5);
  assert.equal(buffer.get(10)[0], 10);
  assert.equal(buffer.stats().count, 6);
});

test('evento fixado sobrevive ao avanço do buffer circular', () => {
  const buffer = new SnapshotRingBuffer({ stride: 2, seconds: 2, tickRate: 3 });
  fill(buffer, 1, 8);
  const pinned = buffer.pinEvent('event-goal', 5, 7);
  assert.equal(pinned.ticks.length, 3);
  fill(buffer, 9, 30);
  assert.equal(buffer.get(6), null);
  assert.equal(buffer.getPinned('event-goal', 6)[0], 6);
  assert.equal(buffer.getPinned('event-goal', 8), null);
  assert.equal(buffer.stats().pinnedEvents, 1);
  buffer.clearPinned('event-goal');
  assert.equal(buffer.getPinned('event-goal', 6), null);
});

test('reconstrução por estado permite qualquer quadro do intervalo fixado', () => {
  const buffer = new SnapshotRingBuffer({ stride: 4, seconds: 4, tickRate: 4 });
  fill(buffer, 1, 16);
  buffer.pinEvent('e1', 10, 14);
  fill(buffer, 17, 40);
  const frames = [];
  for (let tick = 10; tick <= 14; tick += 1) frames.push(buffer.getPinned('e1', tick)[0]);
  assert.deepEqual(frames, [10, 11, 12, 13, 14]);
});

test('buffer rejeita snapshot com stride incompatível', () => {
  const buffer = new SnapshotRingBuffer({ stride: 5, seconds: 1, tickRate: 30 });
  assert.throws(() => buffer.push(1, new Float32Array(4)), /stride/);
});
