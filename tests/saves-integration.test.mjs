import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { migrateSave, SAVE_VERSION } from '../src/data/saves.js';
import { filterCatalogByCareer, equipmentUnlockedFor } from '../src/data/unlocks.js';
import { EQUIPMENT } from '../src/data/equipment.js';

const app = readFileSync(new URL('../src/ui/app.js', import.meta.url), 'utf8');

test('bootstrap usa migrateSave e grava versão atualizada', () => {
  assert.match(app, /migrateSave\(raw\)/);
  assert.match(app, /raw\.version !== SAVE_VERSION/);
  const migrated = migrateSave({ version: 1, xp: '999', phases: { f1: 2 } });
  assert.equal(migrated.version, SAVE_VERSION);
  assert.equal(typeof migrated.xp, 'number');
  assert.equal(Number.isFinite(migrated.xp), true);
  assert.equal(migrated.phases.f1.bestStars, 2);
});

test('migrateSave não destrói progresso e é idempotente', () => {
  const raw = { version: 1, xp: 500, money: 120, cards: 2, phases: { f2: { stars: 3, profit: 40 } } };
  const once = migrateSave(raw);
  assert.deepEqual(migrateSave(once), once);
  assert.equal(once.phases.f2.bestStars, 3);
  assert.equal(once.phases.f2.bestProfit, 40);
  assert.equal(once.money, 120);
  assert.equal(raw.version, 1);
});

test('catálogo da UI respeita desbloqueio por cargo, sem quebrar treino', () => {
  assert.match(app, /equipmentUnlockedFor\(C, e, level\)/);
  const begin = { version: SAVE_VERSION, xp: 0, cards: 1, phases: {} };
  const report = filterCatalogByCareer(EQUIPMENT.slice(0, 40), begin, 1);
  assert.ok(report.length > 0);
  assert.ok(report.length <= 40);
  assert.equal(equipmentUnlockedFor(begin, 'cam-fixa', 1), true);
});

test('mesclagem de nuvem preserva o melhor resultado de cada lado', async () => {
  const { mergeCloudProgress } = await import('../src/data/saves.js');
  const local = migrateSave({ version: 1, xp: 100, phases: { f1: 1 } });
  const remote = migrateSave({ version: 2, xp: 250, phases: { f2: 2 } });
  const merged = mergeCloudProgress(local, { career: remote });
  assert.equal(merged.xp, 250);
  assert.ok(merged.phases.f1 && merged.phases.f2);
  assert.equal(merged.version, SAVE_VERSION);
});
