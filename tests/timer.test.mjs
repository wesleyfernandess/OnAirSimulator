// Cronômetro de montagem: estado puro, sem DOM nem localStorage (src/data/timer.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TIME_BONUS_MAX_XP, TIME_HISTORY_LIMIT,
  newTimer, startTimer, pauseTimer, resumeTimer, stopTimer, resetTimer, snapshotTimer,
  elapsed, formatDuration, bestTime, recordTime, timeBonus,
} from '../src/data/timer.js';

test('newTimer nasce parado, zerado e sem tentativa encerrada', () => {
  const t = newTimer();
  assert.equal(t.running, false);
  assert.equal(t.finished, false);
  assert.equal(t.elapsedMs, 0);
  assert.equal(elapsed(t, 5000), 0);
});

test('start/pause/resume somam só o tempo andado', () => {
  let t = startTimer(newTimer(), 1000);
  assert.equal(elapsed(t, 1500), 500);
  t = pauseTimer(t, 2000);
  assert.equal(t.elapsedMs, 1000);
  assert.equal(elapsed(t, 9000), 1000);
  t = resumeTimer(t, 9000);
  assert.equal(elapsed(t, 9500), 1500);
});

test('pausa padrão conta tempo oculto; pausa intencional não', () => {
  assert.equal(pauseTimer(startTimer(newTimer(), 100), 600).hiddenMs, 500);
  assert.equal(pauseTimer(startTimer(newTimer(), 100), 600, false).hiddenMs, 0);
});

test('stopTimer encerra a tentativa e congela o tempo', () => {
  const t = stopTimer(startTimer(newTimer(), 100), 600);
  assert.equal(t.running, false);
  assert.equal(t.finished, true);
  assert.equal(t.hiddenMs, 0);
  assert.equal(elapsed(t, 9999), 500);
});

test('tentativa encerrada não reinicia sem resetTimer', () => {
  let t = stopTimer(startTimer(newTimer(), 0), 500);
  t = startTimer(t, 1000);
  assert.equal(t.running, false);
  assert.equal(t.elapsedMs, 500);
  t = resetTimer();
  assert.equal(t.finished, false);
  t = startTimer(t, 2000);
  assert.equal(t.running, true);
  assert.equal(t.elapsedMs, 0);
});

test('snapshotTimer consolida o trecho sem somar duas vezes', () => {
  let t = startTimer(newTimer(), 1000);
  t = snapshotTimer(t, 2000);
  t = snapshotTimer(t, 3000);
  assert.equal(t.elapsedMs, 2000);
  assert.equal(elapsed(t, 3000), 2000);
});

test('estado corrompido não vira NaN nem roda sem âncora', () => {
  assert.equal(elapsed({ elapsedMs: NaN, running: true }, 100), 0);
  assert.equal(elapsed({ elapsedMs: '5', running: true, startedAt: 10 }, 20), 15);
  const t = startTimer({ running: true }, 100);
  assert.equal(t.running, true);
  assert.equal(elapsed(t, 200), 100);
});

test('formatDuration usa MM:SS e, a partir de 1 h, HH:MM:SS', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(65_000), '01:05');
  assert.equal(formatDuration(3_600_000), '01:00:00');
  assert.equal(formatDuration(-5), '00:00');
});

test('recordTime guarda o melhor tempo e o histórico sem mutar a entrada', () => {
  const first = recordTime({}, 'f1-forum', 90_000);
  const second = recordTime(first, 'f1-forum', 60_000);
  const third = recordTime(second, 'f1-forum', 75_000);
  assert.equal(bestTime(first, 'f1-forum'), 90_000);
  assert.equal(bestTime(third, 'f1-forum'), 60_000);
  assert.deepEqual(third.phases['f1-forum'].history, [75_000, 60_000, 90_000]);
  assert.equal(first.phases['f1-forum'].history.length, 1);
});

test('recordTime limita o histórico e ignora valores inválidos', () => {
  let record = {};
  for (let i = 0; i < TIME_HISTORY_LIMIT + 2; i++) record = recordTime(record, 'f1-forum', 1000 + i);
  assert.equal(record.phases['f1-forum'].history.length, TIME_HISTORY_LIMIT);
  assert.equal(recordTime(record, 'f1-forum', NaN), record);
  assert.equal(recordTime(record, '', 100), record);
});

test('bestTime aceita o formato antigo por fase e ignora fase vazia', () => {
  assert.equal(bestTime({ 'f1-forum': { bestMs: 42 } }, 'f1-forum'), 42);
  assert.equal(bestTime({}, 'f1-forum'), null);
  assert.equal(bestTime({ phases: { 'f1-forum': { bestMs: 42 } } }, ''), null);
});

test('timeBonus cresce com a economia e nunca pune', () => {
  assert.equal(timeBonus(100_000, 100_000), 0);
  assert.equal(timeBonus(120_000, 100_000), 0);
  assert.equal(timeBonus(87_500, 100_000), Math.round(TIME_BONUS_MAX_XP / 2));
  assert.equal(timeBonus(50_000, 100_000), TIME_BONUS_MAX_XP);
  assert.equal(timeBonus(0, 100_000), 0);
});
