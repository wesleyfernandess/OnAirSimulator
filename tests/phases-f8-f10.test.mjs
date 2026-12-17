import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRIEFINGS } from '../src/data/briefings.js';
import { REFERENCES } from '../src/data/solutions.js';
import { PHASES_F8_F10 } from '../src/data/phases-f8-f10.js';
import { CATALOG } from '../src/data/equipment.js';
import { evaluate, bill, applyDifficulty, findProblem } from '../src/engine/graph.js';

const IDS = ['f8-camara', 'f9-telejornal', 'f10-debate'];
const tr = (v, where) => {
  assert.ok(v && typeof v === 'object' && !Array.isArray(v), `${where}: não é tradução`);
  for (const c of ['pt', 'en', 'es']) assert.ok(typeof v[c] === 'string' && v[c].trim(), `${where}: falta ${c}`);
};

test('F8-F10: três fases registradas uma única vez', () => {
  assert.deepEqual(PHASES_F8_F10.map((p) => p.id), IDS);
  for (const id of IDS) assert.equal(BRIEFINGS.filter((b) => b.id === id).length, 1, id);
});

test('F8-F10: contexto, orçamento e i18n completo', () => {
  for (const p of PHASES_F8_F10) {
    for (const k of ['title', 'chapter', 'client', 'summary']) tr(p[k], `${p.id}.${k}`);
    assert.ok(p.budget > 0, `${p.id}: sem verba`);
    assert.ok(p.venue === undefined || p.venue.length > 0, `${p.id}: venue inválido`);
    for (const [i, r] of p.rundown.entries()) { assert.ok(r[0]); tr(r[1], `${p.id}.rundown${i}.a`); tr(r[2], `${p.id}.rundown${i}.b`); }
    for (const [i, n] of p.notes.entries()) tr(n, `${p.id}.notes${i}`);
    for (const r of p.requirements) { tr(r.label, `${p.id}.${r.id}.label`); tr(r.hint, `${p.id}.${r.id}.hint`); }
    for (const v of [...p.notes, ...p.rundown.flatMap((r) => [r[1], r[2]]), ...p.requirements.flatMap((r) => [r.label, r.hint])]) {
      for (const c of ['pt', 'en', 'es']) assert.ok(!/\$\s?\d/.test(v[c]), `${p.id}: valor de verba em texto (${c})`);
    }
  }
});

test('F8-F10: solução de referência aprovada em todas as dificuldades', () => {
  for (const id of IDS) {
    const b = BRIEFINGS.find((x) => x.id === id);
    assert.equal(typeof REFERENCES[id], 'function', `${id}: sem referência`);
    const s = REFERENCES[id]();
    assert.equal(findProblem(CATALOG, s, b), null, `${id}: findProblem`);
    const r = evaluate(CATALOG, s, b);
    assert.ok(r.reqs.every((q) => q.ok), `${id}: ${r.reqs.filter((q) => !q.ok).map((q) => q.id).join(',')}`);
    assert.ok(bill(CATALOG, s).total <= b.budget, `${id}: acima da verba`);
    for (const d of ['facil', 'normal', 'profissional']) {
      const P = applyDifficulty(b, d);
      assert.ok(evaluate(CATALOG, s, P).reqs.every((q) => q.ok), `${id}/${d}`);
    }
  }
});

test('F8-F10: montagem incorreta não é aprovada', () => {
  for (const id of IDS) {
    const b = BRIEFINGS.find((x) => x.id === id);
    const s = REFERENCES[id]();
    const before = evaluate(CATALOG, s, b).reqs.filter((q) => q.ok).length;
    // Cabo de energia da tomada removido: alimentação e requisitos dependentes falham.
    s.cables = s.cables.filter((c) => c.type !== 'ac');
    const after = evaluate(CATALOG, s, b).reqs.filter((q) => q.ok).length;
    assert.ok(after < before, `${id}: sem energia ainda aprovou`);
  }
});

test('F8-F10: equipamento obrigatório ausente falha', () => {
  for (const id of IDS) {
    const b = BRIEFINGS.find((x) => x.id === id);
    const s = REFERENCES[id]();
    const vital = b.requirements.find((r) => r.check.type === 'reach' && r.check.role === 'camera');
    assert.ok(vital, `${id}: sem requisito de câmera`);
    s.devices = s.devices.filter((d) => !['cam-fixa', 'cam-ptz', 'cam-broadcast'].includes(d.type));
    const r = evaluate(CATALOG, s, b);
    assert.ok(r.reqs.some((q) => !q.ok), `${id}: sem câmeras ainda aprovou`);
  }
});
