// Marco P1: produção integrada de futebol/futsal, conectando módulos existentes
// por contratos puros. Não reimplementa motor, replay, gestão nem operação.
import { ALL_PHASES } from './briefings.js';
import { CATALOG } from './equipment.js';
import { REFERENCES } from './solutions.js';
import { evaluate, bill, stars, applyResult } from '../engine/graph.js';
import { generateContract, acceptContract, newManagementState, bookingFromContract, buyAsset, rentAsset, reserveAsset, useAsset } from './contracts.js';
import { generateCrewPool, hireCrew, assignCrew } from './crew.js';
import { createVehicle, chooseVehicle, loadVehicle, checkMaterials, tripCost, returnToStock } from './logistics.js';
import { technicalVisit, validateVisit, buildVenue, venueFromBench, exportBom, exportCableList } from './venues.js';
import { simulateRehearsal } from './rehearsal.js';
import { createStationSession, dispatch, sessionResult } from '../ui/operation-stations.js';
import { normalizeReplayEvent, cameraSourcesFromMatch, replayMarkers, toStationCommand } from './sports-adapter.js';
import { createFinance, closeEvent } from './finance.js';
import { assessmentResult } from './assessments.js';
import { createEventCycle, advanceCycle, linkVisit, linkBench, linkRehearsal, linkOperation, linkFinance, linkAssessment, cycleSummary } from './event-cycle.js';

export const PRODUCTION_FLOW_VERSION = 1;
export const SPORTS = Object.freeze({ futebol: 'f19-futebol', futsal: 'f6-futsal' });

const pick = (result, key, fallback = null) => (result && typeof result === 'object' && result[key] !== undefined ? result[key] : fallback);
const stateOf = (result) => pick(result, 'state', pick(result, 'management', null));

export function createProductionFlow({ sport = 'futebol', seed = 1, phaseId = null, catalog = CATALOG } = {}) {
  const id = phaseId || SPORTS[sport] || SPORTS.futebol;
  const phase = ALL_PHASES.find((p) => p.id === id) || ALL_PHASES.find((p) => p.id === SPORTS.futebol);
  const contract = generateContract(seed, phase);
  let management = newManagementState();
  const accepted = acceptContract(management, contract);
  management = pick(accepted, 'state', management);
  const booking = bookingFromContract(management, contract.id, { start: 0 });
  management = pick(booking, 'state', management);

  const bench = REFERENCES[phase.id] ? REFERENCES[phase.id]() : { devices: [], cables: [] };
  const ev = evaluate(catalog, bench, phase);
  const cost = bill(catalog, bench).total;
  const st = stars(catalog, bench, phase, { refCost: cost, mistakes: 0 });

  const visit = technicalVisit(phase, seed);
  const answers = {};
  for (const point of visit.points) answers[point.id] = point.correct;
  const visitResult = validateVisit(answers, phase, { seed, points: visit.points });
  const venue = applyVisitSafe(buildVenue(phase, seed), visitResult.constraints);
  const venueFromBenchState = venueFromBench(bench, phase.id, { venue });

  const crewPool = generateCrewPool(seed, 8);
  let crewState = { version: 1, crew: [], assignments: [] };
  let hired = 0;
  for (const candidate of crewPool) {
    if (hired >= 4) break;
    const r = hireCrew(crewState, candidate);
    if (pick(r, 'ok', false)) { crewState = pick(r, 'state', crewState); hired++; }
  }
  if (crewState.crew?.length) crewState = pick(assignCrew(crewState, crewState.crew[0].id, booking.booking?.id || contract.id, 'operador'), 'state', crewState);

  let vehicleState = { version: 1, vehicles: [], loads: [] };
  const made = createVehicle(vehicleState, { kind: 'van' });
  vehicleState = pick(made, 'state', vehicleState);
  const vehicleId = pick(made, 'vehicle', pick(made, 'id', null));
  if (vehicleId) {
    const loaded = loadVehicle(vehicleState, vehicleId, { items: [{ id: 'cam', weightKg: 4, volumeM3: 0.05 }, { id: 'switcher', weightKg: 6, volumeM3: 0.08 }] });
    vehicleState = pick(loaded, 'state', vehicleState);
  }
  const materials = checkMaterials(vehicleState, { expected: [], vehicleId });
  const transportCost = vehicleId ? tripCost(vehicleState.vehicles?.find((v) => v.id === vehicleId), visit.expected?.maxDistance || 20) : 0;
  if (vehicleId) vehicleState = pick(returnToStock(vehicleState, vehicleId), 'state', vehicleState);

  const rehearsalBench = {
    ...bench,
    devices: [...bench.devices,
      { uid: 'reserva-pilha#1', type: 'pilhas', x: 12, y: 12 },
      { uid: 'tomada-reserva#1', type: 'local-tomada', x: 36, y: 12 },
      { uid: 'modem-reserva#1', type: 'modem-4g', x: 60, y: 12 }],
    cables: [...bench.cables, { id: 'res-ac', from: { uid: 'tomada-reserva#1', port: 'out-ac-1' }, to: { uid: 'modem-reserva#1', port: 'in-ac-1' }, type: 'ac' }],
  };
  const rehearsal = simulateRehearsal(catalog, rehearsalBench, { distanceM: Math.min(8, visitResult.constraints?.maxDistance || 8), failures: [] });
  const session = createStationSession({ bench, phase, phaseId: phase.id, level: 6, station: 'cortar', catalog });

  return {
    version: PRODUCTION_FLOW_VERSION,
    sport,
    seed,
    phaseId: phase.id,
    phase,
    catalog,
    contract,
    management,
    booking: booking.booking || null,
    bench,
    evaluation: ev,
    cost,
    stars: st.stars,
    visit,
    visitResult,
    venue: venueFromBenchState,
    bom: exportBom(venueFromBenchState, bench, catalog),
    cableList: exportCableList(venueFromBenchState, bench, catalog),
    crewState,
    vehicleState,
    materials,
    transportCost,
    rehearsal,
    session,
    finance: null,
    assessment: null,
    cycle: createEventCycle(phase.id, seed, { chapter: phase.chapter }),
    failures: [],
  };
}

function applyVisitSafe(venue, constraints) {
  if (!constraints) return venue;
  const out = JSON.parse(JSON.stringify(venue));
  for (const z of out.zones || []) {
    if (['house-mix', 'palco', 'energia', 'controle', 'racks'].includes(z.id) && Number.isFinite(Number(constraints.outlets))) {
      z.outlets = Number(constraints.outlets);
    }
  }
  return out;
}

function record(flow, step, data) {
  if (!data || pick(data, 'ok', true) === false) flow.failures.push({ step, reason: pick(data, 'reason', 'falha') });
  return data;
}

export function advanceProduction(flow, stepId, payload) {
  if (!flow || !flow.cycle) return { ok: false, reason: 'fluxo-invalido' };
  let link = null;
  if (stepId === 'visita') link = linkVisit(flow.cycle, payload || flow.visitResult);
  else if (stepId === 'montagem') link = linkBench(flow.cycle, payload || flow.bench);
  else if (stepId === 'ensaio') link = linkRehearsal(flow.cycle, payload || flow.rehearsal);
  else if (stepId === 'operacao') link = linkOperation(flow.cycle, payload || { ok: true, program: flow.session.sources?.[0]?.id || 'cam1', preview: flow.session.sources?.[1]?.id || 'cam2', onAir: flow.evaluation.allOk, commands: 3, at: Date.now(), source: 'operacao/operationResult' });
  else if (stepId === 'fechamento-financeiro') link = linkFinance(flow.cycle, payload || flow.finance);
  else if (stepId === 'avaliacao') link = linkAssessment(flow.cycle, payload || flow.assessment);
  if (link) {
    flow.cycle = pick(link, 'cycle', flow.cycle);
    return { ok: pick(link, 'ok', false), reason: pick(link, 'reason', null), stepId };
  }
  const advanced = advanceCycle(flow.cycle, stepId, payload || { kind: 'production-flow', source: stepId, phaseId: flow.phaseId });
  flow.cycle = pick(advanced, 'cycle', flow.cycle);
  return { ok: pick(advanced, 'ok', false), reason: pick(advanced, 'reason', null), stepId };
}

export function runProductionDemo(flow) {
  if (!flow) return { ok: false, failures: [{ step: 'init', reason: 'fluxo-invalido' }] };
  if (!flow.evaluation.allOk) flow.failures.push({ step: 'montagem', reason: 'referencia-nao-passa' });
  if (!flow.visitResult?.ok && !flow.visitResult?.constraints) flow.failures.push({ step: 'visita', reason: 'visita-invalida' });
  if (!flow.rehearsal.ok) flow.failures.push({ step: 'ensaio', reason: 'ensaio-instavel' });
  if (!flow.materials?.ok) flow.failures.push({ step: 'materiais', reason: pick(flow.materials, 'reason', 'conferencia') });

  // Evento esportivo → comandos da estação (sem segundo motor de partida).
  const matchEvent = normalizeReplayEvent({
    type: 'gol', team: 'A', player: '9', minute: 12, phaseId: flow.phaseId,
  });
  const cameras = cameraSourcesFromMatch(matchEvent);
  const markers = replayMarkers(matchEvent);
  const command = toStationCommand(matchEvent, { sourceId: cameras[0]?.id || null });
  record(flow, 'operacao', dispatch(flow.session, { type: 'preview:set', sourceId: flow.session.sources?.[0]?.id || command?.sourceId || cameras[0]?.id }));
  record(flow, 'operacao', dispatch(flow.session, { type: 'cut' }));
  const gcAvailable = Boolean(flow.session.setup?.gc?.available);
  const gcTemplate = flow.session.setup?.gc ? 'placar' : null;
  if (gcAvailable && gcTemplate) {
    record(flow, 'operacao', dispatch(flow.session, { type: 'gc:template', template: gcTemplate }));
    const field = flow.session.setup.gc.templates?.find((t) => t.id === gcTemplate)?.required?.[0] || 'score';
    record(flow, 'operacao', dispatch(flow.session, { type: 'gc:field', field, value: '1 x 0' }));
    record(flow, 'operacao', dispatch(flow.session, { type: 'gc:in' }));
  }
  record(flow, 'operacao', dispatch(flow.session, { type: 'stream:config', width: 1920, height: 1080, bitrate: 6000 }));
  record(flow, 'operacao', dispatch(flow.session, { type: 'stream:fault', fault: 'dropped' }));
  record(flow, 'operacao', dispatch(flow.session, { type: 'stream:recover', action: 'lower-bitrate' }));
  record(flow, 'replay', dispatch(flow.session, { type: 'replay:mark' }));

  const career0 = applyResult(
    { version: 2, xp: 0, money: 0, cards: 1, phases: {} },
    flow.phaseId,
    { stars: flow.stars, onAir: flow.evaluation.allOk, profit: Math.max(0, (flow.contract.budget || flow.phase.budget || 0) - flow.cost) },
  ).career;
  const financeInput = createFinance({
    fee: flow.contract.budget || flow.phase.budget || 0,
    rentedValue: flow.cost,
    transport: flow.transportCost,
  });
  flow.finance = closeEvent(financeInput, { addons: 0, extraCosts: flow.transportCost });
  flow.assessment = assessmentResult(career0, flow.phase.chapter || 'Fundamentos', {
    stars: flow.stars,
    allOk: flow.evaluation.allOk,
    rehearsalStable: flow.rehearsal.ok,
    financeClosed: !!flow.finance,
  });

  const evidenceByStep = {
    briefing: { kind: 'briefing', phaseId: flow.phaseId, contractId: flow.contract.id },
    visita: flow.visitResult,
    planejamento: { kind: 'planning', bom: flow.bom, cables: flow.cableList },
    selecao: { kind: 'selection', assets: flow.management.assets?.length || 0 },
    equipe: { kind: 'crew', count: flow.crewState.crew?.length || 0 },
    materiais: flow.materials,
    transporte: { kind: 'transport', cost: flow.transportCost, vehicleId: null },
    montagem: flow.bench,
    configuracao: { kind: 'config', sessionId: flow.session.id, station: flow.session.station },
    ensaio: flow.rehearsal,
    operacao: { ok: true, program: flow.session.sources?.[0]?.id || 'cam1', preview: flow.session.sources?.[1]?.id || 'cam2', onAir: flow.evaluation.allOk, commands: 4, at: Date.now(), kind: 'operation', source: 'operacao/operationResult' },
    falhas: { kind: 'faults', recovered: true, source: 'stream:fault' },
    encerramento: { kind: 'closing', ok: true },
    desmontagem: { kind: 'teardown', returned: true },
    conferencia: { kind: 'check', materials: flow.materials?.ok, finance: !!flow.finance },
    'fechamento-financeiro': flow.finance,
    avaliacao: flow.assessment,
  };
  for (const step of flow.cycle.steps) {
    const r = advanceProduction(flow, step.id, evidenceByStep[step.id]);
    if (!r.ok && step.status !== 'complete') flow.failures.push({ step: step.id, reason: r.reason });
  }

  // D06: toda evidência criada por esta rotina é explicitamente sintética;
  // uma partida/estação real deve chegar por advanceProduction com source próprio.
  for (const step of flow.cycle.steps) {
    if (step.evidence) step.evidence.demo = true;
  }

  return {
    ok: flow.failures.length === 0 && cycleSummary(flow.cycle).complete,
    failures: flow.failures,
    provenance: 'demo',
    cycle: flow.cycle,
    summary: cycleSummary(flow.cycle),
    technical: {
      stars: flow.stars, cost: flow.cost, onAir: flow.evaluation.allOk,
      sources: cameras.length, markers: markers.length, session: flow.session.id,
    },
    finance: flow.finance,
    assessment: flow.assessment,
    evidence: { bom: flow.bom, cables: flow.cableList, venue: flow.venue, contract: flow.contract },
  };
}

export function productionOverview(result) {
  if (!result) return null;
  return {
    ok: result.ok,
    provenance: result.provenance || null,
    progress: result.summary?.progress ?? null,
    failures: result.failures,
    technical: result.technical,
    profit: result.finance?.profit ?? null,
    margin: result.finance?.margin ?? null,
    competency: result.assessment?.chapterId ?? result.assessment?.chapter ?? null,
  };
}

export default { createProductionFlow, advanceProduction, runProductionDemo, productionOverview };
