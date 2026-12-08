// Contratos puros da produtora: compra, locação, reserva, conflito, frota,
// manutenção, financeiro e recuperação de save. Roda junto com `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSET_BUY_MULTIPLIER, ASSET_MIN_BUY_PRICE, COMPANY_KEY, COMPANY_TEXT, OWN_WEAR_RATE,
  acceptContract, addVehicle, assignCrew, assetSummary, buyAsset, chooseVehicle, companyAssetName,
  companyMoney, companyReason, companyT, completeBooking, createCompany, createContract,
  crewStats, detectConflicts, dispatchVehicle, executeBooking, financeSummary, findAsset,
  hireCrew, inspectAsset, normalizeCompany, planLoad, prepareBooking, releaseAsset,
  repairAsset, rentAsset, reserveAsset, restoreCompany, scheduleService, simulateFailure, useAsset,
} from '../src/data/production-company.js';
import { CATALOG } from '../src/data/equipment.js';

const AT = '2026-01-05T09:00:00.000Z';
const money = (n) => Number(n.toFixed(2));
const rich = () => createCompany({ seed: 7, balance: 20000 });

function contract(state, startsAt, endsAt, extra = {}) {
  return createContract(state, {
    client: 'Instituto Aurora', title: 'Evento de teste', fee: 2000,
    startsAt, endsAt, location: 'Auditório', at: AT, ...extra,
  });
}

function accepted(state, startsAt, endsAt, resources = {}, extra = {}) {
  const offered = contract(state, startsAt, endsAt, extra);
  assert.equal(offered.ok, true, offered.reason);
  const result = acceptContract(offered.state, offered.contract.id, { resources, at: AT });
  assert.equal(result.ok, true, result.reason);
  return result;
}

function running(state, startsAt, endsAt, resources = {}, extra = {}) {
  const acceptedResult = accepted(state, startsAt, endsAt, resources, extra);
  const prepared = prepareBooking(acceptedResult.state, acceptedResult.booking.id, { at: AT });
  assert.equal(prepared.ok, true, prepared.reason);
  const executing = executeBooking(prepared.state, prepared.booking.id, { at: AT, hours: 3 });
  assert.equal(executing.ok, true, executing.reason);
  return executing;
}

test('compra: preço vem de CATALOG, cria unidade física e debita uma vez', () => {
  const initial = rich();
  const bought = buyAsset(initial, 'cam-fixa', { reference: 'compra-cam-01', at: AT });
  assert.equal(bought.ok, true, bought.reason);
  assert.equal(bought.cost, CATALOG['cam-fixa'].price * ASSET_BUY_MULTIPLIER);
  assert.equal(bought.cost, 2400);
  assert.equal(bought.asset.type, 'cam-fixa');
  assert.match(bought.asset.assetId, /^AST-\d{3}$/);
  assert.equal(bought.asset.acquisition, 'own');
  assert.equal(bought.asset.condition, 100);
  assert.equal(bought.asset.available, true);
  assert.equal(bought.state.balance, 20000 - bought.cost);
  assert.equal(bought.state.ledger.filter((e) => e.category === 'purchase' && e.amount === bought.cost).length, 1);
  assert.equal(initial.balance, 20000, 'estado de entrada não pode mudar');
  assert.equal(initial.assets.length, 0);
  assert.equal(assetSummary(bought.state).own, 1);

  const cheap = buyAsset(initial, 'pilhas', { reference: 'compra-pilhas-01', at: AT });
  assert.equal(cheap.cost, ASSET_MIN_BUY_PRICE, 'piso de compra aplicado à diária baixa');
});

test('locação: cobra a diária do CATALOG por dia, sem virar patrimônio', () => {
  const initial = rich();
  const rented = rentAsset(initial, 'monitor', { reference: 'loca-mon-01', days: 2, at: AT });
  assert.equal(rented.ok, true, rented.reason);
  assert.equal(rented.cost, CATALOG['monitor'].price * 2);
  assert.equal(rented.days, 2);
  assert.equal(rented.asset.acquisition, 'rent');
  assert.equal(rented.asset.value, 0);
  assert.equal(rented.state.balance, 20000 - rented.cost);
  assert.equal(assetSummary(rented.state).rent, 1);
  assert.ok(rented.state.ledger.some((e) => e.category === 'rental' && e.amount === rented.cost));
});

test('reserva: bloqueia a unidade, é idempotente por evento e pode ser liberada', () => {
  const bought = buyAsset(rich(), 'cam-fixa', { reference: 'res-cam-01', at: AT });
  const id = bought.asset.assetId;
  const reserved = reserveAsset(bought.state, id, 'EVT-001', { at: AT });
  assert.equal(reserved.ok, true, reserved.reason);
  assert.equal(reserved.asset.available, false);
  assert.equal(reserved.asset.reservedBy, 'EVT-001');
  const again = reserveAsset(reserved.state, id, 'EVT-001', { at: AT });
  assert.equal(again.ok, true);
  assert.equal(again.already, true);
  assert.equal(again.state.ledger.length, reserved.state.ledger.length);
  const other = reserveAsset(reserved.state, id, 'EVT-002', { at: AT });
  assert.equal(other.ok, false);
  assert.equal(other.reason, 'asset-unavailable');
  const released = reserveAsset(reserved.state, id, '', { at: AT });
  assert.equal(released.ok, false, 'reserva não some sem liberação explícita');
  const freed = releaseAsset(reserved.state, id, { at: AT });
  assert.equal(freed.asset.available, true);
  assert.equal(freed.asset.reservedBy, '');
});

test('uso simultâneo indevido: a mesma unidade não entra em dois eventos sobrepostos', () => {
  const bought = buyAsset(rich(), 'cam-fixa', { reference: 'use-cam-01', at: AT });
  const id = bought.asset.assetId;
  const first = accepted(bought.state, '2026-03-01T10:00:00Z', '2026-03-01T12:00:00Z', { assets: [id] });
  assert.equal(findAsset(first.state, id).reservedBy, first.booking.id);
  const clash = contract(first.state, '2026-03-01T11:00:00Z', '2026-03-01T13:00:00Z');
  const rejected = acceptContract(clash.state, clash.contract.id, { resources: { assets: [id] }, at: AT });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.reason, 'resource-conflict');
  assert.equal(rejected.conflicts[0].resourceId, id);
  assert.equal(rejected.state.schedule.length, first.state.schedule.length, 'evento inválido não entra na agenda');

  // Um segundo turno, depois do primeiro, é permitido.
  const later = accepted(first.state, '2026-03-01T12:00:00Z', '2026-03-01T14:00:00Z', { assets: [id] });
  assert.equal(later.ok, true, later.reason);
  assert.equal(detectConflicts(later.state).length, 0, 'eventos encostados não conflitam');
});

test('pagamento duplicado: compra com a mesma referência e fechamento repetido não cobram duas vezes', () => {
  const initial = rich();
  const first = buyAsset(initial, 'pc', { reference: 'dup-pc-01', at: AT });
  const duplicate = buyAsset(first.state, 'pc', { reference: 'dup-pc-01', at: AT });
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.reason, 'duplicate-charge');
  assert.equal(duplicate.state.balance, first.state.balance);
  assert.equal(duplicate.state.ledger.length, first.state.ledger.length);

  const assetId = first.asset.assetId;
  const run = running(first.state, '2026-04-01T10:00:00Z', '2026-04-01T13:00:00Z', { assets: [assetId] });
  const closed = completeBooking(run.state, run.booking.id, { at: AT });
  assert.equal(closed.ok, true, closed.reason);
  assert.equal(closed.close.result, 2000 - CATALOG.pc.price * OWN_WEAR_RATE);
  const balanceAfter = closed.state.balance;
  const again = completeBooking(closed.state, run.booking.id, { at: AT });
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'duplicate-close');
  assert.equal(again.state.balance, balanceAfter);
  assert.equal(again.state.ledger.filter((e) => e.kind === 'revenue').length, 1);
});

test('conflito de agenda/equipe: profissional e evento sobreposto são recusados', () => {
  const state = rich();
  const a = hireCrew(state, { name: 'Ana Costa', role: 'operator', dailyRate: 300 }, { hireCost: false, at: AT });
  const b = hireCrew(a.state, { name: 'Bruno Lima', role: 'operator', dailyRate: 320 }, { hireCost: false, at: AT });
  const first = accepted(b.state, '2026-05-01T09:00:00Z', '2026-05-01T12:00:00Z', { crew: [a.professional.id] });
  const clash = contract(first.state, '2026-05-01T11:00:00Z', '2026-05-01T14:00:00Z');
  const rejected = acceptContract(clash.state, clash.contract.id, { resources: { crew: [a.professional.id] }, at: AT });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.reason, 'resource-conflict');
  assert.equal(rejected.conflicts[0].kind, 'crew');

  const secondOffered = contract(first.state, '2026-05-01T11:00:00Z', '2026-05-01T14:00:00Z');
  const second = acceptContract(secondOffered.state, secondOffered.contract.id, { at: AT });
  const badAssign = assignCrew(second.state, a.professional.id, second.booking.id, { at: AT });
  assert.equal(badAssign.ok, false);
  assert.ok(['resource-conflict', 'crew-unavailable'].includes(badAssign.reason));
  const goodAssign = assignCrew(second.state, b.professional.id, second.booking.id, { at: AT });
  assert.equal(goodAssign.ok, true, goodAssign.reason);
  assert.equal(detectConflicts(goodAssign.state).length, 0);
  assert.equal(crewStats(goodAssign.state).busy, 2);
});

test('veículo insuficiente: plano e despacho recusam carga maior que a frota', () => {
  const state = addVehicle(rich(), { kind: 'carro' }).state;
  const vehicle = state.vehicles[0];
  assert.equal(chooseVehicle(state, { weightKg: 500, volumeM3: 1, seats: 2 }), null);
  assert.ok(chooseVehicle(state, { weightKg: 300, volumeM3: 1, seats: 2 }));
  const plan = planLoad(state, { boxes: 50 });
  assert.equal(plan.ok, true);
  assert.ok(plan.weightKg > vehicle.capacityKg);
  const offered = contract(state, '2026-06-01T10:00:00Z', '2026-06-01T14:00:00Z');
  const acceptedResult = acceptContract(offered.state, offered.contract.id, { at: AT });
  const dispatched = dispatchVehicle(acceptedResult.state, acceptedResult.booking.id, {
    vehicleId: vehicle.vehicleId, boxes: 50, distanceKm: 40, at: AT,
  });
  assert.equal(dispatched.ok, false);
  assert.equal(dispatched.reason, 'insufficient-vehicle');
});

test('manutenção: desgaste, inspeção, falha determinística e reparo cobrado uma vez', () => {
  const bought = buyAsset(rich(), 'cam-fixa', { reference: 'mant-cam-01', at: AT });
  const id = bought.asset.assetId;
  const used = useAsset(bought.state, id, 40, { at: AT });
  assert.equal(used.asset.hours, 40);
  assert.equal(used.asset.condition, 90);
  const inspected = inspectAsset(used.state, id, { at: AT, nextServiceAt: '2026-02-01T00:00:00Z' });
  assert.equal(inspected.asset.maintenance.inspections, 1);
  assert.equal(inspected.asset.maintenance.nextServiceAt, '2026-02-01T00:00:00Z');
  const failed = simulateFailure(inspected.state, id, { random: () => 0, at: AT });
  assert.equal(failed.failed, true);
  assert.equal(failed.asset.available, false);
  const repaired = repairAsset(failed.state, id, { at: AT });
  assert.equal(repaired.ok, true, repaired.reason);
  assert.equal(repaired.asset.available, true);
  assert.ok(repaired.asset.condition >= 95);
  assert.equal(repaired.cost, Math.max(50, CATALOG['cam-fixa'].price * 2));
  const repeated = repairAsset(repaired.state, id, { at: AT });
  assert.equal(repeated.ok, false);
  assert.equal(repeated.reason, 'duplicate-charge');
  assert.equal(repeated.state.balance, repaired.state.balance);
});

test('recuperação de save: estadoparcial é normalizado sem perder unidades nem IDs', () => {
  const state = rich();
  const bought = buyAsset(state, 'cam-fixa', { reference: 'save-cam-01', at: AT });
  const withCrew = hireCrew(
    bought.state, { name: 'Carla Dias', role: 'video-tech' }, { hireCost: false, at: AT },
  ).state;
  const withVehicle = addVehicle(withCrew, { kind: 'van' }).state;
  const raw = JSON.parse(JSON.stringify(withVehicle));
  delete raw.assets[0].maintenance;
  delete raw.crew[0].assignments;
  delete raw.ledger[0].at;
  const snapshot = JSON.stringify(raw);
  const restored = restoreCompany({ [COMPANY_KEY]: raw, money: 999 });
  assert.equal(JSON.stringify(raw), snapshot, 'entrada não pode ser mutada');
  assert.equal(restored.assets.length, 1);
  assert.equal(restored.assets[0].assetId, bought.asset.assetId);
  assert.equal(restored.assets[0].maintenance.inspections, 0);
  assert.equal(restored.crew[0].id, withCrew.crew[0].id);
  assert.deepEqual(restored.crew[0].assignments, []);
  assert.equal(restored.vehicles[0].vehicleId, withVehicle.vehicles[0].vehicleId);
  assert.equal(restored.nextIds.asset, withVehicle.nextIds.asset);
  assert.equal(restored.balance, withVehicle.balance);
  assert.ok(Number.isFinite(financeSummary(restored).result));
  const nextBuy = buyAsset(restored, 'monitor', { reference: 'save-mon-02', at: AT });
  assert.equal(nextBuy.ok, true, nextBuy.reason);
  assert.notEqual(nextBuy.asset.assetId, bought.asset.assetId);
  assert.deepEqual(normalizeCompany(restored), restored, 'normalizar de novo é idempotente');
});

test('i18n: rótulos e avisos em pt/en/es, sem símbolo de moeda colado em número', () => {
  for (const [key, value] of Object.entries(COMPANY_TEXT)) {
    for (const lang of ['pt', 'en', 'es']) {
      assert.ok(typeof value[lang] === 'string' && value[lang].trim(), `${key}/${lang} sem texto`);
      assert.doesNotMatch(value[lang], /\$\s*\d/, `${key}/${lang} com moeda colada em dígito`);
    }
  }
  assert.match(companyT('label.balance', 'pt'), /Saldo/);
  assert.match(companyT('label.balance', 'en'), /Balance/);
  assert.match(companyT('label.balance', 'es'), /Saldo/);
  assert.notEqual(companyReason('insufficient-funds', 'pt'), companyReason('insufficient-funds', 'en'));
  assert.doesNotMatch(companyMoney(1234.5), /[$]/);
  assert.equal(companyAssetName('cam-fixa', 'pt'), CATALOG['cam-fixa'].name.pt);
  assert.equal(companyAssetName('cam-fixa', 'es'), CATALOG['cam-fixa'].name.es);
  const run = running(rich(), '2026-07-01T10:00:00Z', '2026-07-01T12:00:00Z');
  const closed = completeBooking(run.state, run.booking.id, { at: AT });
  for (const line of closed.close.lines) {
    assert.doesNotMatch(companyT(line.labelKey, 'pt'), /\$\s*\d/);
  }
});

test('manutenção: contrato não aceita unidade indisponível com reservedBy vazio', () => {
  const initial = rich();
  const bought = buyAsset(initial, 'cam-fixa', { reference: 'manut-01', at: AT });
  assert.equal(bought.ok, true, bought.reason);
  const id = bought.assetId || bought.asset?.id || 'AST-001';
  const serviced = scheduleService(bought.state, id, { at: AT, when: '2026-01-10T08:00:00Z', markUnavailable: true });
  assert.ok(findAsset(serviced.state, id), 'unidade não encontrada');
  const offered = contract(serviced.state, '2026-01-10T09:00:00Z', '2026-01-10T12:00:00Z');
  assert.equal(offered.ok, true, offered.reason);
  const result = acceptContract(serviced.state, offered.contract.id, { resources: { assets: [id] }, at: AT });
  assert.equal(result.ok, false, 'unidade em manutenção foi aceita');
  assert.equal(result.conflicts?.[0]?.reason, 'asset-unavailable');
});
