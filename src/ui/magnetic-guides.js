// Camada visual das guias magnéticas. Registra um hook global consumido por app.js;
// não altera o estado canônico (S) nem duplica lógica de arrasto.
import { snapPosition, MAGNETIC_CONTRACT } from '../data/magnetic-guides.js';
import { t } from '../i18n/i18n.js';

const STYLE_ID = 'onair-magnetic-style';
const STYLE = `#onair-guides{position:absolute;inset:0;pointer-events:none;z-index:5;overflow:hidden}
#onair-guides .guide{position:absolute;background:#ffb21e;opacity:.9;box-shadow:0 0 6px #ffb21e66}
#onair-guides .guide.v{top:0;bottom:0;width:1px}
#onair-guides .guide.h{left:0;right:0;height:1px}
#onair-guides .magnet-badge{position:absolute;left:12px;top:10px;padding:4px 9px;border-radius:999px;background:#1c2632ee;border:1px solid #47505c;color:#f4d58d;font:700 12px "Barlow Condensed",sans-serif;opacity:0;transition:opacity .15s}
#onair-guides .magnet-badge.show{opacity:1}`;

const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

let enabled = true;
let layer = null;
let badgeTimer = 0;

function ensureLayer() {
  const board = doc?.getElementById('board');
  if (!board) return null;
  if (!layer || layer.parentElement !== board) {
    layer = doc.createElement('div'); layer.id = 'onair-guides';
    board.appendChild(layer);
  }
  return layer;
}

function zoom() {
  const api = globalThis.onairBoardZoom;
  if (api && typeof api.get === 'function') return Number(api.get()) || 1;
  const label = doc?.getElementById('zoomLevel')?.textContent || '100%';
  return (parseInt(label, 10) || 100) / 100;
}

function badge(text) {
  const l = ensureLayer(); if (!l) return;
  let b = l.querySelector('.magnet-badge');
  if (!b) { b = doc.createElement('div'); b.className = 'magnet-badge'; l.appendChild(b); }
  b.textContent = text; b.classList.add('show');
  clearTimeout(badgeTimer); badgeTimer = setTimeout(() => b.classList.remove('show'), 1400);
}

function clear() {
  if (!layer) return;
  layer.querySelectorAll('.guide').forEach((g) => g.remove());
}

function draw(guides) {
  const l = ensureLayer(); if (!l) return;
  clear();
  for (const g of guides || []) {
    const el = doc.createElement('div');
    el.className = `guide ${g.axis === 'x' ? 'v' : 'h'}`;
    if (g.axis === 'x') el.style.left = `${Math.round(g.position)}px`;
    else el.style.top = `${Math.round(g.position)}px`;
    l.appendChild(el);
  }
}

function snap(device, el, event) {
  const board = el?.closest?.('#board');
  if (!board) return { x: device.x, y: device.y, guides: [] };
  const others = [...board.querySelectorAll('.dev')].filter((o) => o !== el).map((o) => ({
    uid: o.dataset.uid,
    x: parseFloat(o.style.left) || 0,
    y: parseFloat(o.style.top) || 0,
  }));
  const sizes = Object.fromEntries([...board.querySelectorAll('.dev')].map((o) => [o.dataset.uid, {
    w: o.offsetWidth || 210, h: o.offsetHeight || 80,
  }]));
  const r = snapPosition({
    moving: { uid: device.uid, x: device.x, y: device.y },
    others,
    sizes,
    zoom: zoom(),
    enabled,
    suspend: !!event?.altKey,
  });
  draw(r.guides);
  return r;
}

function toggle() {
  enabled = !enabled;
  badge(enabled ? t('bench.magnetOn') : t('bench.magnetOff'));
  return enabled;
}

if (doc) {
  doc.addEventListener('pointerup', clear);
  doc.addEventListener('pointercancel', clear);
  addEventListener('blur', clear);
  doc.addEventListener('keydown', (e) => {
    if (e.target?.matches?.('input,textarea,select,[contenteditable]')) return;
    if (e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey && !e.altKey) toggle();
  });
}

globalThis.onairMagneticGuides = {
  contract: MAGNETIC_CONTRACT, snap, draw, clear, toggle,
  enabled: () => enabled,
};

export { snap, draw, clear, toggle };
