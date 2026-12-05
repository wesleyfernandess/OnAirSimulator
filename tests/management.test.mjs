// Gestão da produtora (#P5): contratos, patrimônio, agenda, equipe, logística,
// manutenção e eventos simultâneos. Testes puros (node:test), sem DOM/storage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSET_BUY_MULTIPLIER, ASSET_MIN_BUY_PRICE, DEPRECIATION_RATE, MANAGEMENT_VERSION,
  RESOURCE_GROUPS, WEAR_PER_HOUR, acceptContract, addLedger, allocateSimultaneous,
  applyAllocation, assetBuyPrice, assetSummary, assetVolume, assetWeight, bookingFromContract,
  bookingStatus, buyAsset, completeContract, conflictsForBooking, createAsset, createBooking,
  createChallenge, declineContract, demandFromContract, depreciateAsset, detectConflicts,
  failureProbability, findAsset, generateContract, inspectAsset, newManagementState,
  nextId, normalizeManagementState, overlaps, overlapMinutes, randomFor, rentAsset,
  repairAsset, reserveAsset, schedulePreventive, seedFrom, simulateFailure, useAsset,
  validateContract,
} from '../src/data/contracts.js';
import {
  LEVELS, SKILLS, assignCrew, canPromote, crewFitness, crewStats, findCrew,
  findSubstitute, generateCrewPool, hireCrew, promoteCrew, releaseCrew,
  substituteCrew, trainCrew,
} from '../src/data/crew.js';
import {
  VEHICLE_TYPES, checkMaterials, chooseVehicle, createVehicle, findVehicle,
  loadPlan, loadVehicle, logisticsSummary, returnToStock, tripCost,
} from '../src/data/logistics.js';

const ISO = (day, hour = 10) => new Date(Date.UTC(2026, 0, day, hour)).toISOString();
const candidate = (overrides = {}) => ({
  name: 'Ana Teste', role: 'operator', specialty: 'corte ao vivo',
  skills: { camera: 3, audio: 2, switching: 3, graphics: 1, logistics: 2 },
  experience: 4, dailyRate: 400, reliability: 80, ...overrides,
});

test('gestão: estado inicial tem coleções vazias e versão atual', () => {
  const state = newManagementState(7);
  assert.equal(state.version, MANAGEMENT_VERSION);
  assert.equal(state.seed, seedFrom(7));
  for (const key of ['contracts', 'schedule', 'assets', 'crew', 'vehicles', 'ledger']) {
    assert.deepEqual(state[key], []);
  }
  assert.deepEqual(normalizeManagementState(state), state);
  assert.equal(normalizeManagementState(null).seed, seedFrom(1));
  assert.equal(nextId(state, 'asset', 'AST').id, 'AST-001');
  assert.equal(nextId(nextId(state, 'asset', 'AST').state, 'asset', 'AST').id, 'AST-002');
});

test('gestão: PRNG é reproduzível e sementes equivalentes', () => {
  assert.equal(seedFrom('onair'), seedFrom('onair'));
  assert.notEqual(seedFrom('onair'), seedFrom('onAir'));
  const a = randomFor(42), b = randomFor(42);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
  assert.equal(seedFrom(0), 1);
});

test('contrato: geração reproduzível para a mesma semente', () => {
  const a = generateContract(2026, 'f1-forum');
  const b = generateContract(2026, 'f1-forum');
  assert.deepEqual(a, b);
  assert.equal(a.phaseId, 'f1-forum');
  assert.equal(a.seed, seedFrom(2026));
  assert.notEqual(generateContract(2027, 'f1-forum').id, a.id);
});

test('contrato: campos obrigatórios e cliente/local fictícios', () => {
  const contract = generateContract(1234);
  for (const field of ['id', 'type', 'client', 'location', 'durationMin', 'budget', 'cameras', 'audio', 'gc', 'transmission', 'crew', 'distanceKm', 'restrictions', 'requirements']) {
    assert.ok(contract[field] !== undefined, `falta ${field}`);
  }
  assert.ok(contract.client.length > 3);
  assert.ok(contract.location.length > 3);
  assert.ok(contract.restrictions.length >= 1);
  assert.ok(Date.parse(contract.startsAt) < Date.parse(contract.endsAt));
  assert.ok(Date.parse(contract.prepAt) < Date.parse(contract.startsAt));
  assert.ok(contract.budget >= contract.referenceCost);
  assert.ok(contract.requirements.some((req) => req.check?.type === 'budget'));
});

test('contrato: toda semente gera contrato com solução viável no motor', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const contract = generateContract(seed);
    assert.equal(contract.viable, true, `semente ${seed} sem solução`);
    const validation = validateContract(contract);
    assert.equal(validation.ok, true, `${contract.id}: ${JSON.stringify(validation.failed)}`);
    assert.ok(validation.cost <= contract.budget);
    assert.ok(validation.solution.devices.length > 0);
  }
});

test('contrato: filtro por fase/chapter/nível e estágioulo de template', () => {
  assert.equal(generateContract(9, 'f2-podcast').phaseId, 'f2-podcast');
  assert.ok(generateContract(9, 1).phaseId);
  assert.ok(generateContract(9, { chapter: 'Esportes' }).phaseId);
  assert.ok(generateContract(9, 'fase-inexistente').viable);
});

test('contrato: solução inválida é recusada pela validação', () => {
  const contract = generateContract(5, 'f1-forum');
  const broken = { devices: [{ uid: 'x', type: 'pc', x: 0, y: 0 }], cables: [] };
  const result = validateContract(contract, broken);
  assert.equal(result.ok, false);
  assert.ok(result.failed.length > 0);
  assert.deepEqual(validateContract(null).failed, []);
});

test('contrato: aceitar, recusar e fechar com cachê no razão', () => {
  const contract = generateContract(77);
  let state = newManagementState();
  let accepted = acceptContract(state, contract);
  assert.equal(accepted.ok, true);
  state = accepted.state;
  assert.equal(acceptContract(state, contract).reason, 'duplicate');
  const closed = completeContract(state, contract.id);
  assert.equal(closed.ok, true);
  assert.equal(closed.state.contracts[0].status, 'done');
  assert.equal(closed.state.ledger.find((line) => line.kind === 'contract-fee').amount, contract.budget);
  const declined = declineContract(closed.state, contract.id);
  assert.equal(declined.ok, true);
  assert.equal(declined.state.contracts[0].status, 'declined');
  assert.equal(completeContract(state, 'inexistente').ok, false);
});

test('patrimônio: compra e locação criam unidades físicas distintas', () => {
  const base = newManagementState();
  const own = buyAsset(base, 'cam-fixa');
  const rented = rentAsset(own.state, 'cam-fixa', { days: 2 });
  assert.equal(ASSET_BUY_MULTIPLIER, 8);
  assert.equal(ASSET_MIN_BUY_PRICE, 100);
  assert.equal(assetBuyPrice(300), 2400);
  assert.equal(own.cost, 2400);
  assert.equal(own.asset.assetId, 'AST-001');
  assert.equal(own.asset.acquisition, 'own');
  assert.equal(own.asset.value, 2400);
  assert.equal(own.asset.condition, 100);
  assert.equal(own.asset.hours, 0);
  assert.equal(own.asset.location, 'estoque');
  assert.equal(own.asset.available, true);
  assert.equal(rented.asset.assetId, 'AST-002');
  assert.equal(rented.asset.acquisition, 'rent');
  assert.equal(rented.asset.value, 0);
  assert.equal(rented.cost, 600);
  assert.equal(rented.state.ledger.filter((line) => line.kind === 'rent').length, 1);
  assert.equal(assetSummary(rented.state).own, 1);
  assert.equal(assetSummary(rented.state).rent, 1);
  assert.equal(assetSummary(rented.state).value, 2400);
  assert.equal(base.assets.length, 0, 'estado original não pode mudar');
});

test('patrimônio: peso e volume derivam do catálogo, sem duplicar inventário', () => {
  assert.ok(assetWeight('cam-fixa') > 0);
  assert.ok(assetVolume('passa-cabo') > 0);
  assert.ok(assetWeight('cam-fixa') > assetWeight('pilhas'));
  const created = createAsset(newManagementState(), { type: 'switcher' });
  assert.ok(created.asset.assetId.startsWith('AST-'));
  assert.ok(Array.isArray(created.asset.log));
  assert.equal(createAsset(newManagementState(), { type: '' }).reason, 'missing-type');
});

test('patrimônio: uso desgasta, depreciação reduz valor e estado não é mutado', () => {
  const bought = buyAsset(newManagementState(), 'cam-fixa');
  const original = JSON.stringify(bought.state);
  const used = useAsset(bought.state, bought.asset.assetId, 8);
  const hoursUsed = number(used.asset.hours);
  assert.equal(hoursUsed, 8);
  assert.equal(used.asset.condition, 100 - 8 * WEAR_PER_HOUR);
  const aged = depreciateAsset(used.state, bought.asset.assetId, 10, DEPRECIATION_RATE);
  assert.ok(aged.asset.value < bought.asset.value);
  assert.ok(aged.asset.value > 0);
  assert.equal(JSON.stringify(bought.state), original);
});

function number(value) { return Number(value); }

test('manutenção: probabilidade documentada, falha determinística e reparo', () => {
  const created = createAsset(newManagementState(), { type: 'cam-fixa', condition: 20 });
  const asset = created.asset;
  assert.equal(failureProbability(asset), 0.28); // (100-20)/100 * 0,35
  assert.equal(failureProbability({ condition: 100, hours: 2000 }), 0.1); // teto por horas
  assert.equal(failureProbability({ condition: 0, hours: 100000 }), 0.6); // teto global
  const failed = simulateFailure(created.state, asset.assetId, { random: () => 0.1 });
  assert.equal(failed.failed, true);
  assert.equal(failed.asset.available, false);
  assert.equal(failed.asset.maintenance.failures, 1);
  assert.ok(failed.asset.condition < 20);
  const kept = simulateFailure(created.state, asset.assetId, { random: () => 0.9 });
  assert.equal(kept.failed, false);
  assert.equal(kept.state.assets[0].available, true);
  const repaired = repairAsset(failed.state, asset.assetId, { cost: 120 });
  assert.equal(repaired.asset.available, true);
  assert.ok(repaired.asset.condition >= 95);
  assert.equal(repaired.asset.maintenance.repairs, 1);
  assert.equal(repaired.state.ledger.find((line) => line.kind === 'repair').amount, 120);
});

test('manutenção: inspeção e preventiva registram histórico e indisponibilidade', () => {
  const created = createAsset(newManagementState(), { type: 'switcher', condition: 55 });
  const inspected = inspectAsset(created.state, created.asset.assetId, { at: ISO(2) });
  assert.ok(inspected.asset.maintenance.lastInspectionAt);
  assert.ok(inspected.asset.maintenance.log.some((entry) => entry.action === 'inspeção'));
  const preventive = schedulePreventive(inspected.state, created.asset.assetId, { at: ISO(2), when: ISO(5), markUnavailable: true });
  assert.equal(preventive.asset.available, false);
  assert.equal(preventive.asset.maintenance.nextInspectionAt, ISO(5));
  assert.ok(preventive.asset.maintenance.log.some((entry) => entry.action === 'preventiva agendada'));
  assert.equal(reserveAsset(preventive.state, 'AST-999', 'EVT-001').ok, false);
});

test('agenda: status derivado do horário e bookings a partir de contrato', () => {
  assert.equal(bookingStatus({ startsAt: ISO(5, 10), endsAt: ISO(5, 12) }, ISO(4, 10)), 'future');
  assert.equal(bookingStatus({ startsAt: ISO(5, 10), endsAt: ISO(5, 12) }, ISO(5, 9)), 'prep');
  assert.equal(bookingStatus({ startsAt: ISO(5, 10), endsAt: ISO(5, 12) }, ISO(5, 11)), 'live');
  assert.equal(bookingStatus({ startsAt: ISO(5, 10), endsAt: ISO(5, 12) }, ISO(5, 13)), 'done');
  const accepted = acceptContract(newManagementState(), generateContract(11));
  const made = bookingFromContract(accepted.state, accepted.contract.id);
  assert.equal(made.ok, true);
  assert.equal(made.booking.contractId, accepted.contract.id);
  assert.deepEqual(made.booking.resources.assets, []);
  assert.equal(bookingFromContract(accepted.state, 'inexistente').ok, false);
  assert.equal(createBooking(newManagementState(), { startsAt: ISO(5, 12), endsAt: ISO(5, 10) }).reason, 'invalid-interval');
});

test('agenda: conflito de recurso físico em simultâneo e ausência em intervalos distintos', () => {
  const asset = buyAsset(newManagementState(), 'cam-fixa');
  const first = createBooking(asset.state, { title: 'A', startsAt: ISO(6, 10), endsAt: ISO(6, 12), resources: { assets: [asset.asset.assetId] } });
  const second = createBooking(first.state, { title: 'B', startsAt: ISO(6, 11), endsAt: ISO(6, 13), resources: { assets: [asset.asset.assetId] } });
  const conflicts = detectConflicts(second.state);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].kind, 'assets');
  assert.equal(conflicts[0].overlapMin, 60);
  assert.equal(conflictsForBooking(second.state, first.booking.id).length, 1);
  assert.equal(overlaps(first.booking, second.booking), true);
  assert.equal(overlapMinutes(first.booking, second.booking), 60);
  const disjoint = createBooking(first.state, { title: 'C', startsAt: ISO(6, 13), endsAt: ISO(6, 14), resources: { assets: [asset.asset.assetId] } });
  assert.equal(detectConflicts(disjoint.state).length, 0);
  const broken = reserveAsset(disjoint.state, asset.asset.assetId, 'EVT-manutencao');
  const withBroken = createBooking(broken.state, { title: 'D', startsAt: ISO(7, 9), endsAt: ISO(7, 10), resources: { assets: [asset.asset.assetId] } });
  assert.ok(detectConflicts(withBroken.state).some((item) => item.reason === 'unavailable'));
});

test('eventos simultâneos: demanda vem dos requisitos do contrato', () => {
  const contract = generateContract(3, 'f1-forum');
  const need = demandFromContract(contract);
  assert.ok(need.cameras >= 3);
  assert.ok(need.cables >= 4);
  assert.ok(need.crew >= 1);
  assert.ok(need.vehicles === 1);
  assert.ok(Object.keys(RESOURCE_GROUPS).includes('switchers'));
});

test('eventos simultâneos: recusa sem locação extra e distribuição com locação extra', () => {
  let state = newManagementState(1);
  for (const type of ['cam-fixa', 'switcher', 'pc', 'mic-fio', 'passa-cabo', 'passa-cabo', 'passa-cabo', 'passa-cabo']) {
    state = buyAsset(state, type).state;
  }
  state = hireCrew(state, candidate()).state;
  state = createVehicle(state, { kind: 'van' }).state;
  const events = createChallenge(1).map((event) => ({ ...event, needs: { cameras: 1, switchers: 1, pcs: 1, audio: 1, gc: 0, cables: 2, crew: 1, vehicles: 1 } }));
  const denied = allocateSimultaneous(state, events);
  assert.equal(denied.ok, false);
  assert.equal(denied.declined.length, 1);
  assert.equal(denied.rentals.length, 0);
  const rented = allocateSimultaneous(state, events, { allowExtraRental: true });
  assert.equal(rented.ok, true);
  assert.equal(rented.allocations.length, 2);
  assert.ok(rented.rentals.length > 0);
  assert.ok(rented.totalCost > 0);
  const applied = applyAllocation(rented.state, rented, { events });
  assert.equal(applied.bookings.length, 2);
  assert.equal(applied.conflicts.length, 0);
  assert.notEqual(applied.bookings[0].resources.assets[0], applied.bookings[1].resources.assets[0]);
  assert.equal(state.schedule.length, 0, 'estado original não pode mudar');
});

test('equipe: pool fictício é reproduzível e contratação preserva campos', () => {
  assert.deepEqual(generateCrewPool(88, 4), generateCrewPool(88, 4));
  const pool = generateCrewPool(88, 4);
  assert.ok(pool.every((person) => SKILLS.every((skill) => person.skills[skill] >= 0 && person.skills[skill] <= 5)));
  const before = newManagementState();
  const hired = hireCrew(before, pool[0]);
  assert.equal(hired.ok, true);
  assert.equal(hired.professional.id, 'PRF-001');
  assert.equal(hired.professional.availability, 'available');
  assert.deepEqual(hired.professional.training, []);
  assert.equal(hired.cost, pool[0].dailyRate);
  assert.equal(before.crew.length, 0);
  assert.equal(hireCrew(before, {}).reason, 'invalid-candidate');
  assert.equal(crewStats(hired.state).total, 1);
});

test('equipe: treino aumenta competência, confiabilidade e histórico', () => {
  const hired = hireCrew(newManagementState(), candidate());
  const before = hired.professional;
  const trained = trainCrew(hired.state, before.id, 'camera', { intensive: true });
  assert.equal(trained.ok, true);
  assert.equal(trained.professional.skills.camera, 5); // 3 + 2
  assert.equal(trained.professional.reliability, before.reliability + 1);
  assert.equal(trained.professional.training.length, 1);
  assert.equal(trained.professional.history.at(-1).role, 'treino');
  assert.equal(before.skills.camera, 3, 'profissional original não pode mudar');
  assert.equal(trainCrew(hired.state, before.id, 'inexistente').reason, 'invalid-skill');
  assert.equal(trainCrew(hired.state, 'PRF-999', 'camera').reason, 'not-found');
});

test('equipe: promoção exige critérios e altera nível/diária', () => {
  const unqualified = hireCrew(newManagementState(), candidate({ experience: 1, skills: { camera: 1, audio: 1, switching: 1, graphics: 1, logistics: 1 } }));
  assert.equal(canPromote(unqualified.professional), false);
  assert.equal(promoteCrew(unqualified.state, unqualified.professional.id).reason, 'not-eligible');
  const hired = hireCrew(newManagementState(), candidate());
  assert.equal(canPromote(hired.professional), true);
  const promoted = promoteCrew(hired.state, hired.professional.id);
  assert.equal(promoted.ok, true);
  assert.equal(promoted.professional.level, LEVELS[LEVELS.indexOf('junior') + 1]);
  assert.equal(promoted.professional.dailyRate, 460);
  assert.equal(promoted.professional.reliability, 83);
  assert.ok(promoted.professional.history.some((entry) => entry.role === 'promoção'));
});

test('equipe: avaliação por função não se reduz a uma nota e substituição respeita fitness', () => {
  const state = hireCrew(newManagementState(), candidate({ name: 'Líder', skills: { camera: 4, audio: 2, switching: 4, graphics: 1, logistics: 2 }, reliability: 90 }));
  const junior = hireCrew(state.state, candidate({ name: 'Júnior', skills: { camera: 2, audio: 1, switching: 2, graphics: 0, logistics: 1 }, reliability: 70 }));
  const fitness = crewFitness(junior.professional, 'operator');
  assert.equal(typeof fitness.skill, 'number');
  assert.equal(fitness.experience, junior.professional.experience);
  assert.equal(fitness.reliability, 70);
  assert.ok(fitness.score > 0);
  const assigned = assignCrew(junior.state, junior.professional.id, 'EVT-001');
  assert.equal(assigned.ok, true);
  assert.equal(assigned.professional.availability, 'busy');
  const substitute = findSubstitute(assigned.state, junior.professional.id, 'operator');
  assert.equal(substitute?.name, 'Líder');
  const swapped = substituteCrew(assigned.state, 'EVT-001', junior.professional.id, substitute.id);
  assert.equal(swapped.ok, true);
  assert.equal(swapped.professional.availability, 'busy');
  assert.equal(findCrew(swapped.state, junior.professional.id).availability, 'available');
  const released = releaseCrew(swapped.state, substitute.id);
  assert.equal(released.professional.availability, 'available');
  assert.equal(assignCrew(junior.state, 'PRF-999', 'EVT-001').ok, false);
});

test('logística: catálogo de veículos, custo de viagem e escolha da menor opção', () => {
  assert.deepEqual(Object.keys(VEHICLE_TYPES), ['carro', 'utilitario', 'van', 'caminhao', 'unidade-movel']);
  assert.ok(VEHICLE_TYPES.caminhao.capacityKg > VEHICLE_TYPES.van.capacityKg);
  assert.ok(VEHICLE_TYPES['unidade-movel'].volumeM3 > VEHICLE_TYPES.utilitario.volumeM3);
  const cost = tripCost(VEHICLE_TYPES.van, 200);
  assert.equal(cost.daily, 220);
  assert.equal(cost.fuel, 165); // 15 L/100 km × 200 km × $ 5,50/L
  assert.equal(cost.total, 385);
  let state = newManagementState();
  state = createVehicle(state, { kind: 'carro' }).state;
  const van = createVehicle(state, { kind: 'van' });
  state = van.state;
  assert.equal(chooseVehicle(state, { weightKg: 500, volumeM3: 5, seats: 6 })?.vehicleId, van.vehicle.vehicleId);
  assert.equal(chooseVehicle(state, { weightKg: 99999, volumeM3: 99, seats: 1 }), null);
  assert.equal(logisticsSummary(state).vehicles, 2);
  assert.equal(findVehicle(state, 'inexistente'), null);
});

test('logística: carregamento respeita capacidade, confere materiais e retorna ao estoque', () => {
  const asset = buyAsset(newManagementState(), 'cam-fixa');
  const vehicle = createVehicle(asset.state, { kind: 'carro' });
  const tooMany = loadPlan(vehicle.state, { vehicleId: vehicle.vehicle.vehicleId, assetIds: [asset.asset.assetId], boxes: 200 });
  assert.equal(tooMany.ok, false);
  assert.ok(tooMany.issues.some((issue) => issue.includes('peso')));
  const loaded = loadVehicle(vehicle.state, vehicle.vehicle.vehicleId, { assetIds: [asset.asset.assetId], boxes: 2 });
  assert.equal(loaded.ok, true);
  assert.equal(loaded.plan.weightKg > 0, true);
  assert.equal(loaded.plan.passengers, 0);
  const inVehicle = findAsset(loaded.state, asset.asset.assetId);
  assert.equal(inVehicle.location, `veiculo:${vehicle.vehicle.vehicleId}`);
  assert.equal(inVehicle.available, false);
  assert.equal(findVehicle(loaded.state, vehicle.vehicle.vehicleId).available, false);
  const conference = checkMaterials(loaded.state, { vehicleId: vehicle.vehicle.vehicleId, expected: [asset.asset.assetId] });
  assert.equal(conference.ok, true);
  const missing = checkMaterials(loaded.state, { vehicleId: vehicle.vehicle.vehicleId, expected: ['AST-999'] });
  assert.deepEqual(missing.missing, ['AST-999']);
  assert.equal(missing.ok, false);
  const returned = returnToStock(loaded.state, vehicle.vehicle.vehicleId, { distanceKm: 40 });
  assert.equal(returned.ok, true);
  assert.deepEqual(returned.returned, [asset.asset.assetId]);
  assert.equal(findAsset(returned.state, asset.asset.assetId).location, 'estoque');
  assert.equal(findAsset(returned.state, asset.asset.assetId).available, true);
  assert.equal(findVehicle(returned.state, vehicle.vehicle.vehicleId).available, true);
  assert.equal(findVehicle(returned.state, vehicle.vehicle.vehicleId).mileageKm, 40);
  assert.ok(returned.state.ledger.some((line) => line.kind === 'trip'));
  assert.equal(loadVehicle(vehicle.state, 'inexistente').ok, false);
});

test('gestão: razão é limitado e operações não mutam entradas', () => {
  let state = newManagementState(1);
  for (let i = 0; i < 120; i += 1) state = addLedger(state, { kind: 'test', amount: 1 });
  assert.ok(state.ledger.length <= 100);
  const before = JSON.stringify(state);
  const bought = buyAsset(state, 'pc');
  assert.equal(JSON.stringify(state), before);
  assert.notEqual(JSON.stringify(bought.state), before);
});
