import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  QUESTIONS, QUESTION_TYPES, questionById, questionsByIds, stepQuizIds, careerQuizIds,
  evaluateAnswer, QUIZ_KEY, freshQuizState, readQuizState, recordAnswer, quizStats
} from '../src/data/quiz.js';
import {
  QUIZ_I18N, QUIZ_UI, quizText, questionText, questionOptions, currentLang
} from '../src/data/quiz-i18n.js';
import { STRINGS } from '../src/i18n/strings.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('quiz: dados puros, sem dependência de intro.js', () => {
  const src = read('../src/data/quiz.js');
  assert.ok(!/from\s+['"]\.\/intro\.js['"]/.test(src), 'quiz.js ainda importa intro.js');
  assert.equal(QUESTIONS.length, 32);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  for (const q of QUESTIONS) {
    assert.ok(QUESTION_TYPES.includes(q.type), `${q.id}: tipo`);
    assert.ok(q.options.length >= 2, `${q.id}: options`);
    assert.ok(q.answer >= 0 && q.answer < q.options.length, `${q.id}: answer`);
    assert.ok(q.prompt && q.explanation && q.skill, `${q.id}: campos`);
  }
  assert.deepEqual(questionsByIds(['q01', 'nope', 'q02']).map((q) => q.id), ['q01', 'q02']);
  assert.equal(questionById('nope'), null);
});

test('quiz: stepQuizIds e careerQuizIds são seguros', () => {
  for (const phase of ['f1-forum', 'f2-podcast', 'f3-culto', 'f4-culto-completo', 'f5-show', 'f6-futsal', 'f7-webinar', 'f8-camara']) {
    const ids = stepQuizIds(phase);
    assert.equal(ids.length, 4, `${phase}: 4 perguntas`);
    assert.ok(ids.every((id) => questionById(id)), `${phase}: ids válidos`);
  }
  assert.deepEqual(stepQuizIds('f0-tutorial'), stepQuizIds('f1-forum'));
  assert.equal(stepQuizIds('desconhecida'), null);
  assert.equal(stepQuizIds(null), null);
  assert.equal(careerQuizIds(0), null);
  assert.equal(careerQuizIds(2), null);
  assert.equal(careerQuizIds('x'), null);
  assert.equal(careerQuizIds(Infinity), null);
  for (let n = 3; n <= 36; n += 3) {
    const ids = careerQuizIds(n);
    assert.equal(ids.length, 4, `carreira ${n}`);
    assert.ok(ids.every((id) => questionById(id)), `carreira ${n}: ids válidos`);
  }
  assert.equal(careerQuizIds(3)[0], careerQuizIds(15)[0]);
});

test('quiz: avaliação e aprendizado não punem erro', () => {
  const q = questionById('q01');
  assert.equal(evaluateAnswer(q, 0).ok, true);
  assert.equal(evaluateAnswer(q, 'Câmera').ok, true);
  assert.equal(evaluateAnswer(q, 1).ok, false);
  assert.equal(evaluateAnswer(null, 0).ok, false);
  const tf = questionById('q06');
  assert.equal(evaluateAnswer(tf, true).ok, true);
  assert.equal(evaluateAnswer(tf, false).ok, false);
  assert.equal(QUIZ_KEY, 'onair-quiz-v1');
  let s = freshQuizState();
  s = recordAnswer(s, 'q01', false);
  assert.equal(s.answers.q01.wrong, 1);
  assert.equal(s.skills.camera.mastered, false);
  s = recordAnswer(s, 'q01', true);
  assert.equal(s.answers.q01.ok, true);
  assert.equal(s.skills.camera.mastered, true);
  assert.equal(quizStats(s).learned, 1);
  assert.equal(recordAnswer(s, 'nope', true), s);
  const restored = readQuizState({ answers: { q01: { tries: 1 } }, attempts: 'bad', correct: null });
  assert.equal(restored.attempts, 1);
  assert.equal(restored.correct, 0);
  assert.deepEqual(readQuizState(null).answers, {});
});

test('quiz-i18n: cobertura pt/en/es das perguntas e da UI', () => {
  for (const q of QUESTIONS) {
    const e = QUIZ_I18N[q.id];
    assert.ok(e, `${q.id}: sem tradução`);
    assert.ok(e.prompt.en && e.prompt.es, `${q.id}: prompt`);
    assert.ok(e.explanation.en && e.explanation.es, `${q.id}: explanation`);
    assert.equal(e.options.length, q.options.length, `${q.id}: options`);
    for (const o of e.options) assert.ok(o.en && o.es, `${q.id}: option`);
    assert.equal(questionText(q, 'prompt', 'pt'), q.prompt);
    assert.notEqual(questionText(q, 'prompt', 'en'), q.prompt);
    assert.ok(questionOptions(q, 'es').every((s) => s.trim()));
  }
  for (const [key, entry] of Object.entries(QUIZ_UI)) {
    assert.ok(entry.en?.trim() && entry.es?.trim(), `QUIZ_UI sem tradução: ${key}`);
  }
  for (const key of Object.keys(STRINGS)) {
    if (key.startsWith('quiz.')) assert.ok(STRINGS[key].pt && STRINGS[key].en && STRINGS[key].es, `chave oficial incompleta: ${key}`);
  }
  assert.equal(quizText('Isso mesmo!', 'en'), 'That’s right!');
  assert.equal(quizText('Câmera', 'es'), 'Câmera'); // sem entry: texto volta como veio
  assert.equal(quizText('Resposta correta: {answer}.', 'es', { answer: 'USB' }), 'Respuesta correcta: USB.');
  assert.equal(currentLang('pt'), 'pt');
});

test('quiz-ui: sem texto pt literal e registro no hub', async () => {
  const src = read('../src/ui/quiz-ui.js');
  assert.ok(!/[À-ÖØ-öø-ÿ]/.test(src), 'texto acentuado em src/ui/quiz-ui.js');
  for (const m of src.matchAll(/data-t="([\w.]+)"/g)) assert.ok(STRINGS['quiz.' + m[1]], `data-t sem chave oficial: ${m[1]}`);
  const ui = await import('../src/ui/quiz-ui.js');
  assert.equal(typeof ui.openQuiz, 'function');
  assert.equal(typeof ui.closeQuiz, 'function');
  const mod = (globalThis.onairFormationModules || []).find((m) => m.id === 'quiz');
  assert.ok(mod, 'módulo quiz não registrado');
  assert.ok(typeof mod.open === 'function' && typeof mod.available === 'function');
  assert.equal(typeof mod.label(), 'string');
  assert.equal(typeof mod.desc(), 'string');
});
