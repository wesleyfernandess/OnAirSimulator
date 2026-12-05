// Logística e veículos da produtora (#P5): carros, utilitários, vans, caminhões e
// unidade móvel com peso/volume/passageiros/custo/consumo/disponibilidade.
// Funções puras sobre o estado de src/data/contracts.js; sem DOM e sem carreira.
//
// CONTRATO DE CARREGAMENTO
//  - loadPlan confer e capacidade ANTES de mexer no estado:
//      peso  = soma de assetWeight por unidade física + 12 kg por caixa de cabo;
//      volume= soma de assetVolume por unidade + 0,05 m³ por caixa;
//      pessoas = quantidade de profissionais a bordo (motorista incluído).
//  - loadVehicle só carrega se tudo cabe; os assets mudam `location` para
//    `veiculo:<vehicleId>` e ficam indisponíveis; o veículo fica em trânsito.
//  - returnToStock devolve cada unidade ao estoque e libera o veículo.
//  - checkMaterials confronta manifesto esperado com o que está a bordo/no estoque,
//    apontando faltas, sobras e unidades com condição abaixo do limite.

import {
  assetVolume, assetWeight, findAsset, nextId, normalizeManagementState,
  addLedger, round2,
} from './contracts.js';

const number = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const positive = (value, fallback = 0) => Math.max(0, number(value, fallback));
const text = (value, fallback = '') => (typeof value === 'string' && value.trim() ? value.trim() : fallback);

export const VEHICLE_TYPES = {
  carro: { label: 'Carro', capacityKg: 350, volumeM3: 1.2, seats: 4, dailyCost: 80, consumption: 9 },
  utilitario: { label: 'Utilitário', capacityKg: 700, volumeM3: 2.8, seats: 5, dailyCost: 130, consumption: 12 },
  van: { label: 'Van', capacityKg: 1100, volumeM3: 6.5, seats: 9, dailyCost: 220, consumption: 15 },
  caminhao: { label: 'Caminhão', capacityKg: 4500, volumeM3: 22, seats: 3, dailyCost: 380, consumption: 24 },
  'unidade-movel': { label: 'Unidade móvel', capacityKg: 2500, volumeM3: 14, seats: 4, dailyCost: 520, consumption: 20 },
};

export const DEFAULT_FUEL_PRICE = 5.5;
export const DRIVER_WEIGHT_KG = 80;

export function createVehicle(state, input = {}) {
  const source = normalizeManagementState(state);
  const kind = VEHICLE_TYPES[input.kind] ? input.kind : 'van';
  const spec = VEHICLE_TYPES[kind];
  const made = nextId(source, 'vehicle', 'VEI');
  const vehicle = {
    vehicleId: made.id,
    kind,
    label: text(input.label, spec.label),
    capacityKg: positive(input.capacityKg, spec.capacityKg),
    volumeM3: positive(input.volumeM3, spec.volumeM3),
    seats: Math.max(1, Math.floor(number(input.seats, spec.seats))),
    dailyCost: positive(input.dailyCost, spec.dailyCost),
    consumption: positive(input.consumption, spec.consumption),
    mileageKm: positive(input.mileageKm),
    available: input.available !== false,
    location: text(input.location, 'garagem'),
    loaded: [],
    log: [{ at: new Date().toISOString(), action: 'veículo adicionado' }],
  };
  return { state: { ...made.state, vehicles: [...made.state.vehicles, vehicle] }, ok: true, vehicle };
}

export function findVehicle(state, vehicleId) {
  return (normalizeManagementState(state).vehicles || []).find((item) => item.vehicleId === vehicleId || item.id === vehicleId) || null;
}

function mapVehicle(state, vehicleId, change) {
  const source = normalizeManagementState(state);
  const found = source.vehicles.find((item) => item.vehicleId === vehicleId || item.id === vehicleId);
  if (!found) return { state: source, vehicle: null, ok: false, reason: 'not-found' };
  const updated = change({ ...found, log: [...(Array.isArray(found.log) ? found.log : [])] });
  return {
    state: { ...source, vehicles: source.vehicles.map((item) => (item === found ? updated : item)) },
    vehicle: updated,
    ok: true,
  };
}

export function tripCost(vehicle, distanceKm, fuelPrice = DEFAULT_FUEL_PRICE) {
  const km = positive(distanceKm);
  const daily = positive(vehicle?.dailyCost);
  const fuel = round2((positive(vehicle?.consumption) / 100) * km * positive(fuelPrice, DEFAULT_FUEL_PRICE));
  return { daily, fuel, total: round2(daily + fuel), km };
}

// Menor veículo que atende peso, volume e lugares; null se nenhum serve.
export function chooseVehicle(state, need = {}) {
  const source = normalizeManagementState(state);
  const weight = positive(need.weightKg);
  const volume = positive(need.volumeM3);
  const seats = Math.max(1, Math.floor(number(need.seats, 1)));
  return source.vehicles
    .filter((vehicle) => vehicle.available !== false
      && vehicle.capacityKg >= weight && vehicle.volumeM3 >= volume && vehicle.seats >= seats)
    .sort((a, b) => a.capacityKg - b.capacityKg || a.volumeM3 - b.volumeM3)[0] || null;
}

export function loadPlan(state, input = {}) {
  const source = normalizeManagementState(state);
  const vehicle = findVehicle(source, input.vehicleId);
  if (!vehicle) return { ok: false, reason: 'vehicle-not-found', weightKg: 0, volumeM3: 0, passengers: 0, issues: [] };
  const assetIds = (Array.isArray(input.assetIds) ? input.assetIds : []).map(String);
  const crewIds = (Array.isArray(input.crewIds) ? input.crewIds : []).map(String);
  const boxes = Math.max(0, Math.floor(number(input.boxes)));
  const items = [];
  const issues = [];
  const seen = new Set();
  let weightKg = 0, volumeM3 = 0;

  for (const assetId of assetIds) {
    if (seen.has(assetId)) { issues.push(`unidade duplicada: ${assetId}`); continue; }
    seen.add(assetId);
    const asset = findAsset(source, assetId);
    if (!asset) { issues.push(`unidade inexistente: ${assetId}`); continue; }
    if (asset.available === false) { issues.push(`indisponível: ${assetId}`); continue; }
    weightKg += assetWeight(asset.type);
    volumeM3 += assetVolume(asset.type);
    items.push({ id: assetId, kind: 'asset', name: asset.name || asset.type, weightKg: assetWeight(asset.type), volumeM3: assetVolume(asset.type) });
  }
  const crewById = new Map(source.crew.map((person) => [person.id || person.crewId, person]));
  let passengers = 0;
  for (const crewId of crewIds) {
    const person = crewById.get(crewId);
    if (!person) { issues.push(`profissional inexistente: ${crewId}`); continue; }
    passengers += 1;
    weightKg += DRIVER_WEIGHT_KG;
    items.push({ id: crewId, kind: 'crew', name: person.name || crewId, weightKg: DRIVER_WEIGHT_KG, volumeM3: 0.1 });
  }
  if (boxes > 0) {
    weightKg += round2(boxes * 12);
    volumeM3 += round2(boxes * 0.05);
    items.push({ id: 'boxes', kind: 'boxes', name: `${boxes} caixa(s) de cabos`, weightKg: boxes * 12, volumeM3: boxes * 0.05 });
  }
  weightKg = round2(weightKg);
  volumeM3 = round2(volumeM3);
  if (weightKg > vehicle.capacityKg) issues.push(`peso excede ${vehicle.capacityKg} kg`);
  if (volumeM3 > vehicle.volumeM3) issues.push(`volume excede ${vehicle.volumeM3} m³`);
  if (passengers > vehicle.seats) issues.push(`lugares excedem ${vehicle.seats}`);
  return {
    ok: issues.length === 0,
    vehicleId: vehicle.vehicleId,
    weightKg, volumeM3, passengers, boxes, items, issues,
    limits: { weightKg: vehicle.capacityKg, volumeM3: vehicle.volumeM3, seats: vehicle.seats },
    headroom: {
      weightKg: round2(vehicle.capacityKg - weightKg),
      volumeM3: round2(vehicle.volumeM3 - volumeM3),
      seats: vehicle.seats - passengers,
    },
  };
}

export function loadVehicle(state, vehicleId, input = {}) {
  const source = normalizeManagementState(state);
  const plan = loadPlan(source, { ...input, vehicleId });
  if (!plan.ok) return { state: source, ok: false, reason: plan.reason || 'over-capacity', plan };
  let next = source;
  const loadedIds = [];
  for (const item of plan.items.filter((entry) => entry.kind === 'asset')) {
    const changed = nextId(next, 'ledger', 'LAN');
    next = changed.state;
    next = {
      ...next,
      assets: next.assets.map((asset) => (asset.assetId === item.id
        ? { ...asset, location: `veiculo:${vehicleId}`, available: false,
            log: [...(Array.isArray(asset.log) ? asset.log : []), { at: new Date().toISOString(), action: 'carregado', detail: vehicleId }].slice(-50) }
        : asset)),
    };
    loadedIds.push(item.id);
  }
  const crewIds = (Array.isArray(input.crewIds) ? input.crewIds : []).map(String);
  next = {
    ...next,
    crew: next.crew.map((person) => (crewIds.includes(person.id || person.crewId)
      ? { ...person, availability: 'busy' } : person)),
  };
  next = addLedger(next, { kind: 'load', amount: 0, ref: vehicleId, detail: `${loadedIds.length} unidade(s), ${plan.passengers} pessoa(s)` });
  const changed = mapVehicle(next, vehicleId, (vehicle) => {
    vehicle.loaded = loadedIds;
    vehicle.crew = crewIds;
    vehicle.boxes = plan.boxes;
    vehicle.available = false;
    vehicle.log = [...vehicle.log, { at: new Date().toISOString(), action: 'carregado', weightKg: plan.weightKg, volumeM3: plan.volumeM3 }].slice(-50);
    return vehicle;
  });
  return { ...changed, plan, ok: true };
}

export function returnToStock(state, vehicleId, options = {}) {
  const source = normalizeManagementState(state);
  const vehicle = findVehicle(source, vehicleId);
  if (!vehicle) return { state: source, ok: false, reason: 'not-found' };
  const loaded = Array.isArray(vehicle.loaded) ? vehicle.loaded : [];
  let next = {
    ...source,
    assets: source.assets.map((asset) => (loaded.includes(asset.assetId)
      ? {
          ...asset,
          location: text(options.location, 'estoque'),
          available: asset.acquisition !== 'rent' || Date.parse(asset.rentedUntil || '') > Date.now(),
          log: [...(Array.isArray(asset.log) ? asset.log : []), { at: new Date().toISOString(), action: 'devolvido ao estoque', detail: vehicleId }].slice(-50),
        }
      : asset)),
    crew: source.crew.map((person) => (Array.isArray(vehicle.crew) && vehicle.crew.includes(person.id || person.crewId)
      ? { ...person, availability: 'available' } : person)),
  };
  const distance = positive(options.distanceKm);
  if (distance > 0) next = addLedger(next, { kind: 'trip', amount: tripCost(vehicle, distance, options.fuelPrice).total, ref: vehicleId, detail: `${distance} km` });
  const changed = mapVehicle(next, vehicleId, (item) => {
    item.mileageKm = round2(number(item.mileageKm) + distance);
    item.loaded = [];
    item.crew = [];
    item.boxes = 0;
    item.available = true;
    item.location = 'garagem';
    item.log = [...item.log, { at: new Date().toISOString(), action: 'retorno ao estoque', distanceKm: distance }].slice(-50);
    return item;
  });
  return { ...changed, returned: loaded, ok: true };
}

// Conferência de materiais: esperado × encontrado, com limites de condição.
export function checkMaterials(state, input = {}) {
  const source = normalizeManagementState(state);
  const expected = (Array.isArray(input.expected) ? input.expected : []).map(String);
  const vehicle = input.vehicleId ? findVehicle(source, input.vehicleId) : null;
  const loaded = Array.isArray(vehicle?.loaded) ? vehicle.loaded.map(String) : [];
  const scope = vehicle
    ? source.assets.filter((asset) => loaded.includes(asset.assetId))
    : source.assets.filter((asset) => !input.location || asset.location === input.location);
  const found = new Set(scope.map((asset) => asset.assetId));
  const missing = expected.filter((id) => !found.has(id));
  const unexpected = vehicle ? [...found].filter((id) => !expected.includes(id)) : [];
  const minCondition = positive(input.minCondition, 70);
  const damaged = scope.filter((asset) => number(asset.condition) < minCondition)
    .map((asset) => ({ assetId: asset.assetId, name: asset.name || asset.type, condition: number(asset.condition) }));
  return {
    ok: missing.length === 0 && unexpected.length === 0 && damaged.length === 0,
    expected: expected.length,
    present: scope.length,
    missing, unexpected, damaged,
    location: vehicle ? `veiculo:${vehicle.vehicleId}` : text(input.location, 'estoque'),
  };
}

export function logisticsSummary(state) {
  const source = normalizeManagementState(state);
  const vehicles = source.vehicles;
  return {
    vehicles: vehicles.length,
    available: vehicles.filter((vehicle) => vehicle.available !== false).length,
    loadedAssets: vehicles.reduce((sum, vehicle) => sum + (Array.isArray(vehicle.loaded) ? vehicle.loaded.length : 0), 0),
    capacityKg: round2(vehicles.reduce((sum, vehicle) => sum + positive(vehicle.capacityKg), 0)),
    mileageKm: round2(vehicles.reduce((sum, vehicle) => sum + positive(vehicle.mileageKm), 0)),
    byKind: Object.fromEntries(Object.keys(VEHICLE_TYPES).map((kind) => [kind, vehicles.filter((vehicle) => vehicle.kind === kind).length])),
  };
}
