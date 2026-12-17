import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carriesProgram, carriesSignal, POWER, CONTROL, UTILITY } from '../src/data/ports.js';

test('alimentação, controle e utilitários não são caminho de programa', () => {
  for (const type of [...POWER, ...CONTROL, ...UTILITY]) {
    assert.equal(carriesProgram(type), false, type);
    assert.equal(carriesSignal(type), false, type);
  }
  for (const type of ['hdmi', 'sdi', 'xlr', 'rj45', 'ndi', 'dante']) {
    assert.equal(carriesSignal(type), true, type);
  }
});
