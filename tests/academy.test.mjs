// Testes da Academia: exercícios, soluções e progressão. Roda junto com npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import {
  ACADEMY, exerciseById, exerciseIndex, nextExercise,
  freshAcademyState, evaluateAcademy, applyAcademySolution,
} from '../src/data/academy.js';
import { loadProgress, recordAttempt, recordSuccess } from '../src/ui/academy.js';

const ORIGINAL_IDS = ['energia-camera', 'sinal-hdmi', 'captura-usb', 'camera-longe-sdi', 'retorno-fone', 'regua-energia'];

test('academia: exercícios compatíveis com o catálogo instalado, ids únicos e os 6 originais preservados', () => {
  assert.ok(ACADEMY.length >= 20, 'a Academia precisa de pelo menos 20 exercícios compatíveis');
  const ids = new Set();
  for (const ex of ACADEMY) {
    assert.ok(ex.id && !ids.has(ex.id), `id repetido: ${ex.id}`);
    ids.add(ex.id);
    assert.ok(ex.title && ex.goal && ex.hint, `${ex.id}: título/objetivo/dica ausente`);
    assert.ok(Array.isArray(ex.steps) && ex.steps.length >= 1, `${ex.id}: sem passos`);
    assert.ok(Array.isArray(ex.success) && ex.success.length >= 1, `${ex.id}: sem itens de sucesso`);
    assert.ok(ex.success.length <= 3, `${ex.id}: mais de 3 itens de sucesso (foco didático)`);
    assert.ok(Array.isArray(ex.solution) && ex.solution.length >= 1, `${ex.id}: sem solução`);
    const successIds = new Set();
    for (const s of ex.success) {
      assert.ok(s.id && !successIds.has(s.id), `${ex.id}: id de sucesso repetido (${s.id})`);
      successIds.add(s.id);
      assert.ok(s.label && typeof s.test === 'function', `${ex.id}/${s.id}: item inválido`);
    }
  }
  for (const id of ORIGINAL_IDS) assert.ok(ids.has(id), `id original perdido: ${id}`);
});

test('academia: equipamentos, portas e cabos existem no catálogo', () => {
  const port = (type, id) => CATALOG[type]?.ports.find((p) => p.id === id);
  const uidType = (ex, uid) => {
    const d = ex.devices.find((x) => x.uid === uid);
    assert.ok(d, `${ex.id}: uid desconhecido (${uid})`);
    return d.type;
  };

  for (const ex of ACADEMY) {
    const uids = new Set();
    for (const d of ex.devices) {
      assert.ok(CATALOG[d.type], `${ex.id}: equipamento inexistente (${d.type})`);
      assert.ok(!uids.has(d.uid), `${ex.id}: uid repetido (${d.uid})`);
      uids.add(d.uid);
    }
    // Cabos que já vêm montados: saída -> entrada, do mesmo tipo.
    for (const c of ex.cables || []) {
      const a = port(uidType(ex, c.from.uid), c.from.port);
      const b = port(uidType(ex, c.to.uid), c.to.port);
      assert.ok(a && b, `${ex.id}: cabo inicial com porta inexistente`);
      assert.equal(a.dir, 'out', `${ex.id}: cabo inicial precisa sair de uma saída`);
      assert.equal(b.dir, 'in', `${ex.id}: cabo inicial precisa entrar numa entrada`);
      assert.equal(a.type, b.type, `${ex.id}: cabo inicial com tipos diferentes`);
    }
  }
});

test('academia: bancada inicial é uma cópia e ainda não está resolvida', () => {
  for (const ex of ACADEMY) {
    const state = freshAcademyState(ex);
    assert.equal(state.devices.length, ex.devices.length);
    const before = evaluateAcademy(CATALOG, state, ex);
    assert.equal(before.reqs.length, ex.success.length);
    assert.equal(before.allOk, false, `${ex.id}: já começa concluído (não ensina nada)`);
    const snapshot = JSON.stringify(ex);
    state.devices.push({ uid: 'x', type: 'cam-fixa', x: 0, y: 0 });
    state.cables.push({ id: 'x' });
    assert.equal(JSON.stringify(ex), snapshot, `${ex.id}: freshAcademyState mutou a definição`);
  }
});

test('academia: toda solução de referência passa em canConnect e em todos os itens', () => {
  for (const ex of ACADEMY) {
    const initial = freshAcademyState(ex);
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

test('academia: progresso usa chave própria e não toca a carreira', () => {
  const store = new Map();
  const previous = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  try {
    const id = ACADEMY[0].id;
    assert.deepEqual(loadProgress(), { version: 1, completed: {}, attempts: {} });
    recordAttempt(id);
    const p = recordSuccess(id);
    assert.equal(p.attempts[id], 1);
    assert.ok(p.completed[id]?.at, 'sucesso não foi registrado');
    assert.deepEqual([...store.keys()], ['onair-academia-v1'], 'a Academia só pode gravar na própria chave');
    assert.equal(store.has('onair-carreira-v1'), false, 'a Academia não pode tocar a carreira');
    const saved = JSON.parse(store.get('onair-academia-v1'));
    assert.deepEqual(Object.keys(saved).sort(), ['attempts', 'completed', 'version']);
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});
