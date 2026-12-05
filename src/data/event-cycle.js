// Ciclo completo do evento (MOD-10): 17 etapas, do briefing à avaliação final.
// Módulo 100% puro: não importa UI, DOM, localStorage, relógio global nem rede.
// O chamador decide quando cada evidência existe; as funções só recebem/devolvem estado.
//
// Estado do ciclo:
//  {
//    version: 1,
//    phaseId: 'f1-forum',
//    seed: 1,
//    chapter: 'Fundamentos',            // capítulo desbloqueado do jogador
//    steps: [ { id, label, chapter, optional, dependsOn, transitions,
//               status, evidence, completedBy } ],
//    log: [ { kind, stepId, evidenceId, source, at } ],
//  }
//
// Status: 'locked' (capítulo), 'pending' (dependência), 'ready', 'complete', 'skipped'.
// Uma etapa só avança quando está 'ready' e recebe evidência não vazia.
// Etapas opcionais do início podem ser puladas; etapas travadas por capítulo podem
// ser puladas quando opcionais, para não bloquear o restante do ciclo.

export const CYCLE_VERSION = 1;

// Mesmo conjunto de capítulos de `src/data/briefings.js`, reproduzido aqui para manter
// este módulo sem dependências (contrato puro, testável isoladamente).
export const CHAPTER_ORDER = Object.freeze([
  'Assistente de montagem',
  'Operador de montagem',
  'Fundamentos',
  'Pequenas produções',
  'Eventos sociais e corporativos',
  'Música e entretenimento',
  'Esportes',
  'Televisão',
]);

export const DEFAULT_CHAPTER = 'Fundamentos';
export const DEFAULT_PHASE = 'f1-forum';
export const STEP_STATUS = Object.freeze({
  LOCKED: 'locked',
  PENDING: 'pending',
  READY: 'ready',
  COMPLETE: 'complete',
  SKIPPED: 'skipped',
});
const STATUSES = Object.freeze(Object.values(STEP_STATUS));

const step = (id, label, chapter, optional, dependsOn, transitions, hint) => Object.freeze({
  id, label, chapter, optional,
  dependsOn: Object.freeze(dependsOn),
  transitions: Object.freeze(transitions),
  hint,
});

// Ordem canônica: cada transição aponta para a etapa seguinte; nenhuma etapa
// pode avançar fora da cadeia sem que suas dependências estejam resolvidas.
export const CYCLE_STEPS = Object.freeze([
  step('briefing', 'Briefing', 'Assistente de montagem', false, [], ['visita'], 'Roteiro, cliente, verba e objetivo do evento.'),
  step('visita', 'Visita técnica', 'Assistente de montagem', true, ['briefing'], ['planejamento'], 'Reconhecer o local, tomadas, distâncias e internet.'),
  step('planejamento', 'Planejamento', 'Operador de montagem', true, ['visita'], ['selecao'], 'Transformar o briefing e a visita em plano de montagem.'),
  step('selecao', 'Seleção de equipamentos', 'Operador de montagem', true, ['planejamento'], ['equipe'], 'Escolher equipamentos compatíveis com o plano.'),
  step('equipe', 'Equipe', 'Fundamentos', true, ['selecao'], ['materiais'], 'Definir funciones e operadores necessários.'),
  step('materiais', 'Materiais', 'Fundamentos', true, ['equipe'], ['transporte'], 'Separar cabos, suportes, mídia e reservas.'),
  step('transporte', 'Transporte', 'Fundamentos', true, ['materiais'], ['montagem'], 'Levar o material ao local dentro do horário.'),
  step('montagem', 'Montagem', 'Operador de montagem', false, ['transporte'], ['configuracao'], 'Posicionar equipamentos e passar os cabos.'),
  step('configuracao', 'Configuração', 'Operador de montagem', false, ['montagem'], ['ensaio'], 'Ajustar portas, ganhos, endereços e rotas.'),
  step('ensaio', 'Ensaio', 'Fundamentos', false, ['configuracao'], ['operacao'], 'Validar sinal e contingência antes do ao vivo.'),
  step('operacao', 'Operação', 'Fundamentos', false, ['ensaio'], ['falhas'], 'Executar o programa: corte, áudio, GC e replay.'),
  step('falhas', 'Falhas e imprevistos', 'Fundamentos', false, ['operacao'], ['encerramento'], 'Reagir aos incidentes com a contingência prevista.'),
  step('encerramento', 'Encerramento', 'Fundamentos', false, ['falhas'], ['desmontagem'], 'Fechar o programa e liberar o cliente.'),
  step('desmontagem', 'Desmontagem', 'Fundamentos', false, ['encerramento'], ['conferencia'], 'Recolher cabos e equipamentos com segurança.'),
  step('conferencia', 'Conferência', 'Fundamentos', false, ['desmontagem'], ['fechamento-financeiro'], 'Conferir inventário, avarias e itens pendentes.'),
  step('fechamento-financeiro', 'Fechamento financeiro', 'Fundamentos', false, ['conferencia'], ['avaliacao'], 'Fechar receita, custos, lucro e margem.'),
  step('avaliacao', 'Avaliação', 'Fundamentos', false, ['fechamento-financeiro'], [], 'Avaliar o evento e registrar o que melhorar.'),
]);

// Contrato dos adaptadores: qual módulo existente alimenta qual etapa.
export const LINK_CONTRACTS = Object.freeze({
  visita: { fn: 'linkVisit', source: 'src/data/venues.js', evidence: 'validateVisit' },
  montagem: { fn: 'linkBench', source: 'src/ui/board.js', evidence: 'devices/cables da bancada' },
  ensaio: { fn: 'linkRehearsal', source: 'src/data/rehearsal.js', evidence: 'simulateRehearsal' },
  operacao: { fn: 'linkOperation', source: 'operacao/operacao-core.js', evidence: 'operationResult' },
  'fechamento-financeiro': { fn: 'linkFinance', source: 'src/data/finance.js', evidence: 'closeEvent' },
  avaliacao: { fn: 'linkAssessment', source: 'src/data/organizations.js', evidence: 'completeAssessmentRun' },
});

const number = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export function normalizeSeed(seed) {
  const n = Number(seed);
  if (!Number.isFinite(n)) return 1;
  return Math.floor(Math.abs(n)) >>> 0;
}

const CHAPTER_INDEX = new Map(CHAPTER_ORDER.map((name, index) => [name.toLowerCase(), index]));

// Aceita o nome do capítulo ou o índice (0..7). Nomes desconhecidos viram -1.
export function chapterIndex(chapter) {
  if (chapter === null || chapter === undefined) return -1;
  if (typeof chapter === 'number' && Number.isFinite(chapter)) {
    const index = Math.floor(chapter);
    return index >= 0 && index < CHAPTER_ORDER.length ? index : -1;
  }
  const key = String(chapter).trim().toLowerCase();
  if (key === '') return -1;
  return CHAPTER_INDEX.has(key) ? CHAPTER_INDEX.get(key) : -1;
}

export function chapterAt(index) {
  const i = Math.floor(number(index));
  return i >= 0 && i < CHAPTER_ORDER.length ? CHAPTER_ORDER[i] : null;
}

const isResolved = (status) => status === STEP_STATUS.COMPLETE || status === STEP_STATUS.SKIPPED;

// Cópia limitada e determinística: evita circular reference e estourar o storage.
function safeValue(value, depth = 0) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.slice(0, 2000);
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'boolean') return value;
  if (value instanceof Date) return value.toISOString();
  if (depth >= 4) return null;
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => safeValue(item, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    let count = 0;
    for (const key of Object.keys(value)) {
      if (count >= 30) break;
      if (!/^[A-Za-z0-9_-]+$/.test(key)) continue;
      out[key] = safeValue(value[key], depth + 1);
      count += 1;
    }
    return out;
  }
  return null;
}

function baseStep(definition, existing = {}) {
  return {
    id: definition.id,
    label: definition.label,
    chapter: definition.chapter,
    optional: Boolean(definition.optional),
    dependsOn: [...definition.dependsOn],
    transitions: [...definition.transitions],
    hint: definition.hint || '',
    status: STATUSES.includes(existing.status) ? existing.status : STEP_STATUS.PENDING,
    evidence: existing.evidence && typeof existing.evidence === 'object' ? safeValue(existing.evidence) : null,
    completedBy: typeof existing.completedBy === 'string' ? existing.completedBy : null,
  };
}

function refreshSteps(steps, chapter) {
  const unlocked = chapterIndex(chapter);
  const byId = new Map(steps.map((item) => [item.id, item]));
  return steps.map((item) => {
    if (isResolved(item.status)) return { ...item };
    const needed = chapterIndex(item.chapter);
    if (needed >= 0 && unlocked >= 0 && needed > unlocked) {
      return { ...item, status: STEP_STATUS.LOCKED };
    }
    const dependencies = Array.isArray(item.dependsOn) ? item.dependsOn : [];
    const ready = dependencies.every((id) => {
      const dependency = byId.get(id);
      return Boolean(dependency && isResolved(dependency.status));
    });
    return { ...item, status: ready ? STEP_STATUS.READY : STEP_STATUS.PENDING };
  });
}

// Normaliza qualquer estado recebido: ordem canônica das 17 etapas, sem confiar
// em arrays externos e sem permitir status inventado.
export function normalizeCycle(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const incoming = new Map(
    (Array.isArray(source.steps) ? source.steps : [])
      .filter((item) => item && typeof item.id === 'string')
      .map((item) => [item.id, item]),
  );
  const chapter = typeof source.chapter === 'string' && chapterIndex(source.chapter) >= 0
    ? source.chapter
    : DEFAULT_CHAPTER;
  const steps = refreshSteps(
    CYCLE_STEPS.map((definition) => baseStep(definition, incoming.get(definition.id) || {})),
    chapter,
  );
  return {
    version: CYCLE_VERSION,
    phaseId: typeof source.phaseId === 'string' && source.phaseId ? source.phaseId : DEFAULT_PHASE,
    seed: normalizeSeed(source.seed),
    chapter,
    steps,
    log: Array.isArray(source.log) ? source.log.slice(0, 100).map((entry) => safeValue(entry)) : [],
  };
}

export function createEventCycle(phaseId = DEFAULT_PHASE, seed = 1, options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const chapter = typeof opts.chapter === 'string' && chapterIndex(opts.chapter) >= 0
    ? opts.chapter
    : DEFAULT_CHAPTER;
  return normalizeCycle({
    version: CYCLE_VERSION,
    phaseId: typeof phaseId === 'string' && phaseId ? phaseId : DEFAULT_PHASE,
    seed: normalizeSeed(seed),
    chapter,
    steps: [],
    log: [],
  });
}

// Normaliza a evidência. Texto simples e objetos de módulos existentes são aceitos.
// Devolve null quando não há conteúdo verificável.
export function normalizeEvidence(value, stepId = 'manual') {
  if (typeof value === 'string') {
    const label = value.trim();
    if (!label) return null;
    return { id: `ev-${stepId}`, kind: 'text', source: 'manual', label, at: null, data: {} };
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const label = [value.label, value.title, value.summary, value.reason, value.status, value.result]
    .find((item) => typeof item === 'string' && item.trim() !== '');
  const source = [value.source, value.from, value.module, value.kind]
    .find((item) => typeof item === 'string' && item.trim() !== '') || 'manual';
  const kind = typeof value.kind === 'string' && value.kind.trim() ? value.kind : (typeof value.type === 'string' && value.type.trim() ? value.type : 'record');
  const ignored = new Set(['label', 'title', 'summary', 'reason', 'status', 'result', 'source', 'from', 'module', 'kind', 'type', 'at', 'id']);
  const data = {};
  for (const key of Object.keys(value)) {
    if (!ignored.has(key)) data[key] = safeValue(value[key]);
  }
  if (!label && Object.keys(data).length === 0) return null;
  return {
    id: `ev-${stepId}`,
    kind,
    source,
    label: label ? String(label).trim() : 'Evidência registrada',
    at: typeof value.at === 'string' ? value.at : null,
    data,
  };
}

// Motivo pelo qual a etapa não pode avançar; null quando pode.
export function advanceBlocker(cycle, stepId) {
  const base = normalizeCycle(cycle);
  const item = base.steps.find((entry) => entry.id === stepId);
  if (!item) return 'not-found';
  if (isResolved(item.status)) return 'already-done';
  if (chapterIndex(item.chapter) > chapterIndex(base.chapter)) return 'chapter-locked';
  if (item.status !== STEP_STATUS.READY) return 'dependencies';
  return null;
}

export function canAdvance(cycle, stepId) {
  return advanceBlocker(cycle, stepId) === null;
}

export function advanceCycle(cycle, stepId, evidence) {
  const base = normalizeCycle(cycle);
  const blocker = advanceBlocker(base, stepId);
  if (blocker) return { cycle: base, ok: false, reason: blocker, stepId };

  const normalized = normalizeEvidence(evidence, stepId);
  if (!normalized) return { cycle: base, ok: false, reason: 'missing-evidence', stepId };

  // Etapas com contrato de módulo não podem ser concluídas por texto escrito à
  // mão (D04): evidência precisa vir de validateVisit/bench/ensaio/operação/
  // fechamento/avaliação. As demais etapas permanecem como registro manual,
  // explicitamente marcado na origem.
  if (LINK_CONTRACTS[stepId]
      && (typeof evidence === 'string' || normalized.source === 'manual')) {
    return { cycle: base, ok: false, reason: 'contract-evidence', stepId };
  }

  const target = base.steps.find((entry) => entry.id === stepId);
  const updated = base.steps.map((entry) => (
    entry.id === stepId
      ? { ...entry, status: STEP_STATUS.COMPLETE, evidence: normalized, completedBy: normalized.source }
      : { ...entry }
  ));
  const entry = {
    kind: 'advance', stepId, evidenceId: normalized.id,
    source: normalized.source, at: normalized.at,
  };
  const next = normalizeCycle({
    ...base,
    steps: updated,
    log: [...base.log, entry],
  });
  return { cycle: next, ok: true, stepId, evidence: normalized, step: next.steps.find((item) => item.id === stepId) };
}

// Etapas opcionais (inclusive travadas por capítulo) podem ser puladas sem evidência
// de execução; o motivo vira a evidência da etapa.
export function skipStep(cycle, stepId, reason = 'Etapa opcional não executada') {
  const base = normalizeCycle(cycle);
  const item = base.steps.find((entry) => entry.id === stepId);
  if (!item) return { cycle: base, ok: false, reason: 'not-found', stepId };
  if (isResolved(item.status)) return { cycle: base, ok: false, reason: 'already-done', stepId };
  if (!item.optional) return { cycle: base, ok: false, reason: 'not-optional', stepId };

  const normalized = normalizeEvidence(reason, stepId);
  const evidence = normalized
    ? { ...normalized, kind: 'skip', source: 'player' }
    : { id: `ev-${stepId}`, kind: 'skip', source: 'player', label: 'Etapa opcional não executada', at: null, data: {} };
  const updated = base.steps.map((entry) => (
    entry.id === stepId
      ? { ...entry, status: STEP_STATUS.SKIPPED, evidence, completedBy: 'player' }
      : { ...entry }
  ));
  const next = normalizeCycle({
    ...base,
    steps: updated,
    log: [...base.log, { kind: 'skip', stepId, evidenceId: evidence.id, source: 'player', at: null }],
  });
  return { cycle: next, ok: true, stepId, evidence, step: next.steps.find((entry) => entry.id === stepId) };
}

// Só desbloqueia para frente: regressar de capítulo não retira etapas já liberadas.
export function unlockChapter(cycle, chapter) {
  const base = normalizeCycle(cycle);
  const wanted = chapterIndex(chapter);
  if (wanted < 0) return base;
  const current = Math.max(chapterIndex(base.chapter), 0);
  const resolved = wanted <= current ? base.chapter : CHAPTER_ORDER[wanted];
  return normalizeCycle({ ...base, chapter: resolved });
}

export function cycleSummary(cycle) {
  const base = normalizeCycle(cycle);
  const completed = base.steps.filter((item) => item.status === STEP_STATUS.COMPLETE).length;
  const skipped = base.steps.filter((item) => item.status === STEP_STATUS.SKIPPED).length;
  const locked = base.steps.filter((item) => item.status === STEP_STATUS.LOCKED).length;
  const pending = base.steps.filter((item) => item.status === STEP_STATUS.PENDING).length;
  const ready = base.steps.filter((item) => item.status === STEP_STATUS.READY).length;
  const resolved = completed + skipped;
  const total = base.steps.length;
  const firstOpen = base.steps.find((item) => item.status === STEP_STATUS.READY || item.status === STEP_STATUS.PENDING) || null;
  return {
    version: CYCLE_VERSION,
    phaseId: base.phaseId,
    seed: base.seed,
    chapter: base.chapter,
    total,
    completed,
    skipped,
    pending,
    locked,
    ready,
    progress: total ? Math.round((resolved / total) * 10000) / 10000 : 0,
    complete: resolved === total,
    currentStep: firstOpen ? firstOpen.id : null,
    nextStep: firstOpen && (firstOpen.status === STEP_STATUS.READY || firstOpen.status === STEP_STATUS.PENDING) ? firstOpen.id : null,
    evidenceCount: base.steps.filter((item) => item.evidence).length,
    completedBy: [...new Set(base.steps.map((item) => item.completedBy).filter((value) => typeof value === 'string'))],
    logCount: base.log.length,
    steps: base.steps.map((item) => ({
      id: item.id,
      label: item.label,
      status: item.status,
      optional: item.optional,
      dependsOn: [...item.dependsOn],
      transitions: [...item.transitions],
      evidenceId: item.evidence?.id ?? null,
      evidenceLabel: item.evidence?.label ?? null,
      completedBy: item.completedBy,
    })),
  };
}

/* ---------- Integrações por contrato puro ---------- */
// Nenhuma destas funções importa UI, módulo de jogo, DOM ou rede: elas leem só
// os campos públicos do relatório produzido pelo módulo existente e transformam
// isso em evidência do ciclo. O módulo de origem continua sendo a fonte da verdade.

const hasAny = (payload, keys) => Boolean(payload && typeof payload === 'object'
  && keys.some((key) => Object.prototype.hasOwnProperty.call(payload, key)));

function linkTo(cycle, stepId, payload, builder, keys) {
  const base = normalizeCycle(cycle);
  if (!hasAny(payload, keys)) {
    return { cycle: base, ok: false, reason: 'invalid-evidence', stepId };
  }
  const evidence = builder(payload);
  if (!evidence) return { cycle: base, ok: false, reason: 'invalid-evidence', stepId };
  const result = advanceCycle(base, stepId, evidence);
  return { ...result, stepId, contract: LINK_CONTRACTS[stepId]?.fn || null };
}

export function linkVisit(cycle, report) {
  return linkTo(cycle, 'visita', report, (data) => ({
    kind: 'visit',
    source: 'venues/validateVisit',
    label: `Visita técnica: ${Array.isArray(data.correct) ? data.correct.length : (data.ok ? 'ok' : 'pendências')}`,
    score: data.score,
    ok: data.ok,
    constraints: data.constraints,
    at: data.at,
  }), ['ok', 'score', 'correct', 'constraints', 'points']);
}

export function linkBench(cycle, bench) {
  return linkTo(cycle, 'montagem', bench, (data) => {
    const devices = Array.isArray(data.devices) ? data.devices.length : 0;
    const cables = Array.isArray(data.cables) ? data.cables.length : 0;
    return {
      kind: 'bench',
      source: 'board/bancada',
      label: `Bancada: ${devices} equipamento(s), ${cables} cabo(s)`,
      devices,
      cables,
      onAir: data.onAir,
      problems: data.problems,
      at: data.at,
    };
  }, ['devices', 'cables', 'onAir', 'problems']);
}

export function linkRehearsal(cycle, report) {
  return linkTo(cycle, 'ensaio', report, (data) => ({
    kind: 'rehearsal',
    source: 'rehearsal/simulateRehearsal',
    label: `Ensaio: ${data.score ?? 0}% · ${data.stable || data.ok ? 'estável' : 'com falhas'}`,
    score: data.score,
    stable: data.stable,
    ok: data.ok,
    failures: data.failures,
    injected: data.injected,
    at: data.at,
  }), ['ok', 'stable', 'score', 'failures', 'injected']);
}

export function linkOperation(cycle, report) {
  return linkTo(cycle, 'operacao', report, (data) => ({
    kind: 'operation',
    source: 'operacao/operationResult',
    label: `Operação: ${data.program || data.onAir ? (data.program || 'no ar') : 'em execução'}`,
    program: data.program,
    preview: data.preview,
    onAir: data.onAir,
    commands: data.commands,
    at: data.at,
  }), ['ok', 'program', 'preview', 'onAir', 'commands']);
}

export function linkFinance(cycle, close) {
  return linkTo(cycle, 'fechamento-financeiro', close, (data) => ({
    kind: 'finance',
    source: 'finance/closeEvent',
    label: `Fechamento: receita ${number(data.revenue)} · lucro ${number(data.profit)} · margem ${Math.round(number(data.margin) * 100)}%`,
    revenue: data.revenue,
    totalExpenses: data.totalExpenses,
    profit: data.profit,
    margin: data.margin,
    eventId: data.eventId,
    at: data.at,
  }), ['revenue', 'profit', 'margin', 'totalExpenses', 'lines']);
}

export function linkAssessment(cycle, result) {
  return linkTo(cycle, 'avaliacao', result, (data) => ({
    kind: 'assessment',
    source: 'organizations/completeAssessmentRun',
    label: `Avaliação: ${data.score ?? 0}/100 · ${data.passed ? 'aprovado' : 'registrado'}`,
    score: data.score,
    passed: data.passed,
    runId: data.runId,
    feedback: data.feedback,
    at: data.at,
  }), ['score', 'passed', 'runId', 'feedback']);
}
