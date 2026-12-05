// Testes da Academia: exercícios, soluções e progressão. Roda junto com npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import {
  ACADEMY, exerciseById, exerciseIndex, nextExercise,
  freshAcademyState, evaluateAcademy, applyAcademySolution,
} from '../src/data/academy.js';

test('academia: ids únicos, conteúdo obrigatório e pelo menos 6 exercícios', () => {
  assert.ok(ACADEMY.length >= 6, 'a Academia precisa de pelo menos 6 exercícios');
  const ids = new Set();
  for (const ex of ACADEMY) {
    assert.ok(ex.id && !ids.has(ex.id), `id repetido: ${ex.id}`);
    ids.add(ex.id);
    assert.ok(ex.title && ex.goal && ex.hint, `${ex.id}: título/objetivo/dica ausente`);
    assert.ok(Array.isArray(ex.steps) && ex.steps.length >= 1, `${ex.id}: sem passos`);
    assert.ok(Array.isArray(ex.success) && ex.success.length >= 1, `${ex.id}: sem itens de sucesso`);
    assert.ok(Array.isArray(ex.solution) && ex.solution.length >= 1, `${ex.id}: sem solução`);
    for (const s of ex.success) {
      assert.ok(s.id && s.label && typeof s.test === 'function', `${ex.id}/${s.id}: item inválido`);
    }
  }
});

test('academia: equipamentos existem no catálogo e a bancada inicial é uma cópia', () => {
  for (const ex of ACADEMY) {
    const state = freshAcademyState(ex);
    assert.equal(state.devices.length, ex.devices.length);
    for (const d of state.devices) assert.ok(CATALOG[d.type], `${ex.id}: equipamento inexistente (${d.type})`);
    const snapshot = JSON.stringify(ex);
    state.devices.push({ uid: 'x', type: 'cam-fixa', x: 0, y: 0 });
    state.cables.push({ id: 'x' });
    assert.equal(JSON.stringify(ex), snapshot, `${ex.id}: freshAcademyState mutou a definição`);
  }
});

test('academia: toda solução de referência passa em canConnect e em todos os itens', () => {
  for (const ex of ACADEMY) {
    const initial = freshAcademyState(ex);
    const before = evaluateAcademy(CATALOG, initial, ex);
    assert.equal(before.reqs.length, ex.success.length);
    const solved = applyAcademySolution(CATALOG, initial, ex);
    const ev = evaluateAcademy(CATALOG, solved, ex);
    for (const r of ev.reqs) assert.ok(r.ok, `${ex.id}: falhou ${r.label}`);
    assert.equal(ev.allOk, true, `${ex.id}: solução não conclui o exercício`);
  }
});

test('academia: progressão por exercício e último devolve null', () => {
  for (let i = 0; i < ACADEMY.length; i++) {
    const ex = ACADEMY[i];
    const next = nextExercise(ex.id);
    if (i === ACADEMY.length - 1) assert.equal(next, null, `${ex.id}: último exercício tem próximo`);
    else assert.equal(next.id, ACADEMY[i + 1].id, `${ex.id}: próximo incorreto`);
    assert.equal(exerciseIndex(ex.id), i);
    assert.equal(exerciseById(ex.id).id, ex.id);
  }
  assert.equal(exerciseById('nao-existe'), null);
  assert.equal(nextExercise('nao-existe'), null);
});
