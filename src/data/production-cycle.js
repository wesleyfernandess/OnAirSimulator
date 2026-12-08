// Ciclo completo de produção: orquestração PURA das nove etapas do processo.
//
// Regras deste módulo:
// - não importa nem reimplementa nenhum contrato (#59, #66, #71, #74, #77, #87):
//   cada módulo vizinho entra por injeção (`contracts`) ou já entrega sua evidência;
// - não cria relógio, placar, eventos concorrentes, motor de sinal nada de 3D;
// - não inventa fonte: as fontes operacionais vêm de `benchSetup`/`sourcesFromBench`
//   de `operacao-core.js`, injetados pelo chamador, a partir da bancada efetiva;
// - câmera ausente/desconectada não é fonte válida e replay sem servidor não aparece;
// - não há efeito externo nem tempo: o ID é determinístico (prefixo + sequência).
//
// Uso típico:
//   const cycle = createProductionSession({ idSeed: 'qa', phaseId: 'f1-forum' });
//   const r = advanceStage(cycle, 'briefing', { evidence: { briefing: BRIEFINGS[0] } });
//   ...
//   const result = advanceStage(r.session, 'encerramento', { evidence: { closing: { ok: true } } });
//
// Formato da evidência (cada etapa exige a do módulo correspondente):
//   briefing     { briefing }                 // briefings.js
//   planejamento { planning }                 // technical-planning.js (validateVisit/planSummary)
//   montagem     { assembly }                 // bancada + graph.evaluate/computeStars
//   validacao    { validation }               // saves-integrity.js (validateSave/importSave)
//   ensaio       { rehearsal: { status, sources } } // replay-station.js (status/sources)
//   operacao     { operation }                // operation-stations.js (createStationSession)
//   transmissao  { transmission }             // browser-sources.js (describe)
//   avaliacao    { evaluation }               // sessionResult / applyResult
//   encerramento { closing: { ok: true } }    // confirmação final do chamador

export const CYCLE_CONTRACT = 'onair.production.cycle/1';

export const PRODUCTION_STAGES = Object.freeze([
  'briefing',
  'planejamento',
  'montagem',
  'validacao',
  'ensaio',
  'operacao',
  'transmissao',
  'avaliacao',
  'encerramento'
]);

export const STAGE_LABELS = Object.freeze({
  briefing: 'Briefing',
  planejamento: 'Planejamento técnico',
  montagem: 'Montagem da bancada',
  validacao: 'Validação',
  ensaio: 'Ensaio',
  operacao: 'Operação',
  transmissao: 'Transmissão simulada',
  avaliacao: 'Avaliação',
  encerramento: 'Encerramento'
});

// Estado canônico da sessão: um único valor por vez, sempre a partir destas constantes.
export const SESSION_STATUS = Object.freeze({
  EM_CURSO: 'em-curso',
  CONCLUIDA: 'concluida',
  ENCERRADA: 'encerrada',
  BLOQUEADA: 'bloqueada'
});

const CONTRACT_MARKERS = Object.freeze({
  replay: 'onair.replay.station/1',
  operation: 'onair.operation.stations/1',
  browser: 'onair.browser.sources/1'
});

const PLANNING_KINDS = Object.freeze(['visit-validation', 'plan-summary']);

let sequence = 0;

const isObj = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = (value) => (typeof value === 'string' ? value.trim() : '');
const seedOf = (value) => String(value ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || 'cycle';
const fail = (code, reason, extra = {}) => ({ ok: false, code, reason, ...extra });
const passed = (detail = null) => ({ ok: true, code: null, reason: '', detail });

function snapshot(value) {
  if (Array.isArray(value)) return value.slice();
  if (isObj(value)) return { ...value };
  return value ?? null;
}

// Replay é sempre sintético e derivado de servidor real; nunca uma câmera com outro nome.
const isReplaySource = (source) => Boolean(
  isObj(source) && (source.kind === 'replay' || source.synthetic === true)
);

// Fonte operacional válida: veio da bancada, está ligada (available) e tem caminho
// até a saída (live !== false). `available: false` = câmera ausente/desligada.
export function isOperationalSource(source) {
  return isObj(source)
    && text(source.id).length > 0
    && text(source.deviceUid).length > 0
    && source.available === true
    && source.live !== false
    && !isReplaySource(source);
}

function deriveFromCore(bench, catalog, contracts) {
  const core = isObj(contracts) ? contracts.operationCore : null;
  const setupFn = core && typeof core.benchSetup === 'function' ? core.benchSetup : null;
  const sourcesFn = core && typeof core.sourcesFromBench === 'function' ? core.sourcesFromBench : null;
  if (!setupFn && !sourcesFn) {
    return fail('CORE_NOT_INJECTED', 'Injete operationCore.benchSetup/sourcesFromBench para derivar fontes da bancada.');
  }

  let setup = null;
  let raw = null;
  try {
    if (setupFn) setup = setupFn(bench, catalog);
    if (Array.isArray(setup?.sources)) raw = setup.sources;
    else if (sourcesFn) raw = sourcesFn(bench, catalog);
  } catch (error) {
    return fail('BENCH_SETUP_FAILED', `Falha ao derivar a bancada: ${error?.message || error}`);
  }
  if (!Array.isArray(raw)) raw = [];

  const operational = [];
  const seen = new Set();
  for (const source of raw) {
    if (!isOperationalSource(source) || seen.has(source.id)) continue;
    seen.add(source.id);
    operational.push({ ...source });
  }

  // Replay só entra quando o servidor da bancada existe (benchSetup). Sem ele a
  // lista não contém replay: ausente continua ausente.
  const hasServer = Boolean(setup && isObj(setup.replay) && setup.replay.available === true);
  const replaySource = hasServer
    ? raw.find((source) => isReplaySource(source)
      && source.available === true
      && text(source.clipOf).length > 0)
    : null;
  if (replaySource && !seen.has(replaySource.id)) {
    seen.add(replaySource.id);
    operational.push({ ...replaySource });
  }

  const replay = replaySource
    ? Object.freeze({
      available: true,
      id: replaySource.id,
      clipOf: replaySource.clipOf,
      serverUid: replaySource.deviceUid ?? null,
      serverName: replaySource.deviceName ?? replaySource.label ?? ''
    })
    : Object.freeze({ available: false, id: null, clipOf: null, serverUid: null, serverName: '' });

  return { ok: true, code: null, reason: '', sources: operational, replay };
}

function contextOf(session, input) {
  const hasBench = input.bench !== null && input.bench !== undefined;
  if (!hasBench) {
    return {
      ok: true,
      derived: Boolean(session.derived),
      sources: Array.isArray(session.sources) ? session.sources.map((source) => ({ ...source })) : [],
      replay: isObj(session.replay) ? session.replay : { available: false, id: null, clipOf: null }
    };
  }
  const derived = deriveFromCore(input.bench, input.catalog, input.contracts);
  if (!derived.ok) return derived;
  return {
    ok: true,
    derived: true,
    sources: derived.sources,
    replay: derived.replay
  };
}

function resolveBriefing(identifier, contracts) {
  const source = isObj(contracts) ? contracts.briefings : null;
  if (source && typeof source.getBriefing === 'function') {
    try { return source.getBriefing(identifier); } catch { return null; }
  }
  const list = source && (source.BRIEFINGS || source.briefings);
  if (Array.isArray(list)) return list.find((item) => item && (item.id === identifier || item.phaseId === identifier)) || null;
  if (isObj(list)) return list[identifier] || null;
  return null;
}

function checkBriefing(evidence, ctx) {
  const raw = evidence?.briefing;
  let briefing = raw;
  if (typeof raw === 'string') briefing = resolveBriefing(raw, ctx.contracts);
  if (!isObj(briefing)) return fail('BRIEFING_EVIDENCE_MISSING', 'Etapa briefing exige o briefing do módulo briefings.js.');
  if (briefing.ok === false) return fail('BRIEFING_INVALID', 'Briefing marcado como inválido.');
  const id = text(briefing.id || briefing.phaseId);
  if (!id) return fail('BRIEFING_INVALID', 'Briefing sem id reconhecível.');
  if (ctx.session.phaseId && id !== ctx.session.phaseId && text(briefing.phaseId) !== ctx.session.phaseId) {
    return fail('BRIEFING_PHASE_MISMATCH', `Briefing ${id} não corresponde à fase ${ctx.session.phaseId}.`);
  }
  return passed({ id });
}

function checkPlanning(evidence, ctx) {
  let planning = evidence?.planning;
  if (!planning && isObj(evidence?.answers) && typeof ctx.contracts?.technicalPlanning?.validateVisit === 'function') {
    try {
      planning = ctx.contracts.technicalPlanning.validateVisit(evidence.answers, ctx.session.phaseId);
    } catch (error) {
      return fail('PLANNING_INVALID', `Validação técnica injetada falhou: ${error?.message || error}`);
    }
  }
  if (!isObj(planning)) return fail('PLANNING_EVIDENCE_MISSING', 'Etapa planejamento exige validateVisit/planSummary.');
  if (planning.ok !== true) return fail('PLANNING_INVALID', 'Planejamento técnico não foi aprovado.');
  if (planning.kind && !PLANNING_KINDS.includes(planning.kind)) {
    return fail('PLANNING_CONTRACT_UNKNOWN', `Kind de planejamento desconhecido: ${planning.kind}`);
  }
  return passed({ kind: planning.kind ?? null });
}

function checkAssembly(evidence, ctx) {
  if (!ctx.derived) return fail('BENCH_NOT_DERIVED', 'Sem bancada derivada por operationCore injetado.');
  if (!ctx.sources.length) return fail('NO_VALID_SOURCES', 'A bancada não tem nenhuma fonte operacional válida.');
  const assembly = evidence?.assembly;
  if (!isObj(assembly)) return fail('ASSEMBLY_EVIDENCE_MISSING', 'Etapa montagem exige evidência do motor/grafo.');
  if (assembly.ok === false || assembly.allOk === false || assembly.onAir === false
    || (typeof assembly.stars === 'number' && assembly.stars < 1)) {
    return fail('ASSEMBLY_INVALID', 'Montagem não chegou ao ar.');
  }
  return passed({ sources: ctx.sources.map((source) => source.id) });
}

function checkValidation(evidence, ctx) {
  let validation = evidence?.validation;
  if (!validation && evidence?.save !== undefined && typeof ctx.contracts?.savesIntegrity?.validateSave === 'function') {
    try {
      validation = ctx.contracts.savesIntegrity.validateSave(evidence.save);
    } catch (error) {
      return fail('SAVE_INVALID', `Validador de save injetado falhou: ${error?.message || error}`);
    }
  }
  if (!isObj(validation)) return fail('VALIDATION_EVIDENCE_MISSING', 'Etapa validação exige validateSave/importSave.');
  if (validation.ok !== true || (Array.isArray(validation.errors) && validation.errors.length > 0)) {
    return fail('SAVE_INVALID', 'Save corrompido ou rejeitado pelo contrato de integridade.');
  }
  return passed({ version: validation.version ?? null });
}

function checkRehearsal(evidence, ctx) {
  if (!ctx.replay.available) return fail('REPLAY_UNAVAILABLE', 'Sem servidor de replay na bancada: replay não aparece.');
  const rehearsal = evidence?.rehearsal;
  if (!isObj(rehearsal)) return fail('REHEARSAL_EVIDENCE_MISSING', 'Etapa ensaio exige status/sources de replay-station.');
  const status = isObj(rehearsal.status) ? rehearsal.status : rehearsal;
  if (status.contract !== CONTRACT_MARKERS.replay) {
    return fail('REPLAY_CONTRACT_MISMATCH', 'Evidência de ensaio não veio do contrato de replay-station.');
  }
  if (status.available !== true || status.replayInstalled !== true || status.hasMatch !== true) {
    return fail('REPLAY_NOT_READY', 'Replay sem motor, servidor ou partida não ensaia.');
  }
  const ids = new Set(ctx.sources.map((source) => source.id));
  const clip = (Array.isArray(rehearsal.sources) ? rehearsal.sources : [])
    .find((source) => isReplaySource(source)
      && source.available === true
      && text(source.clipOf).length > 0
      && ids.has(source.clipOf));
  if (!clip) return fail('REPLAY_CLIP_WITHOUT_SOURCE', 'O clipe de replay não aponta para uma fonte válida da bancada.');
  return passed({ clip: clip.id });
}

function checkOperation(evidence, ctx) {
  if (!ctx.derived) return fail('BENCH_NOT_DERIVED', 'Sem bancada derivada por operationCore injetado.');
  if (!ctx.sources.length) return fail('NO_VALID_SOURCES', 'Operação sem fontes válidas derivadas da bancada.');
  const operation = evidence?.operation;
  if (!isObj(operation)) return fail('OPERATION_EVIDENCE_MISSING', 'Etapa operação exige sessão de operation-stations.');
  if (operation.contract !== CONTRACT_MARKERS.operation) {
    return fail('OPERATION_CONTRACT_MISMATCH', 'Evidência de operação não veio do contrato de operation-stations.');
  }
  if (!text(operation.station)) return fail('OPERATION_STATION_MISSING', 'Estação de operação não informada.');
  const refs = Array.isArray(operation.sources)
    ? operation.sources
    : (Array.isArray(operation.sourceIds) ? operation.sourceIds : []);
  if (!refs.length) return fail('OPERATION_SOURCES_MISSING', 'Operação não declarou fontes.');
  const ids = new Set(ctx.sources.map((source) => source.id));
  for (const ref of refs) {
    const id = typeof ref === 'string' ? ref : ref?.id;
    // Fontes ausentes ou desconectadas nunca entram em ctx.sources: a referência falha aqui.
    if (!ids.has(id)) return fail('SOURCE_INVALID', `Fonte ${id ?? '(sem id)'} não é válida na bancada efetiva.`);
  }
  return passed({ sources: refs.length });
}

function checkTransmission(evidence, ctx) {
  const transmission = evidence?.transmission;
  if (!isObj(transmission)) return fail('TRANSMISSION_EVIDENCE_MISSING', 'Etapa transmissão exige describe() de browser-sources.');
  if (transmission.contract !== CONTRACT_MARKERS.browser) {
    return fail('TRANSMISSION_CONTRACT_MISMATCH', 'Evidência de transmissão não veio do contrato de browser-sources.');
  }
  if (transmission.mock !== true) return fail('TRANSMISSION_REAL_NOT_ALLOWED', 'Transmissão real não é permitida: use simulação local marcada como mock.');
  if (transmission.connected !== true && transmission.status !== 'active') {
    return fail('TRANSMISSION_NOT_CONNECTED', 'A sessão de browser sources não está conectada.');
  }
  return passed({ status: transmission.status ?? 'active' });
}

function checkEvaluation(evidence, ctx) {
  const evaluation = evidence?.evaluation;
  if (!isObj(evaluation)) return fail('EVALUATION_EVIDENCE_MISSING', 'Etapa avaliação exige sessionResult/applyResult.');
  if (evaluation.ok === false) return fail('EVALUATION_INVALID', 'Avaliação marcada como inválida.');
  const hasScore = evaluation.ok === true
    || evaluation.finished === true
    || (typeof evaluation.stars === 'number' && evaluation.stars >= 1)
    || (typeof evaluation.accuracy === 'number' && evaluation.accuracy >= 0)
    || (typeof evaluation.score === 'number' && evaluation.score >= 0);
  if (!hasScore) return fail('EVALUATION_INVALID', 'Evidência de avaliação não traz resultado reconhecível.');
  return passed({ stars: evaluation.stars ?? null });
}

function checkClosing(evidence, ctx) {
  const closing = evidence?.closing;
  if (!isObj(closing)) return fail('CLOSING_EVIDENCE_MISSING', 'Etapa encerramento exige confirmação final.');
  if (closing.ok !== true) return fail('CLOSING_INVALID', 'Encerramento não confirmado.');
  return passed({ reason: text(closing.reason) || null });
}

const VALIDATORS = Object.freeze({
  briefing: checkBriefing,
  planejamento: checkPlanning,
  montagem: checkAssembly,
  validacao: checkValidation,
  ensaio: checkRehearsal,
  operacao: checkOperation,
  transmissao: checkTransmission,
  avaliacao: checkEvaluation,
  encerramento: checkClosing
});

/** Cria uma sessão vazia com ID determinístico e estado canônico em-curso. */
export function createProductionSession({ id = null, idSeed = 'cycle', phaseId = null } = {}) {
  const given = text(id);
  const generated = `${seedOf(idSeed)}-${String(++sequence).padStart(4, '0')}`;
  return Object.freeze({
    id: /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(given) ? given : generated,
    contract: CYCLE_CONTRACT,
    phaseId: text(phaseId) || null,
    stage: null,
    stageIndex: -1,
    status: SESSION_STATUS.EM_CURSO,
    steps: Object.freeze([]),
    sources: Object.freeze([]),
    replay: Object.freeze({ available: false, id: null, clipOf: null, serverUid: null, serverName: '' }),
    derived: false,
    error: null
  });
}

/** Projeção somente leitura do estado canônico da sessão. */
export function sessionState(session) {
  if (!isObj(session) || session.contract !== CYCLE_CONTRACT) return null;
  return Object.freeze({
    id: session.id,
    contract: session.contract,
    phaseId: session.phaseId ?? null,
    stage: session.stage,
    stageIndex: session.stageIndex,
    status: session.status,
    steps: session.stageIndex + 1,
    sourceIds: Object.freeze((Array.isArray(session.sources) ? session.sources : []).map((source) => source.id)),
    replayAvailable: Boolean(session.replay?.available),
    error: session.error ? { ...session.error } : null
  });
}

/**
 * Avança exatamente uma etapa. Nunca muta a sessão recebida: devolve uma nova
 * sessão imutável quando passa; quando falha, devolve a sessão original.
 * `input`: { evidence, bench, catalog, contracts }.
 */
export function advanceStage(session, stage, input = {}) {
  if (!isObj(session) || session.contract !== CYCLE_CONTRACT) {
    return fail('SESSION_INVALID', 'Sessão de ciclo inválida.', { session });
  }
  if (session.status === SESSION_STATUS.ENCERRADA) {
    return fail('SESSION_CLOSED', 'Sessão já encerrada.', { session });
  }
  if (!Object.prototype.hasOwnProperty.call(VALIDATORS, stage)) {
    return fail('UNKNOWN_STAGE', `Etapa desconhecida: ${stage}`, { session });
  }
  const expected = PRODUCTION_STAGES[session.stageIndex + 1];
  if (stage !== expected) {
    return fail('STAGE_OUT_OF_ORDER', `Etapa fora de ordem: esperada ${expected}, recebida ${stage}.`,
      { session, expected, got: stage });
  }

  const options = isObj(input) ? input : {};
  const ctx = contextOf(session, options);
  if (!ctx.ok) {
    return { ...ctx, session, stage, expected };
  }
  const evidence = isObj(options.evidence) ? options.evidence : {};
  const check = VALIDATORS[stage](evidence, {
    session,
    contracts: isObj(options.contracts) ? options.contracts : null,
    sources: ctx.sources,
    replay: ctx.replay,
    derived: ctx.derived
  });
  if (!check.ok) {
    return { ...check, session, stage, expected };
  }

  const record = Object.freeze({
    stage,
    label: STAGE_LABELS[stage],
    index: session.stageIndex + 1,
    evidence: snapshot(evidence),
    sources: Object.freeze(ctx.sources.map((source) => source.id)),
    replayAvailable: Boolean(ctx.replay.available),
    detail: snapshot(check.detail),
    status: 'concluida'
  });

  const next = Object.freeze({
    ...session,
    stage,
    stageIndex: record.index,
    status: stage === 'encerramento'
      ? SESSION_STATUS.ENCERRADA
      : (stage === 'avaliacao' ? SESSION_STATUS.CONCLUIDA : SESSION_STATUS.EM_CURSO),
    steps: Object.freeze([...session.steps, record]),
    sources: Object.freeze(ctx.sources.map((source) => ({ ...source }))),
    replay: ctx.replay,
    derived: ctx.derived,
    error: null
  });
  return { ok: true, code: null, reason: '', session: next, stage, expected, detail: check.detail };
}

/** Executa várias etapas em sequência; para na primeira falha sem mutar nada. */
export function runProductionCycle(session, steps, options = {}) {
  if (!Array.isArray(steps)) return fail('STEPS_INVALID', 'Steps deve ser uma lista.', { session });
  let current = session;
  for (const step of steps) {
    if (!isObj(step)) return fail('STEP_INVALID', 'Cada etapa deve ser um objeto.', { session: current });
    const result = advanceStage(current, step.stage, { ...options, ...step });
    if (!result.ok) return { ...result, session: current };
    current = result.session;
  }
  return { ok: true, code: null, reason: '', session: current, error: null };
}

export default {
  CYCLE_CONTRACT,
  PRODUCTION_STAGES,
  STAGE_LABELS,
  SESSION_STATUS,
  createProductionSession,
  sessionState,
  advanceStage,
  runProductionCycle,
  isOperationalSource
};
