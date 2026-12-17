// Interface dos grupos: chips discretos, recolhimento visual, movimentação conjunta,
// adição/remoção de membros e undo/redo. O motor e os cabos não são alterados.
import { GROUP_CONTRACT, createGroup, renameGroup, ungroup, setCollapsed,
  groupStatus, snapshot, restore } from '../data/board-groups.js';
import { t } from '../i18n/i18n.js';

const STYLE_ID = 'onair-groups-style';
const STYLE = `#onair-groupchips{position:absolute;inset:0;pointer-events:none;z-index:4}
#onair-groupchips .chip{position:absolute;pointer-events:auto;display:flex;align-items:center;gap:6px;padding:4px 7px;
border-radius:999px;background:#141b24ee;border:1px solid #6b5520;box-shadow:0 3px 10px #0006;
font:600 12px "Barlow Condensed",sans-serif;color:#f4d58d;max-width:260px}
#onair-groupchips .chip .nm{max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;outline:none}
#onair-groupchips .chip .badge{padding:1px 5px;border-radius:999px;background:#2a3340;color:#d6dce5;font-size:11px}
#onair-groupchips .chip .badge.bad{background:#5b2323;color:#ffb4ae}
#onair-groupchips .chip button{min-width:28px;min-height:28px;border-radius:6px;border:1px solid #46515e;background:#232e3b;color:#e9ecf1;cursor:pointer;font-size:11px}
#onair-groupchips .chip button:focus-visible{outline:2px solid var(--amb)}
#board .dev.group-hidden{display:none!important}
#board .dev.sel{outline:2px solid var(--amb);outline-offset:2px;border-color:var(--amb)}
#board .dev.sel .hd{background:#2a2213}
#onair-group-btn{position:fixed;z-index:61;display:none;padding:7px 11px;border-radius:9px;border:1px solid #6b5520;
background:#1c2632;color:#f4d58d;font:700 13px "Barlow Condensed",sans-serif;cursor:pointer}
#onair-group-btn.show{display:block}
@media (pointer:coarse){
#onair-groupchips .chip{padding:6px 9px}
#onair-groupchips .chip button{min-width:44px;min-height:44px;font-size:15px}
#onair-group-btn{padding:12px 16px;font-size:15px}}`;
const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

let board = null, layer = null, ownButton = null, fallback = false, raf = 0, drag = null, lastPointer = 'mouse';
const picked = new Set();
// Pilha por fase: um passo desfeito na F2 jamais volta como "Grupo 1" da F1.
const stacks = new Map();
let stackId = null;
function stack() {
  let id = 'default';
  try { id = localStorage.getItem('onair-fase-atual') || id; } catch {}
  if (id !== stackId || !stacks.has(id)) { stackId = id; stacks.set(id, { undo: [], redo: [] }); }
  return stacks.get(id);
}

function readState() {
  const hook = globalThis.OnAirBench?.state || globalThis.OnAirApp?.state;
  if (hook?.devices) return hook;
  try {
    const id = localStorage.getItem('onair-fase-atual');
    const raw = JSON.parse(localStorage.getItem(`onair-bancada-${id}`));
    if (raw?.state?.devices) return raw.state;
    if (raw?.devices) return raw;
  } catch {}
  return null;
}
function groups() { return readState()?.groups || []; }
function groupOf(uid) { return groups().find((g) => (g.uids || []).includes(uid)) || null; }
function applyPicked() {
  if (!fallback || !board) return;
  board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('sel', picked.has(el.dataset.uid)));
}
function selected() { return [...board.querySelectorAll('.dev.sel')].map((el) => el.dataset.uid); }

function mutate(fn, record = true) {
  const st = readState(), s = stack();
  if (record && st) { s.undo.push(snapshot(st)); if (s.undo.length > 25) s.undo.shift(); s.redo.length = 0; }
  globalThis.dispatchEvent(new CustomEvent('onair:groups:apply', { detail: { mutate: fn } }));
}

function create(uids) {
  const list = [...new Set(uids)].filter(Boolean);
  if (list.length < 2) return;
  const name = `${t('bench.groupNew')} ${groups().length + 1}`;
  mutate((st) => createGroup(st, list, name));
  picked.clear(); applyPicked(); queue();
}
function collapse(gid, value) { mutate((st) => setCollapsed(st, gid, value)); }
function ungroupNow(gid) { mutate((st) => ungroup(st, gid)); }
function rename(gid, value) { mutate((st) => renameGroup(st, gid, value)); }

function refresh() {
  if (!board) return;
  applyPicked();
  if (!layer || layer.parentElement !== board) {
    layer?.remove(); layer = doc.createElement('div'); layer.id = 'onair-groupchips'; board.appendChild(layer);
  }
  layer.innerHTML = '';
  const all = groups();
  const hidden = new Set();
  for (const g of all) if (g.collapsed) (g.uids || []).forEach((uid) => hidden.add(uid));
  board.querySelectorAll('.dev').forEach((el) => el.classList.toggle('group-hidden', hidden.has(el.dataset.uid)));

  for (const g of all) {
    const members = (g.uids || []).map((uid) => board.querySelector(`.dev[data-uid="${CSS.escape(uid)}"]`)).filter(Boolean);
    if (!members.length) continue;
    const x = Math.min(...members.map((m) => parseFloat(m.style.left) || 0));
    const y = Math.min(...members.map((m) => parseFloat(m.style.top) || 0));
    const status = groupStatus(readState() || { devices: [], cables: [] }, g.id) || { count: members.length, faults: 0, external: 0 };
    const chip = doc.createElement('div'); chip.className = 'chip'; chip.dataset.group = g.id;
    chip.innerHTML = `<span class="nm" contenteditable="true" spellcheck="false" tabindex="0" data-name title="${t('bench.groupName')}" aria-label="${t('bench.groupName')}"></span>`
      + `<span class="badge">${status.count}</span>`
      + (status.faults ? `<span class="badge bad" title="${t('bench.groupFaults')}">!${status.faults}</span>` : '')
      + (status.external ? `<span class="badge" title="${t('bench.groupExternal')}">⇄${status.external}</span>` : '')
      + `<button type="button" data-act="toggle" title="${t(g.collapsed ? 'bench.groupExpand' : 'bench.groupCollapse')}" aria-label="${t(g.collapsed ? 'bench.groupExpand' : 'bench.groupCollapse')}">${g.collapsed ? '+' : '−'}</button>`
      + `<button type="button" data-act="ungroup" title="${t('bench.groupUngroup')}" aria-label="${t('bench.groupUngroup')}">×</button>`;
    chip.querySelector('.nm').textContent = g.name || `${t('bench.groupNew')} ${all.indexOf(g) + 1}`;
    layer.appendChild(chip);
    // Desvia de cards de fora do grupo: o chip sobe até achar uma faixa livre.
    const w = chip.offsetWidth || 200, h = chip.offsetHeight || 28;
    const left = Math.max(0, Math.min(x, board.clientWidth - w));
    const others = [...board.querySelectorAll('.dev')].filter((el) => !(g.uids || []).includes(el.dataset.uid))
      .map((el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
    let top = Math.max(0, y - h - 4);
    while (top > 0 && others.some((o) => left < o.x + o.w && left + w > o.x && top < o.y + o.h && top + h > o.y)) top -= h + 4;
    chip.style.left = `${left}px`; chip.style.top = `${top}px`;
  }
  const n = selected().length;
  if (ownButton) {
    const visible = n >= 2;
    ownButton.classList.toggle('show', visible);
    if (visible) {
      const el = board.querySelector(`.dev[data-uid="${CSS.escape(selected()[0])}"]`);
      const r = el?.getBoundingClientRect();
      ownButton.style.left = Math.max(8, Math.min(innerWidth - 180, r?.left || 8)) + 'px';
      ownButton.style.top = Math.max(8, (r?.top || 60) - 44) + 'px';
    }
  }
}

// Durante o arrasto o MutationObserver dispararia a cada quadro: o chip só é recalculado ao soltar.
function queue() { if (raf || drag) return; raf = requestAnimationFrame(() => { raf = 0; refresh(); }); }

function pointerDown(e) {
  lastPointer = e.pointerType || 'mouse';
  const hd = e.target.closest('.hd'); if (!hd || e.target.closest('.x')) return;
  const el = hd.parentElement, uid = el?.dataset?.uid; if (!uid) return;
  const g = groupOf(uid); if (!g || g.uids.length < 2 || g.collapsed) return;
  const st = readState();
  drag = {
    gid: g.id, uid, sx: e.clientX, sy: e.clientY, before: st ? snapshot(st) : null,
    primary: { x: parseFloat(el.style.left) || 0, y: parseFloat(el.style.top) || 0 },
    others: g.uids.filter((u) => u !== uid).map((u) => {
      const o = board.querySelector(`.dev[data-uid="${CSS.escape(u)}"]`);
      return { uid: u, el: o, x: parseFloat(o?.style.left) || 0, y: parseFloat(o?.style.top) || 0 };
    }),
  };
}
function pointerMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  for (const o of drag.others) {
    if (!o.el) continue;
    o.el.style.left = `${Math.max(0, o.x + dx)}px`; o.el.style.top = `${Math.max(0, o.y + dy)}px`;
  }
}
function pointerUp() {
  if (!drag) return;
  const el = board.querySelector(`.dev[data-uid="${CSS.escape(drag.uid)}"]`);
  const dx = el ? (parseFloat(el.style.left) || 0) - drag.primary.x : 0;
  const dy = el ? (parseFloat(el.style.top) || 0) - drag.primary.y : 0;
  const ctx = drag; drag = null;
  if (!dx && !dy) return;
  // O movimento do grupo entra no histórico: o card primário já foi movido pelo app.js,
  // então guardamos a foto anterior e apenas alinhamos os demais membros.
  if (ctx.before) { const s = stack(); s.undo.push(ctx.before); if (s.undo.length > 25) s.undo.shift(); s.redo.length = 0; }
  mutate((st) => {
    const g = (st.groups || []).find((x) => x.id === ctx.gid); if (!g) return;
    for (const uid of g.uids) {
      if (uid === ctx.uid) continue;
      const d = st.devices.find((x) => x.uid === uid); if (!d) continue;
      d.x = Math.max(0, Math.round((Number(d.x) || 0) + dx));
      d.y = Math.max(0, Math.round((Number(d.y) || 0) + dy));
    }
  }, false);
}

function keyDown(e) {
  if (e.target?.matches?.('input,textarea,select,[contenteditable]')) return;
  const z = e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey);
  if (!z) return;
  e.preventDefault();
  const s = stack();
  if (e.shiftKey) { if (!s.redo.length) return; const snap = s.redo.pop(); s.undo.push(snapshot(readState() || { devices: [] })); mutate((st) => restore(st, snap), false); }
  else { if (!s.undo.length) return; const snap = s.undo.pop(); s.redo.push(snapshot(readState() || { devices: [] })); mutate((st) => restore(st, snap), false); }
}

function start() {
  board = doc.getElementById('board'); if (!board) return;
  const hasSelection = !!doc.querySelector('[data-sel-action], [data-org]');
  if (!hasSelection) {
    fallback = true;
    // Toque não tem Shift/Ctrl: no celular o toque acumula na seleção e tocar no fundo limpa.
    const isTouch = (e) => lastPointer === 'touch' || !!globalThis.matchMedia?.('(pointer: coarse)').matches;
    board.addEventListener('click', (e) => {
      const el = e.target.closest('.dev');
      if (!el) { if (isTouch(e) && picked.size) { picked.clear(); applyPicked(); queue(); } return; }
      const uid = el.dataset.uid;
      if (isTouch(e)) { if (picked.has(uid)) picked.delete(uid); else picked.add(uid); }
      else if (e.shiftKey || e.metaKey || e.ctrlKey) { if (picked.has(uid)) picked.delete(uid); else picked.add(uid); }
      else { picked.clear(); picked.add(uid); }
      applyPicked(); queue();
    });
  }
  board.addEventListener('pointerdown', pointerDown, true);
  globalThis.addEventListener('pointermove', pointerMove);
  globalThis.addEventListener('pointerup', pointerUp);
  globalThis.addEventListener('pointercancel', pointerUp);
  globalThis.addEventListener('keydown', keyDown);
  // Troca de fase ou "Recomeçar": a pilha da bancada recomeça do zero.
  globalThis.addEventListener('onair:bench:loaded', () => { stacks.clear(); stackId = null; });
  globalThis.addEventListener('onair:group:create', (e) => create(e.detail?.uids || []));
  globalThis.addEventListener('onair:lang', () => queue());

  layer = doc.createElement('div'); layer.id = 'onair-groupchips'; board.appendChild(layer);
  layer.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const gid = b.closest('[data-group]')?.dataset.group; if (!gid) return;
    if (b.dataset.act === 'toggle') { const g = groups().find((x) => x.id === gid); collapse(gid, !g?.collapsed); }
    else ungroupNow(gid);
  });
  layer.addEventListener('focusin', (e) => { if (e.target.matches('[data-name]')) e.target.dataset.before = e.target.textContent; });
  layer.addEventListener('focusout', (e) => {
    if (!e.target.matches('[data-name]')) return;
    const gid = e.target.closest('[data-group]')?.dataset.group;
    const name = e.target.textContent.trim();
    if (gid && name !== (e.target.dataset.before || '').trim()) rename(gid, name);
  });
  layer.addEventListener('keydown', (e) => {
    if (!e.target.matches('[data-name]')) return;
    if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.target.textContent = e.target.dataset.before || e.target.textContent; e.target.blur(); }
  });
  if (!doc.querySelector('[data-org=group]')) {
    ownButton = doc.createElement('button'); ownButton.id = 'onair-group-btn'; ownButton.type = 'button';
    ownButton.textContent = t('bench.groupCreate'); ownButton.title = t('bench.groupCreate');
    ownButton.addEventListener('click', () => create(selected())); doc.body.appendChild(ownButton);
  }
  new MutationObserver((muts) => {
    if (muts.some((m) => !m.target?.closest?.('#onair-groupchips'))) queue();
  }).observe(board, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
  refresh();
}

globalThis.onairBoardGroups = { contract: GROUP_CONTRACT, refresh, create, collapse, ungroup: ungroupNow, rename };
if (doc) { if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start(); }
export { refresh, create };
