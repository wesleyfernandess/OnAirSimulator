// PRODUTORA — contratos puros de gestão (Frente C).
//
// Recupera da homologação os contratos de patrimônio, loja, agenda, equipe,
// logística, manutenção e financeiro em UM módulo isolado. Regras dura:
//   - módulo puro: sem DOM, sem localStorage, sem Date.now() dentro das regras
//     (o instante entra por `options.at`), nenhuma função muta a entrada;
//   - CATALOG é a única fonte de modelos/preços (src/data/equipment.js da main).
//     Não existe catálogo paralelo nem sistema econômico concorrente;
//   - patrimônio é UNIDADE FÍSICA (assetId próprio), não quantidade da loja;
//   - texto visível em pt/en/es e sem "$" seguido de dígito: valores são
//     formatados como número neutro por companyMoney();
//   - toda operação devolve `{ state, ok, ... }`; falha devolve o estado original.
//
// CONTRATO DE ESTADO (serializável, passível de save):
// {
//   version, seed, nextIds, balance,
//   assets[], crew[], vehicles[], contracts[], schedule[], ledger[]
// }

import { CATALOG } from './equipment.js';

export const COMPANY_VERSION = 1;
export const COMPANY_KEY = 'onair-production-company-v1';

// Regras econômicas herdadas da homologação e aplicadas SOMENTE sobre CATALOG.price.
export const ASSET_BUY_MULTIPLIER = 8;
export const ASSET_MIN_BUY_PRICE = 100;
export const OWN_WEAR_RATE = 0.1;
export const WEAR_PER_HOUR = 0.25;
export const PREP_LEAD_MIN = 180;
export const LEDGER_LIMIT = 100;
export const RESOURCE_KINDS = Object.freeze(['assets', 'crew', 'vehicles']);

export const SKILLS = Object.freeze(['camera', 'audio', 'switching', 'graphics', 'logistics']);
export const ROLE_SKILLS = Object.freeze({
  operator: ['switching', 'camera'],
  'video-tech': ['camera', 'switching'],
  'audio-tech': ['audio', 'logistics'],
  'gc-operator': ['graphics', 'switching'],
  'field-producer': ['logistics', 'camera'],
  driver: ['logistics'],
  assistant: ['camera', 'logistics'],
});

// Rótulos e avisos visíveis: a UI escolhe o idioma; nunca concatena com "$".
export const COMPANY_TEXT = Object.freeze({
  'label.assets': { pt: 'Patrimônio', en: 'Assets', es: 'Patrimonio' },
  'label.store': { pt: 'Loja', en: 'Store', es: 'Tienda' },
  'label.contracts': { pt: 'Contratos', en: 'Contracts', es: 'Contratos' },
  'label.schedule': { pt: 'Agenda', en: 'Schedule', es: 'Agenda' },
  'label.crew': { pt: 'Equipe', en: 'Crew', es: 'Equipo' },
  'label.logistics': { pt: 'Logística', en: 'Logistics', es: 'Logística' },
  'label.maintenance': { pt: 'Manutenção', en: 'Maintenance', es: 'Mantenimiento' },
  'label.finance': { pt: 'Financeiro', en: 'Finance', es: 'Financiero' },
  'label.balance': { pt: 'Saldo', en: 'Balance', es: 'Saldo' },
  'label.revenue': { pt: 'Receita', en: 'Revenue', es: 'Ingresos' },
  'label.expense': { pt: 'Despesa', en: 'Expense', es: 'Gasto' },
  'label.result': { pt: 'Resultado', en: 'Result', es: 'Resultado' },
  'asset.own': { pt: 'Próprio', en: 'Owned', es: 'Propio' },
  'asset.rent': { pt: 'Locado', en: 'Rented', es: 'Alquilado' },
  'asset.available': { pt: 'Disponível', en: 'Available', es: 'Disponible' },
  'asset.reserved': { pt: 'Reservado', en: 'Reserved', es: 'Reservado' },
  'asset.storage': { pt: 'estoque', en: 'storage', es: 'almacén' },
  'step.accept': { pt: 'Aceitar', en: 'Accept', es: 'Aceptar' },
  'step.prep': { pt: 'Preparar', en: 'Prepare', es: 'Preparar' },
  'step.execute': { pt: 'Executar', en: 'Execute', es: 'Ejecutar' },
  'step.complete': { pt: 'Concluir', en: 'Complete', es: 'Concluir' },
  'kind.purchase': { pt: 'Compra de equipamento', en: 'Equipment purchase', es: 'Compra de equipo' },
  'kind.rental': { pt: 'Locação de equipamento', en: 'Equipment rental', es: 'Alquiler de equipo' },
  'kind.wear': { pt: 'Desgaste do próprio', en: 'Owned gear wear', es: 'Desgaste del equipo propio' },
  'kind.crew': { pt: 'Equipe', en: 'Crew', es: 'Equipo' },
  'kind.transport': { pt: 'Transporte', en: 'Transport', es: 'Transporte' },
  'kind.repair': { pt: 'Reparo', en: 'Repair', es: 'Reparación' },
  'kind.revenue': { pt: 'Cachê do contrato', en: 'Contract fee', es: 'Honorario del contrato' },
  'kind.addons': { pt: 'Aditivos', en: 'Add-ons', es: 'Adicionales' },
  'kind.extra': { pt: 'Imprevistos', en: 'Extra costs', es: 'Imprevistos' },
  'reason.unknown-model': { pt: 'Modelo inexistente no catálogo', en: 'Unknown catalog model', es: 'Modelo inexistente en el catálogo' },
  'reason.insufficient-funds': { pt: 'Saldo insuficiente', en: 'Insufficient funds', es: 'Saldo insuficiente' },
  'reason.duplicate-charge': { pt: 'Pagamento já registrado', en: 'Payment already recorded', es: 'Pago ya registrado' },
  'reason.not-found': { pt: 'Registro não encontrado', en: 'Record not found', es: 'Registro no encontrado' },
  'reason.asset-unavailable': { pt: 'Unidade indisponível', en: 'Unit unavailable', es: 'Unidad no disponible' },
  'reason.resource-conflict': { pt: 'Recurso já reservado em evento sobreposto', en: 'Resource already booked in an overlapping event', es: 'Recurso ya reservado en un evento superpuesto' },
  'reason.crew-unavailable': { pt: 'Profissional indisponível', en: 'Crew member unavailable', es: 'Profesional no disponible' },
  'reason.invalid-interval': { pt: 'Intervalo de datas inválido', en: 'Invalid date interval', es: 'Intervalo de fechas inválido' },
  'reason.unknown-contract': { pt: 'Contrato inexistente', en: 'Unknown contract', es: 'Contrato inexistente' },
  'reason.unknown-booking': { pt: 'Agendamento inexistente', en: 'Unknown booking', es: 'Agendamiento inexistente' },
  'reason.wrong-status': { pt: 'Etapa fora de ordem', en: 'Step out of order', es: 'Paso fuera de orden' },
  'reason.vehicle-not-found': { pt: 'Veículo inexistente', en: 'Unknown vehicle', es: 'Vehículo inexistente' },
  'reason.insufficient-vehicle': { pt: 'Nenhum veículo comporta este carregamento', en: 'No vehicle fits this load', es: 'Ningún vehículo soporta esta carga' },
  'reason.vehicle-busy': { pt: 'Veículo indisponível neste horário', en: 'Vehicle unavailable at this time', es: 'Vehículo no disponible en este horario' },
  'reason.duplicate-close': { pt: 'Evento já fechado', en: 'Event already closed', es: 'Evento ya cerrado' },
  'reason.invalid-candidate': { pt: 'Candidato inválido', en: 'Invalid candidate', es: 'Candidato inválido' },
  'reason.invalid-plan': { pt: 'Plano de carga inválido', en: 'Invalid load plan', es: 'Plan de carga inválido' },
  'reason.already-reserved': { pt: 'Reserva já ativa para este evento', en: 'Already reserved for this event', es: 'Ya reservado para este evento' },
  'unit.hour': { pt: 'hora(s)', en: 'hour(s)', es: 'hora(s)' },
  'unit.day': { pt: 'dia(s)', en: 'day(s)', es: 'día(s)' },
  'unit.kg': { pt: 'kg', en: 'kg', es: 'kg' },
  'unit.m3': { pt: 'm³', en: 'm³', es: 'm³' },
  'unit.seat': { pt: 'lugar(es)', en: 'seat(s)', es: 'plaza(s)' },
});

const LANG_CHAIN = Object.freeze({ pt: ['pt', 'en', 'es'], en: ['en', 'pt', 'es'], es: ['es', 'en', 'pt'] });

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const num = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
const positive = (v, fallback = 0) => Math.max(0, num(v, fallback));
const round2 = (v) => Math.round(num(v) * 100) / 100;
const text = (v, fallback = '') => (typeof v === 'string' && v.trim() ? v.trim() : fallback);
const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
const list = (v) => (Array.isArray(v) ? v : []);
const asIds = (v) => list(v).map(String);

export function seedFrom(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return (Math.floor(Math.abs(seed)) >>> 0) || 1;
  const source = String(seed ?? '1');
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

const pickText = (value, lang = 'pt') => {
  if (value == null) return '';
  if (typeof value !== 'object') return String(value);
  for (const code of LANG_CHAIN[lang] || LANG_CHAIN.pt) {
    if (typeof value[code] === 'string' && value[code] !== '') return value[code];
  }
  return '';
};

// Frase da produtora no idioma escolhido. Chave inexistente devolve a própria chave.
export function companyT(key, lang = 'pt', vars = {}) {
  const raw = COMPANY_TEXT[key];
  const value = raw ? pickText(raw, lang) : key;
  return value.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

export const companyReason = (reason, lang = 'pt') => companyT(`reason.${reason}`, lang);

// Número neutro (sem símbolo de moeda): evita "$" + dígito em texto visível.
export function companyMoney(value, lang = 'pt') {
  const locale = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'pt-BR';
  const options = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  try { return new Intl.NumberFormat(locale, options).format(num(value)); } catch { return String(round2(value)); }
}

export const companyAssetName = (type, lang = 'pt') => pickText(CATALOG[type]?.name, lang) || String(type);

export function createCompany(seed = 1, balance = 0) {
  const opts = isObj(seed) ? seed : { seed, balance };
  return {
    version: COMPANY_VERSION,
    seed: seedFrom(opts.seed ?? 1),
    nextIds: { asset: 0, crew: 0, vehicle: 0, contract: 0, booking: 0, ledger: 0 },
    balance: round2(num(opts.balance)),
    assets: [], crew: [], vehicles: [], contracts: [], schedule: [], ledger: [],
  };
}

function normalizeAsset(raw) {
  const src = isObj(raw) ? raw : {};
  const acquisition = src.acquisition === 'rent' ? 'rent' : 'own';
  const maintenance = isObj(src.maintenance) ? src.maintenance : {};
  return {
    ...src,
    assetId: text(src.assetId, text(src.id)),
    type: text(src.type),
    acquisition,
    dailyPrice: positive(src.dailyPrice),
    purchasePrice: positive(src.purchasePrice),
    value: positive(src.value),
    condition: Math.min(100, positive(src.condition, 100)),
    hours: positive(src.hours),
    available: src.available !== false,
    reservedBy: text(src.reservedBy),
    location: text(src.location, companyT('asset.storage')),
    reference: text(src.reference),
    rentedUntil: text(src.rentedUntil),
    maintenance: {
      inspections: positive(maintenance.inspections),
      repairs: positive(maintenance.repairs),
      failures: positive(maintenance.failures),
      lastServiceAt: text(maintenance.lastServiceAt),
      nextServiceAt: text(maintenance.nextServiceAt),
      log: list(maintenance.log),
    },
    log: list(src.log),
  };
}

function normalizeEntry(raw) {
  const src = isObj(raw) ? raw : {};
  return {
    id: text(src.id),
    kind: src.kind === 'revenue' ? 'revenue' : 'expense',
    category: text(src.category, 'other'),
    amount: round2(src.amount),
    ref: text(src.ref),
    assetId: text(src.assetId),
    crewId: text(src.crewId),
    vehicleId: text(src.vehicleId),
    bookingId: text(src.bookingId),
    contractId: text(src.contractId),
    labelKey: text(src.labelKey, src.kind === 'revenue' ? 'kind.revenue' : 'kind.other'),
    at: text(src.at),
  };
}

// Recuperação de save: aceita o estado nu, { company }, { produtora } ou { [COMPANY_KEY] }.
// Campos ausentes viram padrões; nada é mutado e nenhum número vira NaN.
export function normalizeCompany(raw) {
  const base = createCompany(isObj(raw) ? raw.seed : raw);
  if (!isObj(raw)) return base;
  const src = isObj(raw.company) ? raw.company
    : isObj(raw.productionCompany) ? raw.productionCompany
      : isObj(raw.produtora) ? raw.produtora
        : isObj(raw[COMPANY_KEY]) ? raw[COMPANY_KEY] : raw;
  return {
    ...base,
    version: COMPANY_VERSION,
    seed: seedFrom(src.seed ?? raw.seed ?? 1),
    balance: round2(num(src.balance ?? src.saldo, 0)),
    nextIds: { ...base.nextIds, ...(isObj(src.nextIds) ? src.nextIds : {}) },
    assets: list(src.assets).map(normalizeAsset),
    crew: list(src.crew).map((c) => (isObj(c) ? { ...c, id: text(c.id), dailyRate: positive(c.dailyRate), availability: text(c.availability, 'available'), assignments: asIds(c.assignments) } : c)),
    vehicles: list(src.vehicles).map((v) => (isObj(v) ? { ...v, vehicleId: text(v.vehicleId, text(v.id)), capacityKg: positive(v.capacityKg), volumeM3: positive(v.volumeM3), seats: Math.max(1, positive(v.seats, 1)), available: v.available !== false, loaded: asIds(v.loaded) } : v)),
    contracts: list(src.contracts).map((c) => (isObj(c) ? { ...c, id: text(c.id), fee: positive(c.fee), status: text(c.status, 'offered') } : c)),
    schedule: list(src.schedule).map((b) => (isObj(b) ? {
      ...b, id: text(b.id), status: text(b.status, 'planned'),
      resources: {
        assets: asIds(b.resources?.assets), crew: asIds(b.resources?.crew), vehicles: asIds(b.resources?.vehicles),
      },
    } : b)),
    ledger: list(src.ledger).map(normalizeEntry),
  };
}

export const restoreCompany = normalizeCompany;

export function companyNextId(state, key, prefix) {
  const source = normalizeCompany(state);
  const counters = { ...source.nextIds };
  const n = Math.max(0, Math.floor(num(counters[key]))) + 1;
  counters[key] = n;
  return { state: { ...source, nextIds: counters }, id: `${prefix}-${String(n).padStart(3, '0')}` };
}

export function companyLedger(state, entry, options = {}) {
  const source = normalizeCompany(state);
  const made = companyNextId(source, 'ledger', 'LAN');
  const line = normalizeEntry({
    ...entry,
    id: made.id,
    amount: round2(entry?.amount),
    at: text(options.at, text(entry?.at)),
  });
  return {
    ...made.state,
    ledger: [line, ...made.state.ledger].slice(0, LEDGER_LIMIT),
  };
}

const fail = (state, reason, extra = {}) => ({ state, ok: false, reason, message: companyReason(reason), ...extra });

const hasCharge = (state, category, reference) => Boolean(reference) && list(state.ledger)
  .some((e) => e.category === category && e.ref === reference);

// ------------------------------------------------------------------ patrimônio

export function assetBuyPrice(dailyPrice) {
  const daily = positive(dailyPrice);
  return daily > 0 ? Math.max(ASSET_MIN_BUY_PRICE, Math.round(daily * ASSET_BUY_MULTIPLIER)) : 0;
}

const WEIGHT_BY_CAT = { Vídeo: 6, Computadores: 8, Áudio: 4, Rede: 3, Energia: 2, 'Suporte e equipe': 1, Iluminação: 9 };
export const assetWeight = (type) => (String(type).includes('cabo') ? 1.5 : WEIGHT_BY_CAT[CATALOG[type]?.cat] ?? 3);
export const assetVolume = (type) => round2((String(type).includes('cabo') ? 0.25 : WEIGHT_BY_CAT[CATALOG[type]?.cat] ?? 3) / 12);

export const findAsset = (state, assetId) => normalizeCompany(state).assets.find((a) => a.assetId === assetId) || null;

function mapAsset(state, assetId, change) {
  const source = normalizeCompany(state);
  const found = source.assets.find((a) => a.assetId === assetId);
  if (!found) return fail(source, 'not-found', { asset: null });
  const next = change(clone(found));
  return {
    state: { ...source, assets: source.assets.map((a) => (a.assetId === assetId ? next : a)) },
    ok: true, asset: next,
  };
}

const logAsset = (asset, action, detail = '', at = '') => {
  asset.log = [...list(asset.log), { at: text(at), action, detail }].slice(-50);
};

// Compra: uma unidade física por chamada, preço = 8× diária do CATALOG (piso 100).
// `reference` torna a operação idempotente: repetir a mesma compra não cobra duas vezes.
export function buyAsset(state, type, options = {}) {
  const source = normalizeCompany(state);
  const model = CATALOG[type];
  if (!model) return fail(source, 'unknown-model', { cost: 0 });
  const reference = text(options.reference);
  if (hasCharge(source, 'purchase', reference)) return fail(source, 'duplicate-charge', { cost: 0 });
  const dailyPrice = positive(model.price);
  const cost = round2(assetBuyPrice(dailyPrice));
  if (source.balance < cost) return fail(source, 'insufficient-funds', { cost, missing: round2(cost - source.balance) });
  const made = companyNextId(source, 'asset', 'AST');
  const at = text(options.at);
  const asset = normalizeAsset({
    assetId: made.id, type, acquisition: 'own', dailyPrice, purchasePrice: cost, value: cost,
    condition: 100, hours: 0, available: true, reservedBy: '', reference,
    location: text(options.location, companyT('asset.storage')),
    boughtAt: at, log: [{ at, action: companyT('kind.purchase') }],
  });
  const withAsset = { ...made.state, assets: [...made.state.assets, asset], balance: round2(made.state.balance - cost) };
  const next = companyLedger(withAsset, { kind: 'expense', category: 'purchase', amount: cost, ref: reference || made.id, assetId: made.id, labelKey: 'kind.purchase' }, { at });
  return { state: next, ok: true, asset, cost };
}

// Locação: paga a diária do CATALOG por dia. A despesa entra no caixa AQUI e
// é apenas reutilizada (nunca recobrada) no fechamento do evento.
export function rentAsset(state, type, options = {}) {
  const source = normalizeCompany(state);
  const model = CATALOG[type];
  if (!model) return fail(source, 'unknown-model', { cost: 0 });
  const reference = text(options.reference);
  if (hasCharge(source, 'rental', reference)) return fail(source, 'duplicate-charge', { cost: 0 });
  const days = Math.max(1, Math.floor(num(options.days, 1)));
  const dailyPrice = positive(model.price);
  const cost = round2(dailyPrice * days);
  if (source.balance < cost) return fail(source, 'insufficient-funds', { cost, missing: round2(cost - source.balance) });
  const made = companyNextId(source, 'asset', 'AST');
  const at = text(options.at);
  const asset = normalizeAsset({
    assetId: made.id, type, acquisition: 'rent', dailyPrice, purchasePrice: 0, value: 0,
    condition: 100, hours: 0, available: true, reservedBy: '', reference,
    rentedUntil: text(options.rentedUntil), rentalDays: days,
    location: text(options.location, companyT('asset.storage')),
    log: [{ at, action: companyT('kind.rental') }],
  });
  const withAsset = { ...made.state, assets: [...made.state.assets, asset], balance: round2(made.state.balance - cost) };
  const next = companyLedger(withAsset, {
    kind: 'expense', category: 'rental', amount: cost, ref: reference || made.id, assetId: made.id,
    bookingId: text(options.bookingId), contractId: text(options.contractId), labelKey: 'kind.rental',
  }, { at });
  return { state: next, ok: true, asset, cost, days };
}

export function reserveAsset(state, assetId, bookingId = '', options = {}) {
  const source = normalizeCompany(state);
  const found = findAsset(source, assetId);
  if (!found) return fail(source, 'not-found');
  const booking = text(bookingId);
  if (found.reservedBy && found.reservedBy === booking) return { state: source, ok: true, asset: found, already: true };
  if (!found.available || found.reservedBy) return fail(source, 'asset-unavailable', { reservedBy: found.reservedBy });
  const changed = mapAsset(source, assetId, (asset) => {
    asset.available = false; asset.reservedBy = booking;
    logAsset(asset, companyT('step.prep'), booking, text(options.at));
    return asset;
  });
  return { ...changed, state: normalizeCompany(changed.state) };
}

export function releaseAsset(state, assetId, options = {}) {
  return mapAsset(state, assetId, (asset) => {
    asset.available = true; asset.reservedBy = '';
    logAsset(asset, companyT('asset.available'), '', text(options.at));
    return asset;
  });
}

// Uso registra horas e desgaste; NÃO libera a reserva (isso é feito no fechamento).
export function useAsset(state, assetId, hours, options = {}) {
  const amount = positive(hours);
  return mapAsset(state, assetId, (asset) => {
    asset.hours = round2(num(asset.hours) + amount);
    asset.condition = round2(Math.min(100, Math.max(0, num(asset.condition, 100) - amount * WEAR_PER_HOUR)));
    logAsset(asset, companyT('step.execute'), `${round2(amount)} ${companyT('unit.hour', options.lang)}`, text(options.at));
    return asset;
  });
}

export function assetSummary(state) {
  const assets = normalizeCompany(state).assets;
  const own = assets.filter((a) => a.acquisition === 'own');
  return {
    total: assets.length,
    own: own.length,
    rent: assets.length - own.length,
    available: assets.filter((a) => a.available !== false && !a.reservedBy).length,
    reserved: assets.filter((a) => Boolean(a.reservedBy)).length,
    value: round2(own.reduce((sum, a) => sum + positive(a.value), 0)),
    hours: round2(assets.reduce((sum, a) => sum + positive(a.hours), 0)),
  };
}

// --------------------------------------------------------------- contratos/agenda

const validInterval = (start, end) => {
  const a = Date.parse(start), b = Date.parse(end);
  return Number.isFinite(a) && Number.isFinite(b) && b > a;
};

export function createContract(state, input = {}) {
  const source = normalizeCompany(state);
  const startsAt = text(input.startsAt), endsAt = text(input.endsAt);
  if (!validInterval(startsAt, endsAt)) return fail(source, 'invalid-interval');
  const made = companyNextId(source, 'contract', 'CTR');
  const contract = {
    id: made.id,
    client: text(input.client, 'Cliente'),
    title: text(input.title, 'Evento da produtora'),
    fee: round2(positive(input.fee)),
    startsAt, endsAt,
    location: text(input.location),
    distanceKm: positive(input.distanceKm),
    resources: {
      assets: asIds(input.resources?.assets), crew: asIds(input.resources?.crew), vehicles: asIds(input.resources?.vehicles),
    },
    status: 'offered',
  };
  return { state: { ...made.state, contracts: [...made.state.contracts, contract] }, ok: true, contract };
}

export const overlaps = (a, b) => {
  const as = Date.parse(a?.startsAt), ae = Date.parse(a?.endsAt);
  const bs = Date.parse(b?.startsAt), be = Date.parse(b?.endsAt);
  return [as, ae, bs, be].every(Number.isFinite) && as < be && bs < ae;
};

export function overlapMinutes(a, b) {
  if (!overlaps(a, b)) return 0;
  return Math.round((Math.min(Date.parse(a.endsAt), Date.parse(b.endsAt)) - Math.max(Date.parse(a.startsAt), Date.parse(b.startsAt))) / 60000);
}

export const resourcesOf = (booking) => RESOURCE_KINDS.flatMap((kind) =>
  asIds(booking?.resources?.[kind]).map((id) => ({ kind, id })));

const resourceById = (state, kind, id) => {
  const source = normalizeCompany(state);
  const pool = kind === 'assets' ? source.assets : kind === 'crew' ? source.crew : source.vehicles;
  return pool.find((item) => (item.assetId || item.id || item.vehicleId) === id) || null;
};

// Conflito REAL: mesmo recurso físico em eventos com intervalos que se sobrepõem,
// ou recurso escalado enquanto indisponível/reservado por outro evento.
export function detectConflicts(state) {
  const source = normalizeCompany(state);
  const out = [];
  for (let i = 0; i < source.schedule.length; i += 1) {
    for (let j = i + 1; j < source.schedule.length; j += 1) {
      const a = source.schedule[i], b = source.schedule[j];
      if (!overlaps(a, b)) continue;
      const keys = new Set(resourcesOf(b).map((r) => `${r.kind}:${r.id}`));
      for (const r of resourcesOf(a)) {
        if (!keys.has(`${r.kind}:${r.id}`)) continue;
        out.push({
          id: `CFG-${r.kind}-${r.id}-${a.id}-${b.id}`, kind: r.kind, resourceId: r.id,
          a: a.id, b: b.id, aTitle: a.title, bTitle: b.title,
          overlapMin: overlapMinutes(a, b), reason: 'resource-conflict',
        });
      }
    }
  }
  for (const booking of source.schedule) {
    for (const r of resourcesOf(booking)) {
      const item = resourceById(source, r.kind, r.id);
      if (!item) continue;
      const mine = item.reservedBy === booking.id || asIds(item.assignments).includes(booking.id);
      const owner = text(item.reservedBy);
      const ownerBooking = owner ? source.schedule.find((b) => b.id === owner) : null;
      const ownerClashes = owner ? (ownerBooking ? overlaps(ownerBooking, booking) : true) : false;
      const blocked = r.kind === 'crew'
        ? Boolean(item.availability && item.availability !== 'available' && !mine
          && (asIds(item.assignments).length === 0 || asIds(item.assignments).some((id) => {
            const other = source.schedule.find((b) => b.id === id);
            return !other || overlaps(other, booking);
          })))
        : Boolean((item.available === false || owner) && !mine && (owner ? ownerClashes : true));
      if (!blocked) continue;
      out.push({
        id: `CFG-UNAVAILABLE-${r.kind}-${r.id}-${booking.id}`, kind: r.kind, resourceId: r.id,
        a: booking.id, b: '', aTitle: booking.title, bTitle: '', overlapMin: 0, reason: 'asset-unavailable',
      });
    }
  }
  return out.sort((x, y) => String(x.id).localeCompare(String(y.id)));
}

export const conflictsForBooking = (state, bookingId) => detectConflicts(state).filter((c) => c.a === bookingId || c.b === bookingId);

function resourceConflicts(state, resources, interval, ignoreId = '') {
  const source = normalizeCompany(state);
  const wanted = RESOURCE_KINDS.flatMap((kind) => asIds(resources?.[kind]).map((id) => ({ kind, id })));
  const out = [];
  for (const booking of source.schedule) {
    if (booking.id === ignoreId || !overlaps(booking, interval)) continue;
    const busy = new Set(resourcesOf(booking).map((r) => `${r.kind}:${r.id}`));
    for (const r of wanted) {
      if (busy.has(`${r.kind}:${r.id}`)) out.push({ kind: r.kind, resourceId: r.id, bookingId: booking.id, reason: 'resource-conflict' });
    }
  }
  for (const r of wanted) {
    const item = resourceById(source, r.kind, r.id);
    if (!item) continue;
    const mine = Boolean(ignoreId) && (item.reservedBy === ignoreId || asIds(item.assignments).includes(ignoreId));
    const owner = text(item.reservedBy);
    const ownerBooking = owner ? source.schedule.find((b) => b.id === owner) : null;
    const ownerClashes = owner ? (ownerBooking ? overlaps(ownerBooking, interval) : true) : false;
    const crewClashes = asIds(item.assignments).some((id) => {
      if (id === ignoreId) return false;
      const other = source.schedule.find((b) => b.id === id);
      return !other || overlaps(other, interval);
    });
    if (r.kind === 'crew' && item.availability && item.availability !== 'available' && !mine
      && (asIds(item.assignments).length === 0 || crewClashes)) {
      out.push({ kind: r.kind, resourceId: r.id, bookingId: '', reason: 'crew-unavailable' });
    } else if (r.kind !== 'crew' && (item.available === false || owner) && !mine && (owner ? ownerClashes : true)) {
      out.push({ kind: r.kind, resourceId: r.id, bookingId: owner, reason: 'asset-unavailable' });
    }
  }
  return out;
}

function applyResources(state, resources, bookingId, at) {
  let next = normalizeCompany(state);
  for (const assetId of asIds(resources?.assets)) {
    const asset = findAsset(next, assetId);
    if (asset && asset.reservedBy !== bookingId) {
      const changed = mapAsset(next, assetId, (a) => {
        a.available = false; a.reservedBy = bookingId;
        logAsset(a, companyT('step.accept'), bookingId, at);
        return a;
      });
      next = changed.state;
    }
  }
  const setCrew = (id) => ({
    ...next,
    crew: next.crew.map((c) => (c.id === id ? { ...c, availability: 'busy', assignments: [...asIds(c.assignments).filter((b) => b !== bookingId), bookingId] } : c)),
  });
  for (const crewId of asIds(resources?.crew)) next = setCrew(crewId);
  const setVehicle = (id) => ({
    ...next,
    vehicles: next.vehicles.map((v) => ((v.vehicleId === id || v.id === id)
      ? { ...v, available: false, reservedBy: bookingId, log: [...list(v.log), { at, action: companyT('step.accept') }] } : v)),
  });
  for (const vehicleId of asIds(resources?.vehicles)) next = setVehicle(vehicleId);
  return next;
}

function releaseResources(state, bookingId, at) {
  let next = normalizeCompany(state);
  for (const asset of next.assets) {
    if (asset.reservedBy === bookingId) {
      const changed = mapAsset(next, asset.assetId, (a) => {
        a.available = true; a.reservedBy = ''; logAsset(a, companyT('step.complete'), bookingId, at); return a;
      });
      next = changed.state;
    }
  }
  next = {
    ...next,
    crew: next.crew.map((c) => (asIds(c.assignments).includes(bookingId)
      ? { ...c, availability: 'available', assignments: asIds(c.assignments).filter((b) => b !== bookingId) } : c)),
    vehicles: next.vehicles.map((v) => (v.reservedBy === bookingId
      ? { ...v, available: true, reservedBy: '', loaded: [], log: [...list(v.log), { at, action: companyT('step.complete') }] } : v)),
  };
  return next;
}

export function acceptContract(state, contractId, options = {}) {
  const source = normalizeCompany(state);
  const contract = source.contracts.find((c) => c.id === contractId);
  if (!contract) return fail(source, 'unknown-contract');
  if (contract.status !== 'offered') return fail(source, 'wrong-status', { status: contract.status });
  const resources = {
    assets: asIds(options.resources?.assets ?? contract.resources?.assets),
    crew: asIds(options.resources?.crew ?? contract.resources?.crew),
    vehicles: asIds(options.resources?.vehicles ?? contract.resources?.vehicles),
  };
  const interval = { startsAt: text(options.startsAt, contract.startsAt), endsAt: text(options.endsAt, contract.endsAt) };
  if (!validInterval(interval.startsAt, interval.endsAt)) return fail(source, 'invalid-interval');
  const conflicts = resourceConflicts(source, resources, interval);
  if (conflicts.length) return fail(source, 'resource-conflict', { conflicts });
  const made = companyNextId(source, 'booking', 'EVT');
  const at = text(options.at);
  const booking = {
    id: made.id, contractId, title: text(options.title, contract.title),
    kind: 'live', startsAt: interval.startsAt, endsAt: interval.endsAt,
    location: text(options.location, contract.location), resources,
    status: 'planned', distanceKm: round2(num(options.distanceKm, contract.distanceKm)),
  };
  const withBooking = { ...made.state, schedule: [...made.state.schedule, booking] };
  const withResources = applyResources(withBooking, resources, booking.id, at);
  const next = {
    ...withResources,
    contracts: withResources.contracts.map((c) => (c.id === contractId ? { ...c, status: 'accepted', acceptedAt: at } : c)),
  };
  return { state: next, ok: true, booking, contract: next.contracts.find((c) => c.id === contractId) };
}

const mapBooking = (state, bookingId, change) => {
  const source = normalizeCompany(state);
  const found = source.schedule.find((b) => b.id === bookingId);
  if (!found) return fail(source, 'unknown-booking', { booking: null });
  const updated = change(clone(found));
  return {
    state: { ...source, schedule: source.schedule.map((b) => (b.id === bookingId ? updated : b)) },
    ok: true, booking: updated,
  };
};

export function prepareBooking(state, bookingId, options = {}) {
  const source = normalizeCompany(state);
  const booking = source.schedule.find((b) => b.id === bookingId);
  if (!booking) return fail(source, 'unknown-booking');
  if (booking.status !== 'planned') return fail(source, 'wrong-status', { status: booking.status });
  const conflicts = conflictsForBooking(source, bookingId);
  if (conflicts.length) return fail(source, 'resource-conflict', { conflicts });
  return mapBooking(source, bookingId, (b) => { b.status = 'prepared'; b.preparedAt = text(options.at); return b; });
}

export function executeBooking(state, bookingId, options = {}) {
  const source = normalizeCompany(state);
  const booking = source.schedule.find((b) => b.id === bookingId);
  if (!booking) return fail(source, 'unknown-booking');
  if (booking.status !== 'prepared') return fail(source, 'wrong-status', { status: booking.status });
  const hours = positive(options.hours, Math.round((Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / 3600000));
  let next = mapBooking(source, bookingId, (b) => { b.status = 'running'; b.startedAt = text(options.at); return b; });
  if (!next.ok) return next;
  for (const assetId of booking.resources.assets) {
    const used = useAsset(next.state, assetId, hours, { at: options.at, lang: options.lang });
    if (used.ok) next = { ...next, state: used.state };
  }
  return next;
}

// Fechamento: receita + aditivos; despesas de desgaste/equipe/transporte/extras
// são cobradas UMA vez. Locações já pagas entram como linha, sem nova cobrança.
export function completeBooking(state, bookingId, options = {}) {
  const source = normalizeCompany(state);
  const booking = source.schedule.find((b) => b.id === bookingId);
  if (!booking) return fail(source, 'unknown-booking');
  if (booking.status === 'done') return fail(source, 'duplicate-close', { applied: false });
  if (booking.status !== 'running') return fail(source, 'wrong-status', { status: booking.status });
  const contract = source.contracts.find((c) => c.id === booking.contractId) || {};
  const at = text(options.at);
  const owned = booking.resources.assets.map((id) => findAsset(source, id)).filter((a) => a && a.acquisition === 'own');
  const wear = round2(owned.reduce((sum, a) => sum + positive(a.dailyPrice) * OWN_WEAR_RATE, 0));
  const crewCost = round2(booking.resources.crew.reduce((sum, id) => sum + positive(source.crew.find((c) => c.id === id)?.dailyRate), 0));
  const vehicles = booking.resources.vehicles.map((id) => source.vehicles.find((v) => v.vehicleId === id || v.id === id)).filter(Boolean);
  const transport = round2(vehicles.reduce((sum, v) => sum + tripCost(v, booking.distanceKm || 0).total, 0));
  const extra = round2(positive(options.extraCosts));
  const addons = round2(positive(options.addons));
  const revenue = round2(positive(contract.fee) + addons);
  const paidRentals = round2(source.ledger
    .filter((e) => e.category === 'rental' && (e.bookingId === bookingId || e.contractId === booking.contractId))
    .reduce((sum, e) => sum + positive(e.amount), 0));

  let next = releaseResources(source, bookingId, at);
  next = mapBooking(next, bookingId, (b) => { b.status = 'done'; b.closedAt = at; return b; }).state;
  next = {
    ...next,
    contracts: next.contracts.map((c) => (c.id === booking.contractId ? { ...c, status: 'done', closedAt: at } : c)),
    balance: round2(next.balance + revenue - wear - crewCost - transport - extra),
  };
  const charges = [
    { kind: 'revenue', category: 'fee', amount: revenue, labelKey: 'kind.revenue' },
    ...(wear > 0 ? [{ kind: 'expense', category: 'wear', amount: wear, labelKey: 'kind.wear' }] : []),
    ...(crewCost > 0 ? [{ kind: 'expense', category: 'crew', amount: crewCost, labelKey: 'kind.crew' }] : []),
    ...(transport > 0 ? [{ kind: 'expense', category: 'transport', amount: transport, labelKey: 'kind.transport' }] : []),
    ...(extra > 0 ? [{ kind: 'expense', category: 'extra', amount: extra, labelKey: 'kind.extra' }] : []),
  ].filter((c) => c.amount > 0 || c.kind === 'revenue');
  for (const charge of charges) {
    next = companyLedger(next, { ...charge, bookingId, contractId: booking.contractId }, { at });
  }
  const expenses = round2(wear + crewCost + transport + extra + paidRentals);
  const close = {
    bookingId, contractId: booking.contractId, revenue, expenses,
    detail: { wear, crew: crewCost, transport, extra, paidRentals },
    result: round2(revenue - expenses),
    lines: [
      { id: 'revenue', kind: 'revenue', labelKey: 'kind.revenue', amount: revenue },
      { id: 'addons', kind: 'revenue', labelKey: 'kind.addons', amount: addons },
      ...(paidRentals > 0 ? [{ id: 'rental', kind: 'expense', labelKey: 'kind.rental', amount: paidRentals }] : []),
      { id: 'wear', kind: 'expense', labelKey: 'kind.wear', amount: wear },
      { id: 'crew', kind: 'expense', labelKey: 'kind.crew', amount: crewCost },
      { id: 'transport', kind: 'expense', labelKey: 'kind.transport', amount: transport },
      { id: 'extra', kind: 'expense', labelKey: 'kind.extra', amount: extra },
    ],
    applied: true,
  };
  return { state: next, ok: true, close, booking: next.schedule.find((b) => b.id === bookingId) };
}

export function bookingStatus(booking, now) {
  const start = Date.parse(booking?.startsAt), end = Date.parse(booking?.endsAt), at = Date.parse(now);
  if (![start, end].every(Number.isFinite)) return 'future';
  const current = Number.isFinite(at) ? at : Date.now();
  if (current >= end) return 'done';
  if (current >= start) return 'live';
  if (current >= start - PREP_LEAD_MIN * 60000) return 'prep';
  return 'future';
}

// ----------------------------------------------------------------------- equipe

export function hireCrew(state, candidate, options = {}) {
  const source = normalizeCompany(state);
  if (!isObj(candidate) || !text(candidate.name)) return fail(source, 'invalid-candidate');
  const made = companyNextId(source, 'crew', 'PRF');
  const role = ROLE_SKILLS[candidate.role] ? candidate.role : 'assistant';
  const professional = {
    id: made.id, name: text(candidate.name), role,
    skills: Object.fromEntries(SKILLS.map((s) => [s, Math.min(5, Math.max(0, Math.floor(num(candidate.skills?.[s]))))])),
    dailyRate: positive(candidate.dailyRate, 300),
    experience: positive(candidate.experience),
    reliability: Math.min(100, positive(candidate.reliability, 75)),
    availability: ['available', 'busy', 'training', 'off'].includes(candidate.availability) ? candidate.availability : 'available',
    level: ['junior', 'mid', 'senior', 'lead'].includes(candidate.level) ? candidate.level : 'junior',
    assignments: [],
  };
  const withCrew = { ...made.state, crew: [...made.state.crew, professional] };
  const next = options.hireCost === false ? withCrew
    : companyLedger(withCrew, { kind: 'expense', category: 'hire', amount: round2(positive(options.hireCost, professional.dailyRate)), ref: made.id, labelKey: 'kind.crew' }, { at: text(options.at) });
  return { state: next, ok: true, professional };
}

export const findCrew = (state, crewId) => normalizeCompany(state).crew.find((c) => c.id === crewId) || null;

export function assignResources(state, bookingId, resources, options = {}) {
  const source = normalizeCompany(state);
  const booking = source.schedule.find((b) => b.id === bookingId);
  if (!booking) return fail(source, 'unknown-booking');
  const known = {
    assets: asIds(resources?.assets).filter((id) => findAsset(source, id)),
    crew: asIds(resources?.crew).filter((id) => Boolean(findCrew(source, id))),
    vehicles: asIds(resources?.vehicles).filter((id) => Boolean(source.vehicles.find((v) => v.vehicleId === id || v.id === id))),
  };
  const conflicts = resourceConflicts(source, known, booking, bookingId);
  if (conflicts.length) return fail(source, conflicts.some((c) => c.reason === 'crew-unavailable') ? 'crew-unavailable' : 'resource-conflict', { conflicts });
  const merged = {
    assets: [...new Set([...booking.resources.assets, ...known.assets])],
    crew: [...new Set([...booking.resources.crew, ...known.crew])],
    vehicles: [...new Set([...booking.resources.vehicles, ...known.vehicles])],
  };
  const withBooking = { ...source, schedule: source.schedule.map((b) => (b.id === bookingId ? { ...b, resources: merged } : b)) };
  const next = applyResources(withBooking, known, bookingId, text(options.at));
  return { state: next, ok: true, booking: next.schedule.find((b) => b.id === bookingId), added: known };
}

export const assignCrew = (state, crewId, bookingId, options = {}) => assignResources(state, bookingId, { crew: [crewId] }, options);

export function releaseCrew(state, crewId, options = {}) {
  const source = normalizeCompany(state);
  if (!findCrew(source, crewId)) return fail(source, 'not-found');
  const next = {
    ...source,
    crew: source.crew.map((c) => (c.id === crewId ? { ...c, availability: 'available', assignments: [] } : c)),
  };
  for (const booking of next.schedule) {
    if (!asIds(booking.resources.crew).includes(crewId)) continue;
    next.schedule = next.schedule.map((b) => (b.id === booking.id
      ? { ...b, resources: { ...b.resources, crew: asIds(b.resources.crew).filter((id) => id !== crewId) } } : b));
  }
  void options;
  return { state: next, ok: true };
}

export function crewStats(state) {
  const crew = normalizeCompany(state).crew;
  return {
    total: crew.length,
    available: crew.filter((c) => c.availability === 'available').length,
    busy: crew.filter((c) => c.availability === 'busy').length,
    dailyCost: round2(crew.reduce((sum, c) => sum + positive(c.dailyRate), 0)),
  };
}

// ------------------------------------------------------------- logística/veículos

export const VEHICLE_TYPES = Object.freeze({
  carro: { label: { pt: 'Carro', en: 'Car', es: 'Coche' }, capacityKg: 350, volumeM3: 1.2, seats: 4, dailyCost: 80, consumption: 9 },
  utilitario: { label: { pt: 'Utilitário', en: 'Utility vehicle', es: 'Vehículo utilitario' }, capacityKg: 700, volumeM3: 2.8, seats: 5, dailyCost: 130, consumption: 12 },
  van: { label: { pt: 'Van', en: 'Van', es: 'Furgoneta' }, capacityKg: 1100, volumeM3: 6.5, seats: 9, dailyCost: 220, consumption: 15 },
  caminhao: { label: { pt: 'Caminhão', en: 'Truck', es: 'Camión' }, capacityKg: 4500, volumeM3: 22, seats: 3, dailyCost: 380, consumption: 24 },
});

export const DEFAULT_FUEL_PRICE = 5.5;

export function addVehicle(state, input = {}) {
  const source = normalizeCompany(state);
  const kind = VEHICLE_TYPES[input.kind] ? input.kind : 'van';
  const spec = VEHICLE_TYPES[kind];
  const made = companyNextId(source, 'vehicle', 'VEI');
  const vehicle = {
    vehicleId: made.id, kind, label: pickText(input.label, 'pt') || pickText(spec.label, 'pt'),
    capacityKg: positive(input.capacityKg, spec.capacityKg),
    volumeM3: positive(input.volumeM3, spec.volumeM3),
    seats: Math.max(1, Math.floor(num(input.seats, spec.seats))),
    dailyCost: positive(input.dailyCost, spec.dailyCost),
    consumption: positive(input.consumption, spec.consumption),
    mileageKm: positive(input.mileageKm), available: input.available !== false,
    location: text(input.location, 'garagem'), loaded: [], reservedBy: '', log: [],
  };
  return { state: { ...made.state, vehicles: [...made.state.vehicles, vehicle] }, ok: true, vehicle };
}

export const findVehicle = (state, vehicleId) => normalizeCompany(state).vehicles
  .find((v) => v.vehicleId === vehicleId || v.id === vehicleId) || null;

export function planLoad(state, input = {}) {
  const source = normalizeCompany(state);
  const assetIds = asIds(input.assetIds), crewIds = asIds(input.crewIds);
  const boxes = Math.max(0, Math.floor(num(input.boxes)));
  const issues = [];
  let weightKg = boxes * 12, volumeM3 = round2(boxes * 0.05);
  for (const id of new Set(assetIds)) {
    if (!findAsset(source, id)) issues.push(id);
    weightKg += assetWeight(CATALOG[findAsset(source, id)?.type] ? findAsset(source, id).type : id);
    volumeM3 += assetVolume(CATALOG[findAsset(source, id)?.type] ? findAsset(source, id).type : id);
  }
  for (const id of new Set(crewIds)) if (!findCrew(source, id)) issues.push(id);
  return {
    ok: issues.length === 0, issues,
    weightKg: round2(weightKg), volumeM3: round2(volumeM3), passengers: new Set(crewIds).size,
    assetIds: [...new Set(assetIds)], crewIds: [...new Set(crewIds)], boxes,
  };
}

export function chooseVehicle(state, need = {}) {
  const source = normalizeCompany(state);
  const weightKg = positive(need.weightKg), volumeM3 = positive(need.volumeM3);
  const seats = Math.max(1, Math.floor(num(need.seats, 1)));
  return source.vehicles
    .filter((v) => v.available !== false && !v.reservedBy && v.capacityKg >= weightKg && v.volumeM3 >= volumeM3 && v.seats >= seats)
    .sort((a, b) => a.capacityKg - b.capacityKg || a.volumeM3 - b.volumeM3)[0] || null;
}

export function tripCost(vehicle, distanceKm, fuelPrice = DEFAULT_FUEL_PRICE) {
  const km = positive(distanceKm);
  const daily = positive(vehicle?.dailyCost);
  const fuel = round2((positive(vehicle?.consumption) / 100) * km * positive(fuelPrice, DEFAULT_FUEL_PRICE));
  return { daily, fuel, total: round2(daily + fuel), km };
}

export function dispatchVehicle(state, bookingId, input = {}) {
  const source = normalizeCompany(state);
  const booking = source.schedule.find((b) => b.id === bookingId);
  if (!booking) return fail(source, 'unknown-booking');
  const plan = planLoad(source, input);
  if (!plan.ok) return fail(source, 'invalid-plan', { plan, issues: plan.issues });
  const vehicle = findVehicle(source, text(input.vehicleId));
  if (!vehicle) return fail(source, 'vehicle-not-found', { plan });
  if (vehicle.available === false || vehicle.reservedBy) return fail(source, 'vehicle-busy', { plan });
  if (vehicle.capacityKg < plan.weightKg || vehicle.volumeM3 < plan.volumeM3 || vehicle.seats < plan.passengers) {
    return fail(source, 'insufficient-vehicle', { plan, vehicle });
  }
  const conflicts = resourceConflicts(source, { assets: plan.assetIds, crew: plan.crewIds, vehicles: [vehicle.vehicleId] }, booking, bookingId);
  if (conflicts.length) return fail(source, 'resource-conflict', { plan, conflicts });
  const assigned = assignResources(source, bookingId, { assets: plan.assetIds, crew: plan.crewIds, vehicles: [vehicle.vehicleId] }, { at: text(input.at) });
  if (!assigned.ok) return assigned;
  const next = {
    ...assigned.state,
    schedule: assigned.state.schedule.map((b) => (b.id === bookingId ? { ...b, distanceKm: round2(num(input.distanceKm, b.distanceKm)), load: plan } : b)),
    vehicles: assigned.state.vehicles.map((v) => (v.vehicleId === vehicle.vehicleId
      ? { ...v, loaded: plan.assetIds, reservedBy: bookingId, available: false } : v)),
  };
  return { state: next, ok: true, plan, vehicle: findVehicle(next, vehicle.vehicleId), cost: tripCost(vehicle, input.distanceKm).total };
}

export function returnToStock(state, bookingId, options = {}) {
  const next = releaseResources(state, bookingId, text(options.at));
  return { state: next, ok: true };
}

// ------------------------------------------------------------------- manutenção

export function inspectAsset(state, assetId, options = {}) {
  const at = text(options.at);
  return mapAsset(state, assetId, (asset) => {
    const m = asset.maintenance;
    m.inspections = positive(m.inspections) + 1;
    m.lastServiceAt = at;
    m.nextServiceAt = text(options.nextServiceAt);
    m.log = [...list(m.log), { at, action: 'inspecao', condition: asset.condition, needsRepair: asset.condition < 60 || positive(m.failures) > 0 }].slice(-50);
    logAsset(asset, 'inspecao', '', at);
    return asset;
  });
}

export function scheduleService(state, assetId, options = {}) {
  const at = text(options.at);
  return mapAsset(state, assetId, (asset) => {
    asset.maintenance.nextServiceAt = text(options.when, asset.maintenance.nextServiceAt);
    asset.maintenance.log = [...list(asset.maintenance.log), { at, action: 'preventiva', when: asset.maintenance.nextServiceAt }].slice(-50);
    if (options.markUnavailable) { asset.available = false; asset.maintenanceReason = 'preventiva'; }
    logAsset(asset, 'preventiva', asset.maintenance.nextServiceAt, at);
    return asset;
  });
}

export function repairAsset(state, assetId, options = {}) {
  const source = normalizeCompany(state);
  const asset = findAsset(source, assetId);
  if (!asset) return fail(source, 'not-found');
  const reference = text(options.reference, `repair:${assetId}`);
  if (hasCharge(source, 'repair', reference)) return fail(source, 'duplicate-charge', { cost: 0 });
  const cost = round2(positive(options.cost, Math.max(50, positive(asset.dailyPrice) * 2)));
  if (source.balance < cost) return fail(source, 'insufficient-funds', { cost });
  const at = text(options.at);
  const changed = mapAsset(source, assetId, (next) => {
    next.condition = Math.max(num(next.condition), positive(options.condition, 95));
    next.available = true; next.reservedBy = ''; next.maintenanceReason = '';
    next.maintenance.repairs = positive(next.maintenance.repairs) + 1;
    next.maintenance.lastServiceAt = at;
    next.maintenance.log = [...list(next.maintenance.log), { at, action: 'reparo', cost }].slice(-50);
    logAsset(next, 'reparo', companyMoney(cost, options.lang), at);
    return next;
  });
  const next = companyLedger(changed.state, { kind: 'expense', category: 'repair', amount: cost, ref: reference, assetId, labelKey: 'kind.repair' }, { at });
  return { ...changed, state: next, cost };
}

export function failureProbability(asset) {
  const condition = Math.min(100, positive(asset?.condition, 100));
  const hours = positive(asset?.hours);
  return round2(Math.min(0.6, ((100 - condition) / 100) * 0.35 + (hours / 1000) * 0.05));
}

export function simulateFailure(state, assetId, options = {}) {
  const source = normalizeCompany(state);
  const asset = findAsset(source, assetId);
  if (!asset) return fail(source, 'not-found', { failed: false });
  const probability = failureProbability(asset);
  const roll = Math.min(1, Math.max(0, positive(typeof options.random === 'function' ? options.random() : Math.random())));
  const failed = roll < probability;
  if (!failed) return { state: source, ok: true, failed: false, probability, roll };
  const at = text(options.at);
  const changed = mapAsset(source, assetId, (next) => {
    next.available = false;
    next.condition = Math.max(0, num(next.condition) - 5);
    next.maintenance.failures = positive(next.maintenance.failures) + 1;
    next.maintenance.log = [...list(next.maintenance.log), { at, action: 'falha' }].slice(-50);
    logAsset(next, 'falha', '', at);
    return next;
  });
  return { ...changed, failed: true, probability, roll };
}

// -------------------------------------------------------------------- financeiro

export function financeSummary(state) {
  const source = normalizeCompany(state);
  const revenue = round2(source.ledger.filter((e) => e.kind === 'revenue').reduce((sum, e) => sum + positive(e.amount), 0));
  const expenses = round2(source.ledger.filter((e) => e.kind === 'expense').reduce((sum, e) => sum + positive(e.amount), 0));
  return {
    balance: round2(source.balance), revenue, expenses,
    result: round2(revenue - expenses),
    entries: source.ledger.length,
  };
}

export function financeReport(state, lang = 'pt') {
  const summary = financeSummary(state);
  const rows = [
    { labelKey: 'label.balance', amount: summary.balance },
    { labelKey: 'label.revenue', amount: summary.revenue },
    { labelKey: 'label.expense', amount: summary.expenses },
    { labelKey: 'label.result', amount: summary.result },
  ];
  return rows.map((row) => ({ ...row, label: companyT(row.labelKey, lang), value: companyMoney(row.amount, lang) }));
}
