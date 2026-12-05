import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEventCycle, advanceCycle, linkVisit, linkBench, linkRehearsal, linkOperation, linkFinance, linkAssessment } from '../src/data/event-cycle.js';
import { LINK_BY_STEP } from '../src/ui/event-cycle.js';
import { createProductionFlow, runProductionDemo, productionOverview } from '../src/data/production-flow.js';

const extras = readFileSync(new URL('../src/ui/extras.js', import.meta.url), 'utf8');

const payloads = {
  visita: { ok: true, score: 100, correct: ['energia'], constraints: {} },
  montagem: { devices: [{ uid: 'a', type: 'cam-fixa' }], cables: [], onAir: true, problems: [] },
  ensaio: { ok: true, stable: true, score: 100, failures: [], injected: [] },
  operacao: { ok: true, program: 'cam1', preview: 'cam2', onAir: true, commands: 4 },
  'fechamento-financeiro': { revenue: 100, profit: 20, margin: 0.2, totalExpenses: 80, lines: [] },
  avaliacao: { score: 90, passed: true, runId: 'run-1', feedback: 'ok' },
};

test('etapas de contrato recusam evidência escrita à mão', () => {
  let cycle = createEventCycle('f1-forum', 1);
  // Etapas manuais até a primeira de contrato.
  cycle = advanceCycle(cycle, 'briefing', { kind: 'briefing', source: 'player', label: 'Lido' }).cycle;
  const refused = advanceCycle(cycle, 'visita', 'visita feita');
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, 'contract-evidence');
  const manualObject = advanceCycle(cycle, 'visita', { label: 'visita feita' });
  assert.equal(manualObject.reason, 'contract-evidence');
});

test('links de contrato concluem o ciclo com evidência real', () => {
  let cycle = createEventCycle('f1-forum', 1);
  for (const step of cycle.steps) {
    const link = LINK_BY_STEP[step.id];
    const result = link
      ? link(cycle, payloads[step.id])
      : advanceCycle(cycle, step.id, { kind: 'manual', source: 'player', label: `Registro: ${step.id}` });
    assert.equal(result.ok, true, `${step.id}: ${result.reason}`);
    cycle = result.cycle;
  }
  assert.equal(cycle.steps.every((s) => s.status === 'complete' || s.status === 'skipped'), true);
  assert.equal(cycle.steps.find((s) => s.id === 'visita').evidence.source, 'venues/validateVisit');
});

test('integração da UI: comparador, editor e contexto do ciclo', () => {
  assert.match(extras, /getSolutions: comparableSolutions/);
  assert.match(extras, /briefing: currentPhase\(\)/);
  assert.match(extras, /onTest: applyEditorScenario/);
  assert.match(extras, /noCareer: true/);
  assert.match(extras, /chapter: phase\.chapter, seed: 1/);
  assert.match(extras, /openModuleName === 'ciclo'/);
});

test('demo de produção declara procedência sintética', () => {
  const result = runProductionDemo(createProductionFlow({ sport: 'futsal', seed: 3 }));
  assert.equal(result.ok, true);
  assert.equal(result.provenance, 'demo');
  assert.equal(productionOverview(result).provenance, 'demo');
  for (const step of result.cycle.steps) {
    if (step.evidence) assert.equal(step.evidence.demo, true);
  }
});
