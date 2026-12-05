// Ciclo completo do evento (MOD-10): 17 etapas, transições, capítulos, evidências,
// integrações por contrato e painel autônomo. Sem DOM real, rede, storage global ou relógio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CYCLE_VERSION,
  CHAPTER_ORDER,
  CYCLE_STEPS,
  LINK_CONTRACTS,
  STEP_STATUS,
  advanceBlocker,
  advanceCycle,
  canAdvance,
  chapterAt,
  chapterIndex,
  createEventCycle,
  cycleSummary,
  linkAssessment,
  linkBench,
  linkFinance,
  linkOperation,
  linkRehearsal,
  linkVisit,
  normalizeCycle,
  normalizeEvidence,
  normalizeSeed,
  skipStep,
  unlockChapter,
} from '../src/data/event-cycle.js';
import {
  CYCLE_STORAGE_PREFIX,
  EVENT_CYCLE_UI_VERSION,
  cycleListHtml,
  cycleStorageKey,
  mountEventCycle,
  progressMarkup,
  stepRowHtml,
} from '../src/ui/event-cycle.js';

const stepIds = CYCLE_STEPS.map((item) => item.id);
const findStep = (cycle, id) => cycle.steps.find((item) => item.id === id);
const CONTRACT_PAYLOADS = {
  visita: { ok: true, score: 1, correct: ['energia'], constraints: {} },
  montagem: { devices: [], cables: [], onAir: true, problems: [] },
  ensaio: { ok: true, stable: true, score: 100, failures: [], injected: [] },
  operacao: { ok: true, program: 'cam1', preview: 'cam2', onAir: true, commands: 8 },
  'fechamento-financeiro': { eventId: 'f1', revenue: 5000, totalExpenses: 3200, profit: 1800, margin: 0.36, lines: [] },
  avaliacao: { passed: true, score: 92, runId: 'RUN-7', feedback: 'ok' },
};
const CONTRACT_FNS = { visita: linkVisit, montagem: linkBench, ensaio: linkRehearsal,
  operacao: linkOperation, 'fechamento-financeiro': linkFinance, avaliacao: linkAssessment };
function resolveStep(cycle, id) {
  const link = CONTRACT_FNS[id];
  if (link) return link(cycle, CONTRACT_PAYLOADS[id]);
  return advanceCycle(cycle, id, { kind: 'manual', source: 'player', label: 'evidência ' + id });
}


function resolveBefore(cycle, targetId) {
  let current = cycle;
  const index = stepIds.indexOf(targetId);
  assert.ok(index >= 0, `etapa desconhecida: ${targetId}`);
  for (let i = 0; i < index; i += 1) {
    const id = stepIds[i];
    const step = findStep(current, id);
    const result = step.optional
      ? skipStep(current, id, `preparação do teste: ${id}`)
      : resolveStep(current, id);
    assert.equal(result.ok, true, `falha ao resolver ${id}: ${result.reason}`);
    current = result.cycle;
  }
  return current;
}

function mockStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: (key) => { data.delete(key); },
    _data: data,
  };
}

// DOM mínimo: suficiente para verificar que o mount cria a raiz e renderiza as linhas.
function mockDom() {
  class El {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.id = '';
      this.className = '';
      this.dataset = {};
      this.textContent = '';
      this.innerHTML = '';
      this.style = {};
      this.parentNode = null;
      this.children = [];
      this.attrs = new Map();
      this.listeners = new Map();
    }
    append(child) { child.parentNode = this; this.children.push(child); }
    removeChild(child) { this.children = this.children.filter((item) => item !== child); child.parentNode = null; }
    setAttribute(key, value) { this.attrs.set(key, String(value)); }
    getAttribute(key) { return this.attrs.has(key) ? this.attrs.get(key) : null; }
    addEventListener(type, fn) { this.listeners.set(type, fn); }
    removeEventListener(type) { this.listeners.delete(type); }
    contains() { return true; }
    querySelectorAll() { return []; }
    querySelector() { return null; }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  }
  const head = new El('head');
  const body = new El('body');
  const doc = {
    head, body,
    createElement: (tag) => new El(tag),
    getElementById: () => null,
  };
  return { doc, body, head };
}

test('ciclo: 17 etapas na ordem canônica do briefing à avaliação', () => {
  assert.equal(CYCLE_VERSION, 1);
  assert.equal(CYCLE_STEPS.length, 17);
  assert.deepEqual(stepIds, [
    'briefing', 'visita', 'planejamento', 'selecao', 'equipe', 'materiais', 'transporte',
    'montagem', 'configuracao', 'ensaio', 'operacao', 'falhas', 'encerramento',
    'desmontagem', 'conferencia', 'fechamento-financeiro', 'avaliacao',
  ]);
  assert.deepEqual(CYCLE_STEPS.map((item) => item.label), [
    'Briefing', 'Visita técnica', 'Planejamento', 'Seleção de equipamentos', 'Equipe',
    'Materiais', 'Transporte', 'Montagem', 'Configuração', 'Ensaio', 'Operação',
    'Falhas e imprevistos', 'Encerramento', 'Desmontagem', 'Conferência',
    'Fechamento financeiro', 'Avaliação',
  ]);
  assert.equal(new Set(stepIds).size, 17);
});

test('ciclo: toda etapa tem status, dependências, evidência, executor e transições válidas', () => {
  for (const item of CYCLE_STEPS) {
    assert.ok(item.label && item.hint, `${item.id}: texto ausente`);
    assert.ok(CHAPTER_ORDER.includes(item.chapter), `${item.id}: capítulo inválido`);
    assert.ok(Array.isArray(item.dependsOn), `${item.id}: dependsOn`);
    assert.ok(Array.isArray(item.transitions), `${item.id}: transitions`);
    assert.ok(item.transitions.length <= 1, `${item.id}: no máximo uma transição seguinte`);
    const next = item.transitions[0];
    assert.ok(next === undefined || stepIds.includes(next), `${item.id}: transição inexistente`);
    for (const dep of item.dependsOn) assert.ok(stepIds.includes(dep), `${item.id}: dependência inexistente`);
  }
  assert.deepEqual(CYCLE_STEPS.at(-1).transitions, []);
  for (let i = 0; i < CYCLE_STEPS.length - 1; i += 1) {
    assert.deepEqual(CYCLE_STEPS[i].transitions, [stepIds[i + 1]], `${stepIds[i]}: deve apontar para a próxima`);
    assert.deepEqual(CYCLE_STEPS[i + 1].dependsOn, [stepIds[i]], `${stepIds[i + 1]}: depende da anterior`);
  }
  const cycle = createEventCycle('f1-forum', 1);
  for (const item of cycle.steps) {
    assert.ok(Object.values(STEP_STATUS).includes(item.status));
    assert.equal(item.evidence, null);
    assert.equal(item.completedBy, null);
  }
});

test('ciclo: capítulos são ordenados e etapas iniciais opcionais são explícitas', () => {
  assert.deepEqual(CHAPTER_ORDER.slice(0, 3), ['Assistente de montagem', 'Operador de montagem', 'Fundamentos']);
  assert.equal(chapterIndex('fundamentos'), 2);
  assert.equal(chapterIndex('FUNDAMENTOS'), 2);
  assert.equal(chapterIndex(2), 2);
  assert.equal(chapterIndex('inexistente'), -1);
  assert.equal(chapterIndex(''), -1);
  assert.equal(chapterAt(-1), null);
  assert.equal(chapterAt(2), 'Fundamentos');
  const optional = CYCLE_STEPS.filter((item) => item.optional).map((item) => item.id);
  assert.deepEqual(optional, ['visita', 'planejamento', 'selecao', 'equipe', 'materiais', 'transporte']);
});

test('ciclo: createEventCycle é determinístico, isolado e normaliza seed', () => {
  const a = createEventCycle('f1-forum', 42);
  const b = createEventCycle('f1-forum', 42);
  assert.deepEqual(a, b);
  a.steps[0].label = 'ALTERADO';
  assert.notEqual(b.steps[0].label, 'ALTERADO');
  assert.notDeepEqual(createEventCycle('f1-forum', 43).seed, a.seed);
  assert.equal(normalizeSeed('12'), 12);
  assert.equal(normalizeSeed(-3), 3);
  assert.equal(normalizeSeed('abc'), 1);
  assert.equal(createEventCycle('', 1).phaseId, 'f1-forum');
});

test('ciclo: estado inicial tem briefing pronto e demais etapas pendentes', () => {
  const cycle = createEventCycle('f1-forum', 1);
  assert.equal(cycle.version, CYCLE_VERSION);
  assert.equal(cycle.chapter, 'Fundamentos');
  assert.deepEqual(cycle.log, []);
  assert.equal(findStep(cycle, 'briefing').status, STEP_STATUS.READY);
  assert.equal(findStep(cycle, 'visita').status, STEP_STATUS.PENDING);
  assert.equal(findStep(cycle, 'montagem').status, STEP_STATUS.PENDING);
  assert.equal(canAdvance(cycle, 'briefing'), true);
  assert.equal(canAdvance(cycle, 'visita'), false);
});

test('ciclo: capítulo bloqueia etapas e unlockChapter só avança para frente', () => {
  const cycle = createEventCycle('f0-01', 1, { chapter: 'Assistente de montagem' });
  assert.equal(findStep(cycle, 'montagem').status, STEP_STATUS.LOCKED);
  assert.equal(advanceBlocker(cycle, 'montagem'), 'chapter-locked');
  assert.equal(canAdvance(cycle, 'montagem'), false);

  let ready = advanceCycle(cycle, 'briefing', 'briefing lido').cycle;
  ready = skipStep(ready, 'visita', 'local já conhecido').cycle;
  assert.equal(canAdvance(ready, 'planejamento'), false);
  const unlocked = unlockChapter(ready, 'Operador de montagem');
  assert.equal(unlocked.chapter, 'Operador de montagem');
  assert.equal(findStep(unlocked, 'planejamento').status, STEP_STATUS.READY);
  assert.equal(canAdvance(unlocked, 'planejamento'), true);
  assert.equal(unlockChapter(unlocked, 'Assistente de montagem').chapter, 'Operador de montagem');
  assert.equal(unlockChapter(unlocked, 'capítulo-inventado').chapter, 'Operador de montagem');
});

test('ciclo: avanço inválido por dependência e por etapa inexistente', () => {
  const cycle = createEventCycle('f1-forum', 1);
  const dependent = advanceCycle(cycle, 'montagem', 'material na mesa');
  assert.equal(dependent.ok, false);
  assert.equal(dependent.reason, 'dependencies');
  assert.deepEqual(dependent.cycle, cycle);
  const missing = advanceCycle(cycle, 'etapa-inexistente', 'x');
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'not-found');
  assert.equal(canAdvance(cycle, 'etapa-inexistente'), false);
});

test('ciclo: avanço exige evidência não vazia e registra quem/evidence', () => {
  const cycle = createEventCycle('f1-forum', 1);
  for (const empty of ['', '   ', null, {}, []]) {
    const result = advanceCycle(cycle, 'briefing', empty);
    assert.equal(result.ok, false, `evidência vazia aceita: ${JSON.stringify(empty)}`);
    assert.equal(result.reason, 'missing-evidence');
  }
  const result = advanceCycle(cycle, 'briefing', {
    label: 'Briefing aprovado pelo cliente',
    source: 'briefing',
    ok: true,
    nested: { value: 7 },
    at: '2026-12-05T12:00:00Z',
  });
  assert.equal(result.ok, true);
  const step = findStep(result.cycle, 'briefing');
  assert.equal(step.status, STEP_STATUS.COMPLETE);
  assert.equal(step.completedBy, 'briefing');
  assert.equal(step.evidence.id, 'ev-briefing');
  assert.equal(step.evidence.label, 'Briefing aprovado pelo cliente');
  assert.equal(step.evidence.data.nested.value, 7);
  assert.equal(step.evidence.at, '2026-12-05T12:00:00Z');
  assert.equal(findStep(result.cycle, 'visita').status, STEP_STATUS.READY);
});

test('ciclo: avanço nunca muta o estado recebido e log é append-only', () => {
  const cycle = createEventCycle('f1-forum', 7);
  const before = JSON.stringify(cycle);
  const first = advanceCycle(cycle, 'briefing', 'roteiro lido');
  assert.equal(JSON.stringify(cycle), before);
  assert.equal(first.cycle.log.length, 1);
  const second = advanceCycle(first.cycle, 'briefing', 'segunda vez');
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'already-done');
  assert.deepEqual(second.cycle, first.cycle);
  assert.equal(second.cycle.log.length, 1);
});

test('ciclo: normalizeEvidence aceita texto e rejeita conteúdo sem valor', () => {
  assert.equal(normalizeEvidence('  ok  ', 'ensaio').label, 'ok');
  assert.equal(normalizeEvidence({ source: 'qa', score: 90 }, 'ensaio').source, 'qa');
  assert.equal(normalizeEvidence({ kind: 'ruido', score: 3 }, 'ensaio').kind, 'ruido');
  assert.equal(normalizeEvidence(null, 'ensaio'), null);
  assert.equal(normalizeEvidence(42, 'ensaio'), null);
  assert.equal(normalizeEvidence({}, 'ensaio'), null);
  const circular = { label: 'x', self: null };
  circular.self = circular;
  assert.doesNotThrow(() => normalizeEvidence(circular, 'ensaio'));
});

test('ciclo: etapas opcionais podem ser puladas; obrigatórias não', () => {
  const cycle = createEventCycle('f1-forum', 1);
  const required = skipStep(cycle, 'montagem', 'sem tempo');
  assert.equal(required.ok, false);
  assert.equal(required.reason, 'not-optional');
  const skipped = skipStep(cycle, 'visita', 'visita feita na semana passada');
  assert.equal(skipped.ok, true);
  assert.equal(findStep(skipped.cycle, 'visita').status, STEP_STATUS.SKIPPED);
  assert.equal(findStep(skipped.cycle, 'visita').completedBy, 'player');
  assert.equal(findStep(skipped.cycle, 'visita').evidence.kind, 'skip');
  assert.equal(canAdvance(skipped.cycle, 'planejamento'), true);
  assert.equal(skipStep(skipped.cycle, 'visita').reason, 'already-done');
});

test('ciclo: etapa opcional travada por capítulo também pode ser pulada', () => {
  const cycle = createEventCycle('f1-forum', 1, { chapter: 'Assistente de montagem' });
  assert.equal(findStep(cycle, 'transporte').status, STEP_STATUS.LOCKED);
  const result = skipStep(cycle, 'transporte', 'material entregue direto no local');
  assert.equal(result.ok, true);
  assert.equal(findStep(result.cycle, 'transporte').status, STEP_STATUS.SKIPPED);
});

test('ciclo: normalizeCycle preserva ordem canônica e rejeita status inventado', () => {
  const raw = {
    version: 99,
    phaseId: 'f1-forum',
    seed: '3',
    chapter: 'capítulo-inventado',
    steps: [{ id: 'avaliacao', status: 'inventado' }, { id: 'briefing', status: 'complete' }],
    log: 'não-array',
  };
  const cycle = normalizeCycle(raw);
  assert.equal(cycle.version, CYCLE_VERSION);
  assert.deepEqual(cycle.steps.map((item) => item.id), stepIds);
  assert.equal(cycle.chapter, 'Fundamentos');
  assert.equal(findStep(cycle, 'briefing').status, STEP_STATUS.COMPLETE);
  assert.ok(['ready', 'pending', 'complete', 'skipped', 'locked'].includes(findStep(cycle, 'avaliacao').status));
  assert.deepEqual(cycle.log, []);
});

test('resumo: contadores, progresso, etapa atual e histórico de evidências', () => {
  let cycle = createEventCycle('f1-forum', 3);
  cycle = advanceCycle(cycle, 'briefing', 'briefing ok').cycle;
  cycle = skipStep(cycle, 'visita', 'já visitado').cycle;
  const summary = cycleSummary(cycle);
  assert.equal(summary.version, CYCLE_VERSION);
  assert.equal(summary.phaseId, 'f1-forum');
  assert.equal(summary.seed, 3);
  assert.equal(summary.total, 17);
  assert.equal(summary.completed, 1);
  assert.equal(summary.skipped, 1);
  assert.equal(summary.ready, 1);
  assert.equal(summary.pending, 14);
  assert.equal(summary.locked, 0);
  assert.ok(Math.abs(summary.progress - 2 / 17) < 0.0001, String(summary.progress));
  assert.equal(summary.complete, false);
  assert.equal(summary.currentStep, 'planejamento');
  assert.equal(summary.nextStep, 'planejamento');
  assert.equal(summary.evidenceCount, 2);
  assert.deepEqual(summary.completedBy, ['manual', 'player']);
  assert.equal(summary.logCount, 2);
  assert.equal(summary.steps.length, 17);
  assert.equal(summary.steps[0].evidenceLabel, 'briefing ok');
});

test('resumo: ciclo fecha quando todas as etapas são resolvidas', () => {
  let cycle = createEventCycle('f1-forum', 1);
  for (const id of stepIds) {
    const step = findStep(cycle, id);
    const result = step.optional
      ? skipStep(cycle, id, `opcional ${id}`)
      : resolveStep(cycle, id);
    assert.equal(result.ok, true, `${id}: ${result.reason}`);
    cycle = result.cycle;
  }
  const summary = cycleSummary(cycle);
  assert.equal(summary.completed, 11);
  assert.equal(summary.skipped, 6);
  assert.equal(summary.pending, 0);
  assert.equal(summary.locked, 0);
  assert.equal(summary.progress, 1);
  assert.equal(summary.complete, true);
  assert.equal(summary.currentStep, null);
  assert.equal(summary.evidenceCount, 17);
  assert.equal(summary.logCount, 17);
});

test('integrações: contratos cobrem os seis módulos existentes', () => {
  assert.deepEqual(Object.keys(LINK_CONTRACTS).sort(), [
    'avaliacao', 'ensaio', 'fechamento-financeiro', 'montagem', 'operacao', 'visita',
  ]);
  assert.equal(LINK_CONTRACTS.visita.fn, 'linkVisit');
  assert.equal(LINK_CONTRACTS.montagem.fn, 'linkBench');
  assert.equal(LINK_CONTRACTS.ensaio.fn, 'linkRehearsal');
  assert.equal(LINK_CONTRACTS.operacao.fn, 'linkOperation');
  assert.equal(LINK_CONTRACTS['fechamento-financeiro'].fn, 'linkFinance');
  assert.equal(LINK_CONTRACTS.avaliacao.fn, 'linkAssessment');
});

test('linkVisit: relatório da visita vira evidência da etapa visita', () => {
  const cycle = advanceCycle(createEventCycle('f1-forum', 1), 'briefing', 'briefing').cycle;
  const result = linkVisit(cycle, {
    ok: true, score: 0.89, correct: ['energia', 'internet'],
    constraints: { outlets: 4, internet: 'cabeada' },
  });
  assert.equal(result.ok, true);
  assert.equal(result.stepId, 'visita');
  const evidence = findStep(result.cycle, 'visita').evidence;
  assert.equal(evidence.source, 'venues/validateVisit');
  assert.equal(evidence.kind, 'visit');
  assert.match(evidence.label, /2/);
  assert.equal(evidence.data.constraints.outlets, 4);
  assert.equal(linkVisit(cycle, null).reason, 'invalid-evidence');
});

test('linkBench: bancada com equipamentos e cabos vira evidência de montagem', () => {
  const cycle = resolveBefore(createEventCycle('f1-forum', 1), 'montagem');
  const result = linkBench(cycle, { devices: [{ uid: 'cam#1' }], cables: [{ id: 'c1' }], onAir: true });
  assert.equal(result.ok, true);
  assert.equal(result.stepId, 'montagem');
  const evidence = findStep(result.cycle, 'montagem').evidence;
  assert.equal(evidence.source, 'board/bancada');
  assert.equal(evidence.data.devices, 1);
  assert.equal(evidence.data.cables, 1);
  assert.match(evidence.label, /1 equipamento\(s\), 1 cabo\(s\)/);
});

test('linkRehearsal: score, estabilidade e falhas entram na evidência do ensaio', () => {
  const cycle = resolveBefore(createEventCycle('f1-forum', 1), 'ensaio');
  const result = linkRehearsal(cycle, {
    ok: true, stable: true, score: 100, failures: [], injected: ['bateria'],
  });
  assert.equal(result.ok, true);
  const evidence = findStep(result.cycle, 'ensaio').evidence;
  assert.equal(evidence.source, 'rehearsal/simulateRehearsal');
  assert.match(evidence.label, /100% · estável/);
  assert.deepEqual(evidence.data.injected, ['bateria']);
});

test('linkOperation: resultado da operação vira evidência da etapa operação', () => {
  const cycle = resolveBefore(createEventCycle('f1-forum', 1), 'operacao');
  const result = linkOperation(cycle, { ok: true, program: 'camera:cam1', preview: 'camera:cam2', commands: 8 });
  assert.equal(result.ok, true);
  const evidence = findStep(result.cycle, 'operacao').evidence;
  assert.equal(evidence.source, 'operacao/operationResult');
  assert.equal(evidence.data.program, 'camera:cam1');
  assert.equal(evidence.data.commands, 8);
});

test('linkFinance: fechamento vira evidência da etapa financeira', () => {
  const cycle = resolveBefore(createEventCycle('f1-forum', 1), 'fechamento-financeiro');
  const result = linkFinance(cycle, { eventId: 'f1', revenue: 5000, totalExpenses: 3200, profit: 1800, margin: 0.36 });
  assert.equal(result.ok, true);
  const evidence = findStep(result.cycle, 'fechamento-financeiro').evidence;
  assert.equal(evidence.source, 'finance/closeEvent');
  assert.equal(evidence.data.profit, 1800);
  assert.match(evidence.label, /margem 36%/);
});

test('linkAssessment: avaliação aprovada vira evidência final', () => {
  const cycle = resolveBefore(createEventCycle('f1-forum', 1), 'avaliacao');
  const result = linkAssessment(cycle, { passed: true, score: 92, runId: 'RUN-7', feedback: 'boa operação' });
  assert.equal(result.ok, true);
  const evidence = findStep(result.cycle, 'avaliacao').evidence;
  assert.equal(evidence.source, 'organizations/completeAssessmentRun');
  assert.equal(evidence.data.runId, 'RUN-7');
  assert.match(evidence.label, /92\/100 · aprovado/);
  assert.equal(cycleSummary(result.cycle).complete, true);
});

test('integrações: adaptadores respeitam dependências e não pulam etapas', () => {
  const cycle = createEventCycle('f1-forum', 1);
  const early = linkBench(cycle, { devices: [], cables: [] });
  assert.equal(early.ok, false);
  assert.equal(early.reason, 'dependencies');
  assert.deepEqual(early.cycle, cycle);
  const afterBrief = advanceCycle(cycle, 'briefing', 'briefing').cycle;
  assert.equal(linkFinance(afterBrief, { profit: 10 }).reason, 'dependencies');
  assert.equal(findStep(afterBrief, 'fechamento-financeiro').status, STEP_STATUS.PENDING);
});

test('integrações: payload sem contrato reconhecido não avança o ciclo', () => {
  const cycle = resolveBefore(createEventCycle('f1-forum', 1), 'ensaio');
  for (const [fn, payload] of [
    [linkVisit, {}], [linkBench, {}], [linkRehearsal, {}],
    [linkOperation, {}], [linkFinance, {}], [linkAssessment, {}],
  ]) {
    const result = fn(cycle, payload);
    assert.equal(result.ok, false, `${fn.name} aceitou payload vazio`);
    assert.equal(result.reason, 'invalid-evidence');
  }
});

test('UI: chave de storage versionada por fase', () => {
  assert.equal(CYCLE_STORAGE_PREFIX, 'onair-ciclo-evento-');
  assert.equal(EVENT_CYCLE_UI_VERSION, 1);
  assert.equal(cycleStorageKey('f1-forum'), 'onair-ciclo-evento-f1-forum');
  assert.equal(cycleStorageKey(), 'onair-ciclo-evento-f1-forum');
});

test('UI: HTML das etapas e da barra de progresso escapa conteúdo hostil', () => {
  const markup = progressMarkup(cycleSummary(createEventCycle('f1-forum', 1)));
  assert.match(markup, /aria-valuenow="0"/);
  assert.match(markup, /width:0%/);

  const html = stepRowHtml({
    id: 'briefing', label: '<img src=x onerror=alert(1)>', status: 'ready',
    dependsOn: [], optional: false, hint: '"><script>alert(1)</script>',
    evidence: null, completedBy: null,
  }, 0, { can: true });
  assert.match(html, /data-ec-advance="briefing"/);
  assert.match(html, /data-ec-evidence="briefing"/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;img src=x/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(stepRowHtml({ id: 'montagem', label: 'Montagem', status: 'locked', dependsOn: ['transporte'] }, 7), /disabled/);
  assert.equal(cycleListHtml(createEventCycle('f1-forum', 1)).match(/data-step=/g).length, 17);
});

test('UI: mount sem DOM e sem storage oferece API completa sem lançar', () => {
  assert.doesNotThrow(() => {
    const panel = mountEventCycle({ phaseId: 'f1-forum', doc: null, win: null, storage: null });
    assert.equal(panel.root, null);
    assert.equal(panel.summary().total, 17);
    assert.equal(panel.advance('briefing', 'briefing ok'), true);
    assert.equal(panel.summary().completed, 1);
    assert.equal(panel.advance('briefing', 'de novo'), false);
    assert.equal(panel.skip('visita'), true);
    assert.equal(panel.setChapter('Fundamentos'), 'Fundamentos');
    assert.equal(panel.reset(9), true);
    assert.equal(panel.state().seed, 9);
    assert.equal(panel.destroy(), true);
    assert.equal(panel.destroy(), false);
  });
  assert.doesNotThrow(() => {
    const panel = mountEventCycle({ doc: {}, win: {}, storage: undefined });
    assert.equal(panel.root, null);
    panel.destroy();
  });
});

test('UI: mount com storage retoma o mesmo ciclo e persiste cada avanço', () => {
  const storage = mockStorage();
  const first = mountEventCycle({ phaseId: 'f1-forum', seed: 2, storage, doc: null, win: null });
  assert.equal(first.advance('briefing', 'briefing salvo'), true);
  assert.equal(first.skip('visita', 'já vista'), true);
  const saved = JSON.parse(storage.getItem(cycleStorageKey('f1-forum')));
  assert.equal(saved.version, EVENT_CYCLE_UI_VERSION);
  assert.equal(saved.phaseId, 'f1-forum');
  assert.equal(saved.cycle.seed, 2);
  assert.equal(saved.cycle.steps.find((item) => item.id === 'briefing').status, 'complete');

  const second = mountEventCycle({ phaseId: 'f1-forum', storage, doc: null, win: null });
  assert.equal(second.summary().completed, 1);
  assert.equal(second.summary().skipped, 1);
  assert.equal(second.advance('briefing', 'não pode repetir'), false);
  second.destroy();
  first.destroy();
});

test('UI: mount em DOM mínimo cria raiz, 17 etapas, progresso e remove ao destruir', () => {
  const { doc, body } = mockDom();
  const panel = mountEventCycle({ doc, win: {}, host: body, storage: null, phaseId: 'f1-forum' });
  assert.equal(panel.root.id, 'eventCycle');
  assert.equal(panel.root.getAttribute('role'), 'region');
  assert.equal((panel.root.innerHTML.match(/data-step=/g) || []).length, 17);
  assert.match(panel.root.innerHTML, /aria-label="Progresso do ciclo do evento"/);
  assert.match(panel.root.innerHTML, /data-ec-advance="briefing"/);
  assert.match(panel.root.innerHTML, /data-ec-advance="montagem"[^>]*disabled/);
  assert.equal(panel.root.dataset.progress, String(0));

  assert.equal(panel.advance('briefing', 'briefing no painel'), true);
  assert.ok(Math.abs(Number(panel.root.dataset.progress) - 1 / 17) < 0.0001, panel.root.dataset.progress);
  assert.match(panel.root.innerHTML, /ec-notice ok/);
  assert.equal(panel.advance('montagem', 'fora de ordem'), false);
  assert.match(panel.root.innerHTML, /Conclua as etapas anteriores/);
  assert.equal(panel.destroy(), true);
  assert.equal(body.children.length, 0);
});
