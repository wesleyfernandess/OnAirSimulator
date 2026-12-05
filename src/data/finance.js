// Fechamento financeiro (#16): receita, despesas, lucro, margem e patrimônio.
// Módulo puro: não lê localStorage, não usa DOM e não muta a carreira nem o inventário.
//
// Modelo do fechamento:
//  - `fee` é o cachê fechado do evento (receita).
//  - `addons` são aditivos contratuais (receita extra).
//  - equipamento próprio não paga locação: paga desgaste (`ownWear` = 10% da diária própria).
//  - equipamento locado paga a diária cheia (`rentedCost`).
//  - equipe, transporte, alimentação, internet e outros são despesas informadas.
//  - `extraCosts` cobre imprevistos do dia.
//
// `closeEvent` devolve sempre números finitos. Com receita zero, a margem é 0 (não Infinity/NaN).
// `applyCloseToCareer` é idempotente por `eventId`: repetir o mesmo fechamento não soma o lucro
// duas vezes e mantém um histórico curto em `career.financeHistory`.

export const FINANCE_VERSION = 1;

// Reserva de desgaste do equipamento próprio. Não é uma locação paga a terceiros:
// é o dinheiro que a produtora separa para manutenção e reposição.
export const OWN_WEAR_RATE = 0.1;

// Histórico suficiente para auditoria e tela de carreira, sem crescimento infinito no save.
export const FINANCE_HISTORY_LIMIT = 50;

// Margem com 4 casas evita ruído de ponto flutuante (0.30000000000000004).
const MARGIN_DECIMALS = 4;

const number = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const positive = (value) => Math.max(0, number(value));

const round = (value, decimals) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

const round2 = (value) => round(value, 2);
const round4 = (value) => round(value, MARGIN_DECIMALS);

function normalizeEventId(value) {
  if (typeof value === 'string' && value !== '') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return null;
}

// 10% da diária do equipamento próprio, arredondado a centavos.
export function ownWear(value) {
  return round2(positive(value) * OWN_WEAR_RATE);
}

// Equipamento locado custa a diária informada; valores inválidos viram 0.
export function rentedCost(value) {
  return positive(value);
}

export function createFinance(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  return {
    version: FINANCE_VERSION,
    eventId: normalizeEventId(source.eventId),
    fee: positive(source.fee),
    ownValue: positive(source.ownValue),
    rentedValue: positive(source.rentedValue),
    teamCost: positive(source.teamCost),
    transport: positive(source.transport),
    food: positive(source.food),
    internet: positive(source.internet),
    other: positive(source.other),
    // Derivados úteis para a prévia do orçamento antes do fechamento.
    ownWear: ownWear(source.ownValue),
    rentedCost: rentedCost(source.rentedValue),
  };
}

// Fecha o evento sem alterar o orçamento recebido.
export function closeEvent(finance, options = {}) {
  const f = createFinance(finance);
  const opts = options && typeof options === 'object' ? options : {};
  const addons = positive(opts.addons);
  const extraCosts = positive(opts.extraCosts);
  const eventId = normalizeEventId(opts.eventId) ?? f.eventId;

  const expenses = {
    ownWear: ownWear(f.ownValue),
    rented: rentedCost(f.rentedValue),
    team: f.teamCost,
    transport: f.transport,
    food: f.food,
    internet: f.internet,
    other: f.other,
    extra: extraCosts,
  };
  const totalExpenses = round2(Object.values(expenses).reduce((sum, value) => sum + value, 0));
  const revenue = round2(f.fee + addons);
  const profit = round2(revenue - totalExpenses);
  const margin = revenue > 0 ? round4(profit / revenue) : 0;

  // Linhas para a tela de resultado: receita positiva, despesa positiva, cada uma com seu tipo.
  const lines = [
    { id: 'fee', kind: 'revenue', label: 'Cachê do evento', amount: f.fee },
    { id: 'addons', kind: 'revenue', label: 'Aditivos contratuais', amount: addons },
    { id: 'ownWear', kind: 'expense', label: 'Desgaste do equipamento próprio', amount: expenses.ownWear },
    { id: 'rented', kind: 'expense', label: 'Equipamento locado', amount: expenses.rented },
    { id: 'team', kind: 'expense', label: 'Equipe', amount: expenses.team },
    { id: 'transport', kind: 'expense', label: 'Transporte', amount: expenses.transport },
    { id: 'food', kind: 'expense', label: 'Alimentação', amount: expenses.food },
    { id: 'internet', kind: 'expense', label: 'Internet', amount: expenses.internet },
    { id: 'other', kind: 'expense', label: 'Outros custos', amount: expenses.other },
    { id: 'extra', kind: 'expense', label: 'Custos extras', amount: expenses.extra },
  ];

  return {
    eventId,
    revenue,
    expenses,
    totalExpenses,
    profit,
    margin,
    addons,
    extraCosts,
    lines,
  };
}

// Aplica o lucro na carreira uma única vez por eventId.
// Devolve { career, applied, reason?, entry? }; em duplicata devolve a própria carreira recebida.
export function applyCloseToCareer(career, close) {
  const base = career && typeof career === 'object' ? career : {};
  const source = close && typeof close === 'object' ? close : {};
  const eventId = normalizeEventId(source.eventId);

  if (eventId === null) return { career: base, applied: false, reason: 'missing-event-id' };

  const history = Array.isArray(base.financeHistory) ? base.financeHistory : [];
  const duplicate = history.find((entry) => entry && String(entry.eventId) === String(eventId));
  if (duplicate) return { career: base, applied: false, reason: 'duplicate', entry: duplicate };

  const revenue = positive(source.revenue);
  const totalExpenses = positive(source.totalExpenses);
  const profit = Number.isFinite(Number(source.profit))
    ? number(source.profit)
    : round2(revenue - totalExpenses);
  const margin = revenue > 0 ? round4(profit / revenue) : 0;
  const entry = {
    eventId,
    revenue,
    totalExpenses,
    profit,
    margin,
    ...(source.at != null ? { at: source.at } : {}),
  };
  const money = round2(number(base.money) + profit);

  return {
    applied: true,
    entry,
    career: {
      ...base,
      money,
      financeHistory: [entry, ...history].slice(0, FINANCE_HISTORY_LIMIT),
    },
  };
}

function inventoryItems(inventory) {
  if (Array.isArray(inventory)) return inventory;
  if (Array.isArray(inventory?.items)) return inventory.items;
  if (inventory && typeof inventory === 'object') {
    return Object.entries(inventory)
      .filter(([key, value]) => key !== 'version' && value && typeof value === 'object' && !Array.isArray(value))
      .map(([id, value]) => ({ id, ...value }));
  }
  return [];
}

// Soma quantidade × valor unitário. Aceita array, { items: [] } ou mapa { id: { qty, unitValue } }.
export function inventoryValue(inventory) {
  return round2(inventoryItems(inventory).reduce((sum, item) => {
    const qty = positive(item?.qty);
    const unitValue = positive(item?.unitValue ?? item?.value ?? item?.price);
    return sum + qty * unitValue;
  }, 0));
}

function normalizeInventory(inventory) {
  const items = inventoryItems(inventory)
    .map((item) => {
      const id = item?.id;
      const qty = positive(item?.qty);
      const unitValue = positive(item?.unitValue ?? item?.value ?? item?.price);
      return id == null ? null : { ...item, id, qty, unitValue };
    })
    .filter((item) => item && item.qty > 0);

  return { version: FINANCE_VERSION, items };
}

// Compra com saldo suficiente. O valor de aquisição é `buyPrice` (ou `value`/`price` como fallback):
// o módulo não inventa multiplicador de compra, quem chama informa o valor real do item.
// Devolve { career, inventory, ok, cost?, reason?, missing? } sem mutar as entradas.
export function buyEquipment(career, inventory, item, qty = 1) {
  const base = career && typeof career === 'object' ? career : {};
  const quantity = Math.floor(Number(qty));
  const itemId = item?.id;

  if (!item || typeof item !== 'object' || itemId == null || itemId === '') {
    return { career: base, inventory, ok: false, reason: 'invalid-item' };
  }
  if (!Number.isFinite(quantity) || quantity < 1) {
    return { career: base, inventory, ok: false, reason: 'invalid-qty' };
  }

  const rawCost = item.buyPrice ?? item.value ?? item.price;
  if (!Number.isFinite(Number(rawCost))) {
    return { career: base, inventory, ok: false, reason: 'invalid-item' };
  }

  const unitCost = positive(rawCost);
  const cost = round2(unitCost * quantity);
  const balance = number(base.money);

  if (balance < cost) {
    return {
      career: base,
      inventory,
      ok: false,
      reason: 'insufficient-funds',
      cost,
      missing: round2(cost - balance),
    };
  }

  const current = normalizeInventory(inventory);
  const existing = current.items.find((entry) => String(entry.id) === String(itemId));
  let items;

  if (existing) {
    // Custo médio ponderado: comprar o mesmo item por preços diferentes não distorce o patrimônio.
    const nextQty = existing.qty + quantity;
    const nextUnitValue = round2(((existing.unitValue * existing.qty) + (unitCost * quantity)) / nextQty);
    items = current.items.map((entry) => (
      entry === existing
        ? { ...entry, name: item.name ?? entry.name, qty: nextQty, unitValue: nextUnitValue }
        : entry
    ));
  } else {
    items = [
      ...current.items,
      { id: itemId, name: item.name ?? String(itemId), qty: quantity, unitValue: unitCost },
    ];
  }

  return {
    ok: true,
    cost,
    career: { ...base, money: round2(balance - cost) },
    inventory: { ...current, items },
  };
}
