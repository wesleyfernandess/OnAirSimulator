import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, META_OFFSET } from '../simulador-replay/src/world/match.js';
import { SnapshotRingBuffer } from '../simulador-replay/src/recording/ring-buffer.js';
import { SNAPSHOT_STRIDE, TICK_RATE } from '../simulador-replay/src/core/constants.js';

// 30 MINUTOS SIMULADOS (não 30 minutos de relógio real): 54.000 ticks a 30 Hz.
// Verifica crescimento limitado, expiração, integridade e sobrevivência de eventos fixados.
test('sessão contínua de 30 minutos simulados mantém buffer estável', () => {
  const match = new Match({ seed: 'estabilidade-30min', scenario: 'auto' });
  const buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 60, tickRate: TICK_RATE });
  buffer.push(match.tick, match.snapshot());
  const heapBefore = process.memoryUsage().heapUsed;
  const totalTicks = 30 * 60 * TICK_RATE;
  for (let i = 0; i < totalTicks; i += 1) {
    match.step();
    buffer.push(match.tick, match.snapshot());
  }
  const heapAfter = process.memoryUsage().heapUsed;
  const stats = buffer.stats();

  assert.equal(match.tick, totalTicks);
  assert.equal(stats.count, stats.capacity);
  assert.equal(stats.newestTick, totalTicks);
  assert.equal(stats.oldestTick, totalTicks - stats.capacity + 1);
  assert.equal(buffer.get(stats.oldestTick - 1), null);
  assert.ok(buffer.get(stats.oldestTick));
  assert.equal(stats.bytes, 1800 * SNAPSHOT_STRIDE * 4);
  assert.ok(match.bus.events.length > 0);
  assert.ok(goalCount(match) >= 0);

  const pinned = buffer.pinEvent('event-long', totalTicks - 120, totalTicks - 60);
  // Avança mais que a janela de 60 s (1800 quadros) para expirar o trecho.
  for (let i = 0; i < 2000; i += 1) {
    match.step();
    buffer.push(match.tick, match.snapshot());
  }
  assert.equal(buffer.get(totalTicks - 100), null);
  assert.equal(buffer.getPinned('event-long', totalTicks - 100)[META_OFFSET], totalTicks - 100);
  assert.equal(pinned.ticks.length, 61);

  const growthMb = (heapAfter - heapBefore) / (1024 * 1024);
  assert.ok(growthMb < 64, `crescimento de heap inesperado: ${growthMb.toFixed(1)} MB`);
  assert.ok(buffer.stats().pinnedEvents === 1);
  console.log(`30 min simulados: ${totalTicks} ticks, ${match.bus.events.length} eventos, heap +${growthMb.toFixed(1)} MB, buffer ${(stats.bytes / 1024).toFixed(0)} KB`);
});

function goalCount(match) {
  return match.bus.byType('GOAL').length;
}
