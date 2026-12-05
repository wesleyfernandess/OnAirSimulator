// Testes do cronômetro (#12): início, pausa, retomada, reload, reset, formato,
// melhor tempo/histórico e bônus de XP conservador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newTimer,
  startTimer,
  pauseTimer,
  resumeTimer,
  stopTimer,
  snapshotTimer,
  resetTimer,
  elapsed,
  formatDuration,
  bestTime,
  recordTime,
  timeBonus,
  TIME_HISTORY_LIMIT,
  TIME_BONUS_MAX_XP,
} from '../src/data/timer.js';

test('cronômetro: estado inicial é serializável e nasce parado', () => {
  const timer = newTimer(5000);
  assert.deepEqual(timer, {
    version: 1,
    elapsedMs: 0,
    running: false,
    startedAt: null,
    hiddenMs: 0,
  });
  assert.deepEqual(JSON.parse(JSON.stringify(timer)), timer);
});

test('cronômetro: inicia, pausa, retoma e para sem contar o tempo pausado', () => {
  let timer = startTimer(newTimer(), 1000);
  assert.equal(timer.running, true);
  assert.equal(timer.startedAt, 1000);
  assert.equal(elapsed(timer, 6000), 5000);

  timer = pauseTimer(timer, 8000);
  assert.equal(timer.running, false);
  assert.equal(timer.startedAt, null);
  assert.equal(elapsed(timer, 999999), 7000, 'tempo em pausa não pode andar');

  timer = resumeTimer(timer, 10000);
  assert.equal(elapsed(timer, 13000), 10000, 'retomada soma só o novo trecho');

  timer = stopTimer(timer, 15000);
  assert.equal(timer.running, false);
  assert.equal(elapsed(timer, 999999), 12000);
});

test('cronômetro: pausa de aba oculta entra em hiddenMs; pausa intencional não', () => {
  const defaultPause = pauseTimer(startTimer(newTimer(), 0), 4000);
  assert.equal(defaultPause.hiddenMs, 4000, 'pausa padrão é tratada como aba oculta');

  let timer = startTimer(newTimer(), 0);
  timer = pauseTimer(timer, 5000, true);
  assert.equal(timer.hiddenMs, 5000);
  assert.equal(timer.elapsedMs, 5000);

  timer = resumeTimer(timer, 10000);
  timer = pauseTimer(timer, 12000, false);
  assert.equal(timer.elapsedMs, 7000);
  assert.equal(timer.hiddenMs, 5000, 'pausa intencional não infla o tempo oculto');
});

test('cronômetro: operações não mutam o estado recebido', () => {
  const timer = startTimer(newTimer(), 0);
  const snapshot = JSON.stringify(timer);

  elapsed(timer, 5000);
  pauseTimer(timer, 5000, true);
  resumeTimer(timer, 7000);
  stopTimer(timer, 9000);

  assert.equal(JSON.stringify(timer), snapshot);
});

test('cronômetro: snapshot consolida o elapsed sem parar o relógio', () => {
  const running = startTimer(newTimer(), 1000);
  const snapshot = snapshotTimer(running, 6000);

  assert.equal(snapshot.elapsedMs, 5000);
  assert.equal(snapshot.running, true);
  assert.equal(snapshot.startedAt, 6000);
  assert.equal(elapsed(snapshot, 8000), 7000, 'o trecho já salvo não pode ser contado de novo');
  assert.equal(elapsed(running, 6000), 5000, 'snapshot não muta o original');
});

test('cronômetro: reload restaura o elapsed salvo e continua de onde parou', () => {
  let timer = startTimer(newTimer(), 1000);
  timer = pauseTimer(timer, 61000); // 60 s andados
  const restored = JSON.parse(JSON.stringify(timer));

  assert.equal(elapsed(restored, 999999), 60000);
  const resumed = resumeTimer(restored, 200000);
  assert.equal(elapsed(resumed, 205000), 65000);
});

test('cronômetro: reset zera tudo e volta ao formato inicial', () => {
  let timer = startTimer(newTimer(), 0);
  timer = stopTimer(timer, 9000);
  assert.equal(elapsed(timer, 99999), 9000);

  const clean = resetTimer();
  assert.deepEqual(clean, newTimer());
  assert.equal(elapsed(clean, 99999), 0);
});

test('cronômetro: formato MM:SS até 59:59 e HH:MM:SS a partir de 1 hora', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(999), '00:00');
  assert.equal(formatDuration(1000), '00:01');
  assert.equal(formatDuration(59000), '00:59');
  assert.equal(formatDuration(60000), '01:00');
  assert.equal(formatDuration(3599000), '59:59');
  assert.equal(formatDuration(3600000), '01:00:00');
  assert.equal(formatDuration(86399000), '23:59:59');
  assert.equal(formatDuration(86400000), '24:00:00');
  assert.equal(formatDuration(-1), '00:00');
  assert.equal(formatDuration(NaN), '00:00');
});

test('cronômetro: melhor tempo só melhora e o histórico é limitado', () => {
  let record = { version: 1, phases: {} };
  assert.equal(bestTime(record, 'f1-forum'), null);

  record = recordTime(record, 'f1-forum', 90000);
  assert.equal(bestTime(record, 'f1-forum'), 90000);
  record = recordTime(record, 'f1-forum', 120000);
  assert.equal(bestTime(record, 'f1-forum'), 90000, 'tentativa pior não apaga o recorde');
  record = recordTime(record, 'f1-forum', 80000);
  assert.equal(bestTime(record, 'f1-forum'), 80000);
  assert.deepEqual(record.phases['f1-forum'].history, [80000, 120000, 90000]);
  assert.equal(bestTime(record, 'f2-podcast'), null);

  for (let i = 1; i <= TIME_HISTORY_LIMIT + 3; i++) {
    record = recordTime(record, 'f2-podcast', i * 1000);
  }
  assert.equal(record.phases['f2-podcast'].history.length, TIME_HISTORY_LIMIT);
  assert.equal(record.phases['f2-podcast'].history[0], (TIME_HISTORY_LIMIT + 3) * 1000);
  assert.equal(bestTime(record, 'f2-podcast'), 1000);
});

test('cronômetro: recorde não muta a entrada e ignora valores inválidos', () => {
  const input = { version: 1, phases: {} };
  const output = recordTime(input, 'f1-forum', 50000);
  assert.deepEqual(input, { version: 1, phases: {} });
  assert.equal(bestTime(output, 'f1-forum'), 50000);

  const same = recordTime(output, 'f1-forum', NaN);
  assert.equal(same, output, 'valor inválido devolve o próprio recorde');
  assert.equal(bestTime(recordTime(output, 'f1-forum', -1), 'f1-forum'), 50000);

  const messy = recordTime(
    { version: 1, phases: { 'f1-forum': { bestMs: '90000', history: ['120000', 'lixo'] } } },
    'f1-forum',
    80000,
  );
  assert.equal(bestTime(messy, 'f1-forum'), 80000);
  assert.deepEqual(messy.phases['f1-forum'].history, [80000, 120000], 'histórico antigo é normalizado');

  const direct = recordTime({ 'f1-forum': { bestMs: 5000, history: [] } }, 'f1-forum', 4000);
  assert.equal(bestTime(direct, 'f1-forum'), 4000, 'aceita recorde antigo sem o envelope phases');
});

test('cronômetro: bônus de XP é conservador, limitado e não pune tempo lento', () => {
  assert.equal(timeBonus(100000, 100000), 0);
  assert.equal(timeBonus(120000, 100000), 0);
  assert.equal(timeBonus(80000, 100000), 24, '20% mais rápido = 24 de 30 XP');
  assert.equal(timeBonus(75000, 100000), TIME_BONUS_MAX_XP, '25% mais rápido já satura');
  assert.equal(timeBonus(50000, 100000), TIME_BONUS_MAX_XP);
  assert.equal(timeBonus(0, 100000), 0, 'tempo zero é suspeito e não vira bônus máximo');
  assert.equal(timeBonus(1000, 0), 0);
  assert.equal(timeBonus(NaN, 100000), 0);
  assert.ok(timeBonus(99999, 100000) <= TIME_BONUS_MAX_XP);
});
