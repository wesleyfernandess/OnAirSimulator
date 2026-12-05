// Loja e inventário (#16): compra de equipamento com caixa da carreira.
//
// REGRA DE PREÇO (documentada também na UI): o preço de compra é 8× a diária do catálogo,
// com mínimo de $ 100. Ex.: diária $ 300 -> compra $ 2.400; diária $ 10 -> compra $ 100.
// O inventário é separado da bancada e das fases: comprar NÃO altera equipamentos,
// requisitos, soluções nem o andamento da carreira. Só move caixa -> patrimônio.
//
// Integração:
//   import { mountShop } from './ui/shop.js';
//   mountShop(); // observa #career.show e injeta o botão "Loja"
//
// O módulo não edita app.js/index.html. A persistência usa os contratos existentes:
//   onair-carreira-v1   (carreira; preserva xp, phases, cards, cut etc.)
//   onair-inventario-v1 (inventário novo e opcional: { version, items: [...] })
// Depois de uma compra, dispara `onair:shop-purchase` com { career, inventory, item, cost }
// para quem quiser sincronizar o estado em memória do jogo (o app.js não escuta sozinho).

import { CATALOG } from '../data/equipment.js';
import { buyEquipment, inventoryValue } from '../data/finance.js';

export const CAREER_KEY = 'onair-carreira-v1';
export const INVENTORY_KEY = 'onair-inventario-v1';
export const SHOP_BUY_MULTIPLIER = 8;
export const SHOP_MIN_BUY_PRICE = 100;

const number = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const normalizeText = (value) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

export function buyPrice(price) {
  const daily = Math.max(0, number(price));
  if (daily <= 0) return 0;
  return Math.max(SHOP_MIN_BUY_PRICE, Math.round(daily * SHOP_BUY_MULTIPLIER));
}

export function formatMoney(value) {
  const n = Math.round(number(value));
  return `${n < 0 ? '-$' : '$'} ${Math.abs(n).toLocaleString('pt-BR')}`;
}

export function newCareer() {
  return { version: 2, xp: 0, money: 0, cards: 1, phases: {} };
}

export function newInventory() {
  return { version: 1, items: [] };
}

// Aceita CATALOG (mapa id -> item) ou EQUIPMENT (array). Pessoas (ícone 'person') e
// itens fixos do local não entram na loja: são equipe/estrutura, não patrimônio.
export function shopItems(catalog = CATALOG) {
  const source = Array.isArray(catalog)
    ? catalog
    : Object.values(catalog && typeof catalog === 'object' ? catalog : {});
  return source
    .filter((item) => item && typeof item === 'object')
    .filter((item) => item.id != null && item.id !== '')
    .filter((item) => !item.fixed)
    .filter((item) => item.icon !== 'person')
    .filter((item) => Number.isFinite(Number(item.price)) && Number(item.price) > 0)
    .map((item) => ({
      id: item.id,
      name: item.name ?? String(item.id),
      cat: item.cat ?? '',
      icon: item.icon ?? '',
      desc: item.desc ?? '',
      dailyPrice: Math.round(number(item.price)),
      buyPrice: buyPrice(item.price),
    }))
    .sort((a, b) => a.buyPrice - b.buyPrice || a.name.localeCompare(b.name, 'pt-BR'));
}

export function inventoryItems(inventory) {
  if (Array.isArray(inventory)) return inventory;
  if (Array.isArray(inventory?.items)) return inventory.items;
  if (inventory && typeof inventory === 'object') {
    return Object.entries(inventory)
      .filter(([key, value]) => key !== 'version' && value && typeof value === 'object' && !Array.isArray(value))
      .map(([id, value]) => ({ id, ...value }));
  }
  return [];
}

function inventoryMap(inventory) {
  const map = new Map();
  for (const item of inventoryItems(inventory)) {
    if (!item || item.id == null) continue;
    const qty = Math.max(0, number(item.qty));
    if (qty <= 0) continue;
    map.set(String(item.id), {
      ...item,
      qty,
      unitValue: Math.max(0, number(item.unitValue ?? item.value ?? item.price)),
    });
  }
  return map;
}

// Compra uma unidade (ou qty) usando buyEquipment. Retorna também o item da loja para a UI.
// As entradas nunca são mutadas; em falha, a carreira e o inventário recebidos voltam como vieram.
export function buy(career, inventory, id, qty = 1, catalog = CATALOG) {
  const baseCareer = career && typeof career === 'object' ? career : {};
  const item = shopItems(catalog).find((entry) => String(entry.id) === String(id));
  if (!item) {
    return { career: baseCareer, inventory, ok: false, reason: 'not-found' };
  }
  const result = buyEquipment(baseCareer, inventory, {
    id: item.id,
    name: item.name,
    buyPrice: item.buyPrice,
  }, qty);
  return { ...result, item };
}

export function readCareer(storage, fallback = null) {
  try {
    const parsed = JSON.parse(storage?.getItem(CAREER_KEY) || 'null');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {}
  return fallback;
}

export function readInventory(storage, fallback = null) {
  try {
    const parsed = JSON.parse(storage?.getItem(INVENTORY_KEY) || 'null');
    if (parsed && typeof parsed === 'object') return parsed;
  } catch {}
  return fallback;
}

// Grava os dois contratos. Não altera os objetos recebidos.
export function saveShop(storage, career, inventory) {
  if (!storage) return false;
  try {
    storage.setItem(CAREER_KEY, JSON.stringify(career));
    storage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
    return true;
  } catch {
    return false;
  }
}

const safeStorage = (win) => {
  try { return win?.localStorage || null; } catch { return null; }
};

const CSS = `
#shopModal{position:fixed;inset:0;z-index:90;display:none;place-items:center;padding:12px;background:#000b;overflow:auto;font-family:Barlow,"Segoe UI",sans-serif;box-sizing:border-box}
#shopModal.show{display:grid}
#shopModal *{box-sizing:border-box}
#shopModal .shop-sheet{width:min(660px,100%);max-height:calc(100vh - 24px);max-height:calc(100svh - 24px);display:flex;flex-direction:column;background:#101318;border:1px solid #3a4452;border-radius:14px;box-shadow:0 24px 70px #000c;color:#f2f4f8;overflow:hidden}
#shopModal .shop-head{display:flex;align-items:flex-start;gap:10px;padding:14px 16px 10px;border-bottom:1px solid #3a4452;background:linear-gradient(180deg,#18202a,#101318)}
#shopModal .shop-head-copy{flex:1;min-width:0}
#shopModal .shop-kicker{margin:0;color:#ffb21e;font:600 14px/1.1 "Barlow Condensed",sans-serif;letter-spacing:.04em}
#shopModal h2{margin:2px 0 0;font-size:28px;line-height:1.05}
#shopModal .shop-close{width:40px;height:40px;min-height:40px;flex:none;border-radius:9px;border:1px solid #3a4452;background:#151a21;color:#f2f4f8;font:700 22px/1 sans-serif;cursor:pointer}
#shopModal .shop-close:hover,#shopModal .shop-close:focus-visible{border-color:#ffb21e;outline:none}
#shopModal .shop-body{overflow-y:auto;overflow-x:hidden;padding:10px 16px 16px;min-width:0;scrollbar-width:thin;scrollbar-color:#3a4452 transparent}
#shopModal .shop-balance{display:flex;align-items:baseline;gap:10px;padding:8px 10px;border:1px solid #3a4452;border-radius:9px;background:#151a21;margin-bottom:6px}
#shopModal .shop-balance span{color:#9aa4b2;font-size:12px}
#shopModal .shop-balance b{margin-left:auto;color:#ffb21e;font:700 24px/1 "Barlow Condensed",sans-serif}
#shopModal .shop-rule{margin:0 0 8px;color:#9aa4b2;font-size:11.5px;line-height:1.35}
#shopModal .shop-search{margin:0 0 8px}
#shopModal .shop-search input{width:100%;min-height:40px;border-radius:8px;border:1px solid #3a4452;background:#0c0f13;color:#f2f4f8;padding:0 10px;font:inherit;font-size:14px}
#shopModal .shop-search input:focus{outline:2px solid #ffb21e;outline-offset:1px}
#shopModal .shop-error{margin:0 0 8px;padding:7px 9px;border:1px solid #6b2c2c;border-radius:7px;background:#251012;color:#ffb4aa;font-size:12px;line-height:1.3}
#shopModal .shop-note{margin:0 0 8px;padding:7px 9px;border:1px solid #2c6b45;border-radius:7px;background:#10251a;color:#b7f7c8;font-size:12px;line-height:1.3}
#shopModal .shop-error[hidden],#shopModal .shop-note[hidden]{display:none}
#shopModal .shop-section{margin-top:8px}
#shopModal .shop-section h3{display:flex;align-items:baseline;gap:8px;margin:0 0 5px;color:#ffb21e;font:700 17px/1.1 "Barlow Condensed",sans-serif}
#shopModal .shop-section h3 span{margin-left:auto;color:#9aa4b2;font:600 12px/1.1 "Barlow Condensed",sans-serif}
#shopModal .shop-list,#shopModal .shop-owned{list-style:none;margin:0;padding:0;display:grid;gap:5px}
#shopModal .shop-list{max-height:34vh;overflow-y:auto;padding-right:2px;scrollbar-width:thin;scrollbar-color:#3a4452 transparent}
#shopModal .shop-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:4px 8px;padding:6px 8px;border:1px solid #2a323d;border-radius:8px;background:#151a21;min-width:0}
#shopModal .shop-row .info{min-width:0}
#shopModal .shop-row .name{display:block;font-size:13px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#shopModal .shop-row .meta{display:block;color:#9aa4b2;font-size:10.5px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#shopModal .shop-row .qty{text-align:right;color:#9aa4b2;font-size:10.5px;line-height:1.15;white-space:nowrap}
#shopModal .shop-row .qty b{display:block;color:#f2f4f8;font:700 15px/1.1 "Barlow Condensed",sans-serif}
#shopModal .shop-buy{width:44px;height:40px;min-height:40px;border-radius:8px;border:1px solid #ffb21e;background:#2a2414;color:#ffb21e;font:700 16px/1 "Barlow Condensed",sans-serif;cursor:pointer;touch-action:manipulation}
#shopModal .shop-buy:hover,#shopModal .shop-buy:focus-visible{background:#ffb21e;color:#231700;outline:none}
#shopModal .shop-empty{margin:0;padding:10px;border:1px dashed #3a4452;border-radius:8px;color:#9aa4b2;font-size:12px;line-height:1.35}
#shopModal .shop-owned li{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:baseline;padding:5px 8px;border-bottom:1px solid #242a33;font-size:12px;min-width:0}
#shopModal .shop-owned li b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#shopModal .shop-owned li span{color:#9aa4b2;white-space:nowrap}
#shopModal .shop-owned li em{font-style:normal;color:#ffb21e;font-weight:700;white-space:nowrap}
#shopModal .shop-owned .total{display:flex;justify-content:space-between;border-bottom:0;padding-top:8px;color:#ffb21e;font-weight:700}
#shopModal .shop-owned .total b{color:#ffb21e}
#shopOpen{border-color:#ffb21e!important;color:#ffb21e!important;background:#2a2414!important;font-weight:700}
#shopOpen:hover,#shopOpen:focus-visible{background:#ffb21e!important;color:#231700!important;outline:none}
@media(max-width:520px){
  #shopModal{padding:6px}
  #shopModal .shop-sheet{max-height:calc(100svh - 12px);border-radius:12px}
  #shopModal .shop-head{padding:11px 12px 8px}
  #shopModal h2{font-size:24px}
  #shopModal .shop-body{padding:8px 12px 12px}
  #shopModal .shop-list{max-height:38vh}
}
@media(prefers-reduced-motion:reduce){#shopModal *{scroll-behavior:auto}}
`;

const modalShell = () => `<div class="shop-sheet" role="document">
  <header class="shop-head">
    <div class="shop-head-copy"><p class="shop-kicker">Patrimônio da produtora</p><h2 id="shopTitle">Loja de equipamentos</h2></div>
    <button type="button" class="shop-close" data-shop-close aria-label="Fechar loja">×</button>
  </header>
  <div class="shop-body">
    <div class="shop-balance"><span>Saldo disponível</span><b id="shopMoney">$ 0</b></div>
    <p class="shop-rule">Compra = 8× a diária do catálogo, mínimo $ 100. O valor sai do caixa e entra no patrimônio; a bancada e as fases não mudam.</p>
    <div class="shop-search"><input id="shopQ" type="search" placeholder="Buscar equipamento para comprar" aria-label="Buscar equipamento para comprar" autocomplete="off"></div>
    <div class="shop-error" id="shopError" role="alert" hidden></div>
    <div class="shop-note" id="shopNote" role="status" hidden></div>
    <section class="shop-section" aria-labelledby="shopBuyTitle">
      <h3 id="shopBuyTitle">Comprar <span id="shopCount"></span></h3>
      <ul class="shop-list" id="shopList"></ul>
    </section>
    <section class="shop-section" aria-labelledby="shopOwnedTitle">
      <h3 id="shopOwnedTitle">Patrimônio <span id="shopTotal">$ 0</span></h3>
      <ul class="shop-owned" id="shopOwned"></ul>
    </section>
  </div>
</div>`;

const MOUNTED = new WeakMap();

function noopApi(items) {
  return {
    items,
    root: null,
    destroyed: false,
    open() {},
    close() {},
    destroy() {},
  };
}

export function mountShop(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const doc = opts.doc ?? (typeof document !== 'undefined' ? document : null);
  const win = opts.win ?? (typeof window !== 'undefined' ? window : null);
  const storage = opts.storage === undefined ? safeStorage(win) : opts.storage;
  const catalog = opts.catalog || CATALOG;
  const items = shopItems(catalog);

  if (!doc || !doc.body || typeof doc.createElement !== 'function') {
    return noopApi(items);
  }

  const previous = MOUNTED.get(doc);
  if (previous && !previous.destroyed) previous.destroy();

  let style = doc.getElementById('shopStyles');
  let ownsStyle = false;
  if (!style) {
    style = doc.createElement('style');
    style.id = 'shopStyles';
    style.textContent = CSS;
    (doc.head || doc.documentElement || doc.body).append(style);
    ownsStyle = true;
  }

  const modal = doc.createElement('div');
  modal.id = 'shopModal';
  modal.className = 'shop-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'shopTitle');
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = modalShell();
  doc.body.append(modal);

  const el = {
    money: modal.querySelector('#shopMoney'),
    count: modal.querySelector('#shopCount'),
    list: modal.querySelector('#shopList'),
    owned: modal.querySelector('#shopOwned'),
    total: modal.querySelector('#shopTotal'),
    search: modal.querySelector('#shopQ'),
    error: modal.querySelector('#shopError'),
    note: modal.querySelector('#shopNote'),
  };

  let memoryCareer = readCareer(storage, null) || newCareer();
  let memoryInventory = readInventory(storage, null) || newInventory();
  let noteTimer = null;
  let interval = null;
  let waitTimer = null;
  let observer = null;
  let observedCareer = null;
  let destroyed = false;

  const currentCareer = () => readCareer(storage, null) || memoryCareer;
  const currentInventory = () => readInventory(storage, null) || memoryInventory;

  function setError(text) {
    if (!el.error) return;
    el.error.textContent = text || '';
    el.error.hidden = !text;
  }

  function setNote(text) {
    if (!el.note) return;
    el.note.textContent = text || '';
    el.note.hidden = !text;
    if (noteTimer && win?.clearTimeout) win.clearTimeout(noteTimer);
    noteTimer = null;
    if (text && win && typeof win.setTimeout === 'function') {
      noteTimer = win.setTimeout(() => {
        noteTimer = null;
        if (!destroyed) setNote('');
      }, 5000);
    }
  }

  function renderList(career, inventory) {
    const qty = inventoryMap(inventory);
    const query = normalizeText(el.search?.value || '');
    const filtered = query
      ? items.filter((item) => normalizeText(`${item.name} ${item.cat} ${item.desc}`).includes(query))
      : items;
    if (!filtered.length) {
      el.list.innerHTML = '<li class="shop-empty">Nenhum equipamento encontrado. Tente outro nome ou categoria.</li>';
    } else {
      el.list.innerHTML = filtered.map((item) => {
        const owned = qty.get(String(item.id))?.qty || 0;
        return `<li class="shop-row" data-shop-row="${escapeHtml(item.id)}">
          <div class="info">
            <b class="name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</b>
            <span class="meta">Compra ${escapeHtml(formatMoney(item.buyPrice))} · diária ${escapeHtml(formatMoney(item.dailyPrice))}${item.cat ? ` · ${escapeHtml(item.cat)}` : ''}</span>
          </div>
          <span class="qty">no inventário<b>${owned}</b></span>
          <button type="button" class="shop-buy" data-shop-buy="${escapeHtml(item.id)}" aria-label="Comprar ${escapeHtml(item.name)} por ${escapeHtml(formatMoney(item.buyPrice))}">+1</button>
        </li>`;
      }).join('');
    }
    if (el.count) el.count.textContent = `${filtered.length} de ${items.length}`;
    if (el.money) el.money.textContent = formatMoney(career.money);
  }

  function renderOwned(inventory) {
    const entries = [...inventoryItems(inventory)]
      .filter((item) => item && item.id != null && number(item.qty) > 0)
      .map((item) => ({
        id: item.id,
        name: item.name || String(item.id),
        qty: number(item.qty),
        unitValue: Math.max(0, number(item.unitValue ?? item.value ?? item.price)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    const total = inventoryValue(inventory);
    if (!entries.length) {
      el.owned.innerHTML = '<li class="shop-empty">Nenhum equipamento no patrimônio ainda. A primeira compra aparece aqui.</li>';
    } else {
      el.owned.innerHTML = entries.map((item) => `<li data-shop-owned="${escapeHtml(item.id)}">
        <b>${escapeHtml(item.name)}</b>
        <span>${item.qty}× ${escapeHtml(formatMoney(item.unitValue))}</span>
        <em>${escapeHtml(formatMoney(item.qty * item.unitValue))}</em>
      </li>`).join('') + `<li class="total"><b>Valor total</b><span>${escapeHtml(formatMoney(total))}</span></li>`;
    }
    if (el.total) el.total.textContent = formatMoney(total);
  }

  function render() {
    if (destroyed) return;
    renderList(memoryCareer, memoryInventory);
    renderOwned(memoryInventory);
  }

  function open() {
    if (destroyed) return;
    memoryCareer = readCareer(storage, null) || memoryCareer;
    memoryInventory = readInventory(storage, null) || memoryInventory;
    setError('');
    setNote('');
    if (el.search) el.search.value = '';
    render();
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    if (el.search?.focus) el.search.focus();
  }

  function close() {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    const button = doc.getElementById('shopOpen');
    if (button && typeof button.focus === 'function' && doc.contains(button)) button.focus();
  }

  function purchase(id) {
    if (destroyed) return false;
    const career = currentCareer();
    const inventory = currentInventory();
    // Mantém a UI alinhada com o storage mesmo quando a compra falha (ex.: saldo alterado
    // em outra aba). Em sucesso, estes passam a ser os objetos comprados.
    memoryCareer = career;
    memoryInventory = inventory;
    const item = items.find((entry) => String(entry.id) === String(id));
    if (!item) {
      setNote('');
      setError('Equipamento não encontrado na loja. Nada foi cobrado.');
      return false;
    }
    const result = buy(career, inventory, id, 1, catalog);
    if (!result.ok) {
      setNote('');
      if (result.reason === 'insufficient-funds') {
        setError(`Saldo insuficiente: faltam ${formatMoney(result.missing)} para comprar ${item.name}. O caixa e o inventário não mudaram.`);
      } else {
        setError('Não foi possível concluir a compra. O caixa e o inventário não mudaram.');
      }
      render();
      return false;
    }
    memoryCareer = result.career;
    memoryInventory = result.inventory;
    const persisted = saveShop(storage, result.career, result.inventory);
    // Gancho para o integrador sincronizar o `C` em memória do app.js sem acoplar a loja
    // ao núcleo. Sem listener, o storage continua sendo a fonte da verdade no próximo load.
    try {
      const EventCtor = win?.CustomEvent
        || (typeof CustomEvent !== 'undefined' ? CustomEvent : null);
      if (win && EventCtor && typeof win.dispatchEvent === 'function') {
        win.dispatchEvent(new EventCtor('onair:shop-purchase', {
          detail: {
            career: result.career,
            inventory: result.inventory,
            item: { ...item },
            cost: result.cost,
          },
        }));
      }
    } catch {}
    setError('');
    render();
    setNote(`Comprado: ${item.name} (+1) por ${formatMoney(result.cost)}.${persisted ? '' : ' Storage indisponível: vale só nesta sessão.'}`);
    return true;
  }

  function syncCareerButton() {
    if (destroyed) return;
    const careerModal = doc.getElementById('career');
    const isOpen = Boolean(careerModal && careerModal.classList.contains('show'));
    const existing = doc.getElementById('shopOpen');
    if (!isOpen) {
      if (existing?.remove) existing.remove();
      return;
    }
    if (existing && doc.contains(existing)) return;
    const body = doc.getElementById('careerBody');
    if (!body) return;
    const button = doc.createElement('button');
    button.id = 'shopOpen';
    button.type = 'button';
    button.className = 'btn shop-open';
    button.textContent = 'Loja';
    button.setAttribute('aria-haspopup', 'dialog');
    button.title = 'Comprar equipamentos e ver o patrimônio';
    button.addEventListener('click', open);
    const acts = body.querySelector('.cr-foot .acts') || body.querySelector('.acts');
    if (acts) acts.prepend(button);
    else body.append(button);
  }

  function attachCareer() {
    if (destroyed) return;
    const careerModal = doc.getElementById('career');
    if (!careerModal) return;
    if (observer && careerModal !== observedCareer) {
      observer.disconnect();
      observedCareer = careerModal;
      observer.observe(careerModal, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    }
    syncCareerButton();
  }

  function onModalClick(event) {
    if (event.target === modal) {
      close();
      return;
    }
    const closeButton = event.target?.closest?.('[data-shop-close]');
    if (closeButton) {
      close();
      return;
    }
    const buyButton = event.target?.closest?.('[data-shop-buy]');
    if (buyButton) purchase(buyButton.getAttribute('data-shop-buy'));
  }

  function onKeydown(event) {
    if (event.key === 'Escape' && modal.classList.contains('show')) close();
  }

  function onSearch() {
    renderList(memoryCareer, memoryInventory);
  }

  modal.addEventListener('click', onModalClick);
  el.search?.addEventListener('input', onSearch);
  doc.addEventListener('keydown', onKeydown);

  const MutationObserverCtor = win?.MutationObserver
    || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
  if (MutationObserverCtor) observer = new MutationObserverCtor(() => attachCareer());

  attachCareer();
  if (observer && !observedCareer) {
    // O modal de carreira pode ainda não existir quando o extras.js monta a loja.
    // O intervalo curto procura o modal e se desliga assim que o MutationObserver assume.
    waitTimer = win?.setInterval ? win.setInterval(() => {
      attachCareer();
      if (observedCareer && waitTimer && win?.clearInterval) {
        win.clearInterval(waitTimer);
        waitTimer = null;
      }
    }, 500) : null;
  } else if (!observer) {
    // Navegador antigo/sem MutationObserver: um intervalo leve é o fallback previsto.
    interval = win?.setInterval ? win.setInterval(syncCareerButton, 900) : null;
  }
  syncCareerButton();

  const api = {
    items,
    root: modal,
    get destroyed() { return destroyed; },
    open,
    close,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (noteTimer && win?.clearTimeout) win.clearTimeout(noteTimer);
      noteTimer = null;
      if (interval && win?.clearInterval) win.clearInterval(interval);
      interval = null;
      if (waitTimer && win?.clearInterval) win.clearInterval(waitTimer);
      waitTimer = null;
      if (observer) observer.disconnect();
      observer = null;
      modal.removeEventListener('click', onModalClick);
      el.search?.removeEventListener('input', onSearch);
      doc.removeEventListener('keydown', onKeydown);
      doc.getElementById('shopOpen')?.remove();
      modal.remove();
      if (ownsStyle && style?.parentNode) style.parentNode.removeChild(style);
      MOUNTED.delete(doc);
    },
  };

  MOUNTED.set(doc, api);
  return api;
}
