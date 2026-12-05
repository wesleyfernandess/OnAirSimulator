import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PLAY_VERSION, createProductionSession, currentStep, playSummary, skipOptional,
  chooseContract, visitVenue, planProduction, selectAssets, assignTeam, prepareMaterials,
  dispatchTransport, assemble, configure, rehearse, operate, handleFault, closeProduction,
} from '../src/data/production-session.js';
import { REFERENCES } from '../src/data/solutions.js';
import { technicalVisit } from '../src/data/venues.js';

const fixtureBench = (phaseId) => {
  const bench = REFERENCES[phaseId]();
  bench.devices = [...bench.devices,
    { uid: 'reserva-pilha#1', type: 'pilhas', x: 12, y: 12 },
    { uid: 'tomada-reserva#1', type: 'local-tomada', x: 36, y: 12 },
    { uid: 'modem-reserva#1', type: 'modem-4g', x: 60, y: 12 }];
  bench.cables = [...bench.cables, {
    id: 'res-ac', from: { uid: 'tomada-reserva#1', port: 'out-ac-1' },
    to: { uid: 'modem-reserva#1', port: 'in-ac-1' }, type: 'ac',
  }];
  return bench;
};

const correctAnswers = (session) => {
  const visit = technicalVisit(session.phase, session.seed);
  const answers = {};
  for (const point of visit.points) answers[point.id] = point.correct;
  return answers;
};

function playAll(session, bench) {
  const steps = [
    () => chooseContract(session),
    () => visitVenue(session, correctAnswers(session)),
    () => planProduction(session, bench),
    () => selectAssets(session, bench),
    () => assignTeam(session),
    () => prepareMaterials(session),
    () => dispatchTransport(session),
    () => assemble(session, bench),
    () => configure(session),
    () => rehearse(session),
    () => operate(session, 'preview:set'),
    () => operate(session, 'cut'),
    () => operate(session, 'stream:config'),
    () => handleFault(session),
    () => closeProduction(session),
  ];
  for (const step of steps) {
    const r = step();
    assert.equal(r.ok, true, `${r.reason || ''}`);
  }
  return session;
}

test('produção jogável: sessão começa vazia e exige contrato', () => {
  const s = createProductionSession({ sport: 'futebol', seed: 1 });
  assert.equal(s.version, PLAY_VERSION);
  assert.equal(s.steps.length, 17);
  assert.equal(currentStep(s).id, 'briefing');
  assert.equal(visitVenue(s, {}).ok, false);
  assert.equal(visitVenue(s, {}).reason, 'dependencies');
});

test('produção jogável: percurso completo do jogador fecha 17 etapas', () => {
  const s = createProductionSession({ sport: 'futebol', seed: 1 });
  playAll(s, fixtureBench(s.phaseId));
  const summary = playSummary(s);
  assert.equal(summary.done, 17);
  assert.equal(summary.progress, 1);
  assert.equal(summary.finished, true);
  assert.equal(summary.failures, 0);
  assert.ok(summary.profit > 0);
  assert.equal(summary.competency, 'esportes');
  for (const step of s.steps) {
    assert.equal(step.status, 'complete');
    assert.ok(step.evidence.source);
    assert.equal(step.evidence.demo, false);
  }
});

test('produção jogável: visita reprovada não avança', () => {
  const s = createProductionSession({ sport: 'futsal', seed: 2 });
  assert.equal(chooseContract(s).ok, true);
  const r = visitVenue(s, {});
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'visita-incompleta');
  assert.equal(s.steps.find((x) => x.id === 'visita').status, 'ready');
});

test('produção jogável: bancada inválida reprova planejamento e montagem', () => {
  const s = createProductionSession({ sport: 'futebol', seed: 1 });
  chooseContract(s);
  visitVenue(s, correctAnswers(s));
  const empty = { devices: [], cables: [] };
  assert.equal(planProduction(s, empty).reason, 'bancada-vazia');
  const bad = { devices: [{ uid: 'cam', type: 'cam-fixa', x: 0, y: 0 }], cables: [] };
  const r = planProduction(s, bad);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'plano-invalido');
});

test('produção jogável: etapa opcional pode ser pulada sem quebrar dependências', () => {
  const s = createProductionSession({ sport: 'futebol', seed: 1 });
  chooseContract(s);
  const r = skipOptional(s, 'visita');
  assert.equal(r.ok, true);
  assert.equal(s.steps.find((x) => x.id === 'visita').status, 'skipped');
  assert.equal(skipOptional(s, 'montagem').ok, false);
});

test('produção jogável: falha sem sessão é recusada', () => {
  const s = createProductionSession({ sport: 'futebol', seed: 1 });
  assert.equal(handleFault(s).reason, 'sem-sessao');
  assert.equal(operate(s, 'cut').reason, 'sem-sessao');
});

test('painel jogável usa ações reais e não a demonstração automática', () => {
  const ui = readFileSync(new URL('../src/ui/production-play.js', import.meta.url), 'utf8');
  const extras = readFileSync(new URL('../src/ui/extras.js', import.meta.url), 'utf8');
  assert.match(ui, /mountProductionPlay/);
  assert.match(ui, /getBench/);
  assert.match(ui, /dataset\.ppAction/);
  assert.match(extras, /bProducaoJogavel/);
  assert.doesNotMatch(ui, /runProductionDemo/);
});
