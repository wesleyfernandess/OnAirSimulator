// Testes do painel do dia do evento (#17), sem DOM.
// Cobrem o relógio, a agenda, o card de notificação, o resumo, a seed determinística,
// a resolução única e o fallback quando não há document/storage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY_PANEL_VERSION,
  RESPONSE_WINDOW_MIN,
  dayState,
  dayStorageKey,
  eventCard,
  formatClock,
  mountDayPanel,
  summaryCard,
  agendaFor,
} from '../src/ui/day-panel.js';
import { createDay, resolveEvent } from '../src/data/events.js';

const findEvent = (day, templateId) => day.agenda.find((event) => event.templateId === templateId);

test('dia: formatClock formata minutos absolutos e nunca gera NaN', () => {
  assert.equal(formatClock(0), '00:00');
  assert.equal(formatClock(845), '14:05');
  assert.equal(formatClock(14 * 60), '14:00');
  assert.equal(formatClock(23 * 60 + 59), '23:59');
  assert.equal(formatClock(24 * 60), '00:00');
  assert.equal(formatClock('90'), '01:30');
  assert.equal(formatClock(NaN), '00:00');
  assert.equal(formatClock(undefined), '00:00');
});

test('dia: agenda tem as cinco etapas e começa no evento, com as etapas anteriores concluídas', () => {
  const day = createDay('f1-forum', 600, 7);
  const state = dayState(day, 0);

  assert.equal(state.clock, '14:00');
  assert.deepEqual(state.agenda.map((block) => block.label), ['Montagem', 'Almoço', 'Ensaio', 'Evento', 'Desmontagem']);
  assert.deepEqual(state.agenda.map((block) => block.status), ['done', 'done', 'done', 'current', 'next']);
  assert.equal(state.currentBlock.id, 'evento');
  assert.equal(state.progress, 0);
  assert.equal(state.ended, false);
  assert.equal(state.eventEnded, false);
  assert.equal(state.summary.total, 12);
  assert.equal(state.summary.pendingCount, 12);
  assert.equal(state.summary.satisfaction, 80);

  const scheduled = agendaFor(day);
  assert.equal(scheduled[0].startMin, 8 * 60);
  assert.equal(scheduled[3].startMin, 14 * 60);
  assert.equal(scheduled[3].endMin, 14 * 60 + 600);
});

test('dia: relógio atravessa o evento, a desmontagem e o fim sem estourar', () => {
  const day = createDay('f1-forum', 600, 7);
  const beforeEnd = dayState(day, 599);
  assert.equal(beforeEnd.clock, '23:59');
  assert.equal(beforeEnd.eventEnded, false);
  assert.equal(beforeEnd.ended, false);

  const teardown = dayState(day, 600);
  assert.equal(teardown.clock, '00:00');
  assert.equal(teardown.eventEnded, true);
  assert.equal(teardown.ended, false);
  assert.equal(teardown.currentBlock.id, 'desmontagem');

  const end = dayState(day, 690);
  assert.equal(end.ended, true);
  assert.equal(end.progress, 1);
  assert.equal(end.clock, '01:30');

  const overflow = dayState(day, 99_999);
  assert.equal(overflow.elapsedMin, 690);
  assert.equal(overflow.ended, true);
  const negative = dayState(day, -20);
  assert.equal(negative.elapsedMin, 0);
  assert.equal(negative.clock, '14:00');
});

test('dia: mesma seed gera a mesma agenda; seed diferente muda o dia', () => {
  const a = createDay('f1-forum', 600, 42);
  const b = createDay('f1-forum', 600, 42);
  assert.deepEqual(dayState(a, 250), dayState(b, 250));

  const c = createDay('f1-forum', 600, 43);
  assert.notDeepEqual(c.agenda, a.agenda);
  assert.notDeepEqual(dayState(c, 250).due, dayState(a, 250).due);
});

test('dia: eventCard mostra tipo, título, prompt, opções e prazo com escape', () => {
  const day = createDay('f1-forum', 600, 7);
  const event = findEvent(day, 'tv-extra');
  const html = eventCard(event, { remainingMin: 20, windowMin: RESPONSE_WINDOW_MIN, clock: '16:40' });

  assert.match(html, /dp-event/);
  assert.match(html, /Pedido/);
  assert.match(html, /TV extra no camarim/);
  assert.match(html, /camarim/);
  assert.match(html, /data-choice="tv-producao"/);
  assert.match(html, /data-choice="alugar-tv"/);
  assert.match(html, /data-choice="recusar-tv"/);
  assert.match(html, /00:20/);
  assert.match(html, /16:40/);
  assert.match(html, /\+8 cliente/);
  assert.match(html, /precisa: tv-extra/);
  assert.match(html, /aria-valuenow="20"/);
  assert.match(html, /width:67%/);
  assert.equal(eventCard(null), '');
  assert.equal(eventCard({}), '');

  const malicious = eventCard({
    ...event,
    title: '<img src=x onerror=alert(1)>',
    prompt: '"><script>alert(1)</script>',
    options: [{ id: 'x', label: '<b>x</b>', hint: '"', effect: { satisfaction: 1 } }],
  });
  assert.doesNotMatch(malicious, /<img src=x/);
  assert.doesNotMatch(malicious, /<script>/);
  assert.match(malicious, /&lt;img src=x/);
  assert.match(malicious, /&lt;script&gt;/);
});

test('dia: satisfação, aditivos e pendências entram no resumo final', () => {
  let day = createDay('f1-forum', 600, 13);
  const tv = findEvent(day, 'tv-extra');
  day = resolveEvent(day, tv.id, 'alugar-tv').day; // +10 cliente, -250 caixa, +300 aditivo
  const state = dayState(day, 690);

  assert.equal(state.ended, true);
  assert.equal(state.summary.satisfaction, 90);
  assert.equal(state.summary.teamSatisfaction, 80);
  assert.equal(state.summary.addons, 300);
  assert.equal(state.summary.cashDelta, -250);
  assert.equal(state.summary.resolvedCount, 1);
  assert.equal(state.summary.pendingCount, 11);

  const html = summaryCard(state.summary);
  assert.match(html, /Fim do dia/);
  assert.match(html, /Satisfação do cliente/);
  assert.match(html, /Satisfação da equipe/);
  assert.match(html, /Aditivos/);
  assert.match(html, /\$ 300/);
  assert.match(html, /Pendências/);
  assert.match(html, /Gravação adicional/);
  assert.doesNotMatch(html, /TV extra no camarim/, 'evento respondido não é pendência');
  assert.match(html, /90\/100/);
});

test('dia: resumo sem pendências mostra dia completo', () => {
  let day = createDay('f1-forum', 600, 17);
  for (const event of day.agenda) day = resolveEvent(day, event.id, event.options[0].id).day;
  const state = dayState(day, 690);
  assert.equal(state.summary.complete, true);
  assert.equal(state.summary.pendingCount, 0);
  const html = summaryCard(state.summary);
  assert.match(html, /Nenhuma pendência/);
  assert.doesNotMatch(html, /dp-pending/);
});

test('dia: cada evento é resolvido uma única vez e some das pendências', () => {
  const day = createDay('f1-forum', 600, 3);
  const event = findEvent(day, 'almoco-equipe');
  const first = resolveEvent(day, event.id, 'liberar-agora');
  assert.equal(first.ok, true);

  const second = resolveEvent(first.day, event.id, 'segurar-ensaio');
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'already-resolved');
  assert.deepEqual(second.day, first.day);
  assert.equal(second.day.log.length, 1);

  const state = dayState(first.day, event.atMin);
  assert.equal(state.summary.resolvedCount, 1);
  assert.equal(state.summary.pendingCount, day.agenda.length - 1);
  assert.ok(!state.due.some((entry) => entry.id === event.id), 'evento resolvido não pode voltar à fila');
});

test('dia: due/nextEvent acompanham o relógio e ignoram eventos resolvidos', () => {
  const day = createDay('f1-forum', 60, 1);
  const first = day.agenda[0];
  const stateBefore = dayState(day, 0);
  assert.equal(stateBefore.due.length, 0);
  assert.equal(stateBefore.nextEvent.id, first.id);

  const atEvent = dayState(day, first.atMin);
  assert.ok(atEvent.due.some((entry) => entry.id === first.id));

  const resolved = resolveEvent(day, first.id, first.options[0].id).day;
  const after = dayState(resolved, first.atMin);
  assert.ok(!after.due.some((entry) => entry.id === first.id));
  assert.equal(after.summary.resolvedCount, 1);
});

test('dia: fallback sem DOM e sem storage não lança', () => {
  assert.doesNotThrow(() => {
    const panel = mountDayPanel({ phaseId: 'f1-forum', storage: null, doc: null, win: null });
    assert.equal(panel.root, null);
    assert.equal(panel.state().clock, '14:00');
    assert.equal(panel.state().summary.total, 12);
    assert.equal(panel.start(), false);
    panel.open();
    panel.close();
    panel.advance(30);
    panel.destroy();
    assert.doesNotThrow(() => panel.destroy());
  });

  assert.doesNotThrow(() => {
    const panel = mountDayPanel({ doc: {}, win: {}, storage: undefined });
    assert.equal(panel.root, null);
    panel.destroy();
  });
});

test('dia: storage key é estável e versionada', () => {
  assert.equal(dayStorageKey('f1-forum'), 'onair-dia-evento-f1-forum');
  assert.equal(dayStorageKey(), 'onair-dia-evento-f1-forum');
  assert.equal(DAY_PANEL_VERSION, 1);
});

test('dia: sem DOM, um save válido é retomado em vez de sortear outro dia', () => {
  const savedDay = createDay('f1-forum', 120, 7);
  savedDay.satisfaction = 66;
  savedDay.agenda[0] = { ...savedDay.agenda[0], status: 'resolved', choiceId: savedDay.agenda[0].options[0].id };
  const writes = [];
  const data = new Map([[dayStorageKey('f1-forum'), JSON.stringify({
    version: DAY_PANEL_VERSION,
    phaseId: 'f1-forum',
    day: savedDay,
    elapsedMin: 123,
    expired: [],
    ended: false,
  })]]);
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { writes.push(key); data.set(key, value); },
  };
  const panel = mountDayPanel({ phaseId: 'f1-forum', storage, doc: null, win: null });
  const state = panel.state();
  assert.equal(state.durationMin, 120);
  assert.equal(state.elapsedMin, 123);
  assert.equal(state.summary.satisfaction, 66);
  assert.equal(state.summary.resolvedCount, 1);
  assert.equal(state.clock, '16:03');
  assert.deepEqual(writes, [], 'sem DOM não deve gravar durante o mount');
  panel.destroy();
});
