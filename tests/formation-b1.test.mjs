import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OPERATOR } from '../src/data/operator.js';
import { BRIEFINGS } from '../src/data/briefings.js';

const tr = (v, where) => {
  assert.ok(v && typeof v === 'object' && !Array.isArray(v), `${where}: nao e traducao`);
  for (const c of ['pt', 'en', 'es']) assert.ok(typeof v[c] === 'string' && v[c].trim(), `${where}: falta ${c}`);
};

test('formacao B1-B2: duas fases com ids estaveis', () => {
  assert.deepEqual(OPERATOR.map((p) => p.id), ['b1-gravacao', 'b2-reuniao']);
  assert.equal(new Set(OPERATOR.map((p) => p.id)).size, 2);
  assert.equal(OPERATOR[0].local, true);
  assert.deepEqual(OPERATOR[1].venue, ['local-tomada', 'local-internet', 'local-telao']);
});

test('formacao B1-B2: todo texto visivel em pt/en/es', () => {
  for (const p of OPERATOR) {
    for (const k of ['title', 'client', 'chapter', 'skill', 'summary']) tr(p[k], `${p.id}.${k}`);
    for (const r of p.rundown) { tr(r[1], `${p.id}.rundown.${r[0]}`); tr(r[2], `${p.id}.rundown.${r[0]}.desc`); }
    for (const [i, n] of p.notes.entries()) tr(n, `${p.id}.notes.${i}`);
    for (const [i, c] of p.coach.entries()) tr(c, `${p.id}.coach.${i}`);
    for (const r of p.requirements) { tr(r.label, `${p.id}.${r.id}.label`); tr(r.hint, `${p.id}.${r.id}.hint`); }
  }
});

test('formacao B1-B2: requisitos usam apenas o DSL existente', () => {
  const known = new Set(['reach', 'monitor', 'allActive', 'count', 'perRole', 'fed', 'via', 'shows', 'through', 'bypass', 'budget']);
  for (const p of OPERATOR) for (const r of p.requirements) {
    assert.ok(known.has(r.check.type), `${p.id}.${r.id}: tipo ${r.check.type} desconhecido`);
    assert.ok(r.check.type === 'allActive' || r.check.type === 'budget' || r.check.role, `${p.id}.${r.id}: sem role`);
  }
});

test('formacao B1-B2: fases registradas no catalogo de briefings', () => {
  for (const p of OPERATOR) {
    const b = BRIEFINGS.find((x) => x.id === p.id);
    assert.ok(b, `${p.id} ausente em BRIEFINGS`);
    assert.deepEqual(b.title, p.title);
    assert.equal(b.requirements.length, p.requirements.length);
  }
});

test('formacao B1-B2: modulo registrado no hub e exposto ao onboarding', async () => {
  await import('../src/ui/formation-b1.js');
  assert.ok(globalThis.onairB1, 'onairB1 ausente');
  assert.equal(typeof globalThis.onairB1.open, 'function');
  assert.deepEqual(globalThis.onairB1.phases.map((p) => p.id), ['b1-gravacao', 'b2-reuniao']);
  assert.ok(globalThis.onairFormationModules.some((m) => m.id === 'b1'));
  assert.equal(globalThis.onairB1.start('fase-inexistente'), false);
});
