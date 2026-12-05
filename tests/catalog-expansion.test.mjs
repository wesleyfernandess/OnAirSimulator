// Prova de que a expansão do catálogo é real e integrada ao motor:
// 253 itens novos em três módulos, total de 420, sem ids repetidos e com taxonomia válida.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUIPMENT, CATALOG } from '../src/data/equipment.js';
import { EXTRA_EQUIPMENT_A } from '../src/data/equipment-extra-a.js';
import { EXTRA_EQUIPMENT_B } from '../src/data/equipment-extra-b.js';
import { EXTRA_EQUIPMENT_C } from '../src/data/equipment-extra-c.js';
import { PORTS } from '../src/data/ports.js';
import { ROLES } from '../src/data/roles.js';
import { departmentById, categoryById } from '../src/data/taxonomy.js';

const EXTRAS = [...EXTRA_EQUIPMENT_A, ...EXTRA_EQUIPMENT_B, ...EXTRA_EQUIPMENT_C];

test('catálogo expandido: 420 itens, 253 novos e 5 fixos', () => {
  assert.equal(EXTRA_EQUIPMENT_A.length, 85);
  assert.equal(EXTRA_EQUIPMENT_B.length, 84);
  assert.equal(EXTRA_EQUIPMENT_C.length, 84);
  assert.equal(EXTRAS.length, 253);
  assert.equal(EQUIPMENT.length, 420);
  assert.equal(EQUIPMENT.filter((e) => !e.fixed).length, 415);
  assert.equal(EQUIPMENT.filter((e) => e.fixed).length, 5);
  assert.equal(Object.keys(CATALOG).length, 420);
});

test('catálogo expandido: ids únicos contra a base e entre os lotes', () => {
  const seen = new Set();
  for (const e of EQUIPMENT) {
    assert.ok(!seen.has(e.id), `id repetido: ${e.id}`);
    seen.add(e.id);
  }
  for (const e of EXTRAS) {
    assert.ok(CATALOG[e.id], `item não integrado: ${e.id}`);
    assert.equal(CATALOG[e.id].name, e.name, `${e.id}: CATALOG divergente`);
  }
  assert.equal(seen.size, 420);
});

test('catálogo expandido: contrato, portas, roles e taxonomia', () => {
  const ids = new Set(EXTRAS.map((e) => e.id));
  for (const e of EXTRAS) {
    assert.ok(ids.has(e.id));
    assert.match(e.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/i, `${e.id}: id fora do kebab-case`);
    assert.ok(e.name && e.desc, `${e.id}: texto ausente`);
    assert.ok(Number.isFinite(e.price) && e.price >= 0, `${e.id}: preço inválido`);
    assert.ok(!e.fixed, `${e.id}: expansão não pode criar fixo`);
    assert.ok(Array.isArray(e.ports) && e.ports.length >= 0, `${e.id}: portas ausentes`);
    for (const p of e.ports) {
      assert.ok(PORTS[p.type], `${e.id}: porta inexistente ${p.type}`);
      if (p.req) assert.ok(['ac', 'pilha', 'lente'].includes(p.type), `${e.id}: req inválido ${p.type}`);
    }
    for (const r of e.roles || []) assert.ok(ROLES[r], `${e.id}: role não documentado ${r}`);
    const dep = departmentById(e.department);
    assert.ok(dep, `${e.id}: departamento inválido ${e.department}`);
    const cat = categoryById(e.department, e.category);
    assert.ok(cat, `${e.id}: categoria inválida ${e.category}`);
    assert.ok(cat.subcategories.includes(e.subcategory), `${e.id}: subcategoria inválida ${e.subcategory}`);
  }
});

test('catálogo expandido: itens de sinal têm entrada ou saída coerente', () => {
  for (const e of EXTRAS) {
    const signal = e.ports.filter((p) => !['ac', 'pilha', 'lente'].includes(p.type));
    if (!signal.length) continue;
    assert.ok(signal.some((p) => p.dir === 'out') || signal.some((p) => p.dir === 'in'), `${e.id}: sinal sem direção`);
  }
});
