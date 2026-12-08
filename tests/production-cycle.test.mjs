import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  CYCLE_CONTRACT,
  PRODUCTION_STAGES,
  SESSION_STATUS,
  createProductionSession,
  sessionState,
  advanceStage,
  runProductionCycle,
  isOperationalSource
} from '../src/data/production-cycle.js';

const MODULE_PATH = fileURLToPath(new URL('../src/data/production-cycle.js', import.meta.url));

// Bancada controlada. `cam-off` está desligada e `cam-unplugged` tem o cabo fora:
// nenhuma das duas pode virar fonte operacional.
const BENCH = Object.freeze({
  devices: [
    { uid: 'cam-1', type: 'camera-broadcast' },
    { uid: 'cam-off', type: 'camera-mirrorless' },
    { uid: 'cam-unplugged', type: 'camera-ptz' },
    { uid: 'slides-1', type: 'slides-computer' },
    { uid: 'server-replay', type: 'replay-server' }
  ],
  cables: []
});

const sources = (replayAvailable = true) => [
  {
    id: 'camera:cam-1', kind: 'camera', label: 'Câmera 1', deviceUid: 'cam-1',
    deviceType: 'camera-broadcast', available: true, live: true, reason: ''
  },
  {
    id: 'camera:cam-off', kind: 'camera', label: 'Câmera 2', deviceUid: 'cam-off',
    deviceType: 'camera-mirrorless', available: false, live: false, reason: 'Sem energia'
  },
  {
    id: 'camera:cam-unplugged', kind: 'camera', label: 'Câmera 3', deviceUid: 'cam-unplugged',
    deviceType: 'camera-ptz', available: true, live: false, reason: 'Cabo desconectado'
  },
  {
    id: 'slides:slides-1', kind: 'slides', label: 'Slides', deviceUid: 'slides-1',
    deviceType: 'slides-computer', available: true, live: true, reason: ''
  },
  ...(replayAvailable ? [{
    id: 'replay:clip', kind: 'replay', label: 'Replay · Câmera 1', deviceUid: 'server-replay',
    deviceType: 'replay-server', deviceName: 'Servidor de replay', synthetic: true,
    available: true, live: false, clipOf: 'camera:cam-1', reason: ''
  }] : [])
];

// Mock explícito do contrato #66: a rotina real é injetada, nunca duplicada aqui.
const operationCore = (replayAvailable = true) => ({
  benchSetup(bench) {
    assert.equal(bench, BENCH);
    return {
      sources: sources(replayAvailable),
      replay: replayAvailable
        ? { available: true, serverUid: 'server-replay', serverName: 'Servidor de replay' }
        : { available: false, serverUid: null, serverName: '' }
    };
  },
  sourcesFromBench(bench) {
    assert.equal(bench, BENCH);
    return sources(replayAvailable).filter((source) => source.synthetic !== true);
  }
});

const replayStatus = Object.freeze({
  contract: 'onair.replay.station/1',
  available: true,
  replayInstalled: true,
  hasMatch: true,
  sourceCount: 3,
  clip: { eventId: 'e1', inTick: 10, outTick: 20, cameraId: 'cam-1' }
});

const journey = (overrides = {}) => [
  { stage: 'briefing', evidence: { briefing: { id: 'f1-forum', title: 'Fórum com palestra' } } },
  { stage: 'planejamento', evidence: { planning: { kind: 'visit-validation', ok: true, score: 1 } } },
  {
    stage: 'montagem', bench: BENCH,
    evidence: { assembly: { allOk: true, onAir: true, stars: 3 } }
  },
  { stage: 'validacao', evidence: { validation: { ok: true, version: 3, errors: [], value: { devices: [] } } } },
  {
    stage: 'ensaio',
    evidence: { rehearsal: { status: replayStatus, sources: [sources(true).find((s) => s.id === 'replay:clip')] } }
  },
  {
    stage: 'operacao',
    evidence: {
      operation: {
        contract: 'onair.operation.stations/1', station: 'cortar',
        sources: ['camera:cam-1', 'slides:slides-1', 'replay:clip']
      }
    }
  },
  {
    stage: 'transmissao',
    evidence: { transmission: { contract: 'onair.browser.sources/1', mock: true, connected: true, status: 'active' } }
  },
  { stage: 'avaliacao', evidence: { evaluation: { ok: true, stars: 3 } } },
  { stage: 'encerramento', evidence: { closing: { ok: true, reason: 'transmissão simulada concluída' } } },
  ...(overrides.extra || [])
];

const run = (steps, options = {}) => runProductionCycle(
  createProductionSession({ idSeed: 'qa', phaseId: 'f1-forum' }),
  steps,
  { contracts: { operationCore: operationCore() }, ...options }
);

test('contrato e nove etapas canônicas em ordem fixa', () => {
  assert.equal(CYCLE_CONTRACT, 'onair.production.cycle/1');
  assert.deepEqual([...PRODUCTION_STAGES], [
    'briefing', 'planejamento', 'montagem', 'validacao', 'ensaio',
    'operacao', 'transmissao', 'avaliacao', 'encerramento'
  ]);
  assert.deepEqual(Object.values(SESSION_STATUS), ['em-curso', 'concluida', 'encerrada', 'bloqueada']);
});

test('sessão começa vazia, com ID único e estado canônico', () => {
  const a = createProductionSession({ idSeed: 'wave5d', phaseId: 'f1-forum' });
  const b = createProductionSession({ idSeed: 'wave5d', phaseId: 'f1-forum' });
  assert.notEqual(a.id, b.id);
  assert.match(a.id, /^wave5d-\d{4}$/);
  assert.equal(a.contract, CYCLE_CONTRACT);
  assert.equal(a.stage, null);
  assert.equal(a.stageIndex, -1);
  assert.equal(a.status, SESSION_STATUS.EM_CURSO);
  assert.equal(a.steps.length, 0);
  assert.equal(a.derived, false);
  assert.deepEqual(sessionState(a).sourceIds, []);
  const explicit = createProductionSession({ id: 'sessao-explicita' });
  assert.equal(explicit.id, 'sessao-explicita');
});

test('módulo é puro: sem relógio, aleatoriedade, import de contrato ou motor próprio', () => {
  const code = readFileSync(MODULE_PATH, 'utf8');
  assert.doesNotMatch(code, /^\s*import\s/m);
  assert.doesNotMatch(code, /Date\.now|new Date\(|setTimeout|setInterval|performance\.now|requestAnimationFrame|Math\.random|THREE|WebGL/i);
  assert.doesNotMatch(code, /from ['"]\.\/(briefings|solutions|graph|operacao-core|operation-stations|replay-station|saves-integrity|browser-sources|technical-planning)/);
});

test('jornada completa: nove etapas, fontes válidas e sessão encerrada', () => {
  const result = run(journey());
  assert.equal(result.ok, true, result.reason);
  const { session } = result;
  assert.match(session.id, /^qa-\d{4}$/);
  assert.equal(session.stage, 'encerramento');
  assert.equal(session.stageIndex, 8);
  assert.equal(session.status, SESSION_STATUS.ENCERRADA);
  assert.equal(session.steps.length, 9);
  assert.deepEqual(session.steps.map((step) => step.stage), [...PRODUCTION_STAGES]);
  assert.equal(session.error, null);

  // Câmera desligada e câmera com cabo fora não aparecem; replay aparece porque o servidor existe.
  assert.deepEqual(session.sources.map((source) => source.id), [
    'camera:cam-1', 'slides:slides-1', 'replay:clip'
  ]);
  assert.equal(session.replay.available, true);
  assert.equal(session.replay.clipOf, 'camera:cam-1');
  assert.equal(session.derived, true);

  const state = sessionState(session);
  assert.equal(state.status, SESSION_STATUS.ENCERRADA);
  assert.equal(state.steps, 9);
  assert.deepEqual([...state.sourceIds], ['camera:cam-1', 'slides:slides-1', 'replay:clip']);
  assert.equal(state.replayAvailable, true);
});

test('each advance returns a new immutable session and preserves previous steps', () => {
  const start = createProductionSession({ idSeed: 'imm' });
  const first = advanceStage(start, 'briefing', { evidence: { briefing: { id: 'x', title: 'X' } } });
  assert.equal(first.ok, true);
  assert.notEqual(first.session, start);
  assert.equal(start.steps.length, 0);
  assert.throws(() => { first.session.status = 'changed'; }, TypeError);
  assert.throws(() => { first.session.steps.push({}); }, TypeError);
  const second = advanceStage(first.session, 'planejamento', {
    evidence: { planning: { kind: 'plan-summary', ok: true } }
  });
  assert.equal(second.ok, true);
  assert.deepEqual(second.session.steps.map((step) => step.stage), ['briefing', 'planejamento']);
  assert.deepEqual(first.session.steps.map((step) => step.stage), ['briefing']);
});

test('negativo: pular etapa é recusado e não altera a sessão', () => {
  const session = createProductionSession({ idSeed: 'skip' });
  const result = advanceStage(session, 'operacao', {
    evidence: { operation: { contract: 'onair.operation.stations/1', station: 'cortar', sources: [] } },
    bench: BENCH,
    contracts: { operationCore: operationCore() }
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'STAGE_OUT_OF_ORDER');
  assert.equal(result.expected, 'briefing');
  assert.equal(result.got, 'operacao');
  assert.equal(result.session, session);
  assert.equal(session.stageIndex, -1);
  assert.equal(session.steps.length, 0);
});

test('negativo: fonte inválida (desligada, sem cabo ou inventada) não entra na operação', () => {
  const partial = run(journey().slice(0, 5));
  assert.equal(partial.ok, true, partial.reason);
  for (const bad of ['camera:cam-off', 'camera:cam-unplugged', 'camera: invented', null]) {
    const result = advanceStage(partial.session, 'operacao', {
      evidence: {
        operation: {
          contract: 'onair.operation.stations/1', station: 'cortar',
          sources: ['camera:cam-1', bad]
        }
      }
    });
    assert.equal(result.ok, false, `fonte ${bad} deveria falhar`);
    assert.equal(result.code, 'SOURCE_INVALID');
    assert.equal(result.session, partial.session);
  }
  assert.ok(!isOperationalSource(sources(false).find((s) => s.id === 'camera:cam-off')));
  assert.ok(!isOperationalSource(sources(false).find((s) => s.id === 'camera:cam-unplugged')));
});

test('negativo: replay ausente não aparece e bloqueia o ensaio', () => {
  const steps = journey().slice(0, 4);
  const partial = runProductionCycle(
    createProductionSession({ idSeed: 'noreplay', phaseId: 'f1-forum' }),
    steps,
    { contracts: { operationCore: operationCore(false) }, bench: BENCH }
  );
  assert.equal(partial.ok, true, partial.reason);
  assert.equal(partial.session.replay.available, false);
  assert.ok(!partial.session.sources.some((source) => source.kind === 'replay' || source.synthetic));

  const rehearsal = advanceStage(partial.session, 'ensaio', {
    evidence: {
      rehearsal: {
        status: { ...replayStatus, replayInstalled: false, available: false },
        sources: []
      }
    }
  });
  assert.equal(rehearsal.ok, false);
  assert.equal(rehearsal.code, 'REPLAY_UNAVAILABLE');
  assert.equal(rehearsal.session, partial.session);
});

test('negativo: save corrompido é recusado na validação', () => {
  const partial = run(journey().slice(0, 3));
  assert.equal(partial.ok, true, partial.reason);
  const result = advanceStage(partial.session, 'validacao', {
    evidence: {
      validation: {
        ok: false,
        errors: [{ code: 'CORRUPTED_STRUCTURE', path: 'devices[0]' }],
        warnings: []
      }
    }
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'SAVE_INVALID');
  assert.match(result.reason, /corrompido|rejeitado/i);
  assert.equal(result.session, partial.session);
});

test('validação e briefing aceitam resolução por contratos injetados', () => {
  const start = createProductionSession({ idSeed: 'inject', phaseId: 'f1-forum' });
  const first = advanceStage(start, 'briefing', {
    evidence: { briefing: 'f1-forum' },
    contracts: { briefings: { getBriefing: (id) => ({ id, title: 'Fórum' }) } }
  });
  assert.equal(first.ok, true, first.reason);

  const steps = journey().slice(1, 3);
  const partial = runProductionCycle(first.session, steps, {
    contracts: { operationCore: operationCore() }, bench: BENCH
  });
  assert.equal(partial.ok, true, partial.reason);
  const validated = advanceStage(partial.session, 'validacao', {
    evidence: { save: { devices: [], version: 3 } },
    contracts: { savesIntegrity: { validateSave: (save) => ({ ok: true, version: save.version, errors: [] }) } }
  });
  assert.equal(validated.ok, true, validated.reason);
  assert.equal(validated.session.steps.at(-1).detail.version, 3);
});

test('sem injeção de operationCore a bancada não vira fonte inventada', () => {
  const partial = run(journey().slice(0, 2));
  assert.equal(partial.ok, true, partial.reason);
  const result = advanceStage(partial.session, 'montagem', {
    bench: BENCH,
    evidence: { assembly: { allOk: true, onAir: true } }
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'CORE_NOT_INJECTED');
  assert.deepEqual(result.session.sources, []);
});

test('apenas sourcesFromBench injetado deriva fontes, mas não cria replay', () => {
  const core = operationCore();
  const partial = runProductionCycle(
    createProductionSession({ idSeed: 'sourcesonly', phaseId: 'f1-forum' }),
    journey().slice(0, 4),
    { contracts: { operationCore: { sourcesFromBench: core.sourcesFromBench } }, bench: BENCH }
  );
  assert.equal(partial.ok, true, partial.reason);
  assert.ok(partial.session.sources.some((source) => source.id === 'camera:cam-1'));
  assert.equal(partial.session.replay.available, false);
  assert.ok(!partial.session.sources.some((source) => source.synthetic));
});

test('sessão encerrada rejeita novas etapas', () => {
  const done = run(journey());
  assert.equal(done.ok, true);
  const result = advanceStage(done.session, 'avaliacao', { evidence: { evaluation: { ok: true } } });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'SESSION_CLOSED');
});
