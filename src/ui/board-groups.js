// Interface dos grupos: chips discretos, recolhimento visual, movimentação conjunta,
// adição/remoção de membros e undo/redo. O motor e os cabos não são alterados.
import { CATALOG } from '../data/equipment.js';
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
#onair-groupchips .chip button{min-width:22px;min-height:22px;border-radius:6px;border:1px solid #46515e;background:#232e3b;color:#e9ecf1;cursor:pointer;font-size:11px}
#onair-groupchips .chip button:focus-visible{outline:2px solid var(--amb)}
#board .dev.group-hidden{display:none!important}
#onair-group-btn{position:fixed;z-index:61;display:none;padding:7px 11px;border-radius:9px;border:1px solid #6b5520;
background:#1c2632;color:#f4d58d;font:700 13px "Barlow Condensed",sans-serif;cursor:pointer}
#onair-group-btn.show{display:block}`;
const doc = globalThis.document;
if (doc && !doc.getElementById(STYLE_ID)) {
  const s = doc.createElement('style'); s.id = STYLE_ID; s.textContent = STYLE; doc.head.appendChild(s);
}

let board = null, layer = null, ownButton = null, fallback = false, raf = 0, drag = null;
const picked = new Set();
const undo = [], redo = [];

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
  const st = readState();
  if (record && st) { undo.push(snapshot(st)); if (undo.length > 25) undo.shift(); redo.length = 0; }
  globalThis.dispatchEvent(new CustomEvent('onair:groups:apply', { detail: { mutate: fn } }));
}

function create(uids) {
  const list = [...new Set(uids)].filter(Boolean);
  if (list.length < 2) return;
  const name = `${t('bench.groupNew')} ${groups().length + 1}`;
  mutate((st) => createGroup(st, list, name));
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
    chip.style.left = `${Math.max(0, x)}px`; chip.style.top = `${Math.max(0, y - 30)}px`;
    chip.innerHTML = `<span class="nm" contenteditable="false" data-name title="${t('bench.groupName')}"></span>`
      + `<span class="badge">${status.count}</span>`
      + (status.faults ? `<span class="badge bad" title="${t('bench.groupFaults')}">!${status.faults}</span>` : '')
      + (status.external ? `<span class="badge" title="${t('bench.groupExternal')}">⇄${status.external}</span>` : '')
      + `<button type="button" data-act="toggle" title="${t(g.collapsed ? 'bench.groupExpand' : 'bench.groupCollapse')}" aria-label="${t(g.collapsed ? 'bench.groupExpand' : 'bench.groupCollapse')}">${g.collapsed ? '+' : '−'}</button>`
      + `<button type="button" data-act="ungroup" title="${t('bench.groupUngroup')}" aria-label="${t('bench.groupUngroup')}">×</button>`;
    chip.querySelector('.nm').textContent = g.name || `${t('bench.groupNew')} ${all.indexOf(g) + 1}`;
    layer.appendChild(chip);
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

function queue() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; refresh(); }); }

function pointerDown(e) {
  const hd = e.target.closest('.hd'); if (!hd || e.target.closest('.x')) return;
  const el = hd.parentElement, uid = el?.dataset?.uid; if (!uid) return;
  const g = groupOf(uid); if (!g || g.uids.length < 2 || g.collapsed) return;
  drag = {
    gid: g.id, uid, sx: e.clientX, sy: e.clientY,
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
  // O card primário já foi movido pelo app.js; aqui só alinhamos os demais membros
  // ao mesmo deslocamento, sem reaplicá-lo ao primário.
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
  if (e.shiftKey) { if (!redo.length) return; const s = redo.pop(); undo.push(snapshot(readState() || { devices: [] })); mutate((st) => restore(st, s), false); }
  else { if (!undo.length) return; const s = undo.pop(); redo.push(snapshot(readState() || { devices: [] })); mutate((st) => restore(st, s), false); }
}

function start() {
  board = doc.getElementById('board'); if (!board) return;
  const hasSelection = !!doc.querySelector('[data-sel-action], [data-org]');
  if (!hasSelection) {
    fallback = true;
    board.addEventListener('click', (e) => {
      const el = e.target.closest('.dev'); if (!el) return;
      const uid = el.dataset.uid;
      if (e.shiftKey || e.metaKey || e.ctrlKey) { if (picked.has(uid)) picked.delete(uid); else picked.add(uid); }
      else { picked.clear(); picked.add(uid); }
      applyPicked(); queue();
    });
  }
  board.addEventListener('pointerdown', pointerDown, true);
  globalThis.addEventListener('pointermove', pointerMove);
  globalThis.addEventListener('pointerup', pointerUp);
  globalThis.addEventListener('pointercancel', pointerUp);
  globalThis.addEventListener('keydown', keyDown);
  globalThis.addEventListener('onair:group:create', (e) => create(e.detail?.uids || []));
  globalThis.addEventListener('onair:lang', () => queue());

  layer = doc.createElement('div'); layer.id = 'onair-groupchips'; board.appendChild(layer);
  layer.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const gid = b.closest('[data-group]')?.dataset.group; if (!gid) return;
    if (b.dataset.act === 'toggle') { const g = groups().find((x) => x.id === gid); collapse(gid, !g?.collapsed); }
    else ungroupNow(gid);
  });
  layer.addEventListener('focusin', (e) => { if (e.target.matches('[data-name]')) e.target.contentEditable = 'true'; });
  layer.addEventListener('focusout', (e) => {
    if (!e.target.matches('[data-name]')) return;
    e.target.contentEditable = 'false';
    const gid = e.target.closest('[data-group]')?.dataset.group;
    if (gid) rename(gid, e.target.textContent.trim());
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
