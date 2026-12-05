import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPerfMonitor, scheduleIdle, cancelIdle, ringBuffer, DEFAULT_PERF } from '../src/ui/perf.js';

test('perf: monitor calcula fps e classifica qualidade', () => {
  let t = 0;
  const m = createPerfMonitor({ now: () => t });
  assert.equal(m.frame(0), null);
  for (let i = 1; i <= 30; i++) { t += 16; m.frame(); }
  const s = m.stats();
  assert.ok(s.fps >= 58 && s.fps <= 63, JSON.stringify(s));
  assert.equal(s.quality, 'good');
  assert.equal(s.samples, 30);
});

test('perf: fps baixo reduz escala adaptativa', () => {
  let t = 0;
  const m = createPerfMonitor({ now: () => t });
  m.frame(0);
  for (let i = 1; i <= 20; i++) { t += 80; m.frame(); }
  assert.equal(m.stats().quality, 'critical');
  const a = m.adaptiveScale({ width: 1600, height: 900 });
  assert.equal(a.factor, 0.6);
  assert.equal(a.width, 960);
  assert.ok(a.height >= 180);
});

test('perf: pausa, retoma e reset', () => {
  let t = 0;
  const m = createPerfMonitor({ now: () => t });
  m.frame(0); m.pause();
  t += 100; assert.equal(m.frame(), null);
  m.resume(); t += 16; m.frame(); t += 16; m.frame();
  assert.equal(m.stats().samples, 1);
  m.reset();
  assert.equal(m.stats().quality, 'unknown');
});

test('perf: scheduleIdle executa com setTimeout e pode cancelar', () => {
  const calls = [];
  const win = { setTimeout: (fn) => { calls.push(fn); return 7; }, clearTimeout: () => calls.pop() };
  const id = scheduleIdle(() => calls.push('run'), win);
  assert.equal(id, 7);
  cancelIdle(id, win);
  assert.equal(calls.length, 0);
});

test('perf: ringBuffer mantém capacidade e ordem', () => {
  const r = ringBuffer(3);
  r.push('a'); r.push('b'); r.push('c'); r.push('d');
  assert.deepEqual(r.all(), ['b', 'c', 'd']);
  assert.equal(r.last(), 'd');
  r.clear(); assert.equal(r.size(), 0);
});

test('perf: config padrão não é mutável por cópia', () => {
  const m = createPerfMonitor({ config: { fpsTarget: 30 } });
  assert.equal(m.config.fpsTarget, 30);
  assert.equal(DEFAULT_PERF.fpsTarget, 60);
});
