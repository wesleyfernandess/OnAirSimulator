import test from 'node:test';
import assert from 'node:assert/strict';
import { loadProgress, recordResult, savePlaylist, isUnlocked, clearProgress } from '../simulador-replay/src/training/progress.js';

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key)
};

test('progresso local começa no nível 1 e registra aprovação', () => {
  clearProgress();
  assert.deepEqual(loadProgress().unlocked, [1]);
  assert.equal(isUnlocked(2), false);
  const progress = recordResult(1, { passed: true, score: 100 });
  assert.equal(progress.levels[1].score, 100);
  assert.ok(progress.unlocked.includes(2));
  assert.equal(isUnlocked(2), true);
});

test('falha não desbloqueia o próximo nível e nota menor não substitui recorde', () => {
  recordResult(2, { passed: false, score: 40 });
  assert.equal(isUnlocked(3), false);
  recordResult(2, { passed: true, score: 80 });
  recordResult(2, { passed: true, score: 60 });
  assert.equal(loadProgress().levels[2].score, 80);
  assert.ok(isUnlocked(3));
});

test('playlist persistida guarda metadados compactos, sem frames', () => {
  const saved = savePlaylist('Gols', [{ id: 'event-1', type: 'GOAL', name: 'Gol', inTick: 10, outTick: 90, cameraId: 'cam-3', speed: 0.5, frames: 'nao deve entrar' }]);
  const list = loadProgress().playlists;
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'Gols');
  assert.equal(list[0].events[0].cameraId, 'cam-3');
  assert.equal(list[0].events[0].frames, undefined);
  assert.ok(saved.id.startsWith('pl-'));
  clearProgress();
  assert.equal(loadProgress().playlists.length, 0);
});
