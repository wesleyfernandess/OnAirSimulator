// Gerado por tools/homologacao/build-edge-engine.mjs. NÃO edite à mão.
// Verificação oficial de uma submissão usando o MESMO motor do jogo (bundle _shared).
//
// Contrato: verifySubmission(run, bench, difficulty) -> { verified, reason, result }
//   run        = { phase_id, metrics?: { mistakes? } }
//   bench      = { devices: [{ uid, type, x?, y? }], cables: [{ id?, from:{uid,port}, to:{uid,port}, type }] }
//   difficulty = 'facil' | 'normal' | 'profissional'
//
// Regras: só marca verified:true quando TODOS os requisitos do briefing passam (allOk)
// e o motor não encontra nenhum problema restante (findProblem === null). Custo, lucro e
// estrelas são recalculados no servidor; nada de stars/xp/money do cliente é usado.

import {
  CATALOG,
  PORTS,
  ALL_PHASES,
  DIFFICULTIES,
  DEFAULT_DIFFICULTY,
  REFERENCES,
  evaluate,
  bill,
  stars,
  findProblem,
  canConnect,
  applyDifficulty,
} from './index.js';

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

const isShortString = (value) =>
  typeof value === 'string' && value.length >= 1 && value.length <= 64;

const reject = (reason, extra) => ({
  verified: false,
  reason,
  result: Object.assign({ verified: false, reason }, extra || {}),
});

const normalizeDifficulty = (id) =>
  DIFFICULTIES.some((difficulty) => difficulty.id === id) ? id : DEFAULT_DIFFICULTY;

const portKey = (ref) => JSON.stringify([ref.uid, ref.port]);

export function verifySubmission(run, bench, difficulty) {
  const phaseId = run && typeof run.phase_id === 'string' ? run.phase_id : '';
  const phase = ALL_PHASES.find((item) => item.id === phaseId);
  if (!phase) return reject('phase_not_found', { phase_id: phaseId || null });

  const difficultyId = normalizeDifficulty(difficulty);
  const briefing = applyDifficulty(
    phase,
    DIFFICULTIES.find((item) => item.id === difficultyId),
  );

  if (
    !bench ||
    typeof bench !== 'object' ||
    Array.isArray(bench) ||
    !Array.isArray(bench.devices) ||
    !Array.isArray(bench.cables)
  ) {
    return reject('invalid_bench', { phase_id: phase.id });
  }

  // 1. Equipamentos: UID único e tipo existente no catálogo oficial.
  const deviceType = new Map();
  const devices = [];
  for (const raw of bench.devices) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return reject('invalid_device', { phase_id: phase.id });
    }
    if (!isShortString(raw.uid) || !isShortString(raw.type)) {
      return reject('invalid_device', { phase_id: phase.id });
    }
    if (deviceType.has(raw.uid)) {
      return reject('duplicate_device_uid', { phase_id: phase.id, uid: raw.uid });
    }
    if (!own(CATALOG, raw.type)) {
      return reject('unknown_device_type', { phase_id: phase.id, uid: raw.uid, type: raw.type });
    }
    deviceType.set(raw.uid, raw.type);
    const device = { uid: raw.uid, type: raw.type };
    if (Number.isFinite(raw.x)) device.x = raw.x;
    if (Number.isFinite(raw.y)) device.y = raw.y;
    devices.push(device);
  }

  // 2. Cabos: portas existentes, saída -> entrada, mesmo tipo, uma ligação por porta e
  //    veredito do próprio canConnect do motor (mesma função usada pelo jogo).
  const usedPorts = new Set();
  const state = { devices, cables: [] };
  const running = { devices, cables: [] };

  for (let index = 0; index < bench.cables.length; index += 1) {
    const raw = bench.cables[index];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return reject('invalid_cable', { phase_id: phase.id, index });
    }
    const from = raw.from;
    const to = raw.to;
    if (
      !from ||
      typeof from !== 'object' ||
      Array.isArray(from) ||
      !to ||
      typeof to !== 'object' ||
      Array.isArray(to)
    ) {
      return reject('invalid_cable', { phase_id: phase.id, index });
    }
    if (
      !isShortString(from.uid) ||
      !isShortString(from.port) ||
      !isShortString(to.uid) ||
      !isShortString(to.port)
    ) {
      return reject('invalid_cable', { phase_id: phase.id, index });
    }
    if (!deviceType.has(from.uid)) {
      return reject('unknown_device_uid', { phase_id: phase.id, uid: from.uid });
    }
    if (!deviceType.has(to.uid)) {
      return reject('unknown_device_uid', { phase_id: phase.id, uid: to.uid });
    }

    const fromDef = CATALOG[deviceType.get(from.uid)];
    const toDef = CATALOG[deviceType.get(to.uid)];
    const fromPort = fromDef.ports.find((port) => port.id === from.port);
    const toPort = toDef.ports.find((port) => port.id === to.port);
    if (!fromPort) {
      return reject('unknown_port', { phase_id: phase.id, uid: from.uid, port: from.port });
    }
    if (!toPort) {
      return reject('unknown_port', { phase_id: phase.id, uid: to.uid, port: to.port });
    }
    if (fromPort.dir !== 'out' || toPort.dir !== 'in') {
      return reject('invalid_direction', {
        phase_id: phase.id,
        index,
        from_dir: fromPort.dir,
        to_dir: toPort.dir,
      });
    }
    if (fromPort.type !== toPort.type) {
      return reject('port_type_mismatch', {
        phase_id: phase.id,
        index,
        from: fromPort.type,
        to: toPort.type,
      });
    }
    if (typeof raw.type !== 'string' || raw.type !== fromPort.type) {
      return reject('cable_type_mismatch', {
        phase_id: phase.id,
        index,
        cable: typeof raw.type === 'string' ? raw.type : null,
        port: fromPort.type,
      });
    }
    if (!own(PORTS, raw.type)) {
      return reject('unknown_cable_type', { phase_id: phase.id, index, cable: raw.type });
    }

    const fromKey = portKey(from);
    const toKey = portKey(to);
    if (usedPorts.has(fromKey) || usedPorts.has(toKey)) {
      return reject('port_already_used', { phase_id: phase.id, index });
    }

    const connection = canConnect(
      CATALOG,
      running,
      { uid: from.uid, port: from.port },
      { uid: to.uid, port: to.port },
    );
    if (!connection.ok) {
      return reject('can_connect_failed', {
        phase_id: phase.id,
        index,
        detail: connection.reason || 'invalid',
      });
    }

    usedPorts.add(fromKey);
    usedPorts.add(toKey);
    const cable = {
      id: isShortString(raw.id) ? raw.id : 'c' + index,
      from: { uid: from.uid, port: from.port },
      to: { uid: to.uid, port: to.port },
      type: raw.type,
    };
    state.cables.push(cable);
    running.cables.push(cable);
  }

  // 3. Avaliação no estado real, com o briefing já ajustado pela dificuldade.
  const evaluation = evaluate(CATALOG, state, briefing);
  const problem = findProblem(CATALOG, state, briefing);
  const cost = bill(CATALOG, state).total;

  // Custo de referência vem da solução oficial da fase; o cliente nunca informa custo.
  const reference = REFERENCES[phase.id];
  const refCost = typeof reference === 'function' ? bill(CATALOG, reference()).total : null;

  // mistakes é uma métrica de processo auto-relatada. Ela só pode DIMINUIR as estrelas,
  // nunca aumentar; é limitada a inteiro >= 0. XP/dinheiro nunca vêm do cliente.
  const reportedMistakes =
    run && run.metrics && Number.isFinite(run.metrics.mistakes)
      ? Math.max(0, Math.floor(run.metrics.mistakes))
      : 0;

  const grade = stars(CATALOG, state, briefing, { refCost, mistakes: reportedMistakes });

  const result = {
    verified: false,
    phase_id: phase.id,
    difficulty: difficultyId,
    stars: grade.stars,
    on_air: grade.onAir,
    within_budget: grade.withinBudget,
    efficient: grade.efficient,
    cost: grade.cost,
    budget: grade.budget,
    profit: grade.profit,
    ref_cost: refCost,
    mistakes: reportedMistakes,
    requirements: evaluation.reqs.map((req) => ({
      id: req.id,
      ok: req.ok,
      detail: req.detail,
    })),
    problem: problem ? { kind: problem.kind, msg: problem.msg } : null,
  };

  result.verified = evaluation.allOk && problem === null;

  if (!evaluation.allOk) {
    return { verified: false, reason: 'requirements_failed', result };
  }
  if (problem !== null) {
    return { verified: false, reason: 'problem_remaining', result };
  }
  return { verified: true, reason: null, result };
}

export default verifySubmission;
