import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';

const IDS = ['mic-dinamico-cardiode', 'mic-condensador-palco', 'mesa-analogica-16', 'caixa-ativa-10'];

test('catalogo de audio: equipamentos publicados', () => {
  for (const id of IDS) assert.ok(CATALOG[id], `${id} ausente`);
});

test('catalogo de audio: portas e traduÃ§Ãµes', () => {
  for (const id of IDS) {
    const e = CATALOG[id];
    assert.ok(e.name.pt && e.name.en && e.name.es, `${id}: nome incompleto`);
    assert.ok(e.desc.pt && e.desc.en && e.desc.es, `${id}: descriÃ§Ã£o incompleta`);
    assert.ok(Array.isArray(e.ports) && e.ports.length > 0, `${id}: sem portas`);
    for (const p of e.ports) {
      assert.ok(p.id && p.dir && p.type, `${id}: porta invÃ¡lida`);
      assert.ok(p.label.pt && p.label.en && p.label.es, `${id}/${p.id}: rÃ³tulo incompleto`);
    }
  }
});

test('catalogo de audio: sem duplicaÃ§Ã£o de ids', () => {
  const all = Object.keys(CATALOG);
  assert.equal(new Set(all).size, all.length);
});

