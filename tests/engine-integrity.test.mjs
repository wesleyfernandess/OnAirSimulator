import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectedInput, selectedPort, programOutput, computeActive, onAir, evaluate, bill, applyResult } from '../src/engine/graph.js';
import { carriesProgram, carriesSignal, POWER, CONTROL, UTILITY } from '../src/data/ports.js';
import { REFERENCES, ALTERNATIVES } from '../src/data/solutions.js';

const camDef = (id) => ({ id, name: id, price: 1, ports: [{ id: 'out-sdi-1', dir: 'out', type: 'sdi' }], roles: ['camera'] });
const state = {
  devices: [
    { uid: 'c1', type: 'cam-a', x: 0, y: 0 },
    { uid: 'c2', type: 'cam-b', x: 0, y: 50 },
    { uid: 'sw', type: 'switcher', x: 100, y: 0 },
  ],
  cables: [
    { id: 'w1', from: { uid: 'c1', port: 'out-sdi-1' }, to: { uid: 'sw', port: 'in-sdi-1' }, type: 'sdi' },
    { id: 'w2', from: { uid: 'c2', port: 'out-sdi-1' }, to: { uid: 'sw', port: 'in-sdi-2' }, type: 'sdi' },
  ],
  selected: { sw: { uid: 'c2', port: 'out-sdi-1' } },
};
const catalog = {
  'cam-a': camDef('cam-a'), 'cam-b': camDef('cam-b'),
  switcher: { id: 'switcher', name: 'Switcher', price: 2, roles: ['mixer'], ports: [
    { id: 'in-sdi-1', dir: 'in', type: 'sdi' }, { id: 'in-sdi-2', dir: 'in', type: 'sdi' },
  ] },
};

test('monitor: duas câmeras com a mesma porta não colidem (B01)', () => {
  assert.deepEqual(selectedInput(state, 'sw', catalog), { uid: 'c2', port: 'out-sdi-1' });
  assert.equal(selectedPort(state, 'sw', catalog), 'in-sdi-2');
});

test('referências e alternativas não reutilizam portas (B02)', () => {
  const suites = [['REFERÊNCIA', REFERENCES], ['ALTERNATIVA', ALTERNATIVES]];
  for (const [kind, suite] of suites) {
    for (const [phaseId, fn] of Object.entries(suite)) {
      if (typeof fn !== 'function') continue;
      const seen = new Set();
      const { cables = [] } = fn() || {};
      for (const c of cables) {
        for (const end of [c.from, c.to]) {
          const key = `${end.uid}|${end.port}`;
          assert.equal(seen.has(key), false, `${kind} ${phaseId}: porta duplicada ${key}`);
          seen.add(key);
        }
      }
    }
  }
});

test('rota de programa fantasma é ignorada (B04)', () => {
  const ghost = { ...state, routes: { sw: { program: { uid: 'cam-fantasma', port: 'out-sdi-1' } } } };
  // O fantasma não pode sequestrar a saída: o motor volta à primeira fonte real.
  assert.deepEqual(programOutput(ghost, 'sw', catalog), { uid: 'c1', port: 'out-sdi-1' });
  const real = { ...state, routes: { sw: { program: { uid: 'c2', port: 'out-sdi-1' } } } };
  assert.deepEqual(programOutput(real, 'sw', catalog), { uid: 'c2', port: 'out-sdi-1' });
});

test('tipo de equipamento inexistente não derruba o motor (B06)', () => {
  const broken = { devices: [...state.devices, { uid: 'x', type: 'tipo-fantasma', x: 9, y: 9 }], cables: [], selected: {} };
  assert.doesNotThrow(() => computeActive(catalog, broken));
  assert.doesNotThrow(() => onAir(catalog, broken));
  assert.doesNotThrow(() => bill(catalog, broken));
  assert.doesNotThrow(() => evaluate(catalog, broken, { requirements: [] }));
});

test('carreira não aceita valores não finitos vindos de save/import (S-08)', () => {
  const r = applyResult({ xp: 0, money: 0, cards: 1, phases: {} }, 'f', {
    stars: Infinity, onAir: true, profit: NaN,
  });
  const json = JSON.stringify(r.career);
  assert.ok(!json.includes('null'));
  assert.ok(Number.isFinite(r.career.xp));
  assert.ok(Number.isFinite(r.career.money));
  assert.equal(typeof r.career.phases.f.bestProfit, 'number');
});

test('PoE e phantom não carregam programa; controle continua fora (B07)', () => {
  for (const type of POWER) assert.equal(carriesProgram(type), false, `${type}`);
  for (const type of CONTROL) assert.equal(carriesProgram(type), false, `${type}`);
  for (const type of UTILITY) assert.equal(carriesProgram(type), false, `${type}`);
  assert.equal(carriesSignal('hdmi'), true);
  assert.equal(carriesSignal('poe'), false);
});
