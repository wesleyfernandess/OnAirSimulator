// Testes da loja/inventário (#16): preço de compra, compra com e sem saldo,
// quantidade no inventário, valor total, persistência e contrato sem mutação.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAREER_KEY,
  INVENTORY_KEY,
  SHOP_BUY_MULTIPLIER,
  SHOP_MIN_BUY_PRICE,
  buy,
  buyPrice,
  formatMoney,
  inventoryItems,
  mountShop,
  readCareer,
  readInventory,
  saveShop,
  shopItems,
} from '../src/ui/shop.js';
import { inventoryValue } from '../src/data/finance.js';
import { CATALOG } from '../src/data/equipment.js';

const careerFixture = () => ({
  version: 2,
  xp: 3000,
  money: 5000,
  cards: 1,
  phases: { 'f1-forum': { bestStars: 3, bestProfit: 900, plays: 2 } },
  cut: { bestPct: 90, scored: 10 },
});

const emptyInventory = () => ({ version: 1, items: [] });

test('loja: preço de compra é 8× a diária com piso de $ 100', () => {
  assert.equal(SHOP_BUY_MULTIPLIER, 8);
  assert.equal(SHOP_MIN_BUY_PRICE, 100);
  assert.equal(buyPrice(10), 100);
  assert.equal(buyPrice(12.5), 100);
  assert.equal(buyPrice(15), 120);
  assert.equal(buyPrice(60), 480);
  assert.equal(buyPrice(300), 2400);
  assert.equal(buyPrice(700), 5600);
  assert.equal(buyPrice(0), 0);
  assert.equal(buyPrice(-50), 0);
  assert.equal(buyPrice(NaN), 0);
});

test('loja: catálogo comprável exclui equipe, itens fixos e preço zero', () => {
  const fixture = {
    a: { id: 'a', name: 'Item barato', price: 10, cat: 'Vídeo' },
    b: { id: 'b', name: 'Item caro', price: 300, cat: 'Vídeo' },
    pessoa: { id: 'pessoa', name: 'Operador', price: 600, icon: 'person' },
    fixo: { id: 'fixo', name: 'Tomada do local', price: 50, fixed: true },
    zero: { id: 'zero', name: 'Brinde', price: 0 },
  };
  const before = JSON.stringify(fixture);
  const items = shopItems(fixture);
  assert.deepEqual(items.map((item) => item.id), ['a', 'b']);
  assert.equal(items[0].buyPrice, 100);
  assert.equal(items[1].buyPrice, 2400);
  assert.equal(JSON.stringify(fixture), before, 'shopItems não pode mutar o catálogo');

  const real = shopItems(CATALOG);
  assert.ok(real.length > 50);
  assert.ok(real.every((item) => item.buyPrice >= 100));
  assert.ok(real.every((item) => item.id !== 'operador'));
  assert.ok(real.every((item) => item.id !== 'local-tomada'));
});

test('loja: compra com saldo reduz caixa, cria inventário e preserva a carreira', () => {
  const career = careerFixture();
  const inventory = emptyInventory();
  const careerBefore = JSON.stringify(career);
  const inventoryBefore = JSON.stringify(inventory);

  const result = buy(career, inventory, 'cam-fixa', 1);
  assert.equal(result.ok, true);
  assert.equal(result.reason, undefined);
  assert.equal(result.cost, 2400);
  assert.equal(result.career.money, 2600);
  assert.equal(result.career.xp, 3000);
  assert.deepEqual(result.career.phases, career.phases);
  assert.deepEqual(result.career.cut, career.cut);

  assert.equal(result.inventory.version, 1);
  const item = result.inventory.items.find((entry) => entry.id === 'cam-fixa');
  assert.ok(item);
  assert.equal(item.qty, 1);
  assert.equal(item.unitValue, 2400);
  assert.equal(inventoryValue(result.inventory), 2400);

  assert.equal(JSON.stringify(career), careerBefore, 'carreira original não pode mudar');
  assert.equal(JSON.stringify(inventory), inventoryBefore, 'inventário original não pode mudar');
});

test('loja: comprar duas unidades do mesmo item acumula quantidade e patrimônio', () => {
  const career = careerFixture();
  const first = buy(career, emptyInventory(), 'pilhas', 2);
  assert.equal(first.ok, true);
  assert.equal(first.cost, 200);
  assert.equal(first.career.money, 4800);
  assert.equal(first.inventory.items[0].qty, 2);
  assert.equal(first.inventory.items[0].unitValue, 100);
  assert.equal(inventoryValue(first.inventory), 200);

  const second = buy(first.career, first.inventory, 'pilhas', 1);
  assert.equal(second.ok, true);
  assert.equal(second.career.money, 4700);
  assert.equal(second.inventory.items[0].qty, 3);
  assert.equal(inventoryValue(second.inventory), 300);
  assert.equal(first.inventory.items[0].qty, 2, 'a compra anterior não pode ser mutada');
});

test('loja: sem saldo a compra falha e não altera caixa nem inventário', () => {
  const career = { ...careerFixture(), money: 100 };
  const inventory = emptyInventory();
  const careerBefore = JSON.stringify(career);
  const inventoryBefore = JSON.stringify(inventory);

  const result = buy(career, inventory, 'cam-fixa', 1);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'insufficient-funds');
  assert.equal(result.cost, 2400);
  assert.equal(result.missing, 2300);
  assert.equal(result.career, career, 'em falha deve devolver a própria carreira');
  assert.equal(result.inventory, inventory, 'em falha deve devolver o próprio inventário');
  assert.equal(JSON.stringify(career), careerBefore);
  assert.equal(JSON.stringify(inventory), inventoryBefore);
});

test('loja: item inexistente, quantidade inválida e quantidade zero não cobram', () => {
  const career = careerFixture();
  const inventory = emptyInventory();
  const missing = buy(career, inventory, 'nao-existe');
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'not-found');
  assert.equal(missing.career, career);

  const zero = buy(career, inventory, 'cam-fixa', 0);
  assert.equal(zero.ok, false);
  assert.equal(zero.reason, 'invalid-qty');
  assert.equal(career.money, 5000);

  const fractional = buy(career, inventory, 'cam-fixa', 0.5);
  assert.equal(fractional.ok, false);
  assert.equal(fractional.reason, 'invalid-qty');
});

test('loja: inventário aceita array, { items } e mapa, e inventoryItems normaliza', () => {
  assert.deepEqual(inventoryItems([{ id: 'a', qty: 1 }]), [{ id: 'a', qty: 1 }]);
  assert.deepEqual(inventoryItems({ version: 1, items: [{ id: 'a', qty: 2 }] }), [{ id: 'a', qty: 2 }]);
  const map = inventoryItems({ version: 1, a: { qty: 1, unitValue: 100 } });
  assert.deepEqual(map, [{ id: 'a', qty: 1, unitValue: 100 }]);
  assert.deepEqual(inventoryItems(null), []);
});

test('loja: saveShop grava os dois contratos sem mutar as entradas', () => {
  const store = new Map();
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, value),
  };
  const career = careerFixture();
  const inventory = { version: 1, items: [{ id: 'cam-fixa', name: 'Câmera', qty: 1, unitValue: 2400 }] };
  const careerBefore = JSON.stringify(career);
  const inventoryBefore = JSON.stringify(inventory);

  assert.equal(saveShop(storage, career, inventory), true);
  assert.ok(store.has(CAREER_KEY));
  assert.ok(store.has(INVENTORY_KEY));
  assert.deepEqual(readCareer(storage), career);
  assert.deepEqual(readInventory(storage), inventory);
  assert.equal(inventoryValue(readInventory(storage)), 2400);
  assert.equal(JSON.stringify(career), careerBefore);
  assert.equal(JSON.stringify(inventory), inventoryBefore);

  assert.equal(saveShop(null, career, inventory), false);
  assert.equal(formatMoney(4900), '$ 4.900');
  assert.equal(formatMoney(-250), '-$ 250');
});

test('loja: fallback sem DOM não lança e expõe os itens', () => {
  assert.doesNotThrow(() => {
    const shop = mountShop({ doc: null, win: null, storage: null });
    assert.ok(shop.items.length > 50);
    shop.open();
    shop.close();
    shop.destroy();
    assert.doesNotThrow(() => shop.destroy());
  });

  assert.doesNotThrow(() => {
    const shop = mountShop({ doc: {}, win: {}, storage: undefined });
    shop.destroy();
  });
});
