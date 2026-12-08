import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNewCareer, load, markDone } from '../src/ui/career-onboarding.js';

test('onboarding: carreira nova detectada sem save', () => {
  const old = globalThis.localStorage;
  const data = new Map();
  globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  assert.equal(isNewCareer(), true);
  data.set('onair-carreira-v1', JSON.stringify({ xp: 0 }));
  assert.equal(isNewCareer(), true);
  data.set('onair-carreira-v1', JSON.stringify({ xp: 120, phases: { f1: {} } }));
  assert.equal(isNewCareer(), false);
  globalThis.localStorage = old;
});

test('onboarding: progresso persistido e retomável', () => {
  const old = globalThis.localStorage;
  const data = new Map();
  globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  assert.equal(load().done, false);
  markDone();
  assert.equal(load().done, true);
  assert.ok(load().startedAt);
  globalThis.localStorage = old;
});
