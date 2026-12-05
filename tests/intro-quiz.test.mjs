// Formação P1: slides, quiz, briefing guiado e limites do Modo Livre (dados puros).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SLIDES, SLIDE_KEYS, DRAW_TYPES, slideKeyFor } from '../src/data/slides.js';
import {
  QUESTIONS, QUESTION_TYPES, STEP_QUIZ, stepQuizIds, careerQuizIds, questionById,
  evaluateAnswer, freshQuizState, readQuizState, recordAnswer, quizStats, QUIZ_KEY
} from '../src/data/quiz.js';
import { INTRO, firstPendingStep, stepDone } from '../src/data/intro.js';
import { CATALOG } from '../src/data/equipment.js';
import { REFERENCES } from '../src/data/solutions.js';
import { evaluate, canConnect } from '../src/engine/graph.js';

const source = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');

test('slides: um mapa com 12 equipamentos, 3 a 5 quadros e espaço de vídeo reservado', () => {
  assert.equal(SLIDE_KEYS.length, 12);
  for (const key of SLIDE_KEYS) {
    const entry = SLIDES[key];
    assert.equal(entry.id, key, `${key}: id divergente`);
    assert.ok(entry.name?.trim(), `${key}: sem nome`);
    assert.equal(entry.video, null, `${key}: video precisa ser null (vídeo em breve)`);
    assert.ok(entry.frames.length >= 3 && entry.frames.length <= 5, `${key}: ${entry.frames.length} quadros`);
    for (const f of entry.frames) {
      assert.ok(f.title?.trim() && f.text?.trim(), `${key}: quadro sem título/texto`);
      assert.ok(DRAW_TYPES.includes(f.draw), `${key}: desenho desconhecido ${f.draw}`);
    }
  }
  for (const key of ['camera', 'tripod', 'monitor', 'switcher', 'capture-usb', 'capture-pcie',
    'microphone', 'audio-interface', 'audio-mixer', 'converter', 'encoder', 'network-switch']) {
    assert.ok(SLIDES[key], `slide ausente: ${key}`);
  }
});

test('slides: equipamentos do catálogo encontram o slide certo e itens de apoio não', () => {
  assert.equal(slideKeyFor('cam-fixa', CATALOG), 'camera');
  assert.equal(slideKeyFor('tripe', CATALOG), 'tripod');
  assert.equal(slideKeyFor('monitor', CATALOG), 'monitor');
  assert.equal(slideKeyFor('switcher', CATALOG), 'switcher');
  assert.equal(slideKeyFor('cap-usb', CATALOG), 'capture-usb');
  assert.equal(slideKeyFor('cap-sdi', CATALOG), 'capture-pcie');
  assert.equal(slideKeyFor('mic-fio', CATALOG), 'microphone');
  assert.equal(slideKeyFor('interface', CATALOG), 'audio-interface');
  assert.equal(slideKeyFor('mesa-som', CATALOG), 'audio-mixer');
  assert.equal(slideKeyFor('conv-sdi-hdmi', CATALOG), 'converter');
  assert.equal(slideKeyFor('pc-encoder', CATALOG), 'encoder');
  assert.equal(slideKeyFor('switch-rede', CATALOG), 'network-switch');
  assert.equal(slideKeyFor('operador', CATALOG), null, 'equipe não tem slide de equipamento');
  assert.equal(slideKeyFor('camera'), 'camera', 'aceita a própria chave');
});

test('quiz: banco com 40+ perguntas, 7 tipos e explicação para o erro', () => {
  assert.ok(QUESTIONS.length >= 40, `banco com ${QUESTIONS.length} perguntas`);
  const ids = new Set();
  for (const q of QUESTIONS) {
    assert.ok(!ids.has(q.id), `id repetido: ${q.id}`);
    ids.add(q.id);
    assert.ok(QUESTION_TYPES.includes(q.type), `${q.id}: tipo ${q.type} fora da lista`);
    assert.ok(q.prompt?.trim() && q.explanation?.trim(), `${q.id}: sem enunciado/explicação`);
    assert.ok(Array.isArray(q.options) && q.options.length >= 2, `${q.id}: sem opções`);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${q.id}: resposta inválida`);
    assert.ok(q.skill?.trim(), `${q.id}: sem competência`);
  }
  for (const type of QUESTION_TYPES) assert.ok(QUESTIONS.some((q) => q.type === type), `tipo ausente: ${type}`);
});

test('quiz: resposta errada devolve a explicação e a correta cumpre o objetivo', () => {
  const q = questionById('q09'); // HDMI entre câmera e monitor
  const wrong = evaluateAnswer(q, (q.answer + 1) % q.options.length);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.explanation, q.explanation);
  assert.equal(wrong.correctIndex, q.answer);
  const right = evaluateAnswer(q, q.answer);
  assert.equal(right.ok, true);
  assert.equal(right.explanation, q.success);
  const tf = questionById('q06');
  assert.equal(evaluateAnswer(tf, true).ok, true, 'V/F aceita booleano');
  assert.equal(evaluateAnswer(tf, 'Falso').ok, false);
});

test('quiz: 3 a 5 perguntas após cada etapa A1–A8 e revisão a cada 3 fases', () => {
  assert.equal(Object.keys(STEP_QUIZ).length, 8);
  for (const phase of INTRO) {
    const ids = stepQuizIds(phase.id);
    assert.ok(ids, `${phase.id}: sem quiz`);
    assert.ok(ids.length >= 3 && ids.length <= 5, `${phase.id}: ${ids.length} perguntas`);
    for (const id of ids) assert.ok(questionById(id), `${phase.id}: pergunta inexistente ${id}`);
  }
  assert.equal(stepQuizIds('fase-inexistente'), null);
  for (const n of [1, 2, 4, 5, 7]) assert.equal(careerQuizIds(n), null, `não deve revisar na fase ${n}`);
  for (const n of [3, 6, 9, 12]) {
    const ids = careerQuizIds(n);
    assert.ok(ids.length >= 3 && ids.length <= 5, `fase ${n}: ${ids.length} perguntas`);
    for (const id of ids) assert.ok(questionById(id), `fase ${n}: pergunta inexistente ${id}`);
  }
});

test('quiz: competências são registradas em onair-quiz-v1 sem punição permanente', () => {
  assert.equal(QUIZ_KEY, 'onair-quiz-v1');
  let s = freshQuizState();
  s = recordAnswer(s, 'q01', false, { at: 't1' });
  assert.equal(s.answers.q01.ok, false);
  assert.equal(s.answers.q01.wrong, 1);
  assert.equal(s.skills.camera.mastered, false, 'erro não cria competência');
  assert.ok(!('penalty' in s) && !('xp' in s) && !('money' in s), 'quiz não mexe em carreira');
  s = recordAnswer(s, 'q01', true, { at: 't2' });
  assert.equal(s.answers.q01.ok, true, 'acertar depois apaga o erro');
  assert.equal(s.answers.q01.wrong, 1, 'histórico é informativo, não punitivo');
  assert.equal(s.skills.camera.mastered, true);
  const stats = quizStats(s);
  assert.equal(stats.learned, 1);
  assert.equal(stats.mastered, 1);
  const round = readQuizState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(round.answers.q01, s.answers.q01, 'save antigo é lido sem perder tentativas');
  assert.equal(readQuizState(null).attempts, 0);
});

test('briefing guiado: A1–A8 têm steps com ação, equipamento, porta, validação e feedback', () => {
  assert.equal(INTRO.length, 8);
  for (const phase of INTRO) {
    assert.ok(Array.isArray(phase.steps), `${phase.id}: sem steps`);
    assert.ok(phase.steps.length >= 2 && phase.steps.length <= 7, `${phase.id}: ${phase.steps.length} passos`);
    assert.ok(Array.isArray(phase.slides) && phase.slides.length > 0, `${phase.id}: sem slides`);
    for (const key of phase.slides) assert.ok(SLIDES[key], `${phase.id}: slide ${key} inexistente`);
    const reqIds = phase.requirements.map((r) => r.id);
    const stepIds = phase.steps.map((s) => s.id);
    assert.deepEqual([...stepIds].sort(), [...reqIds].sort(), `${phase.id}: steps e checklist divergentes`);
    for (const step of phase.steps) {
      for (const field of ['action', 'equipamento', 'porta', 'validação', 'feedback']) {
        assert.ok(Object.hasOwn(step, field), `${phase.id}/${step.id}: falta ${field}`);
      }
      assert.ok(step.action?.trim() && step.feedback?.trim() && step.validação?.trim(), `${phase.id}/${step.id}: texto vazio`);
      if (step.equipamento && !CATALOG[step.equipamento]) assert.fail(`${phase.id}/${step.id}: equipamento ${step.equipamento} não existe`);
    }
  }
});

test('terminologia: house mix substitui régie nos arquivos da frente', () => {
  assert.ok(!/régie/i.test(source('../src/data/intro.js')), 'intro.js ainda fala régie');
  assert.ok(!/régie/i.test(source('../src/ui/app.js')), 'app.js ainda fala régie');
  assert.ok(!/régie/i.test(source('../index.html')), 'index.html ainda fala régie');
  assert.match(source('../index.html'), /House mix/);
});

test('coach guiado avança com evaluate() e nunca conecta sozinho', () => {
  const phase = INTRO[1]; // A2: energia da câmera
  const state = REFERENCES[phase.id]();
  const ev = evaluate(CATALOG, state, phase);
  assert.ok(ev.allOk, 'referência da A2 precisa passar');
  for (const step of phase.steps) assert.ok(stepDone(step, ev), `${step.id} deveria estar concluído na referência`);
  assert.equal(firstPendingStep(phase, ev), null);
  const withoutPower = {
    devices: state.devices.map((d) => ({ ...d })),
    cables: state.cables.filter((c) => c.type !== 'ac')
  };
  const evBad = evaluate(CATALOG, withoutPower, phase);
  const pending = firstPendingStep(phase, evBad);
  assert.ok(pending, 'sem energia o coach deve apontar um passo pendente');
  assert.equal(stepDone({ id: 'power' }, evBad), false);

  // A recusa do motor não altera a bancada: o coach apenas explica o erro.
  const wrong = canConnect(CATALOG, withoutPower, { uid: 'cam#1', port: 'out-hdmi-1' }, { uid: 'cam#2', port: 'out-sdi-1' });
  assert.equal(wrong.ok, false);
  assert.equal(withoutPower.cables.length, state.cables.filter((c) => c.type !== 'ac').length, 'nenhum cabo foi adicionado pelo erro');
});

test('erro não trava: bancada errada continua avaliável e pode ser corrigida', () => {
  const phase = INTRO[2]; // A3: HDMI câmera → monitor
  const state = REFERENCES[phase.id]();
  const video = state.cables.find((c) => c.type === 'hdmi');
  assert.ok(video);
  state.cables = state.cables.filter((c) => c !== video);
  const ev = evaluate(CATALOG, state, phase);
  assert.equal(ev.allOk, false);
  assert.ok(firstPendingStep(phase, ev), 'coach mostra o passo pendente sem travar');
  const full = REFERENCES[phase.id]();
  assert.ok(evaluate(CATALOG, full, phase).allOk, 'corrigir o cabo fecha a etapa');
});
