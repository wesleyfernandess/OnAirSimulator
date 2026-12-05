// Gestão da produtora (#P5): contratos dinâmicos, patrimônio físico, agenda e
// distribuição de recursos em eventos simultâneos. Módulo puro: sem DOM, sem
// localStorage e sem mudar carreira, inventário da loja, catálogo, fases ou motor.
//
// CONTRATO DE DADOS (estado compartilhado com crew.js e logistics.js):
// {
//   version, seed, nextIds, contracts, schedule, assets, crew, vehicles, ledger
// }
// Cada função devolve um NOVO estado; as entradas nunca são mutadas.
//
// PATRIMÔNIO ≠ INVENTÁRIO DA LOJA: a loja (src/ui/shop.js) guarda quantidades por
// id (`{ id, qty, unitValue }`). Aqui cada unidade física tem `assetId` próprio,
// condição, horas, local, disponibilidade, aquisição (própria/locada) e histórico.
// O preço de compra segue a mesma regra documentada da loja: 8× a diária, piso $ 100.
//
// VIABILIDADE: generateContract usa um briefing existente como molde e sua solução
// de referência (src/data/solutions.js) como testemunha. validateContract roda o
// motor real (engine/graph.js evaluate) com os requisitos e a verba gerados. Nenhum
// contrato é entregue sem pelo menos uma solução que passa nessa validação.
//
// DESGASTE/FALHA (probabilidade documentada):
//   condição nova = 100; cada hora de uso custa WEAR_PER_HOUR = 0,25 ponto;
//   depreciação simulada: valor = preço × (1 - DEPRECIATION_RATE)^dias, piso 0;
//   probabilidade de falha por uso = clamp(((100 - condição)/100) × 0,35
//                                    + (horas/1000) × 0,05, 0, 0,60).
//   A roleta é determinística quando options.random é fornecida (testes), senão
//   usa Math.random. Falha deixa a unidade indisponível até reparo.

import { BRIEFINGS } from './briefings.js';
import { CATALOG } from './equipment.js';
import { REFERENCES } from './solutions.js';
import { PHYSICAL_CABLES } from './ports.js';
import { bill, evaluate } from '../engine/graph.js';

export const MANAGEMENT_VERSION = 1;
export const ASSET_BUY_MULTIPLIER = 8;
export const ASSET_MIN_BUY_PRICE = 100;
export const WEAR_PER_HOUR = 0.25;
export const DEPRECIATION_RATE = 0.01;
export const PREP_LEAD_MIN = 180;
export const LEDGER_LIMIT = 100;

export const MANAGEMENT_KEYS = {
  state: 'onair-produtora-v1',
};

const number = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const positive = (value, fallback = 0) => Math.max(0, number(value, fallback));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const round2 = (value) => Math.round(number(value) * 100) / 100;
const clone = (value) => (value == null ? value : JSON.parse(JSON.stringify(value)));
const text = (value, fallback = '') => (typeof value === 'string' && value.trim() ? value.trim() : fallback);

export function seedFrom(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return (Math.floor(Math.abs(seed)) >>> 0) || 1;
  }
  const source = String(seed ?? '1');
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

// PRNG mulberry32: mesma semente => mesma sequência, em qualquer navegador/Node.
export function randomFor(seed) {
  let value = seedFrom(seed);
  return function next() {
    value = (value + 0x6D2B79F5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];
const between = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));

export function newManagementState(seed = 1) {
  return {
    version: MANAGEMENT_VERSION,
    seed: seedFrom(seed),
    nextIds: { asset: 0, crew: 0, vehicle: 0, booking: 0, contract: 0, ledger: 0 },
    contracts: [],
    schedule: [],
    assets: [],
    crew: [],
    vehicles: [],
    ledger: [],
  };
}

export function normalizeManagementState(raw) {
  const base = newManagementState(raw?.seed ?? 1);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  return {
    ...base,
    ...raw,
    version: MANAGEMENT_VERSION,
    seed: seedFrom(raw.seed ?? 1),
    nextIds: { ...base.nextIds, ...(raw.nextIds && typeof raw.nextIds === 'object' ? raw.nextIds : {}) },
    contracts: Array.isArray(raw.contracts) ? raw.contracts : [],
    schedule: Array.isArray(raw.schedule) ? raw.schedule : [],
    assets: Array.isArray(raw.assets) ? raw.assets : [],
    crew: Array.isArray(raw.crew) ? raw.crew : [],
    vehicles: Array.isArray(raw.vehicles) ? raw.vehicles : [],
    ledger: Array.isArray(raw.ledger) ? raw.ledger : [],
  };
}

export function nextId(state, key, prefix) {
  const source = normalizeManagementState(state);
  const counters = { ...source.nextIds };
  const n = Math.max(0, Math.floor(number(counters[key]))) + 1;
  counters[key] = n;
  return {
    state: { ...source, nextIds: counters },
    id: `${prefix}-${String(n).padStart(3, '0')}`,
  };
}

export function addLedger(state, entry) {
  const source = normalizeManagementState(state);
  const made = nextId(source, 'ledger', 'LAN');
  const line = {
    id: made.id,
    kind: text(entry?.kind, 'other'),
    amount: round2(entry?.amount),
    ref: text(entry?.ref),
    at: text(entry?.at, new Date().toISOString()),
    detail: text(entry?.detail),
  };
  return {
    ...made.state,
    ledger: [line, ...made.state.ledger].slice(0, LEDGER_LIMIT),
  };
}

// --------------------------------------------------------------------- contratos

const CLIENTS = [
  'Instituto Aurora', 'Rádio Horizonte', 'Prefeitura de Vila Nova', 'Editora Farol',
  'Associação Portal Livre', 'Fundação Estação Azul', 'Canal Meridiano', 'Grupo Vértice',
  'Academia Lumen', 'Cooperativa Horizonte', 'Teatro Municipal Novo Rumo', 'Clube Atlântico',
];
const VENUES = [
  'Auditório Central, São Paulo', 'Teatro Municipal, Campinas', 'Estádio Municipal, Belo Horizonte',
  'Centro de Convenções, Curitiba', 'Igreja Matriz, Recife', 'Estúdio Nova Luz, Porto Alegre',
  'Ginásio do Parque, Fortaleza', 'Salão Nobre, Florianópolis', 'Praça das Artes, Salvador',
  'Parque de Exposições, Goiânia', 'Auditório do campus, Manaus', 'Complexo Esportivo, Brasília',
];
const TYPE_BY_CHAPTER = {
  Fundamentos: 'Palestra',
  'Pequenas produções': 'Podcast',
  'Eventos sociais e corporativos': 'Evento corporativo',
  'Música e entretenimento': 'Show',
  Esportes: 'Esporte',
  Televisão: 'Televisão',
  'Assistente de montagem': 'Treino',
  'Operador de montagem': 'Treino',
};
const BASE_DATE = Date.UTC(2026, 0, 5, 9, 0, 0);

export function contractTemplates(phase) {
  const list = BRIEFINGS.filter((brief) => REFERENCES[brief.id] && Number(brief.budget) > 0);
  if (phase == null || phase === '' || phase === 'all') return list;
  if (typeof phase === 'number' || /^\d+$/.test(String(phase))) {
    const level = Math.max(1, Math.floor(number(phase, 1)));
    const byLevel = list.filter((brief) => number(brief.minLevel, 1) <= level);
    return byLevel.length ? byLevel : list;
  }
  if (typeof phase === 'object') {
    const { id, chapter, minLevel } = phase;
    let filtered = list;
    if (id) filtered = filtered.filter((brief) => brief.id === id);
    if (chapter) filtered = filtered.filter((brief) => brief.chapter === chapter);
    if (minLevel != null) filtered = filtered.filter((brief) => number(brief.minLevel, 1) <= number(minLevel, 1));
    return filtered.length ? filtered : list;
  }
  const key = String(phase).toLowerCase();
  let filtered = list.filter((brief) => brief.id.toLowerCase() === key || brief.chapter.toLowerCase().includes(key));
  if (!filtered.length) filtered = list.filter((brief) => String(brief.type || '').toLowerCase().includes(key));
  return filtered.length ? filtered : list;
}

function rolesIn(solution, role) {
  return solution.devices.filter((device) => (CATALOG[device.type]?.roles || []).includes(role)).length;
}

export function contractSolution(contract) {
  const ref = REFERENCES[contract?.witnessPhaseId];
  return typeof ref === 'function' ? ref() : null;
}

// Reavalia o contrato com o motor real. `solutionState` permite testar montagens do
// jogador; sem ele, usa a solução de referência da fase de origem.
export function validateContract(contract, solutionState = null) {
  if (!contract || !Array.isArray(contract.requirements)) {
    return { ok: false, reason: 'invalid-contract', failed: [], cost: 0 };
  }
  const solution = solutionState || contractSolution(contract);
  if (!solution) return { ok: false, reason: 'no-solution', failed: [], cost: 0 };
  const briefing = {
    id: contract.id,
    requirements: contract.requirements,
    budget: contract.budget,
    stars: contract.stars || {},
  };
  const result = evaluate(CATALOG, solution, briefing);
  const cost = bill(CATALOG, solution).total;
  return {
    ok: result.allOk,
    failed: result.reqs.filter((req) => !req.ok).map((req) => ({ id: req.id, label: req.label, detail: req.detail })),
    cost,
    budget: contract.budget,
    solution,
    active: result.active,
    air: result.air,
  };
}

export function generateContract(seed, phase) {
  const rng = randomFor(seed);
  const source = seedFrom(seed);
  const templates = contractTemplates(phase);
  const brief = pick(rng, templates);
  const solution = REFERENCES[brief.id]();
  const referenceCost = bill(CATALOG, solution).total;
  const budget = Math.max(
    Math.ceil(number(brief.budget, referenceCost * 1.15) / 10) * 10,
    Math.ceil(referenceCost * 1.1 / 10) * 10,
  );
  const durationMin = pick(rng, [60, 90, 120, 150, 180, 240]);
  const dayOffset = between(rng, 1, 30);
  const hour = between(rng, 9, 18);
  const startsAt = new Date(BASE_DATE + dayOffset * 86400000 + hour * 3600000).toISOString();
  const endsAt = new Date(Date.parse(startsAt) + durationMin * 60000).toISOString();
  const distanceKm = between(rng, 2, 120);
  const cameras = Math.max(1, rolesIn(solution, 'camera'));
  const audio = Math.max(1, rolesIn(solution, 'mic'));
  const gc = rolesIn(solution, 'projection') + rolesIn(solution, 'graphics');
  const crew = Math.max(1, rolesIn(solution, 'operator'));
  const transmission = rolesIn(solution, 'encoder') > 0 ? 'encoder-separado' : 'direto';
  const restrictions = [
    'Sem interrupção de energia ou internet durante a transmissão.',
    `Equipe e equipamento precisam chegar com ${between(rng, 60, 180)} min de antecedência.`,
  ];
  if (distanceKm > 60) restrictions.push('Distância acima de 60 km: saída no dia anterior ou locação local.');
  if (gc > 0) restrictions.push('Letras e GC precisam aparecer também na transmissão.');
  if (cameras >= 3) restrictions.push('Câmeras distantes exigem cabo SDI ou conversão antes da captura.');

  const contract = {
    id: `CTR-${source.toString(16).toUpperCase().padStart(8, '0')}-${brief.id}`,
    seed: source,
    phaseId: brief.id,
    witnessPhaseId: brief.id,
    type: brief.type || TYPE_BY_CHAPTER[brief.chapter] || 'Evento ao vivo',
    chapter: brief.chapter,
    client: pick(rng, CLIENTS),
    location: pick(rng, VENUES),
    startsAt,
    endsAt,
    prepAt: new Date(Date.parse(startsAt) - PREP_LEAD_MIN * 60000).toISOString(),
    durationMin,
    crowd: pick(rng, [30, 60, 120, 250, 500, 1200]),
    distanceKm,
    budget,
    referenceCost,
    cameras,
    audio,
    gc,
    transmission,
    crew,
    requirements: clone(brief.requirements),
    restrictions,
    notes: clone(brief.notes || []),
    status: 'generated',
  };
  const viability = validateContract(contract);
  return { ...contract, viable: viability.ok, viability: { ok: viability.ok, failed: viability.failed, cost: viability.cost } };
}

export function acceptContract(state, contract) {
  const source = normalizeManagementState(state);
  if (!contract || !contract.id) return { state: source, ok: false, reason: 'invalid-contract' };
  if (source.contracts.some((item) => item.id === contract.id && item.status !== 'declined')) {
    return { state: source, ok: false, reason: 'duplicate' };
  }
  const existing = source.contracts.findIndex((item) => item.id === contract.id);
  const entry = { ...clone(contract), status: 'accepted', acceptedAt: new Date().toISOString() };
  const list = existing >= 0
    ? source.contracts.map((item, index) => (index === existing ? entry : item))
    : [...source.contracts, entry];
  return { state: { ...source, contracts: list }, ok: true, contract: entry };
}

export function declineContract(state, contractId) {
  const source = normalizeManagementState(state);
  const found = source.contracts.find((item) => item.id === contractId);
  if (!found) return { state: source, ok: false, reason: 'not-found' };
  return {
    state: {
      ...source,
      contracts: source.contracts.map((item) => (item.id === contractId ? { ...item, status: 'declined' } : item)),
    },
    ok: true,
  };
}

export function completeContract(state, contractId) {
  const source = normalizeManagementState(state);
  const found = source.contracts.find((item) => item.id === contractId);
  if (!found) return { state: source, ok: false, reason: 'not-found' };
  const withEntry = addLedger(source, {
    kind: 'contract-fee', amount: found.budget, ref: contractId, detail: 'Cachê recebido',
  });
  return {
    state: {
      ...withEntry,
      contracts: withEntry.contracts.map((item) => (item.id === contractId ? { ...item, status: 'done' } : item)),
    },
    ok: true,
  };
}

// -------------------------------------------------------------------- patrimônio

export function assetBuyPrice(dailyPrice) {
  const daily = positive(dailyPrice);
  return daily > 0 ? Math.max(ASSET_MIN_BUY_PRICE, Math.round(daily * ASSET_BUY_MULTIPLIER)) : 0;
}

const WEIGHT_BY_CAT = {
  Vídeo: 6, Computadores: 8, Áudio: 4, Rede: 3, Energia: 2, 'Suporte e equipe': 1, Iluminação: 9,
};

// Peso/volume estimados por unidade; usados também pelo módulo de logística.
export function assetWeight(type) {
  const def = CATALOG[type];
  if (!def) return 2;
  if (String(type).includes('cabo')) return 1.5;
  return WEIGHT_BY_CAT[def.cat] ?? 3;
}

export function assetVolume(type) {
  const def = CATALOG[type];
  if (!def) return 0.05;
  if (String(type).includes('cabo')) return 0.02;
  return round2((WEIGHT_BY_CAT[def.cat] ?? 3) / 12);
}

export function createAsset(state, input = {}) {
  const source = normalizeManagementState(state);
  const type = text(input.type);
  if (!type) return { state: source, ok: false, reason: 'missing-type' };
  const acquisition = input.acquisition === 'rent' ? 'rent' : 'own';
  const dailyPrice = positive(input.dailyPrice ?? CATALOG[type]?.price);
  const purchasePrice = acquisition === 'rent' ? 0 : positive(input.purchasePrice, assetBuyPrice(dailyPrice));
  const made = nextId(source, 'asset', 'AST');
  const asset = {
    assetId: made.id,
    type,
    name: text(input.name, CATALOG[type]?.name || type),
    acquisition,
    condition: clamp(positive(input.condition, 100), 0, 100),
    hours: positive(input.hours),
    location: text(input.location, 'estoque'),
    available: input.available !== false,
    dailyPrice,
    purchasePrice,
    value: acquisition === 'rent' ? 0 : purchasePrice,
    rentedUntil: acquisition === 'rent' ? text(input.rentedUntil) : '',
    reservedBy: '',
    boughtAt: text(input.at, new Date().toISOString()),
    maintenance: {
      lastInspectionAt: '',
      nextInspectionAt: text(input.nextInspectionAt),
      lastRepairAt: '',
      repairs: 0,
      failures: 0,
      log: [],
    },
    log: [{ at: text(input.at, new Date().toISOString()), action: acquisition === 'rent' ? 'locado' : 'comprado' }],
  };
  return { state: { ...made.state, assets: [...made.state.assets, asset] }, ok: true, asset };
}

export function buyAsset(state, type, options = {}) {
  const source = normalizeManagementState(state);
  const dailyPrice = positive(options.dailyPrice ?? CATALOG[type]?.price);
  const cost = positive(options.cost, assetBuyPrice(dailyPrice));
  const created = createAsset(source, {
    type, acquisition: 'own', dailyPrice, purchasePrice: cost,
    location: text(options.location, 'estoque'), at: options.at,
  });
  if (!created.ok) return created;
  const withLedger = addLedger(created.state, { kind: 'purchase', amount: cost, ref: created.asset.assetId, at: options.at });
  return { ...created, state: withLedger, cost };
}

export function rentAsset(state, type, options = {}) {
  const source = normalizeManagementState(state);
  const dailyPrice = positive(options.dailyPrice ?? CATALOG[type]?.price);
  const days = Math.max(1, Math.floor(number(options.days, 1)));
  const cost = round2(dailyPrice * days);
  const created = createAsset(source, {
    type, acquisition: 'rent', dailyPrice, days,
    rentedUntil: options.rentedUntil, location: text(options.location, 'estoque'), at: options.at,
  });
  if (!created.ok) return created;
  const withLedger = addLedger(created.state, { kind: 'rent', amount: cost, ref: created.asset.assetId, at: options.at });
  return { ...created, state: withLedger, cost, days };
}

export function findAsset(state, assetId) {
  return (normalizeManagementState(state).assets || []).find((item) => item.assetId === assetId) || null;
}

function mapAsset(state, assetId, change) {
  const source = normalizeManagementState(state);
  const found = source.assets.find((item) => item.assetId === assetId);
  if (!found) return { state: source, asset: null, ok: false, reason: 'not-found' };
  const next = change(clone(found));
  return {
    state: { ...source, assets: source.assets.map((item) => (item.assetId === assetId ? next : item)) },
    asset: next,
    ok: true,
  };
}

const logAsset = (asset, action, detail = '') => {
  asset.log = [...(Array.isArray(asset.log) ? asset.log : []), { at: new Date().toISOString(), action, detail }].slice(-50);
};

export function useAsset(state, assetId, hours, options = {}) {
  const amount = positive(hours);
  return mapAsset(state, assetId, (asset) => {
    asset.hours = round2(number(asset.hours) + amount);
    asset.condition = round2(clamp(number(asset.condition) - amount * WEAR_PER_HOUR, 0, 100));
    logAsset(asset, 'uso', `${amount} h`);
    if (options.bookingId) asset.reservedBy = '';
    return asset;
  });
}

export function depreciateAsset(state, assetId, days, rate = DEPRECIATION_RATE) {
  const elapsed = Math.max(0, number(days));
  const factor = clamp(number(rate, DEPRECIATION_RATE), 0, 1);
  return mapAsset(state, assetId, (asset) => {
    if (asset.acquisition !== 'own') return asset;
    asset.value = round2(Math.max(0, number(asset.purchasePrice) * (1 - factor) ** elapsed));
    logAsset(asset, 'depreciação', `${elapsed} dia(s)`);
    return asset;
  });
}

export function failureProbability(asset) {
  const condition = clamp(number(asset?.condition, 100), 0, 100);
  const hours = positive(asset?.hours);
  return round2(clamp(((100 - condition) / 100) * 0.35 + (hours / 1000) * 0.05, 0, 0.6));
}

export function simulateFailure(state, assetId, options = {}) {
  const source = normalizeManagementState(state);
  const asset = findAsset(source, assetId);
  if (!asset) return { state: source, ok: false, reason: 'not-found', failed: false };
  const probability = failureProbability(asset);
  const roll = typeof options.random === 'function' ? options.random() : Math.random();
  const failed = clamp(number(roll, 0), 0, 1) < probability;
  if (!failed) {
    return { state: source, ok: true, failed: false, probability, roll, asset };
  }
  const changed = mapAsset(source, assetId, (next) => {
    next.available = false;
    next.condition = round2(clamp(number(next.condition) - 5, 0, 100));
    next.maintenance.failures = number(next.maintenance.failures) + 1;
    next.maintenance.log = [...(Array.isArray(next.maintenance.log) ? next.maintenance.log : []), {
      at: options.at || new Date().toISOString(), action: 'falha',
    }].slice(-50);
    logAsset(next, 'falha simulada', `p=${probability}`);
    return next;
  });
  return { ...changed, failed: true, probability, roll };
}

export function inspectAsset(state, assetId, options = {}) {
  return mapAsset(state, assetId, (asset) => {
    const at = text(options.at, new Date().toISOString());
    asset.maintenance.lastInspectionAt = at;
    const condition = clamp(number(asset.condition), 0, 100);
    const needsRepair = condition < 60 || number(asset.maintenance.failures) > 0;
    asset.maintenance.nextInspectionAt = text(options.nextInspectionAt, new Date(Date.parse(at) + 30 * 86400000).toISOString());
    asset.maintenance.log = [...(Array.isArray(asset.maintenance.log) ? asset.maintenance.log : []), {
      at, action: 'inspeção', condition, needsRepair,
    }].slice(-50);
    logAsset(asset, 'inspeção', needsRepair ? 'reparo recomendado' : 'ok');
    return asset;
  });
}

export function schedulePreventive(state, assetId, options = {}) {
  return mapAsset(state, assetId, (asset) => {
    const at = text(options.at, new Date().toISOString());
    asset.maintenance.nextInspectionAt = text(options.when, new Date(Date.parse(at) + 15 * 86400000).toISOString());
    asset.maintenance.log = [...(Array.isArray(asset.maintenance.log) ? asset.maintenance.log : []), {
      at, action: 'preventiva agendada', when: asset.maintenance.nextInspectionAt,
    }].slice(-50);
    if (options.markUnavailable) asset.available = false;
    logAsset(asset, 'preventiva', asset.maintenance.nextInspectionAt);
    return asset;
  });
}

export function repairAsset(state, assetId, options = {}) {
  const source = normalizeManagementState(state);
  const cost = positive(options.cost, Math.max(50, number(findAsset(source, assetId)?.dailyPrice) * 2));
  const changed = mapAsset(source, assetId, (asset) => {
    const at = text(options.at, new Date().toISOString());
    asset.condition = clamp(Math.max(number(asset.condition), positive(options.condition, 95)), 0, 100);
    asset.available = true;
    asset.reservedBy = '';
    asset.maintenance.lastRepairAt = at;
    asset.maintenance.repairs = number(asset.maintenance.repairs) + 1;
    asset.maintenance.log = [...(Array.isArray(asset.maintenance.log) ? asset.maintenance.log : []), { at, action: 'reparo', cost }].slice(-50);
    logAsset(asset, 'reparo', `$${cost}`);
    return asset;
  });
  if (!changed.ok) return changed;
  const withLedger = addLedger(changed.state, { kind: 'repair', amount: cost, ref: assetId, at: options.at });
  return { ...changed, state: withLedger, cost };
}

export function reserveAsset(state, assetId, bookingId = '') {
  return mapAsset(state, assetId, (asset) => {
    asset.available = false;
    asset.reservedBy = text(bookingId);
    logAsset(asset, 'reserva', asset.reservedBy);
    return asset;
  });
}

export function releaseAsset(state, assetId) {
  return mapAsset(state, assetId, (asset) => {
    asset.available = true;
    asset.reservedBy = '';
    logAsset(asset, 'devolução');
    return asset;
  });
}

export function assetSummary(state) {
  const assets = normalizeManagementState(state).assets;
  const own = assets.filter((item) => item.acquisition === 'own');
  const rent = assets.filter((item) => item.acquisition === 'rent');
  return {
    total: assets.length,
    own: own.length,
    rent: rent.length,
    available: assets.filter((item) => item.available !== false).length,
    value: round2(own.reduce((sum, item) => sum + positive(item.value), 0)),
    needingRepair: assets.filter((item) => number(item.condition) < 60 || number(item.maintenance?.failures) > 0).length,
    totalHours: round2(assets.reduce((sum, item) => sum + positive(item.hours), 0)),
  };
}

// ------------------------------------------------------------------------ agenda

export function bookingStatus(booking, now) {
  const start = Date.parse(booking?.startsAt);
  const end = Date.parse(booking?.endsAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'future';
  const at = Date.parse(now) || Date.now();
  if (at >= end) return 'done';
  if (at >= start) return 'live';
  if (at >= start - PREP_LEAD_MIN * 60000) return 'prep';
  return 'future';
}

export function bookingFromContract(state, contractId, options = {}) {
  const source = normalizeManagementState(state);
  const contract = source.contracts.find((item) => item.id === contractId);
  if (!contract) return { state: source, ok: false, reason: 'not-found' };
  const made = nextId(source, 'booking', 'EVT');
  const kind = text(options.kind, 'live');
  const booking = {
    id: made.id,
    contractId,
    title: text(options.title, `${contract.type} · ${contract.client}`),
    kind: ['prep', 'live', 'teardown'].includes(kind) ? kind : 'live',
    startsAt: text(options.startsAt, contract.startsAt),
    endsAt: text(options.endsAt, contract.endsAt),
    location: text(options.location, contract.location),
    resources: { assets: [], crew: [], vehicles: [] },
    status: 'planned',
  };
  return { state: { ...made.state, schedule: [...made.state.schedule, booking] }, ok: true, booking };
}

export function createBooking(state, input = {}) {
  const source = normalizeManagementState(state);
  const startsAt = text(input.startsAt);
  const endsAt = text(input.endsAt);
  if (!startsAt || !endsAt || Date.parse(endsAt) <= Date.parse(startsAt)) {
    return { state: source, ok: false, reason: 'invalid-interval' };
  }
  const made = nextId(source, 'booking', 'EVT');
  const resources = input.resources && typeof input.resources === 'object' ? input.resources : {};
  const booking = {
    id: made.id,
    contractId: text(input.contractId),
    title: text(input.title, 'Evento da produtora'),
    kind: ['prep', 'live', 'teardown'].includes(input.kind) ? input.kind : 'live',
    startsAt,
    endsAt,
    location: text(input.location),
    resources: {
      assets: Array.isArray(resources.assets) ? [...resources.assets] : [],
      crew: Array.isArray(resources.crew) ? [...resources.crew] : [],
      vehicles: Array.isArray(resources.vehicles) ? [...resources.vehicles] : [],
    },
    status: 'planned',
  };
  return { state: { ...made.state, schedule: [...made.state.schedule, booking] }, ok: true, booking };
}

export function removeBooking(state, bookingId) {
  const source = normalizeManagementState(state);
  return { state: { ...source, schedule: source.schedule.filter((item) => item.id !== bookingId) }, ok: true };
}

export function overlaps(a, b) {
  const aStart = Date.parse(a?.startsAt), aEnd = Date.parse(a?.endsAt);
  const bStart = Date.parse(b?.startsAt), bEnd = Date.parse(b?.endsAt);
  if (![aStart, aEnd, bStart, bEnd].every(Number.isFinite)) return false;
  return aStart < bEnd && bStart < aEnd;
}

export function overlapMinutes(a, b) {
  if (!overlaps(a, b)) return 0;
  const start = Math.max(Date.parse(a.startsAt), Date.parse(b.startsAt));
  const end = Math.min(Date.parse(a.endsAt), Date.parse(b.endsAt));
  return Math.round((end - start) / 60000);
}

const RESOURCE_KINDS = ['assets', 'crew', 'vehicles'];

export function resourcesOf(booking) {
  return RESOURCE_KINDS.flatMap((kind) =>
    (Array.isArray(booking?.resources?.[kind]) ? booking.resources[kind] : []).map((id) => ({ kind, id: String(id) })));
}

// Conflito = mesmo recurso FÍSICO (assetId, profissional ou veículo) em dois eventos
// comintervalos que se sobrepõem; ou recurso indisponível escalado para um evento.
export function detectConflicts(state) {
  const source = normalizeManagementState(state);
  const list = [];
  const byId = (kind, id) => (kind === 'assets' ? source.assets : kind === 'crew' ? source.crew : source.vehicles)
    .find((item) => (item.assetId || item.id || item.vehicleId) === id);
  for (let i = 0; i < source.schedule.length; i += 1) {
    for (let j = i + 1; j < source.schedule.length; j += 1) {
      const a = source.schedule[i], b = source.schedule[j];
      if (!overlaps(a, b)) continue;
      const keys = new Set(resourcesOf(b).map((entry) => `${entry.kind}:${entry.id}`));
      for (const entry of resourcesOf(a)) {
        if (!keys.has(`${entry.kind}:${entry.id}`)) continue;
        list.push({
          id: `CFG-${entry.kind}-${entry.id}-${a.id}-${b.id}`,
          kind: entry.kind,
          resourceId: entry.id,
          a: a.id, b: b.id,
          aTitle: a.title, bTitle: b.title,
          overlapMin: overlapMinutes(a, b),
          reason: 'overlap',
        });
      }
    }
  }
  for (const booking of source.schedule) {
    for (const entry of resourcesOf(booking)) {
      const resource = byId(entry.kind, entry.id);
      if (resource && resource.available === false && !resource.reservedBy?.startsWith(booking.id)) {
        list.push({
          id: `CFG-UNAVAILABLE-${entry.kind}-${entry.id}-${booking.id}`,
          kind: entry.kind,
          resourceId: entry.id,
          a: booking.id, b: '',
          aTitle: booking.title, bTitle: '',
          overlapMin: 0,
          reason: 'unavailable',
        });
      }
    }
  }
  return list.sort((x, y) => String(x.id).localeCompare(String(y.id)));
}

export function conflictsForBooking(state, bookingId) {
  return detectConflicts(state).filter((item) => item.a === bookingId || item.b === bookingId);
}

// ------------------------------------------------------- eventos simultâneos

export const RESOURCE_GROUPS = {
  cameras: { roles: ['camera'], label: 'Câmeras', rentalPrice: 300, rentalType: 'cam-fixa' },
  switchers: { roles: ['mixer'], label: 'Mesas de corte', rentalPrice: 250, rentalType: 'switcher' },
  pcs: { roles: ['playback', 'encoder'], label: 'Computadores', rentalPrice: 350, rentalType: 'pc' },
  audio: { roles: ['mic', 'audio-mixer'], label: 'Áudio', rentalPrice: 120, rentalType: 'interface' },
  gc: { roles: ['graphics', 'projection', 'slides'], label: 'GC e projeção', rentalPrice: 200, rentalType: 'pc-projecao' },
  cables: { roles: [], label: 'Cabos', rentalPrice: 10, rentalType: 'cabo-sdi-20' },
  crew: { roles: [], label: 'Equipe', rentalPrice: 300, rentalType: 'operador' },
  vehicles: { roles: [], label: 'Veículos', rentalPrice: 150, rentalType: 'van' },
};

export function demandFromContract(contract) {
  const need = { cameras: 0, switchers: 0, pcs: 0, audio: 0, gc: 0, cables: 0, crew: 0, vehicles: 0 };
  for (const req of Array.isArray(contract?.requirements) ? contract.requirements : []) {
    const role = req.check?.role;
    const min = Math.max(1, Math.floor(number(req.check?.min, 1)));
    for (const [group, config] of Object.entries(RESOURCE_GROUPS)) {
      if (group === 'crew' || group === 'vehicles' || group === 'cables') continue;
      if (config.roles.includes(role)) need[group] = Math.max(need[group], min);
    }
  }
  need.cameras = Math.max(need.cameras, number(contract?.cameras, 0));
  need.audio = Math.max(need.audio, Math.min(2, number(contract?.audio, 0)));
  need.gc = Math.max(need.gc, number(contract?.gc, 0));
  need.cables = need.cameras * 2 + 4;
  need.crew = Math.max(1, number(contract?.crew, 0));
  need.vehicles = number(contract?.distanceKm, 0) > 0 ? 1 : 0;
  return need;
}

const CREW_SKILLS = ['camera', 'audio', 'switching', 'graphics', 'logistics'];

function matchesGroup(group, type) {
  const def = CATALOG[type];
  const config = RESOURCE_GROUPS[group];
  if (!config) return false;
  if (group === 'cables') return String(type).includes('cabo');
  if (!def) return false;
  return config.roles.some((role) => (def.roles || []).includes(role));
}

// Um profissional serve quando não está afastado e tem pelo menos uma competência
// de produção em nível 2. crew.js faz a análise detalhada por função (score/risco).
function crewFits(professional) {
  if (!professional || professional.availability === 'off') return false;
  const skills = professional.skills && typeof professional.skills === 'object' ? professional.skills : {};
  return CREW_SKILLS.some((skill) => number(skills[skill]) >= 2);
}

// Distribui recursos físicos entre eventos que podem acontecer ao mesmo tempo.
// Eventos: [{ id, startsAt, endsAt, title, needs? , contractId? }]. `needs` usa as
// chaves de RESOURCE_GROUPS; sem `needs`, usa demandFromContract do contrato informado.
// Com allowExtraRental, a falta vira locação extra (custo informado); sem ele, o
// evento é recusado (declined) em vez de gerar conflito.
export function allocateSimultaneous(state, events, options = {}) {
  const source = normalizeManagementState(state);
  const list = Array.isArray(events) ? [...events] : [];
  list.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || String(a.id).localeCompare(String(b.id)));
  const contractsById = new Map(source.contracts.map((item) => [item.id, item]));
  const allocations = [], shortfalls = [], rentals = [], declined = [];
  const used = new Set();
  const daysFor = (event) => Math.max(1, Math.ceil((Date.parse(event.endsAt) - Date.parse(event.startsAt)) / 86400000) || 1);

  for (const event of list) {
    const needs = event.needs && typeof event.needs === 'object'
      ? { ...demandFromContract({}), ...event.needs }
      : demandFromContract(contractsById.get(event.contractId));
    const taken = new Set();
    const allocation = {
      eventId: event.id, title: event.title || event.id,
      assets: [], crew: [], vehicles: [], cables: number(needs.cables, 0),
      rented: [], assignedCrew: [],
    };
    const missing = [];

    for (const group of ['cameras', 'switchers', 'pcs', 'audio', 'gc']) {
      const want = Math.max(0, Math.floor(number(needs[group])));
      const addedBefore = allocation.assets.length;
      for (const asset of source.assets) {
        if (allocation.assets.length - addedBefore >= want) break;
        if (asset.available === false || used.has(asset.assetId) || taken.has(asset.assetId)) continue;
        if (!matchesGroup(group, asset.type)) continue;
        allocation.assets.push(asset.assetId);
        taken.add(asset.assetId);
      }
      const have = allocation.assets.length - addedBefore;
      if (have < want) missing.push({ group, need: want, have, units: want - have });
    }

    const wantCrew = Math.max(0, Math.floor(number(needs.crew)));
    for (const professional of source.crew) {
      if (allocation.crew.length >= wantCrew) break;
      const id = professional.id || professional.crewId;
      if (!id || professional.availability === 'off' || used.has(id) || taken.has(id) || !crewFits(professional)) continue;
      allocation.crew.push(id);
      allocation.assignedCrew.push(id);
      taken.add(id);
    }
    if (allocation.crew.length < wantCrew) {
      missing.push({ group: 'crew', need: wantCrew, have: allocation.crew.length, units: wantCrew - allocation.crew.length });
    }

    const wantVehicles = Math.max(0, Math.floor(number(needs.vehicles)));
    for (const vehicle of source.vehicles) {
      if (allocation.vehicles.length >= wantVehicles) break;
      const id = vehicle.vehicleId || vehicle.id;
      if (!id || vehicle.available === false || used.has(id) || taken.has(id)) continue;
      allocation.vehicles.push(id);
      taken.add(id);
    }
    if (allocation.vehicles.length < wantVehicles) {
      missing.push({ group: 'vehicles', need: wantVehicles, have: allocation.vehicles.length, units: wantVehicles - allocation.vehicles.length });
    }

    const wantCables = Math.max(0, Math.floor(number(needs.cables)));
    if (wantCables > 0) {
      const cableBefore = allocation.assets.length;
      for (const asset of source.assets) {
        if (allocation.assets.length - cableBefore >= wantCables) break;
        if (asset.available === false || used.has(asset.assetId) || taken.has(asset.assetId)) continue;
        if (!matchesGroup('cables', asset.type)) continue;
        allocation.assets.push(asset.assetId);
        taken.add(asset.assetId);
      }
      const haveCables = allocation.assets.length - cableBefore;
      if (haveCables < wantCables) {
        missing.push({ group: 'cables', need: wantCables, have: haveCables, units: wantCables - haveCables });
      }
    }

    if (missing.length) {
      shortfalls.push({ eventId: event.id, missing });
      if (options.allowExtraRental) {
        const days = daysFor(event);
        for (const gap of missing) {
          const config = RESOURCE_GROUPS[gap.group];
          const cost = round2(config.rentalPrice * gap.units * days);
          allocation.rented.push({ group: gap.group, units: gap.units, type: config.rentalType, cost, days });
          rentals.push({ eventId: event.id, group: gap.group, units: gap.units, type: config.rentalType, cost, days });
        }
        allocations.push(allocation);
      } else {
        declined.push({ eventId: event.id, reason: 'resource-shortage', missing });
      }
    } else {
      allocations.push(allocation);
    }
    taken.forEach((id) => used.add(id));
  }

  const totalCost = round2(rentals.reduce((sum, item) => sum + item.cost, 0));
  return {
    state: source,
    allocations,
    shortfalls,
    rentals,
    declined,
    totalCost,
    // Com locação extra, a falta é coberta: `shortfalls` ainda documenta o que
    // faltou, mas nenhum evento fica sem solução (declined é o critério de ok).
    ok: declined.length === 0,
    existingConflicts: detectConflicts(source),
  };
}

export function createChallenge(seed = 1) {
  const rng = randomFor(seed);
  const base = Date.parse(new Date(BASE_DATE + 8 * 86400000).toISOString());
  const first = { start: base + 10 * 3600000, end: base + 12 * 3600000 };
  const second = { start: base + 10.5 * 3600000, end: base + 12.5 * 3600000 };
  return [first, second].map((slot, index) => ({
    id: `CH-${seedFrom(seed).toString(16)}-${index + 1}`,
    title: index === 0 ? 'Transmissão A · auditório' : 'Transmissão B · ginásio',
    startsAt: new Date(slot.start).toISOString(),
    endsAt: new Date(slot.end).toISOString(),
    needs: {
      cameras: between(rng, 1, 2), switchers: 1, pcs: 1, audio: 1,
      gc: index === 0 ? 1 : 0, cables: 4 + between(rng, 1, 3), crew: 1, vehicles: 1,
    },
  }));
}

// Persistência escolhas da distribuição: cria/atualiza bookings, reserva recursos
// e registra locações extras no mesmo estado (sem tocar na carreira).
export function applyAllocation(state, result, options = {}) {
  let next = normalizeManagementState(state);
  const created = [];
  for (const allocation of result?.allocations || []) {
    const event = (Array.isArray(options.events) ? options.events : []).find((item) => item.id === allocation.eventId) || {
      id: allocation.eventId, title: allocation.title,
      startsAt: options.startsAt, endsAt: options.endsAt,
    };
    let booking = next.schedule.find((item) => item.id === allocation.eventId);
    if (!booking) {
      const made = createBooking(next, {
        title: allocation.title || event.title,
        startsAt: event.startsAt, endsAt: event.endsAt,
        contractId: event.contractId, location: event.location,
      });
      if (!made.ok) continue;
      next = made.state;
      booking = made.booking;
    }
    const rentedIds = [];
    for (const rental of allocation.rented || []) {
      for (let i = 0; i < Math.max(0, Math.floor(rental.units)); i += 1) {
        const made = nextId(next, 'asset', 'AST');
        next = made.state;
        const asset = {
          assetId: made.id, type: rental.type, name: `${RESOURCE_GROUPS[rental.group]?.label || rental.group} (locação extra)`,
          acquisition: 'rent', condition: 100, hours: 0, location: 'estoque', available: false,
          dailyPrice: number(RESOURCE_GROUPS[rental.group]?.rentalPrice), purchasePrice: 0, value: 0,
          rentedUntil: text(event.endsAt), reservedBy: booking.id, boughtAt: new Date().toISOString(),
          maintenance: { lastInspectionAt: '', nextInspectionAt: '', lastRepairAt: '', repairs: 0, failures: 0, log: [] },
          log: [{ at: new Date().toISOString(), action: 'locação extra', detail: booking.id }],
        };
        next = { ...next, assets: [...next.assets, asset] };
        rentedIds.push(asset.assetId);
      }
      next = addLedger(next, { kind: 'extra-rent', amount: rental.cost, ref: booking.id, detail: RESOURCE_GROUPS[rental.group]?.label || rental.group });
    }
    const resources = {
      assets: [...allocation.assets, ...rentedIds],
      crew: [...allocation.crew],
      vehicles: [...allocation.vehicles],
    };
    next = {
      ...next,
      schedule: next.schedule.map((item) => (item.id === booking.id ? { ...item, resources } : item)),
    };
    for (const id of resources.assets) {
      const changed = reserveAsset(next, id, booking.id);
      if (changed.ok) next = changed.state;
    }
    for (const id of resources.crew) {
      next = {
        ...next,
        crew: next.crew.map((item) => ((item.id || item.crewId) === id
          ? { ...item, availability: 'busy', assignments: [...(Array.isArray(item.assignments) ? item.assignments : []), booking.id] }
          : item)),
      };
    }
    for (const id of resources.vehicles) {
      next = {
        ...next,
        vehicles: next.vehicles.map((item) => ((item.vehicleId || item.id) === id
          ? { ...item, available: false, reservedBy: booking.id } : item)),
      };
    }
    created.push(next.schedule.find((item) => item.id === booking.id));
  }
  for (const declined of result?.declined || []) {
    next = addLedger(next, { kind: 'declined', amount: 0, ref: declined.eventId, detail: declined.reason });
  }
  return { state: next, bookings: created, conflicts: detectConflicts(next) };
}
