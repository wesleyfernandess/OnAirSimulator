import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION, saveVersion, migrateSave, mergeCloudProgress } from '../src/data/saves.js';

test('save v1 é migrado para v3 sem perder progresso', () => {
  const raw = { version: 1, xp: '500', money: 120, cards: 2, phases: { f1: { stars: 3 } } };
  const out = migrateSave(raw);
  assert.equal(out.version, SAVE_VERSION);
  assert.equal(typeof out.xp, 'number');
  assert.equal(out.phases.f1.bestStars, 3);
  assert.equal(raw.version, 1);
});

test('migração é idempotente e aceita save corrompido', () => {
  const once = migrateSave({ phases: { f1: 2 } });
  assert.deepEqual(migrateSave(once), once);
  assert.equal(Number.isFinite(migrateSave(null).xp), true);
});

test('mesclagem com nuvem preserva o melhor de cada lado', () => {
  const local = migrateSave({ version: 1, xp: 100, phases: { f1: 1 } });
  const remote = migrateSave({ version: 2, xp: 250, phases: { f2: 2 } });
  const merged = mergeCloudProgress(local, { career: remote });
  assert.equal(merged.xp, 250);
  assert.ok(merged.phases.f1 && merged.phases.f2);
});
