import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProductionFlow, advanceProduction, runProductionDemo, productionOverview, SPORTS } from '../src/data/production-flow.js';

test('produção integrada: contrato, bancada e ensaio reais', () => {
  const flow = createProductionFlow({ sport: 'futebol', seed: 1 });
  assert.equal(flow.phaseId, SPORTS.futebol);
  assert.ok(flow.contract?.id);
  assert.equal(flow.evaluation.allOk, true);
  assert.equal(flow.stars, 3);
  assert.equal(flow.rehearsal.ok, true);
  assert.ok(flow.session.id.startsWith('ses-'));
  assert.equal(flow.cycle.steps.length, 17);
});

test('produção integrada: demo executa as 17 etapas sem falha', () => {
  const r = runProductionDemo(createProductionFlow({ sport: 'futebol', seed: 1 }));
  assert.deepEqual(r.failures, []);
  assert.equal(r.ok, true);
  assert.equal(r.summary.progress, 1);
  assert.equal(r.cycle.steps.every((s) => s.status === 'complete'), true);
  assert.ok(r.finance.profit > 0);
  assert.ok(r.assessment);
  assert.ok(r.evidence.bom && r.evidence.cables && r.evidence.venue);
});

test('produção integrada: resumo separa técnico, financeiro e competência', () => {
  const r = runProductionDemo(createProductionFlow({ sport: 'futsal', seed: 2 }));
  const o = productionOverview(r);
  assert.equal(o.ok, true);
  assert.equal(o.technical.onAir, true);
  assert.ok(o.technical.sources >= 1);
  assert.equal(typeof o.profit, 'number');
  assert.ok(o.competency != null);
});

test('produção integrada: conferência de materiais falha acusa problema', () => {
  const flow = createProductionFlow({ sport: 'futebol', seed: 1 });
  flow.materials = { ok: false, reason: 'material-faltando' };
  const r = runProductionDemo(flow);
  assert.equal(r.ok, false);
  assert.ok(r.failures.some((f) => f.step === 'materiais'));
});

test('produção integrada: evita declarar integração externa real', () => {
  const flow = createProductionFlow({ sport: 'futebol', seed: 1 });
  assert.match(flow.session.contract, /operation|operacao/);
  assert.ok(!/vmix|obs/i.test(flow.session.id));
});

test('produção integrada: etapa inválida não avança', () => {
  const flow = createProductionFlow({ sport: 'futebol', seed: 1 });
  const r = advanceProduction(flow, 'inexistente', { kind: 'x' });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-found');
});
