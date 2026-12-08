import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';

const IDS = ['switch-rede-poe-8', 'cam-ptz-ndi', 'conv-ndi-hdmi'];

test('catalogo complementar adiciona tres equipamentos sem duplicar', () => {
  for (const id of IDS) assert.ok(CATALOG[id], `${id} ausente`);
  assert.equal(Object.keys(CATALOG).filter((k) => IDS.includes(k)).length, 3);
});

test('catalogo complementar tem portas oficiais', () => {
  const has = (id, dir, type) => CATALOG[id].ports.some((p) => p.dir === dir && p.type === type);
  assert.equal(CATALOG['switch-rede-poe-8'].ports.filter((p) => p.dir === 'out' && p.type === 'poe').length, 8);
  assert.ok(has('switch-rede-poe-8', 'in', 'rj45'));
  assert.ok(has('cam-ptz-ndi', 'out', 'ndi'));
  assert.ok(has('conv-ndi-hdmi', 'in', 'ndi'));
  assert.ok(has('conv-ndi-hdmi', 'out', 'hdmi'));
});

test('catalogo complementar e trilingue', () => {
  for (const id of IDS) {
    for (const key of ['name', 'desc']) {
      assert.ok(CATALOG[id][key].pt && CATALOG[id][key].en && CATALOG[id][key].es, `${id}/${key}`);
    }
  }
});
