// Formação/carreira isolada: ids estáveis, i18n completo, progresso/saves,
// certificações internas e ausência de duplicatas/colisão com #57 e #61.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  INTRO, INTRO_IDS, stepDone, firstPendingStep, introText, localizeIntroPhase
} from '../src/data/intro.js';
import {
  CHAPTER_ASSESSMENTS, CHAPTER_IDS, assessmentById, assessmentResult,
  assessmentStatus, assessmentText
} from '../src/data/assessments.js';
import {
  CAREER_ROLES, ROLE_IDS, roleFor, roleForCompetence, nextRole,
  promotionRequirements, missingCompetencies, cutPassed, introDone, roleText, roleById
} from '../src/data/career.js';
import {
  CERTIFICATIONS, certificationState, earnedCertifications, certificationSummary,
  certificationText, certificationDisclaimer, localizedCertification
} from '../src/data/certifications.js';
import {
  CC_LANGS, CERTIFICATION_DISCLAIMER, CERTIFICATION_SCOPE,
  ROLE_I18N, CERTIFICATION_I18N, CERTIFICATION_DESC_I18N,
  ASSESSMENT_I18N, INTRO_I18N
} from '../src/data/career-i18n.js';
import { STRINGS } from '../src/i18n/strings.js';
import { tx } from '../src/i18n/i18n.js';

const unique = (list) => new Set(list).size === list.length;
const triple = (v) => v && typeof v === 'object' && CC_LANGS.every((c) => typeof v[c] === 'string' && v[c].trim().length > 0);
const donePhases = (ids) => Object.fromEntries(ids.map((id) => [id, { bestStars: 3 }]));
const passedCut = { passed: true, bestPct: 84, scored: 9 };
const TUTORIAL_IDS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'];

test('ids estáveis: intro A1-A8, cargos, avaliações e certificações sem duplicatas', () => {
  assert.deepEqual(INTRO_IDS, [
    'f0-tutorial', 'f0-02-energia', 'f0-03-imagem', 'f0-04-audio',
    'f0-05-conversor', 'f0-06-captura', 'f0-07-transmissao', 'f0-08-avaliacao'
  ]);
  assert.deepEqual(ROLE_IDS, [
    'assistente-montagem', 'operador-montagem', 'operador-corte',
    'tecnico-video', 'coordenador-tecnico', 'diretor-tecnico'
  ]);
  assert.deepEqual(CHAPTER_IDS, [
    'fundamentos', 'audio', 'video', 'rede', 'energia',
    'producao-corporativa', 'esportes', 'broadcast', 'redundancia', 'diagnostico'
  ]);
  assert.deepEqual(CERTIFICATIONS.map((c) => c.id), [
    'montagem-basica', 'operador-montagem', 'fundamentos-live', 'audio-ao-vivo',
    'video-broadcast', 'esportes-ao-vivo', 'redundancia-backup',
    'producoes-profissionais', 'broadcast-avancado', 'temporada-completa'
  ]);
  assert.ok(unique(INTRO_IDS) && unique(ROLE_IDS) && unique(CHAPTER_IDS));
  assert.ok(unique(CERTIFICATIONS.map((c) => c.id)));
  for (const cert of CERTIFICATIONS) {
    assert.ok(cert.phases.length > 0, `${cert.id} sem fases`);
    assert.ok(unique(cert.phases), `${cert.id} com fases duplicadas`);
  }
  for (const a of CHAPTER_ASSESSMENTS) {
    assert.ok(unique(a.criteria.map((c) => c.id)), `${a.id} com critérios duplicados`);
  }
  for (const p of INTRO) {
    assert.ok(unique(p.steps.map((s) => s.id)), `${p.id} com passos duplicados`);
    assert.ok(unique(p.requirements.map((r) => r.id)), `${p.id} com requisitos duplicados`);
  }
  assert.equal(CHAPTER_IDS.length, Object.keys(ASSESSMENT_I18N).length);
  assert.equal(INTRO_IDS.length, Object.keys(INTRO_I18N).length);
  assert.equal(CAREER_ROLES.length, Object.keys(ROLE_I18N).length);
});

test('i18n pt/en/es completo nos dados e no dicionário oficial', () => {
  for (const role of CAREER_ROLES) {
    assert.ok(triple(role.i18n?.name) && triple(role.i18n?.desc), `${role.id} sem i18n`);
    assert.equal(tx(role.i18n.name, 'en'), ROLE_I18N[role.name].name.en);
    assert.equal(roleText(role.i18n.desc, 'es'), ROLE_I18N[role.name].desc.es);
  }
  for (const cert of CERTIFICATIONS) {
    assert.ok(triple(cert.i18n?.name) && triple(cert.i18n?.desc), `${cert.id} sem i18n`);
    assert.equal(certificationText(cert.i18n.name, 'en'), CERTIFICATION_I18N[cert.id].en);
    assert.equal(certificationText(cert.i18n.desc, 'es'), CERTIFICATION_DESC_I18N[cert.id].es);
  }
  for (const a of CHAPTER_ASSESSMENTS) {
    assert.ok(triple(a.i18n?.name) && triple(a.i18n?.desc), `${a.id} sem i18n`);
    for (const c of a.criteria) {
      const tr = a.i18n.criteria[c.id];
      assert.ok(triple(tr?.label) && triple(tr?.hint), `${a.id}/${c.id} sem i18n`);
      assert.equal(assessmentText(tr.label, 'en'), tr.label.en);
    }
  }
  for (const p of INTRO) {
    const i = p.i18n;
    for (const key of ['title', 'client', 'chapter', 'skill', 'summary']) {
      assert.ok(triple(i?.[key]), `${p.id}/${key} sem i18n`);
    }
    assert.ok(i.notes.every(triple), `${p.id}/notes incompleto`);
    assert.equal(i.rundown.length, p.rundown.length * 2, `${p.id}/rundown incompleto`);
    assert.ok(i.rundown.every(triple), `${p.id}/rundown incompleto`);
    assert.ok(i.steps.every((s) => triple(s.action) && triple(s.validacao) && triple(s.feedback)), `${p.id}/steps incompleto`);
    for (const r of p.requirements) {
      assert.ok(triple(i.requirements[r.id]?.label), `${p.id}/${r.id} sem label`);
      assert.ok(triple(i.requirements[r.id]?.hint), `${p.id}/${r.id} sem hint`);
    }
    const en = localizeIntroPhase('en', p);
    const es = localizeIntroPhase('es', p);
    assert.equal(en.title, i.title.en);
    assert.equal(es.summary, i.summary.es);
    assert.equal(en.requirements[0].label, i.requirements[p.requirements[0].id].label.en);
    assert.equal(es.notes[0], i.notes[0].es);
    assert.notEqual(en.title, p.title);
  }
  // Dicionários da homologação: textos oficiais preservados.
  assert.equal(localizeIntroPhase('en', INTRO[0]).title, 'A1 · Getting to know the workbench');
  assert.equal(localizeIntroPhase('en', INTRO[0]).requirements[0].label, 'Camera on the workbench');
  assert.equal(localizeIntroPhase('es', INTRO[7]).title, 'A8 · Evaluación del asistente');
});

test('chaves de interface da formação existem nas três línguas', () => {
  const keys = [
    'formation.cc.title', 'formation.cc.intro.title', 'formation.cc.cert.title',
    'formation.cc.cert.disclaimer', 'formation.cc.assess.title', 'formation.cc.role',
    'formation.cc.level', 'formation.cc.progress', 'formation.cc.internal'
  ];
  for (const k of keys) {
    assert.ok(STRINGS[k], `falta ${k} em strings.js`);
    for (const c of CC_LANGS) assert.ok(STRINGS[k][c], `${k} sem ${c}`);
  }
  assert.equal(STRINGS['formation.cc.cert.disclaimer'].pt, CERTIFICATION_DISCLAIMER.pt);
});

test('progresso e saves: intro, teste de corte, legado e competências', () => {
  const allIntro = donePhases(INTRO_IDS);
  assert.equal(introDone({ phases: allIntro }), true);
  assert.equal(introDone({ phases: { ...allIntro, 'f0-08-avaliacao': null } }), false);
  assert.equal(cutPassed({ cut: passedCut }), true);
  assert.equal(cutPassed({ cut: { ...passedCut, bestPct: 79 } }), false);
  assert.equal(cutPassed({ cut: { ...passedCut, scored: 7 } }), false);

  // Save antigo (v1): sobe por tutorial/nível, sem exigir o teste de corte.
  const legacy = { version: 1, phases: { 'f0-tutorial': { bestStars: 2 } }, cut: null };
  assert.equal(roleFor(legacy, 1), 'Operador de montagem');
  assert.equal(roleForCompetence(legacy, 1), 'Operador de montagem');

  // Save v2: competência manda, nível é tolerância mínima (3 - 2 = 1).
  const competent = {
    version: 2,
    phases: { ...allIntro, ...donePhases(['f1-forum', 'f6-futsal']) },
    assessments: { video: { passed: true } },
    competencies: { video: true },
    cut: passedCut
  };
  assert.equal(roleForCompetence(competent, 3), 'Operador de corte');
  assert.equal(nextRole('Operador de corte').name, 'Técnico de vídeo');
  const req = promotionRequirements('Operador de corte');
  assert.equal(req.requiredLevel, 1);
  assert.deepEqual(req.assessments, ['video']);
  assert.deepEqual(missingCompetencies(competent, 'Técnico de vídeo', 3).map((m) => m.kind), ['phase', 'phase', 'assessment']);
  assert.equal(promotionRequirements('cargo-inexistente'), null);
  assert.equal(roleById('operador-corte').name, 'Operador de corte');
});

test('avaliações: resultado puro preserva competência e não muta o save', () => {
  const evidence = {
    evaluation: { reqs: [{ id: 'sdi', ok: true }, { id: 'mv', ok: true }] },
    quiz: { answers: { q21: { ok: true }, q22: { ok: true }, q17: { ok: true }, q20: { ok: true } } }
  };
  const original = { version: 2, phases: {}, assessments: {}, competencies: {} };
  const result = assessmentResult(original, 'video', evidence, { at: '2026-01-01T00:00:00.000Z' });
  assert.equal(result.ok, true);
  assert.equal(result.score, result.total);
  assert.deepEqual(result.newCompetencies, ['video']);
  assert.deepEqual(original.assessments, {}, 'save original foi mutado');
  assert.equal(result.career.competencies.video, true);

  const retry = assessmentResult(result.career, 'video', {}, { at: '2026-01-02T00:00:00.000Z' });
  assert.equal(retry.ok, false);
  assert.equal(retry.passed, true, 'nota baixa apagou competência conquistada');
  assert.equal(retry.career.assessments.video.attempts, 2);
  assert.equal(retry.career.assessments.video.bestScore, result.total);
  assert.equal(retry.career.competencies.video, true);
  assert.equal(assessmentById('video').id, 'video');
  assert.equal(assessmentById('inexistente'), null);
  const status = assessmentStatus(result.career).find((s) => s.id === 'video');
  assert.equal(status.passed, true);
  assert.equal(status.passedAt, '2026-01-01T00:00:00.000Z');
});

test('coach guiado só avança quando o motor confirma o requisito', () => {
  const phase = INTRO[0];
  const evaluation = { reqs: [{ id: 'cam', ok: true }, { id: 'tripe', ok: false }] };
  assert.equal(stepDone(phase.steps[0], evaluation), true);
  assert.equal(stepDone(phase.steps[1], evaluation), false);
  assert.equal(firstPendingStep(phase, evaluation).id, 'tripe');
  assert.equal(firstPendingStep(phase, { reqs: [{ id: 'cam', ok: true }, { id: 'tripe', ok: true }] }), null);
});

test('certificações são internas, com progresso e aviso explícito', () => {
  assert.equal(CERTIFICATION_SCOPE, 'internal');
  for (const cert of CERTIFICATIONS) {
    assert.equal(cert.scope, 'internal');
    assert.equal(cert.internal, true);
    assert.ok(triple(cert.disclaimer));
    assert.equal(localizedCertification(cert, 'en').disclaimer, CERTIFICATION_DISCLAIMER.en);
  }
  assert.match(certificationDisclaimer('pt'), /não é credencial profissional externa/);
  assert.match(certificationDisclaimer('en'), /not an external professional credential/);
  assert.match(certificationDisclaimer('es'), /no es una credencial profesional externa/);

  const cert = CERTIFICATIONS.find((c) => c.id === 'montagem-basica');
  const career = { version: 2, phases: donePhases(cert.phases) };
  const state = certificationState(career).find((c) => c.id === cert.id);
  assert.equal(state.count, INTRO_IDS.length);
  assert.equal(state.total, INTRO_IDS.length);
  assert.equal(state.earned, true);
  assert.deepEqual(state.missing, []);
  assert.deepEqual(earnedCertifications(career).map((c) => c.id), ['montagem-basica']);
  const summary = certificationSummary(career);
  assert.equal(summary.total, CERTIFICATIONS.length);
  assert.equal(summary.earned, 1);
  assert.deepEqual(certificationState({ phases: {} }).find((c) => c.id === cert.id).missing, INTRO_IDS);
  assert.deepEqual(career.phases, donePhases(cert.phases), 'certificationState mutou o save');
});

test('sem colisão com tutorial #57 / onboarding #61 e sem launcher próprio', () => {
  assert.ok(INTRO_IDS.every((id) => id.startsWith('f0-')));
  assert.deepEqual(INTRO_IDS.filter((id) => TUTORIAL_IDS.includes(id)), []);
  assert.deepEqual(INTRO_IDS.filter((id) => id === 'a1' || id === 'a8'), []);
  assert.equal(globalThis.onairFormationModules, undefined, 'módulo criou launcher/hub no carregamento');
});
