// Certificações internas: fases existentes, progresso e estado sem mutação.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_PHASES } from '../src/data/briefings.js';
import { CERTIFICATIONS, certificationState, earnedCertifications, certificationSummary } from '../src/data/certifications.js';

const phaseIds = new Set(ALL_PHASES.map((p) => p.id));
const careerWith = (ids) => ({ version: 2, xp: 0, phases: Object.fromEntries(ids.map((id) => [id, { bestStars: 3, bestProfit: 0, plays: 1 }])) });

test('certificações: ids únicos, fases existentes e conteúdo', () => {
  assert.equal(new Set(CERTIFICATIONS.map((c) => c.id)).size, CERTIFICATIONS.length);
  for (const cert of CERTIFICATIONS) {
    assert.ok(cert.name && cert.desc, `${cert.id}: conteúdo ausente`);
    assert.ok(Array.isArray(cert.phases) && cert.phases.length > 0, `${cert.id}: sem fases`);
    for (const id of cert.phases) assert.ok(phaseIds.has(id), `${cert.id}: fase inexistente ${id}`);
  }
});

test('certificações: carreira vazia não ganha nada', () => {
  const state = certificationState({ version: 2, phases: {} });
  assert.equal(state.length, CERTIFICATIONS.length);
  assert.ok(state.every((c) => !c.earned && c.count === 0));
  assert.equal(earnedCertifications({ version: 2, phases: {} }).length, 0);
});

test('certificações: concluir as fases ganha a certificação e mostra progresso', () => {
  const cert = CERTIFICATIONS[0];
  const career = careerWith(cert.phases);
  const state = certificationState(career);
  const got = state.find((c) => c.id === cert.id);
  assert.equal(got.earned, true);
  assert.equal(got.count, cert.phases.length);
  assert.deepEqual(got.missing, []);
  assert.equal(earnedCertifications(career)[0].id, cert.id);
  const summary = certificationSummary(career);
  assert.ok(summary.earned >= 1);
  assert.equal(summary.total, CERTIFICATIONS.length);
});

test('certificações: progresso parcial e ausência de mutação', () => {
  const cert = CERTIFICATIONS[0];
  const career = careerWith(cert.phases.slice(0, 1));
  const snap = JSON.stringify(career);
  const got = certificationState(career).find((c) => c.id === cert.id);
  assert.equal(got.earned, false);
  assert.equal(got.count, 1);
  assert.equal(got.total, cert.phases.length);
  assert.equal(got.missing.length, cert.phases.length - 1);
  assert.equal(JSON.stringify(career), snap);
});
