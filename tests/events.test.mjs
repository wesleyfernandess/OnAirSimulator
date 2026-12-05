// Testes do dia do evento (#17): templates, agenda determinística, resolução única,
// efeitos, satisfação, aditivos e resumo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EVENT_TEMPLATES,
  MIN_EVENT_SPACING_MIN,
  createDay,
  scheduleEvents,
  resolveEvent,
  daySummary,
  addExtra,
} from '../src/data/events.js';

const findTemplate = (id) => EVENT_TEMPLATES.find((template) => template.id === id);
const findEvent = (day, templateId) => day.agenda.find((event) => event.templateId === templateId);
const resolveByTemplate = (day, templateId, choiceId) => {
  const event = findEvent(day, templateId);
  assert.ok(event, `evento ${templateId} não está na agenda`);
  return resolveEvent(day, event.id, choiceId);
};

test('eventos: pelo menos 12 acontecimentos reais, ids únicos e opções completas', () => {
  assert.ok(EVENT_TEMPLATES.length >= 12);
  assert.equal(new Set(EVENT_TEMPLATES.map((item) => item.id)).size, EVENT_TEMPLATES.length);

  const required = [
    'almoco-equipe', 'ensaio-horario', 'tv-extra', 'convidado-extra',
    'mic-extra', 'notebook-diferente', 'gravacao-adicional', 'internet-oscilando',
    'bateria-camera', 'retorno-operador', 'energia', 'palestrante-atrasado',
  ];
  for (const id of required) assert.ok(findTemplate(id), `template ausente: ${id}`);

  for (const template of EVENT_TEMPLATES) {
    assert.ok(['question', 'request', 'incident'].includes(template.type), `${template.id}: tipo inválido`);
    assert.ok(template.title && template.prompt, `${template.id}: texto ausente`);
    assert.ok(template.options.length >= 2, `${template.id}: precisa de pelo menos 2 opções`);
    assert.equal(
      new Set(template.options.map((option) => option.id)).size,
      template.options.length,
      `${template.id}: ids de opção duplicados`,
    );
    for (const option of template.options) {
      assert.ok(option.id && option.label && option.hint, `${template.id}: opção incompleta`);
      for (const key of ['satisfaction', 'teamSatisfaction', 'cashDelta', 'extraMinutes', 'addon']) {
        assert.ok(Number.isFinite(option.effect[key]), `${template.id}/${option.id}: ${key} inválido`);
      }
      assert.ok(Array.isArray(option.effect.needsEquipment), `${template.id}/${option.id}: equipamentos inválidos`);
    }
  }
});

test('eventos: createDay começa com satisfação 80, log vazio e agenda ordenada', () => {
  const day = createDay('f1-forum');
  assert.equal(day.phaseId, 'f1-forum');
  assert.equal(day.durationMin, 600);
  assert.equal(day.seed, 1);
  assert.equal(day.satisfaction, 80);
  assert.equal(day.teamSatisfaction, 80);
  assert.equal(day.addons, 0);
  assert.deepEqual(day.log, []);
  assert.equal(day.agenda.length, EVENT_TEMPLATES.length);
  assert.equal(new Set(day.agenda.map((event) => event.id)).size, day.agenda.length);
  assert.deepEqual(
    new Set(day.agenda.map((event) => event.templateId)),
    new Set(EVENT_TEMPLATES.map((template) => template.id)),
    'a janela padrão comporta todos os templates',
  );

  for (const event of day.agenda) {
    assert.equal(event.status, 'pending');
    assert.equal(event.choiceId, null);
    assert.ok(event.atMin >= 0 && event.atMin < day.durationMin, 'evento fora da janela');
  }
  const times = day.agenda.map((event) => event.atMin);
  assert.deepEqual(times, [...times].sort((a, b) => a - b), 'agenda deve estar em ordem de horário');
});

test('eventos: mesma seed gera a mesma agenda; seed diferente muda o dia', () => {
  const a = createDay('f1-forum', 600, 42);
  const b = createDay('f1-forum', 600, 42);
  assert.deepEqual(a, b);
  assert.deepEqual(scheduleEvents(a, EVENT_TEMPLATES).agenda, a.agenda, 'reagendar com a mesma seed é estável');
  assert.deepEqual(
    scheduleEvents(a, [...EVENT_TEMPLATES].reverse()).agenda,
    a.agenda,
    'a ordem do array de templates não muda a agenda',
  );

  const c = createDay('f1-forum', 600, 43);
  assert.notDeepEqual(c.agenda, a.agenda);
});

test('eventos: janela curta limita a agenda pelo intervalo mínimo', () => {
  const day = createDay('f1-forum', 60, 1);
  const capacity = Math.floor(60 / MIN_EVENT_SPACING_MIN);
  assert.equal(day.agenda.length, capacity);
  for (const event of day.agenda) assert.ok(event.atMin < 60);
});

test('eventos: resolver aplica efeito, registra log e não muta o dia recebido', () => {
  const day = createDay('f1-forum', 600, 7);
  const event = findEvent(day, 'tv-extra');
  const before = JSON.stringify(day);

  const result = resolveEvent(day, event.id, 'tv-producao');
  assert.equal(result.ok, true);
  assert.equal(JSON.stringify(day), before, 'dia original não pode mudar');

  assert.equal(result.day.satisfaction, 88);
  assert.equal(result.day.teamSatisfaction, 80);
  assert.equal(result.day.cashDelta, -180);
  assert.equal(result.day.extraMinutes, 10);
  assert.equal(result.day.addons, 150);
  assert.deepEqual(result.day.needsEquipment, ['tv-extra']);
  assert.equal(result.day.agenda.find((item) => item.id === event.id).status, 'resolved');

  const log = result.day.log.at(-1);
  assert.equal(log.kind, 'event');
  assert.equal(log.eventId, event.id);
  assert.equal(log.templateId, 'tv-extra');
  assert.equal(log.choiceId, 'tv-producao');
  assert.equal(log.addons, 150);
  assert.equal(log.satisfaction, 88);
});

test('eventos: cada evento só pode ser resolvido uma vez', () => {
  const day = createDay('f1-forum', 600, 3);
  const event = findEvent(day, 'almoco-equipe');
  const first = resolveEvent(day, event.id, 'liberar-agora');
  assert.equal(first.ok, true);

  const second = resolveEvent(first.day, event.id, 'segurar-ensaio');
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'already-resolved');
  assert.deepEqual(second.day, first.day, 'segunda escolha não pode alterar nada');
  assert.equal(second.day.log.length, 1);
  assert.equal(second.day.satisfaction, 82);
});

test('eventos: evento inexistente e escolha inexistente não alteram o dia', () => {
  const day = createDay('f1-forum', 600, 5);
  const event = findEvent(day, 'energia');

  const missingEvent = resolveEvent(day, 'ev-inexistente', 'ligar-nobreak');
  assert.equal(missingEvent.ok, false);
  assert.equal(missingEvent.reason, 'not-found');
  assert.deepEqual(missingEvent.day, day);

  const missingChoice = resolveEvent(day, event.id, 'opcao-inexistente');
  assert.equal(missingChoice.ok, false);
  assert.equal(missingChoice.reason, 'invalid-choice');
  assert.deepEqual(missingChoice.day, day);
});

test('eventos: satisfação e equipe ficam no intervalo 0..100', () => {
  const day = createDay('f1-forum', 600, 9);

  const high = resolveByTemplate({ ...day, satisfaction: 98 }, 'tv-extra', 'tv-producao');
  assert.equal(high.ok, true);
  assert.equal(high.day.satisfaction, 100);

  const low = resolveByTemplate({ ...day, teamSatisfaction: 3 }, 'convidado-extra', 'encaixar-convidado');
  assert.equal(low.ok, true);
  assert.equal(low.day.teamSatisfaction, 0);
});

test('eventos: addExtra soma aditivo contratual e não mexe na satisfação', () => {
  const day = createDay('f1-forum', 600, 11);
  const result = addExtra(day, 250);

  assert.equal(result.addons, 250);
  assert.equal(result.satisfaction, day.satisfaction);
  assert.equal(result.log.length, 1);
  assert.equal(result.log[0].kind, 'addon');
  assert.equal(result.log[0].amount, 250);
  assert.equal(day.addons, 0, 'dia original não pode mudar');

  const invalid = addExtra(result, -50);
  assert.equal(invalid.addons, 250);
  assert.equal(invalid.log.length, 1);
});

test('eventos: resumo mostra resolvidos, pendentes, satisfação e aditivos', () => {
  let day = createDay('f1-forum', 600, 13);
  day = resolveByTemplate(day, 'almoco-equipe', 'liberar-agora').day;
  day = resolveByTemplate(day, 'bateria-camera', 'trocar-bateria').day;
  day = addExtra(day, 300);

  const summary = daySummary(day);
  assert.equal(summary.total, EVENT_TEMPLATES.length);
  assert.equal(summary.resolvedCount, 2);
  assert.equal(summary.pendingCount, EVENT_TEMPLATES.length - 2);
  assert.equal(summary.satisfaction, 86);
  assert.equal(summary.teamSatisfaction, 90);
  assert.equal(summary.addons, 300);
  assert.equal(summary.cashDelta, 0);
  assert.equal(summary.extraMinutes, 17);
  assert.equal(summary.complete, false);
  const lunch = summary.resolved.find((event) => event.templateId === 'almoco-equipe');
  assert.equal(lunch.label, 'Liberar agora, em escala');
  assert.ok(summary.pending.every((event) => event.prompt && Number.isFinite(event.atMin)));
});

test('eventos: resumo fecha quando todos os eventos são resolvidos', () => {
  let day = createDay('f1-forum', 600, 17);
  for (const event of day.agenda) {
    const result = resolveEvent(day, event.id, event.options[0].id);
    assert.equal(result.ok, true, `falhou ao resolver ${event.id}`);
    day = result.day;
  }

  const summary = daySummary(day);
  assert.equal(summary.resolvedCount, EVENT_TEMPLATES.length);
  assert.equal(summary.pendingCount, 0);
  assert.equal(summary.complete, true);
  assert.ok(summary.satisfaction >= 0 && summary.satisfaction <= 100);
  assert.ok(summary.teamSatisfaction >= 0 && summary.teamSatisfaction <= 100);
  assert.equal(day.log.length, EVENT_TEMPLATES.length);
});

test('eventos: agenda é cópia e mutar uma não contamina a próxima', () => {
  const first = createDay('f1-forum', 600, 21);
  first.agenda[0].options[0].label = 'ALTERADO';

  const second = createDay('f1-forum', 600, 21);
  assert.notEqual(second.agenda[0].options[0].label, 'ALTERADO');
});
