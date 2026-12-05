// Testes do fechamento financeiro (#16): receita, despesas, margem, prejuízo,
// idempotência da carreira, patrimônio e compra de equipamento.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createFinance,
  closeEvent,
  applyCloseToCareer,
  ownWear,
  rentedCost,
  inventoryValue,
  buyEquipment,
  FINANCE_HISTORY_LIMIT,
} from '../src/data/finance.js';

const baseFinance = () => createFinance({
  fee: 1000,
  ownValue: 500,
  rentedValue: 200,
  teamCost: 150,
  transport: 50,
  food: 30,
  internet: 20,
  other: 0,
});

test('finanças: createFinance normaliza valores e aceita eventId', () => {
  const finance = baseFinance();
  assert.deepEqual(finance, {
    version: 1,
    eventId: null,
    fee: 1000,
    ownValue: 500,
    rentedValue: 200,
    teamCost: 150,
    transport: 50,
    food: 30,
    internet: 20,
    other: 0,
    ownWear: 50,
    rentedCost: 200,
  });

  const empty = createFinance();
  assert.equal(empty.fee, 0);
  assert.equal(empty.ownValue, 0);
  assert.equal(empty.other, 0);
  assert.equal(empty.ownWear, 0);
  assert.equal(empty.rentedCost, 0);
  assert.equal(finance.ownWear, 50);
  assert.equal(finance.rentedCost, 200);

  const withId = createFinance({ fee: 100, eventId: 'f1-forum-01' });
  assert.equal(withId.eventId, 'f1-forum-01');
  assert.equal(createFinance({ fee: NaN, teamCost: 'x' }).fee, 0);
  assert.equal(closeEvent(createFinance({ fee: 100 }), { eventId: 'via-close' }).eventId, 'via-close');
});

test('finanças: próprio paga 10% de desgaste e locado paga a diária', () => {
  assert.equal(ownWear(500), 50);
  assert.equal(ownWear(333), 33.3);
  assert.equal(ownWear(0), 0);
  assert.equal(ownWear(-100), 0);
  assert.equal(ownWear(NaN), 0);
  assert.equal(rentedCost(200), 200);
  assert.equal(rentedCost(-50), 0);
  assert.equal(rentedCost('300'), 300);
});

test('finanças: fechamento calcula receita, despesas, lucro e margem', () => {
  const finance = baseFinance();
  const snapshot = JSON.stringify(finance);
  const close = closeEvent(finance);

  assert.equal(close.revenue, 1000);
  assert.equal(close.expenses.ownWear, 50);
  assert.equal(close.expenses.rented, 200);
  assert.equal(close.totalExpenses, 500);
  assert.equal(close.profit, 500);
  assert.equal(close.margin, 0.5);
  assert.equal(JSON.stringify(finance), snapshot, 'fechar não altera o orçamento');

  const revenueLines = close.lines.filter((line) => line.kind === 'revenue');
  const expenseLines = close.lines.filter((line) => line.kind === 'expense');
  assert.equal(revenueLines.reduce((sum, line) => sum + line.amount, 0), close.revenue);
  assert.equal(expenseLines.reduce((sum, line) => sum + line.amount, 0), close.totalExpenses);
  assert.ok(close.lines.every((line) => Number.isFinite(line.amount) && line.amount >= 0));
});

test('finanças: aditivos e custos extras entram no fechamento', () => {
  const close = closeEvent(baseFinance(), { addons: 200, extraCosts: 100 });
  assert.equal(close.revenue, 1200);
  assert.equal(close.addons, 200);
  assert.equal(close.expenses.extra, 100);
  assert.equal(close.totalExpenses, 600);
  assert.equal(close.profit, 600);
  assert.equal(close.margin, 0.5);
});

test('finanças: prejuízo tem margem negativa e receita zero tem margem zero', () => {
  const loss = closeEvent(createFinance({ fee: 100, teamCost: 500 }));
  assert.equal(loss.revenue, 100);
  assert.equal(loss.totalExpenses, 500);
  assert.equal(loss.profit, -400);
  assert.equal(loss.margin, -4);

  const zero = closeEvent(createFinance({ fee: 0, teamCost: 80 }));
  assert.equal(zero.revenue, 0);
  assert.equal(zero.profit, -80);
  assert.equal(zero.margin, 0, 'sem receita a margem é 0, nunca Infinity/NaN');
  assert.ok(Number.isFinite(zero.margin));
});

test('finanças: valores inválidos nunca produzem NaN', () => {
  const close = closeEvent({ fee: NaN, ownValue: undefined, rentedValue: 'x', teamCost: -50, other: Infinity });
  for (const value of [close.revenue, close.totalExpenses, close.profit, close.margin]) {
    assert.ok(Number.isFinite(value), `valor não finito: ${value}`);
  }
  assert.equal(close.margin, 0);
});

test('finanças: applyCloseToCareer soma o lucro uma vez por eventId', () => {
  const career = { version: 2, money: 1000, cards: 1, phases: { 'f1-forum': { bestStars: 3 } } };
  const close = closeEvent(createFinance({ fee: 1000, eventId: 'ev-1', teamCost: 200 }));
  assert.equal(close.eventId, 'ev-1');

  const first = applyCloseToCareer(career, close);
  assert.equal(first.applied, true);
  assert.equal(first.career.money, 1800);
  assert.equal(first.career.financeHistory.length, 1);
  assert.equal(first.career.financeHistory[0].eventId, 'ev-1');
  assert.equal(first.career.financeHistory[0].profit, 800);
  assert.deepEqual(first.career.phases, career.phases);
  assert.equal(career.money, 1000, 'carreira original não pode mudar');

  const second = applyCloseToCareer(first.career, close);
  assert.equal(second.applied, false);
  assert.equal(second.reason, 'duplicate');
  assert.equal(second.career.money, 1800);
  assert.equal(second.career.financeHistory.length, 1);
  assert.equal(second.career, first.career, 'duplicata devolve a mesma carreira');

  const third = applyCloseToCareer(first.career, { ...close, eventId: 'ev-2' });
  assert.equal(third.applied, true);
  assert.equal(third.career.money, 2600);
  assert.equal(third.career.financeHistory.length, 2);
  assert.equal(third.career.financeHistory[0].eventId, 'ev-2');
});

test('finanças: fechamento sem eventId não altera a carreira', () => {
  const career = { version: 2, money: 500, financeHistory: [] };
  const result = applyCloseToCareer(career, { revenue: 1000, totalExpenses: 200, profit: 800 });
  assert.equal(result.applied, false);
  assert.equal(result.reason, 'missing-event-id');
  assert.equal(result.career, career);
  assert.equal(result.career.money, 500);
});

test('finanças: prejuízo reduz o caixa e fica registrado no histórico', () => {
  const career = { version: 2, money: 1000, financeHistory: [] };
  const close = closeEvent(createFinance({ fee: 100, eventId: 'loss-1', teamCost: 500 }));
  const result = applyCloseToCareer(career, close);

  assert.equal(result.applied, true);
  assert.equal(result.career.money, 600);
  assert.equal(result.career.financeHistory[0].profit, -400);
  assert.equal(result.career.financeHistory[0].margin, -4);
});

test('finanças: histórico de fechamentos é limitado e o mais novo vem primeiro', () => {
  let career = { version: 2, money: 0, financeHistory: [] };
  const total = FINANCE_HISTORY_LIMIT + 3;
  for (let i = 0; i < total; i++) {
    const close = closeEvent(createFinance({ fee: 100, eventId: `ev-${i}`, teamCost: 0 }));
    const result = applyCloseToCareer(career, close);
    assert.equal(result.applied, true);
    career = result.career;
  }

  assert.equal(career.financeHistory.length, FINANCE_HISTORY_LIMIT);
  assert.equal(career.financeHistory[0].eventId, `ev-${total - 1}`);
  assert.equal(career.financeHistory.at(-1).eventId, `ev-${total - FINANCE_HISTORY_LIMIT}`);
  assert.equal(career.money, total * 100);
});

test('finanças: inventário soma quantidade × valor unitário em formatos usuais', () => {
  const items = [
    { id: 'cam', qty: 2, unitValue: 300 },
    { id: 'mic', qty: 1, unitValue: 50 },
  ];
  assert.equal(inventoryValue({ version: 1, items }), 650);
  assert.equal(inventoryValue(items), 650);
  assert.equal(inventoryValue({ cam: { qty: 2, unitValue: 300 }, mic: { qty: 1, unitValue: 50 } }), 650);
  assert.equal(inventoryValue(null), 0);
  assert.equal(inventoryValue([{ id: 'x', qty: 2 }, { id: 'y', qty: 3, unitValue: 'x' }]), 0);
});

test('finanças: compra debita o caixa e adiciona o item ao inventário', () => {
  const career = { version: 2, money: 2000, phases: { 'f1-forum': { bestStars: 2 } } };
  const inventory = { version: 1, items: [] };
  const item = { id: 'cam-fixa', name: 'Câmera de lente fixa', price: 300, buyPrice: 900 };

  const result = buyEquipment(career, inventory, item, 2);
  assert.equal(result.ok, true);
  assert.equal(result.cost, 1800);
  assert.equal(result.career.money, 200);
  assert.deepEqual(result.inventory.items, [
    { id: 'cam-fixa', name: 'Câmera de lente fixa', qty: 2, unitValue: 900 },
  ]);
  assert.equal(inventoryValue(result.inventory), 1800);
  assert.equal(career.money, 2000, 'carreira original não pode mudar');
  assert.deepEqual(inventory.items, [], 'inventário original não pode mudar');
});

test('finanças: compra sem saldo não altera carreira nem inventário', () => {
  const career = { version: 2, money: 200 };
  const inventory = { version: 1, items: [] };
  const item = { id: 'mic-fio', name: 'Microfone com fio', price: 500 };

  const result = buyEquipment(career, inventory, item, 1);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient-funds');
  assert.equal(result.cost, 500);
  assert.equal(result.missing, 300);
  assert.equal(result.career, career);
  assert.equal(result.inventory, inventory);
});

test('finanças: comprar item repetido usa custo médio ponderado', () => {
  const career = { version: 2, money: 1000 };
  const inventory = { version: 1, items: [{ id: 'cam', name: 'Câmera', qty: 1, unitValue: 600 }] };
  const result = buyEquipment(career, inventory, { id: 'cam', name: 'Câmera', price: 900 }, 1);

  assert.equal(result.ok, true);
  assert.equal(result.career.money, 100);
  assert.equal(result.inventory.items[0].qty, 2);
  assert.equal(result.inventory.items[0].unitValue, 750);
  assert.equal(inventoryValue(result.inventory), 1500);
});

test('finanças: compra valida quantidade, item e valor de aquisição', () => {
  const career = { version: 2, money: 500 };
  const inventory = { version: 1, items: [] };

  assert.equal(buyEquipment(career, inventory, { id: 'x', price: 100 }, 0).reason, 'invalid-qty');
  assert.equal(buyEquipment(career, inventory, null, 1).reason, 'invalid-item');
  assert.equal(buyEquipment(career, inventory, { id: 'x' }, 1).reason, 'invalid-item');
  assert.equal(buyEquipment(career, inventory, { id: 'x', price: 100 }, 'x').reason, 'invalid-qty');
});
