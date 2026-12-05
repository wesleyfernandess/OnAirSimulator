// Testes do Plantão SOS: vinte chamados determinísticos, falha plantada e correção de referência.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import {
  SOS, SOS_MODE, sosById, sosIndex, sosCount, nextSos,
  freshSosState, evaluateSos, applySosFix,
} from '../src/data/sos.js';

const CATEGORIES = ['energia', 'vídeo', 'áudio', 'captura', 'rede', 'distribuição', 'comunicação', 'configuração'];

test('sos: vinte chamados com id único, conteúdo obrigatório e sem carreira', () => {
  assert.equal(SOS_MODE.noCareer, true);
  assert.equal(SOS.length, 20, `o modo SOS precisa de exatamente 20 chamados (tem ${SOS.length})`);
  assert.equal(sosCount(), SOS.length);
  const ids = new Set();
  for (const c of SOS) {
    assert.ok(c.id && !ids.has(c.id), `id repetido: ${c.id}`);
    ids.add(c.id);
    assert.ok(CATEGORIES.includes(c.category), `${c.id}: categoria desconhecida (${c.category})`);
    assert.ok(c.title && c.client && c.symptom && c.hint, `${c.id}: título/cliente/sintoma/dica ausente`);
    assert.ok(Number.isFinite(c.minutes) && c.minutes > 0, `${c.id}: duração inválida`);
    assert.ok(Array.isArray(c.devices) && c.devices.length >= 2, `${c.id}: bancada vazia`);
    assert.ok(Array.isArray(c.cables) && c.cables.length >= 1, `${c.id}: sem cabos iniciais`);
    assert.ok(Array.isArray(c.checks) && c.checks.length >= 1, `${c.id}: sem itens de sucesso`);
    assert.ok(Array.isArray(c.fix?.wires) && c.fix.wires.length >= 1, `${c.id}: sem correção de referência`);
    for (const k of c.checks) assert.ok(k.id && k.label && typeof k.test === 'function', `${c.id}/${k.id}: item inválido`);
  }
});

test('sos: as oito famílias de diagnóstico estão cobertas', () => {
  const used = new Set(SOS.map((c) => c.category));
  for (const want of ['energia', 'vídeo', 'áudio', 'captura', 'rede', 'distribuição', 'comunicação', 'configuração']) {
    assert.ok(used.has(want), `nenhum chamado da categoria ${want}`);
  }
});

test('sos: equipamentos e cabos iniciais usam o catálogo real e estado é cópia', () => {
  for (const c of SOS) {
    const state = freshSosState(c);
    assert.equal(state.devices.length, c.devices.length);
    assert.equal(state.cables.length, c.cables.length);
    for (const d of state.devices) assert.ok(CATALOG[d.type], `${c.id}: equipamento inexistente (${d.type})`);
    for (const cable of state.cables) {
      const a = CATALOG[state.devices.find((d) => d.uid === cable.from.uid).type];
      const pa = a.ports.find((p) => p.id === cable.from.port);
      assert.ok(pa, `${c.id}: porta de saída inexistente (${cable.from.uid}:${cable.from.port})`);
      assert.equal(pa.dir, 'out', `${c.id}: cabo sai de uma entrada`);
      assert.equal(pa.type, cable.type, `${c.id}: tipo do cabo não bate com a porta`);
    }
    const snapshot = JSON.stringify(c);
    state.devices.push({ uid: 'x', type: 'cam-fixa', x: 0, y: 0 });
    state.cables.push({ id: 'x' });
    assert.equal(JSON.stringify(c), snapshot, `${c.id}: freshSosState mutou a definição`);
  }
});

test('sos: todo chamado começa quebrado (falha reproduzível) e a correção resolve tudo', () => {
  for (const c of SOS) {
    const initial = freshSosState(c);
    const before = evaluateSos(CATALOG, initial, c);
    assert.equal(before.reqs.length, c.checks.length, `${c.id}: quantidade de itens mudou`);
    assert.equal(before.allOk, false, `${c.id}: o chamado já começa resolvido`);
    assert.ok(before.reqs.some((r) => !r.ok), `${c.id}: nenhuma falha plantada`);

    const fixed = applySosFix(CATALOG, initial, c);
    const after = evaluateSos(CATALOG, fixed, c);
    for (const r of after.reqs) assert.ok(r.ok, `${c.id}: correção falhou em "${r.label}"`);
    assert.equal(after.allOk, true, `${c.id}: correção de referência não resolve o chamado`);
  }
});

test('sos: o mesmo chamado abre sempre igual e a correção não polui a bancada original', () => {
  for (const c of SOS) {
    const a = freshSosState(c), b = freshSosState(c);
    assert.deepEqual(a, b, `${c.id}: estado inicial não é determinístico`);
    const initialJson = JSON.stringify(a);
    applySosFix(CATALOG, a, c);
    assert.equal(JSON.stringify(a), initialJson, `${c.id}: applySosFix mutou o estado recebido`);
    assert.deepEqual(evaluateSos(CATALOG, freshSosState(c), c).reqs.map((r) => r.ok), evaluateSos(CATALOG, freshSosState(c), c).reqs.map((r) => r.ok));
  }
});

test('sos: modo sem carreira não carrega verba, XP, dinheiro nem bancada de fase', () => {
  assert.equal(SOS_MODE.id, 'sos');
  assert.equal(SOS_MODE.noCareer, true);
  for (const c of SOS) {
    for (const k of ['budget', 'xp', 'money', 'career', 'stars', 'phase']) {
      assert.ok(!(k in c), `${c.id}: campo de carreira inesperado (${k})`);
    }
    const state = freshSosState(c);
    assert.ok(!('career' in state) && !('phase' in state), `${c.id}: estado do SOS contém dados da campanha`);
  }
});

test('sos: navegação por chamado e fim da lista', () => {
  for (let i = 0; i < SOS.length; i++) {
    const c = SOS[i];
    assert.equal(sosById(c.id).id, c.id);
    assert.equal(sosIndex(c.id), i);
    const next = nextSos(c.id);
    if (i === SOS.length - 1) assert.equal(next, null, `${c.id}: último chamado tem próximo`);
    else assert.equal(next.id, SOS[i + 1].id, `${c.id}: próximo incorreto`);
  }
  assert.equal(sosById('nao-existe'), null);
  assert.equal(nextSos('nao-existe'), null);
});
