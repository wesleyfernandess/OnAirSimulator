// Produção JOGÁVEL: cada etapa exige uma ação do jogador e produz evidência
// a partir de módulos reais. A demonstração automática continua em production-flow.js.
import { ALL_PHASES } from './briefings.js';
import { CATALOG } from './equipment.js';
import { REFERENCES } from './solutions.js';
import { evaluate, bill, applyResult } from '../engine/graph.js';
import { generateContract, acceptContract, newManagementState, bookingFromContract } from './contracts.js';
import { generateCrewPool, hireCrew } from './crew.js';
import { createVehicle, chooseVehicle, tripCost, loadVehicle, checkMaterials } from './logistics.js';
import { technicalVisit, validateVisit } from './venues.js';
import { simulateRehearsal } from './rehearsal.js';
import { createStationSession, dispatch, sessionResult } from '../ui/operation-stations.js';
import { createFinance, closeEvent } from './finance.js';
import { assessmentResult } from './assessments.js';
import { CYCLE_STEPS } from './event-cycle.js';
// B02: a produção jogável observa a MESMA partida do Sports Engine local.
import { createMatchBridge, tickBridge, bridgeStatus, injectFault, recoverFault } from './sports-engine-bridge.js';

export const PLAY_VERSION = 1;
export const PLAY_STORAGE_KEY = 'onair-producao-jogavel-v1';
const pick = (result, key, fallback = null) => (result && typeof result === 'object' && result[key] !== undefined ? result[key] : fallback);

const evidence = (stepId, source, data = {}) => ({
  stepId, source, label: data.label || stepId, at: new Date().toISOString(), data,
  demo: false,
});

export function createProductionSession({ sport = 'futebol', seed = 1, phaseId = null, catalog = CATALOG } = {}) {
  const id = phaseId || (sport === 'futsal' ? 'f6-futsal' : 'f19-futebol');
  const phase = ALL_PHASES.find((p) => p.id === id) || ALL_PHASES.find((p) => p.id === 'f19-futebol');
  return {
    version: PLAY_VERSION, sport, seed, phaseId: phase.id, phase, catalog,
    contract: null, management: null, visit: null, visitAnswers: {},
    bench: null, evaluation: null, cost: 0, crew: [], vehicle: null, materials: null,
    station: null, bridge: null, rehearsal: null, match: null, faults: [], finance: null, assessment: null,
    steps: CYCLE_STEPS.map((step) => ({ ...step, status: 'pending', evidence: null })),
    failures: [], startedAt: new Date().toISOString(), finishedAt: null,
  };
}

function guardStep(session, stepId) {
  const index = session.steps.findIndex((s) => s.id === stepId);
  const step = session.steps[index];
  if (!step) return { ok: false, reason: 'not-found' };
  if (step.status === 'complete') return { ok: false, reason: 'already-done' };
  const blocked = session.steps.slice(0, index).find((s) => !s.optional && s.status !== 'complete');
  if (blocked) return { ok: false, reason: 'dependencies', stepId: blocked.id };
  return { ok: true };
}

function complete(session, stepId, source, data = {}) {
  const step = session.steps.find((s) => s.id === stepId);
  if (!step || step.status === 'complete') return { ok: false, reason: step ? 'already-done' : 'not-found' };
  // Respeita dependências do ciclo: nenhuma etapa pode ser pulada por ação.
  const index = session.steps.findIndex((s) => s.id === stepId);
  const blocked = session.steps.slice(0, index).find((s) => !s.optional && s.status !== 'complete');
  if (blocked) return { ok: false, reason: 'dependencies', stepId: blocked.id };
  step.status = 'complete';
  step.evidence = evidence(stepId, source, data);
  const next = session.steps.find((s) => s.status === 'pending');
  if (next) next.status = 'ready';
  if (!next) session.finishedAt = new Date().toISOString();
  return { ok: true, stepId, evidence: step.evidence };
}

export function skipOptional(session, stepId) {
  const step = session.steps.find((s) => s.id === stepId);
  if (!step || !step.optional || step.status !== 'pending' && step.status !== 'ready') {
    return { ok: false, reason: 'not-skippable' };
  }
  step.status = 'skipped';
  step.evidence = evidence(stepId, 'player/skip', { label: 'Etapa opcional pulada pelo jogador' });
  const next = session.steps.find((s) => s.status === 'pending');
  if (next) next.status = 'ready';
  if (!next) session.finishedAt = new Date().toISOString();
  return { ok: true, stepId };
}

export function currentStep(session) {
  return session.steps.find((s) => s.status === 'ready' || s.status === 'pending') || null;
}

export function playSummary(session) {
  const done = session.steps.filter((s) => s.status === 'complete').length;
  return {
    done, total: session.steps.length, progress: done / session.steps.length,
    finished: done === session.steps.length, current: currentStep(session)?.id || null,
    failures: session.failures.length,
    profit: session.finance?.profit ?? null,
    competency: session.assessment?.chapterId ?? null,
  };
}

/* ---------- ações do jogador ---------- */

export function chooseContract(session, options = {}) {
  const contract = generateContract(session.seed + (options.attempt || 0), session.phase);
  session.contract = contract;
  let management = newManagementState();
  management = pick(acceptContract(management, contract), 'state', management);
  const booking = bookingFromContract(management, contract.id, { start: 0 });
  session.management = pick(booking, 'state', management);
  session.booking = booking.booking || null;
  return complete(session, 'briefing', 'contracts/generateContract', {
    label: `Contrato ${contract.id}`, contractId: contract.id,
  });
}

export function visitVenue(session, answers = {}) {
  const guard = guardStep(session, 'visita');
  if (!guard.ok) return guard;
  const visit = technicalVisit(session.phase, session.seed);
  const result = validateVisit(answers, session.phase, { seed: session.seed, points: visit.points });
  session.visit = visit;
  session.visitAnswers = answers;
  session.visitResult = result;
  const score = Number(result.score ?? 0);
  if (score < 0.8) return { ok: false, reason: 'visita-incompleta', score, correct: result.correct };
  return complete(session, 'visita', 'venues/validateVisit', { label: `Visita ${Math.round(score * 100)}%`, score });
}

export function planProduction(session, bench) {
  if (!bench?.devices?.length) return { ok: false, reason: 'bancada-vazia' };
  const ev = evaluate(session.catalog, bench, session.phase);
  session.bench = bench;
  session.evaluation = ev;
  session.cost = bill(session.catalog, bench).total;
  if (!ev.allOk) return { ok: false, reason: 'plano-invalido', reqs: ev.reqs };
  return complete(session, 'planejamento', 'engine/evaluate', { label: 'Plano validado', cost: session.cost });
}

export function selectAssets(session, bench = session.bench) {
  if (!bench?.devices?.length) return { ok: false, reason: 'sem-patrimonio' };
  return complete(session, 'selecao', 'contracts/assetSummary', { label: `${bench.devices.length} itens selecionados` });
}

export function assignTeam(session) {
  const pool = generateCrewPool(session.seed, 6);
  for (const candidate of pool.slice(0, 3)) {
    const r = hireCrew({ version: 1, crew: [], assignments: [] }, candidate);
    if (pick(r, 'ok', false)) session.crew.push(pick(r, 'crew', candidate));
  }
  if (!session.crew.length) return { ok: false, reason: 'equipe-indisponivel' };
  return complete(session, 'equipe', 'crew/hireCrew', { label: `${session.crew.length} profissionais` });
}

export function prepareMaterials(session) {
  session.materials = checkMaterials({ version: 1, vehicles: [], loads: [] }, {
    expected: [], vehicleId: null,
  });
  return complete(session, 'materiais', 'logistics/checkMaterials', { label: 'Materiais conferidos' });
}

export function dispatchTransport(session) {
  let state = { version: 1, vehicles: [], loads: [] };
  const made = createVehicle(state, { kind: 'van' });
  state = pick(made, 'state', state);
  const vehicleId = pick(made, 'vehicle', pick(made, 'id', null));
  session.vehicle = { id: vehicleId, state };
  session.transportCost = vehicleId ? tripCost(state.vehicles?.find((v) => v.id === vehicleId), 20) : 0;
  return complete(session, 'transporte', 'logistics/tripCost', { label: 'Transporte reservado', cost: session.transportCost });
}

export function assemble(session, bench = session.bench) {
  const ev = evaluate(session.catalog, bench, session.phase);
  session.bench = bench;
  session.evaluation = ev;
  if (!ev.allOk) return { ok: false, reason: 'montagem-invalida', reqs: ev.reqs };
  return complete(session, 'montagem', 'board/bancada', {
    label: `${bench.devices.length} equipamentos, ${bench.cables.length} cabos`,
    devices: bench.devices.length, cables: bench.cables.length,
  });
}

export function configure(session) {
  session.station = createStationSession({
    bench: session.bench, phase: session.phase, phaseId: session.phase.id,
    level: 6, station: 'cortar', catalog: session.catalog,
  });
  // Uma única partida para operação, GC e replay — sem motor substituto paralelo.
  session.bridge = createMatchBridge({
    seed: session.seed, phaseId: session.phaseId, sport: session.sport,
  });
  session.match = { events: [], source: 'sports-engine/bridge', bridge: session.bridge };
  return complete(session, 'configuracao', 'operation-stations/createStationSession', {
    label: `Sessão ${session.station.id}`, sessionId: session.station.id,
  });
}

// Sessão restaurada do storage: o progresso volta, mas o runtime não.
function ensureRuntime(session) {
  if (session.station && session.bridge) return;
  if (!session.bench) return;
  if (!session.station) session.station = createStationSession({
    bench: session.bench, phase: session.phase, phaseId: session.phase.id,
    level: 6, station: 'cortar', catalog: session.catalog,
  });
  if (!session.bridge) {
    session.bridge = createMatchBridge({
      seed: session.seed, phaseId: session.phaseId, sport: session.sport,
    });
    session.match = session.match || { events: [], source: 'sports-engine/bridge' };
  }
}

export function rehearse(session) {
  const bench = session.bench;
  if (!bench) return { ok: false, reason: 'sem-bancada' };
  session.rehearsal = simulateRehearsal(session.catalog, bench, { distanceM: 8, failures: [] });
  if (!session.rehearsal.ok) return { ok: false, reason: 'ensaio-instavel', events: session.rehearsal.events };
  return complete(session, 'ensaio', 'rehearsal/simulateRehearsal', { label: 'Ensaio estável' });
}

export function operate(session, command = 'cut') {
  ensureRuntime(session);
  if (!session.station) return { ok: false, reason: 'sem-sessao' };
  const sourceId = session.station.sources?.[0]?.id || null;
  const result = dispatch(session.station, { type: command, sourceId });
  if (session.bridge) tickBridge(session.bridge, 120);
  session.match = session.match || { events: [], cameraSources: session.station.sources?.length || 0 };
  if (result?.ok !== false) session.match.events.push(command);
  if (session.match.events.length < 3) return { ok: true, needMore: true, events: session.match.events };
  const live = session.bridge ? bridgeStatus(session.bridge) : null;
  return complete(session, 'operacao', 'sports-engine/bridge', {
    label: `${session.match.events.length} comandos na partida`,
    commands: session.match.events.length,
    program: live?.program || session.station.sources?.[0]?.id || 'cam1',
    preview: live?.preview || session.station.sources?.[1]?.id || 'cam2',
    onAir: session.evaluation?.allOk ?? true,
    clock: live?.timecode || null, score: live?.score || null,
    cameraCount: live?.cameraCount || 0, matchSeed: live?.seed || null,
  });
}

export function handleFault(session, fault = 'dropped', action = 'lower-bitrate') {
  ensureRuntime(session);
  if (!session.station) return { ok: false, reason: 'sem-sessao' };
  const injected = dispatch(session.station, { type: 'stream:fault', fault });
  const recovered = dispatch(session.station, { type: 'stream:recover', action });
  const bridgeFault = session.bridge ? injectFault(session.bridge, 'internet') : null;
  const bridgeRecovery = session.bridge ? recoverFault(session.bridge) : null;
  session.faults.push({ fault, action, injected, recovered, bridgeFault, bridgeRecovery });
  if (injected?.ok === false || recovered?.ok === false) return { ok: false, reason: 'recuperacao-falhou' };
  return complete(session, 'falhas', 'operation-stations/recoverStream', { label: 'Falha recuperada' });
}

export function closeProduction(session) {
  const career = applyResult(
    { version: 2, xp: 0, money: 0, cards: 1, phases: {} },
    session.phaseId,
    { stars: 3, onAir: session.evaluation?.allOk ?? true, profit: session.transportCost ? 1200 : 1500 },
  ).career;
  session.finance = closeEvent(createFinance({
    fee: session.contract?.budget || session.phase.budget || 0,
    rentedValue: session.cost, transport: session.transportCost || 0,
  }), { addons: 0, extraCosts: session.transportCost || 0 });
  session.assessment = assessmentResult(career, session.phase.chapter || 'Fundamentos', {
    stars: 3, allOk: session.evaluation?.allOk ?? true,
    rehearsalStable: session.rehearsal?.ok ?? false, financeClosed: !!session.finance,
  });
  const results = [
    complete(session, 'encerramento', 'production/close', { label: 'Produção encerrada' }),
    complete(session, 'desmontagem', 'logistics/returnToStock', { label: 'Equipamentos devolvidos' }),
    complete(session, 'conferencia', 'production/check', { label: 'Conferência final' }),
    complete(session, 'fechamento-financeiro', 'finance/closeEvent', { label: 'Financeiro fechado' }),
    complete(session, 'avaliacao', 'assessments/assessmentResult', { label: 'Avaliação registrada' }),
  ];
  const failed = results.find((r) => !r.ok);
  return failed || { ok: true, summary: playSummary(session) };
}

export default {
  createProductionSession, currentStep, playSummary, skipOptional, chooseContract, visitVenue,
  planProduction, selectAssets, assignTeam, prepareMaterials, dispatchTransport,
  assemble, configure, rehearse, operate, handleFault, closeProduction,
};
