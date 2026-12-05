// CAM-07 / CAR-09 / CAR-12 / CAT-08: avaliações, cargos, saves e unlocks.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CHAPTER_ASSESSMENTS, CHAPTER_IDS, assessmentById, evaluateCriterion,
  assessmentResult, assessmentStatus
} from '../src/data/assessments.js';
import { QUESTIONS } from '../src/data/quiz.js';
import { ALL_PHASES } from '../src/data/briefings.js';
import {
  CAREER_ROLES, roleFor, roleForCompetence, promotionRequirements,
  missingCompetencies, LEVEL_TOLERANCE
} from '../src/data/career.js';
import { INTRO_IDS } from '../src/data/intro.js';
import { CATALOG } from '../src/data/equipment.js';
import {
  ACCESS_LEVELS, ROLE_ACCESS, TRAINING_IDS, accessTierFor, accessForCareer,
  equipmentUnlockedFor, filterCatalogByCareer, unlockReport
} from '../src/data/unlocks.js';
import {
  SAVE_VERSION, saveVersion, migrateSave, migrateV1toV2, migrateV2toV3,
  mergeCloudProgress
} from '../src/data/saves.js';
import { mountAssessments } from '../src/ui/assessments.js';

const phaseIds = (ids) => Object.fromEntries(ids.map((id) => [id, { bestStars: 3, bestProfit: 0, plays: 1 }]));
const careerWith = (ids = [], extra = {}) => ({
  version: 2, xp: 0, money: 0, cards: 1, phases: phaseIds(ids), ...extra
});
const cut = { passed: true, bestPct: 90, scored: 12 };
const assessments = (...ids) => Object.fromEntries(ids.map((id) => [id, { passed: true, bestScore: 9, total: 9 }]));
const quizOk = (...ids) => ({ answers: Object.fromEntries(ids.map((id) => [id, { ok: true, tries: 1 }])) });

const reqs = (...ids) => ({ reqs: ids.map((id) => ({ id, ok: true })), allOk: true });

/* ------------------------------- CAM-07 ------------------------------- */
test('CAM-07: dez capítulos nomeados, com 3 a 6 critérios verificáveis', () => {
  assert.deepEqual(CHAPTER_IDS, [
    'fundamentos', 'audio', 'video', 'rede', 'energia',
    'producao-corporativa', 'esportes', 'broadcast', 'redundancia', 'diagnostico'
  ]);
  assert.deepEqual(CHAPTER_ASSESSMENTS.map((a) => a.name), [
    'Fundamentos', 'Áudio', 'Vídeo', 'Rede', 'Energia',
    'Produção corporativa', 'Esportes', 'Broadcast', 'Redundância', 'Diagnóstico'
  ]);
  const phaseReqIds = new Set(ALL_PHASES.flatMap((p) => (p.requirements || []).map((r) => r.id)));
  const questionIds = new Set(QUESTIONS.map((q) => q.id));
  for (const a of CHAPTER_ASSESSMENTS) {
    assert.ok(a.criteria.length >= 3 && a.criteria.length <= 6, `${a.id}: ${a.criteria.length} critérios`);
    assert.equal(new Set(a.criteria.map((c) => c.id)).size, a.criteria.length, `${a.id}: ids repetidos`);
    assert.ok(a.competence && a.desc && (a.phases || []).length, `${a.id}: conteúdo ausente`);
    for (const c of a.criteria) {
      assert.ok(c.label && c.hint, `${a.id}/${c.id}: texto ausente`);
      const v = c.verify || {};
      assert.ok((v.engine?.length || 0) + (v.quiz?.length || 0) > 0, `${a.id}/${c.id}: sem verificação`);
      for (const id of v.quiz || []) assert.ok(questionIds.has(id), `${a.id}/${c.id}: pergunta ${id} inexistente`);
      if (v.engine?.length) {
        assert.ok(v.engine.some((id) => phaseReqIds.has(id)), `${a.id}/${c.id}: req de motor inexistente`);
      }
    }
  }
});

test('CAM-07: um critério do motor e um do quiz são avaliados pela evidência certa', () => {
  const engine = CHAPTER_ASSESSMENTS[0].criteria.find((c) => c.verify.engine);
  const quiz = CHAPTER_ASSESSMENTS[0].criteria.find((c) => c.verify.quiz);
  assert.equal(evaluateCriterion(engine, reqs(engine.verify.engine[0])).ok, true);
  assert.equal(evaluateCriterion(engine, reqs('outro')).ok, false);
  assert.equal(evaluateCriterion(quiz, quizOk(...quiz.verify.quiz)).ok, true);
  assert.equal(evaluateCriterion(quiz, quizOk(quiz.verify.quiz[0])).ok, false);
});

test('CAM-07: avaliação completa registra competência sem mutar a carreira', () => {
  const before = careerWith(INTRO_IDS);
  const snapshot = JSON.stringify(before);
  const evidence = {
    evaluation: reqs('cam', 'power', 'mixer'),
    quiz: quizOk('q09', 'q10', 'q04', 'q05')
  };
  const result = assessmentResult(before, 'fundamentos', evidence, { at: '2026-12-05T00:00:00.000Z' });
  assert.equal(result.ok, true);
  assert.equal(result.score, result.total);
  assert.deepEqual(result.newCompetencies, ['fundamentos']);
  assert.equal(result.career.competencies.fundamentos, true);
  assert.equal(result.career.assessments.fundamentos.passed, true);
  assert.equal(result.career.assessments.fundamentos.attempts, 1);
  assert.equal(JSON.stringify(before), snapshot);
  assert.equal(assessmentStatus(result.career).find((s) => s.id === 'fundamentos').passed, true);
});

test('CAM-07: errar não puni nem apaga competência já conquistada', () => {
  const gained = assessmentResult(careerWith(INTRO_IDS), 'fundamentos', {
    evaluation: reqs('cam', 'power', 'mixer'), quiz: quizOk('q09', 'q10', 'q04', 'q05')
  });
  const failed = assessmentResult(gained.career, 'fundamentos', {}, { at: '2026-12-06T00:00:00.000Z' });
  assert.equal(failed.ok, false);
  assert.equal(failed.passed, true);
  assert.deepEqual(failed.newCompetencies, []);
  assert.equal(failed.career.competencies.fundamentos, true);
  assert.equal(failed.career.assessments.fundamentos.attempts, 2);
  assert.equal(failed.career.assessments.fundamentos.bestScore, gained.score);
});

test('CAM-07: capítulo inexistente não lança e não altera nada', () => {
  const before = careerWith([]);
  const result = assessmentResult(before, 'inexistente', reqs('cam'));
  assert.equal(result.ok, false);
  assert.equal(result.criteria.length, 0);
  assert.deepEqual(result.career, before);
  assert.equal(assessmentById('Fundamentos').id, 'fundamentos');
  assert.equal(assessmentById(null), null);
});

/* ------------------------------- CAR-09 ------------------------------- */
test('CAR-09: cargo por competência ignora XP sozinho e reduz o peso do nível', () => {
  assert.equal(roleForCompetence(null), 'Assistente de montagem');
  assert.equal(roleForCompetence(careerWith([], { xp: 9999 }), 10), 'Assistente de montagem');
  const pronto = careerWith([...INTRO_IDS, 'f1-forum', 'f6-futsal'],
    { xp: 0, cut, assessments: assessments('video') });
  assert.equal(roleForCompetence(pronto, 1), 'Operador de corte');
  assert.equal(roleForCompetence(pronto, 2), 'Operador de corte');
  assert.equal(LEVEL_TOLERANCE, 2);
});

test('CAR-09: cargos altos exigem fases + avaliações + corte', () => {
  const base = [...INTRO_IDS, 'f1-forum', 'f6-futsal', 'f7-webinar', 'f8-camara'];
  const tecnico = careerWith(base, { cut, assessments: assessments('video', 'rede') });
  assert.equal(roleForCompetence(tecnico, 3), 'Técnico de vídeo');
  const semAvaliacao = careerWith(base, { cut, assessments: assessments('video') });
  assert.equal(roleForCompetence(semAvaliacao, 5), 'Operador de corte');
  const diretor = careerWith([...base, 'f4-culto-completo', 'f10-debate', 'f19-futebol'], {
    cut, assessments: assessments('video', 'rede', 'producao-corporativa', 'energia', 'broadcast', 'redundancia')
  });
  assert.equal(roleForCompetence(diretor, 8), 'Diretor técnico');
});

test('CAR-09: save antigo mantém o cargo da regra anterior e cargo gravado não rebaixa', () => {
  const legado = { version: 1, xp: 3000, phases: phaseIds(['f0-tutorial']) };
  assert.equal(roleForCompetence(legado, 10), roleFor(legado, 10));
  assert.equal(roleForCompetence(legado, 10), 'Diretor técnico');
  const migrado = careerWith([], { role: 'Coordenador técnico' });
  assert.equal(roleForCompetence(migrado, 1), 'Coordenador técnico');
});

test('CAR-09: requisitos e faltas são explícitos por cargo', () => {
  for (const r of CAREER_ROLES) {
    const req = promotionRequirements(r.name);
    assert.ok(req, r.name);
    assert.equal(req.role, r.name);
    assert.equal(req.requiredLevel, Math.max(1, req.minLevel - LEVEL_TOLERANCE));
    assert.deepEqual(missingCompetencies(careerWith([]), r.name, 1).length >= 0, true);
  }
  assert.equal(promotionRequirements('cargo inexistente'), null);
  const vazio = careerWith([]);
  const faltas = missingCompetencies(vazio, 'Operador de corte', 1);
  assert.ok(faltas.some((m) => m.kind === 'phase' && m.id === 'f1-forum'));
  assert.ok(faltas.some((m) => m.kind === 'assessment' && m.id === 'video'));
  assert.ok(faltas.some((m) => m.kind === 'cut'));
  const completo = careerWith([...INTRO_IDS, 'f1-forum', 'f6-futsal'], { cut, assessments: assessments('video') });
  assert.deepEqual(missingCompetencies(completo, 'Operador de corte', 1), []);
  assert.equal(missingCompetencies(vazio, 'Assistente de montagem', 1).length, 0);
});

/* ------------------------------- CAT-08 ------------------------------- */
test('CAT-08: regras por cargo são explícitas e ordenadas', () => {
  assert.deepEqual(ACCESS_LEVELS, ['iniciante', 'operador', 'tecnico', 'diretor']);
  for (const role of CAREER_ROLES) assert.ok(ROLE_ACCESS[role.name], role.name);
  assert.equal(accessTierFor({ id: 'local-tomada', fixed: true }), 'iniciante');
  assert.equal(accessTierFor({ id: 'cam-fixa' }), 'iniciante');
  assert.equal(accessTierFor({ id: 'cap-sdi', department: 'video', category: 'captura', roles: ['capture'], tier: 'Intermediário' }), 'operador');
  assert.equal(accessTierFor({ id: 'switcher-sdi', department: 'video', category: 'switchers', roles: ['mixer'], tier: 'Profissional' }), 'operador');
  assert.equal(accessTierFor({ id: 'switch-rede', department: 'rede', roles: [], tier: 'Básico' }), 'tecnico');
  assert.equal(accessTierFor({ id: 'pc-encoder', department: 'informatica', roles: ['encoder'], tier: 'Profissional' }), 'diretor');
  assert.ok(TRAINING_IDS.length >= 20);
});

test('CAT-08: iniciante vê básicos, operador vê captura/switcher, técnico vê rede/energia, diretor vê broadcast', () => {
  const vazio = careerWith([]);
  assert.equal(equipmentUnlockedFor(vazio, 'cam-fixa'), true);
  assert.equal(equipmentUnlockedFor(vazio, 'switcher-sdi-24'), false);
  const operador = careerWith([...INTRO_IDS, 'f1-forum', 'f6-futsal'], { cut, assessments: assessments('video') });
  assert.equal(accessForCareer(operador), 'operador');
  assert.equal(equipmentUnlockedFor(operador, 'cap-sdi'), true);
  assert.equal(equipmentUnlockedFor(operador, 'switcher-sdi'), true);
  assert.equal(equipmentUnlockedFor(vazio, 'cap-sdi'), false);
  const tecnico = careerWith([...INTRO_IDS, 'f1-forum', 'f6-futsal', 'f7-webinar', 'f8-camara'],
    { cut, assessments: assessments('video', 'rede') });
  assert.equal(accessForCareer(tecnico, 3), 'tecnico');
  assert.equal(equipmentUnlockedFor(tecnico, 'switch-rede', 3), true);
  assert.equal(equipmentUnlockedFor(tecnico, 'pc-encoder', 3), false);
  const diretor = careerWith([...INTRO_IDS, 'f1-forum', 'f6-futsal', 'f7-webinar', 'f8-camara',
    'f4-culto-completo', 'f10-debate', 'f19-futebol'], {
    cut, assessments: assessments('video', 'rede', 'producao-corporativa', 'energia', 'broadcast', 'redundancia')
  });
  assert.equal(accessForCareer(diretor, 8), 'diretor');
  assert.equal(equipmentUnlockedFor(diretor, 'pc-encoder', 8), true);
});

test('CAT-08: filtrar não altera o catálogo global e mantém a forma da entrada', () => {
  const amostra = {
    'cam-fixa': CATALOG['cam-fixa'],
    'switcher-sdi-24': CATALOG['switcher-sdi-24'],
    'local-tomada': CATALOG['local-tomada']
  };
  const antes = JSON.stringify(amostra);
  const globais = JSON.stringify(CATALOG);
  const mapa = filterCatalogByCareer(amostra, careerWith([]));
  assert.ok(Array.isArray(mapa) === false);
  assert.deepEqual(Object.keys(mapa), ['cam-fixa', 'local-tomada']);
  assert.equal(JSON.stringify(amostra), antes);
  const lista = filterCatalogByCareer(Object.values(amostra), careerWith([]));
  assert.ok(Array.isArray(lista));
  assert.equal(lista.length, 2);
  assert.equal(JSON.stringify(CATALOG), globais);
  const report = unlockReport(amostra, careerWith([]));
  assert.equal(report.total, 3);
  assert.equal(report.unlockedCount + report.lockedCount, 3);
  assert.equal(report.access, 'iniciante');
});

/* ------------------------------- CAR-12 ------------------------------- */
test('CAR-12: saveVersion reconhece legado, declarado e fora da faixa', () => {
  assert.equal(saveVersion(null), 0);
  assert.equal(saveVersion({}), 0);
  assert.equal(saveVersion({ fases: {} }), 1);
  assert.equal(saveVersion({ xp: 10 }), 1);
  assert.equal(saveVersion({ version: 1 }), 1);
  assert.equal(saveVersion({ version: 2 }), 2);
  assert.equal(saveVersion({ version: 3 }), 3);
  assert.equal(saveVersion({ version: 99 }), SAVE_VERSION);
});

test('CAR-12: v1 → v3 preserva XP, estrelas, fases, dinheiro e cartas', () => {
  const antigo = {
    xp: 775, estrelas: 4, dinheiro: 320, cartas: 2,
    fases: { 'f0-tutorial': 2, 'f1-forum': { stars: 2, lucro: 50 } }
  };
  const antes = JSON.stringify(antigo);
  const novo = migrateSave(antigo, { at: '2026-12-05T00:00:00.000Z' });
  assert.equal(novo.version, 3);
  assert.equal(novo.xp, 775);
  assert.equal(novo.money, 320);
  assert.equal(novo.cards, 2);
  assert.equal(novo.stars, 4);
  assert.equal(novo.phases['f0-tutorial'].bestStars, 2);
  assert.equal(novo.phases['f1-forum'].bestStars, 2);
  assert.equal(novo.phases['f1-forum'].bestProfit, 50);
  assert.equal(typeof novo.assessments, 'object');
  assert.equal(typeof novo.competencies, 'object');
  assert.equal(novo.migratedAt, '2026-12-05T00:00:00.000Z');
  assert.equal(JSON.stringify(antigo), antes);
  assert.deepEqual(migrateSave(novo), novo);
  assert.equal(migrateV1toV2(antigo).version, 2);
  assert.equal(migrateV2toV3({ version: 2 }).version, 3);
});

test('CAR-12: v2 → v3 mantém cargo e avaliações já gravadas', () => {
  const atual = {
    version: 2, xp: 900, money: 100, cards: 3, role: 'Coordenador técnico',
    cut, phases: phaseIds(INTRO_IDS),
    assessments: { video: { passed: true, bestScore: 4 } },
    competencies: { video: true }
  };
  const novo = migrateSave(atual);
  assert.equal(novo.role, 'Coordenador técnico');
  assert.equal(novo.assessments.video.bestScore, 4);
  assert.equal(novo.competencies.video, true);
  assert.deepEqual(novo.cut, cut);
  assert.equal(novo.version, 3);
});

test('CAR-12: nuvem tem autoridade, mas progresso local-only nunca é perdido', () => {
  const local = careerWith(['f0-tutorial', 'f1-forum'], { xp: 100, money: 50, cards: 2 });
  const cloud = careerWith(['f2-podcast'], { xp: 400, money: 20, cards: 1, role: 'Operador de corte',
    assessments: assessments('video'), competencies: { video: true } });
  const before = JSON.stringify({ local, cloud });
  const merged = mergeCloudProgress(local, cloud, { at: '2026-12-05T00:00:00.000Z' });
  assert.equal(merged.version, 3);
  assert.equal(merged.xp, 400);
  assert.equal(merged.money, 50, 'caixa local não volta atrás');
  assert.equal(merged.cards, 2);
  assert.equal(merged.role, 'Operador de corte', 'metadado do servidor');
  assert.ok(merged.phases['f0-tutorial'] && merged.phases['f1-forum'], 'fases locais preservadas');
  assert.ok(merged.phases['f2-podcast']);
  assert.equal(merged.competencies.video, true);
  assert.deepEqual(merged.sync.localOnlyPhases.sort(), ['f0-tutorial', 'f1-forum']);
  assert.equal(JSON.stringify({ local, cloud }), before);
});

test('CAR-12: nuvem vazia mantém só o progresso local; payload de snapshot é aceito', () => {
  const local = careerWith(['f0-tutorial'], { xp: 250 });
  const onlyLocal = mergeCloudProgress(local, null);
  assert.equal(onlyLocal.sync.source, 'local');
  assert.equal(onlyLocal.xp, 250);
  assert.ok(onlyLocal.phases['f0-tutorial']);
  const wrapped = mergeCloudProgress(local, { schema: 1, progress: { career: careerWith(['f2-podcast'], { xp: 700 }) } });
  assert.equal(wrapped.sync.source, 'cloud');
  assert.equal(wrapped.xp, 700);
  assert.ok(wrapped.phases['f0-tutorial'] && wrapped.phases['f2-podcast']);
});

/* -------------------------------- UI -------------------------------- */
test('UI: módulo é autocontido e importa sem DOM', () => {
  const stub = mountAssessments({ doc: null, win: null, storage: null });
  assert.equal(stub.el, null);
  assert.equal(stub.chapters().length, 10);
  assert.deepEqual(stub.status(), []);
  assert.equal(stub.evaluate(), null);
});
