// Dia do evento (issue #17): banco de mensagens, estado puro e satisfação.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENT_MESSAGES, EVENT_TYPES, EVENT_WHO, DAY_MOMENTS, EVENT_CONTRACT } from '../src/data/eventos.js';
import {
  EVENT_STATE_VERSION, SATISFACTION_START, SATISFACTION_MAX,
  createEventDayState, migrateEventDayState, progressOf, currentMessage,
  satisfactionOf, answerMessage, lastOutcome, dayScore
} from '../src/engine/event-day.js';
import { applyResult } from '../src/engine/graph.js';
import { tx } from '../src/i18n/i18n.js';

const LANGS3 = ['pt', 'en', 'es'];
const clone = (value) => JSON.parse(JSON.stringify(value));

test('banco do dia do evento: ids únicos, tipos conhecidos e opções válidas', () => {
  assert.equal(EVENT_CONTRACT, 'onair.event.bank/1');
  const ids = new Set();
  for (const m of EVENT_MESSAGES) {
    assert.ok(m.id && !ids.has(m.id), `id repetido ou vazio: ${m.id}`);
    ids.add(m.id);
    assert.ok(EVENT_TYPES[m.type], `${m.id}: tipo desconhecido ${m.type}`);
    assert.ok(EVENT_WHO[m.from], `${m.id}: quem fala desconhecido ${m.from}`);
    assert.ok(DAY_MOMENTS.some((d) => d.id === m.moment), `${m.id}: momento desconhecido ${m.moment}`);
    assert.ok(Array.isArray(m.options) && m.options.length >= 2, `${m.id}: precisa de pelo menos 2 opções`);
    const opts = new Set();
    for (const o of m.options) {
      assert.ok(o.id && !opts.has(o.id), `${m.id}: opção repetida ou vazia ${o.id}`);
      opts.add(o.id);
      assert.ok(Number.isFinite(o.effect?.client) && Number.isFinite(o.effect?.crew), `${m.id}/${o.id}: efeito inválido`);
      assert.ok(o.effect.client >= -20 && o.effect.client <= 20 && o.effect.crew >= -20 && o.effect.crew <= 20, `${m.id}/${o.id}: efeito fora da faixa`);
    }
  }
});

test('banco do dia do evento: todo texto visível tem pt, en e es não vazios', () => {
  const texts = [];
  for (const m of EVENT_MESSAGES) {
    texts.push([`${m.id}.message`, m.message], [`${m.id}.deadline`, m.deadline]);
    for (const o of m.options) texts.push([`${m.id}/${o.id}.label`, o.label], [`${m.id}/${o.id}.result`, o.result]);
  }
  for (const v of Object.values(EVENT_TYPES)) texts.push(['type', v.label]);
  for (const v of Object.values(EVENT_WHO)) texts.push(['who', v.label]);
  for (const d of DAY_MOMENTS) texts.push([`moment ${d.id}`, d.label]);
  const bad = [];
  for (const [path, v] of texts) {
    if (!v || typeof v !== 'object') { bad.push(`${path}: não é { pt, en, es }`); continue; }
    for (const c of LANGS3) if (typeof v[c] !== 'string' || !v[c].trim()) bad.push(`${path}: falta ${c}`);
    if (v.pt?.length > 40 && v.en === v.pt) bad.push(`${path}: en igual ao pt`);
  }
  assert.deepEqual(bad, []);
});

test('estado inicial: satisfação neutra e a primeira mensagem do banco', () => {
  const s = createEventDayState();
  assert.equal(s.version, EVENT_STATE_VERSION);
  assert.deepEqual(s.answers, {});
  assert.equal(currentMessage(s, EVENT_MESSAGES).id, EVENT_MESSAGES[0].id);
  assert.deepEqual(progressOf(s, EVENT_MESSAGES), { answered: 0, total: EVENT_MESSAGES.length, done: false });
  assert.deepEqual(satisfactionOf(s, EVENT_MESSAGES), { client: SATISFACTION_START, crew: SATISFACTION_START, average: SATISFACTION_START, level: 'mid' });
});

test('responder aplica o efeito, avança e não muta o estado anterior', () => {
  const s0 = createEventDayState();
  const snap = clone(s0);
  const r = answerMessage(s0, 'combinado', EVENT_MESSAGES);
  assert.equal(r.ok, true);
  assert.deepEqual(s0, snap, 'estado de entrada foi mutado');
  assert.notEqual(r.state, s0);
  assert.equal(r.state.answers[EVENT_MESSAGES[0].id], 'combinado');
  assert.equal(r.state.last, EVENT_MESSAGES[0].id);
  assert.deepEqual(satisfactionOf(r.state, EVENT_MESSAGES), { client: 50, crew: 56, average: 53, level: 'mid' });
  assert.equal(currentMessage(r.state, EVENT_MESSAGES).id, EVENT_MESSAGES[1].id);
  assert.deepEqual(progressOf(r.state, EVENT_MESSAGES), { answered: 1, total: EVENT_MESSAGES.length, done: false });
  const last = lastOutcome(r.state, EVENT_MESSAGES);
  assert.equal(last.message.id, EVENT_MESSAGES[0].id);
  assert.equal(last.option.id, 'combinado');
});

test('opção inválida e dia encerrado são recusados sem mudar nada', () => {
  const s = createEventDayState();
  const bad = answerMessage(s, 'nao-existe', EVENT_MESSAGES);
  assert.equal(bad.ok, false);
  assert.equal(bad.code, 'OPTION_INVALID');
  assert.equal(bad.state, s);

  let done = s;
  for (const m of EVENT_MESSAGES) done = answerMessage(done, m.options[0].id, EVENT_MESSAGES).state;
  assert.deepEqual(progressOf(done, EVENT_MESSAGES), { answered: EVENT_MESSAGES.length, total: EVENT_MESSAGES.length, done: true });
  assert.equal(currentMessage(done, EVENT_MESSAGES), null);
  const after = answerMessage(done, EVENT_MESSAGES[0].options[0].id, EVENT_MESSAGES);
  assert.equal(after.ok, false);
  assert.equal(after.code, 'DAY_DONE');
  assert.equal(after.state, done);
});

test('satisfação clampa em 0 e 100', () => {
  // Banco sintético: dois passos de +40/-40 num banco com um passo gigante.
  const bank = [{ id: 'a', options: [{ id: 'sobe', effect: { client: 80, crew: -80 }, label: {}, result: {} }] },
    { id: 'b', options: [{ id: 'desce', effect: { client: -80, crew: 80 }, label: {}, result: {} }] }];
  let s = createEventDayState();
  s = answerMessage(s, 'sobe', bank).state;
  assert.deepEqual([satisfactionOf(s, bank).client, satisfactionOf(s, bank).crew], [100, 0]);
  s = answerMessage(s, 'desce', bank).state;
  assert.deepEqual([satisfactionOf(s, bank).client, satisfactionOf(s, bank).crew], [20, 80]);
});

test('migração: save antigo/corrompido abre no inicial e respostas válidas são mantidas', () => {
  assert.deepEqual(migrateEventDayState(undefined, EVENT_MESSAGES), createEventDayState());
  assert.deepEqual(migrateEventDayState(null, EVENT_MESSAGES), createEventDayState());
  assert.deepEqual(migrateEventDayState('lixo', EVENT_MESSAGES), createEventDayState());
  assert.deepEqual(migrateEventDayState({ answers: 'x' }, EVENT_MESSAGES), createEventDayState());

  const s = answerMessage(createEventDayState(), 'combinado', EVENT_MESSAGES).state;
  const raw = { version: 99, answers: { [EVENT_MESSAGES[0].id]: 'combinado', fantasma: 'x', [EVENT_MESSAGES[1].id]: 'nao-existe' }, last: EVENT_MESSAGES[0].id, client: 999 };
  const back = migrateEventDayState(raw, EVENT_MESSAGES);
  assert.deepEqual(back, s, 'só a resposta válida sobrevive e a versão vira a atual');
  // A satisfação não vem do save: campo adulterado é ignorado.
  assert.deepEqual(satisfactionOf(back, EVENT_MESSAGES), { client: 50, crew: 56, average: 53, level: 'mid' });
});

test('nota do dia: 0 a 3 estrelas pela satisfação média', () => {
  const bank = [{ id: 'a', options: [
    { id: 'otima', effect: { client: 30, crew: 30 }, label: {}, result: {} },
    { id: 'boa', effect: { client: 15, crew: 15 }, label: {}, result: {} },
    { id: 'ruim', effect: { client: -20, crew: -20 }, label: {}, result: {} }
  ] }];
  const play = (id) => answerMessage(createEventDayState(), id, bank).state;
  assert.deepEqual(dayScore(play('otima'), bank), { average: 80, stars: 3 });
  assert.deepEqual(dayScore(play('boa'), bank), { average: 65, stars: 2 });
  assert.deepEqual(dayScore(play('ruim'), bank), { average: 30, stars: 0 });
  assert.equal(dayScore(play('ruim'), bank).stars, 0);
});

test('satisfação entra na nota final como XP do dia, pago uma vez só', () => {
  const first = applyResult(undefined, 'f1', { stars: 2, onAir: true, profit: 500, satisfaction: 67 });
  assert.deepEqual(first.gained, { xp: 203, money: 500, cards: 0 });
  assert.equal(first.career.phases.f1.dayXp, 3);

  const again = applyResult(first.career, 'f1', { stars: 2, onAir: true, profit: 500, satisfaction: 67 });
  assert.deepEqual(again.gained, { xp: 0, money: 0, cards: 0 });

  const better = applyResult(again.career, 'f1', { stars: 3, onAir: true, profit: 500, satisfaction: 79 });
  assert.deepEqual(better.gained, { xp: 103, money: 0, cards: 1 });

  const low = applyResult(undefined, 'f2', { stars: 1, onAir: true, profit: 0, satisfaction: 40 });
  assert.deepEqual(low.gained, { xp: 100, money: 0, cards: 0 });
  assert.equal(low.career.phases.f2.dayXp, undefined, 'satisfação baixa não grava bônus');
});
