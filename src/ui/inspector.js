// Inspector técnico de equipamento: ficha do catálogo + estado real da bancada.
// Módulo independente: não edita o catálogo, o motor nem a bancada. Só lê CATALOG/EQUIPMENT,
// a taxonomia e o estado salvo (ou exposto) pela bancada para mostrar portas e conexões.
import { CATALOG } from '../data/equipment.js';
import { departmentById, categoryById } from '../data/taxonomy.js';
import { PORTS } from '../data/ports.js';
import { computeActive, missing } from '../engine/graph.js';
// Estado expandido quando os encaixes físicos estão instalados; fallback seguro quando não estão.
const expand = (state) => (typeof globalThis !== 'undefined' && typeof globalThis.onairSlotEffects === 'function'
  ? globalThis.onairSlotEffects(state) : state);
import { icon } from './icons.js';
import { t } from '../i18n/i18n.js';

const MODAL_ID = 'onair-inspector';
const STYLE_ID = 'onair-inspector-style';
let lastFocus = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const money = (n) => (n < 0 ? '-\u00a0' : '') + '$\u00a0' + Math.abs(Number(n) || 0).toLocaleString('pt-BR');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const portLabel = (type) => PORTS[type]?.label || type;
const portColor = (type) => PORTS[type]?.color || '#8d96a3';

const CSS = `
#${MODAL_ID}{z-index:31}
#${MODAL_ID} .sheet.oix-sheet{max-width:740px;max-height:calc(100vh - 32px);max-height:calc(100svh - 32px);overflow:auto;position:relative;outline:none}
.oix-close{position:absolute;top:10px;right:10px;min-width:44px;min-height:44px;padding:0 12px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:600 15px Barlow,sans-serif;cursor:pointer}
.oix-close:hover,.oix-close:focus-visible{border-color:var(--amb);color:var(--amb);outline:none}
.oix-head{padding-right:76px}
.oix-crumb{color:var(--mute);font-size:13px;margin:4px 0 0;line-height:1.35}
.oix-badges{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 2px}
.oix-badge{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);background:var(--card);border-radius:999px;padding:3px 9px;font:600 13px "Barlow Condensed",sans-serif;letter-spacing:.02em;color:#d5dbe3}
.oix-badge.tier{border-color:#6b5520;background:#2a2213;color:var(--amb)}
.oix-desc{color:#c3cad4;font-size:14px;line-height:1.45}
.oix-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:12px 0}
.oix-fact{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}
.oix-fact span{display:block;color:var(--mute);font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.oix-fact b{display:block;font:700 19px/1.2 "Barlow Condensed",sans-serif;overflow-wrap:anywhere}
.oix-state{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0;padding:9px 11px;border-radius:9px;border:1px solid var(--line);background:var(--card)}
.oix-state .dot{width:10px;height:10px;border-radius:50%;background:#59606b;flex:none}
.oix-state.on{border-color:#2c6b45;background:#16261c}
.oix-state.on .dot{background:var(--grn);box-shadow:0 0 0 3px #2fcf6322}
.oix-state.off{border-color:#6b2c2c;background:#281616}
.oix-state.off .dot{background:var(--red);box-shadow:0 0 0 3px #ec3b3222}
.oix-state b{font:700 18px "Barlow Condensed",sans-serif}
.oix-state span{color:var(--mute);font-size:13px}
.oix-note{margin:10px 0;padding:8px 10px;border-left:3px solid var(--amb);background:#2a2213;border-radius:6px;color:#e7dfcb;font-size:14px;line-height:1.4}
.oix-note.bad{border-left-color:var(--red);background:#281616;color:#f3c9c5}
.oix-secs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
@media(max-width:600px){.oix-secs{grid-template-columns:1fr}.oix-head{padding-right:64px}}
.oix-panel{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 11px;min-width:0}
.oix-panel.full{grid-column:1/-1}
.oix-panel h3{margin:0 0 6px;font:700 17px "Barlow Condensed",sans-serif;letter-spacing:.02em}
.oix-panel h4{margin:8px 0 3px;font:600 13px "Barlow Condensed",sans-serif;color:var(--mute);text-transform:uppercase;letter-spacing:.05em}
.oix-port{display:flex;align-items:center;gap:7px;padding:3px 0;border-top:1px dashed #303742;font-size:13px;line-height:1.25}
.oix-port:first-of-type{border-top:0}
.oix-dot{width:9px;height:9px;border-radius:50%;background:var(--c);flex:none}
.oix-port b{font-weight:600}
.oix-port .x{color:var(--mute);margin-left:auto;white-space:nowrap}
.oix-req{color:var(--amb);font:600 11px "Barlow Condensed",sans-serif;border:1px solid #6b5520;border-radius:4px;padding:0 4px;white-space:nowrap}
.oix-empty{color:var(--mute);font-size:13px;margin:4px 0}
.oix-conn{list-style:none;padding:0;margin:4px 0;display:grid;gap:5px}
.oix-conn li{background:#20262d;border:1px solid #2c333c;border-radius:7px;padding:5px 8px;font-size:13px;line-height:1.3;overflow-wrap:anywhere}
.oix-conn .k{color:var(--mute)}
.oix-conn b{font-weight:600}
.oix-conn em{font-style:normal;color:var(--amb)}
.oix-foot{margin-top:16px;display:flex;justify-content:flex-end;gap:10px}
.oix-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
`;

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

function ensureModal() {
  ensureStyle();
  let modal = document.getElementById(MODAL_ID);
  if (modal) return modal;
  modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = MODAL_ID;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'oixTitle');
  modal.innerHTML = '<div class="sheet oix-sheet" id="oixSheet" tabindex="-1"></div>';
  modal.addEventListener('click', (e) => { if (e.target === modal) closeInspector(); });
  document.body.appendChild(modal);
  return modal;
}

const isOpen = () => document.getElementById(MODAL_ID)?.classList.contains('show');

function readJSON(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    return raw && typeof raw === 'object' ? raw : null;
  } catch { return null; }
}

// Estado da bancada: usa um gancho do app quando existir e, sem ele, lê os saves
// locais já gravados pelo jogo (fase atual, sandbox e academia). Nunca altera nada.
function benchState(uid) {
  const hook = window.OnAirBench?.state || window.OnAirApp?.state || null;
  if (hook?.devices) return { state: hook, source: 'app' };

  const keys = [];
  const current = (() => { try { return localStorage.getItem('onair-fase-atual'); } catch { return null; } })();
  if (current) keys.push(`onair-bancada-${current}`);
  keys.push('onair-sandbox-bancada-v1');
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && /^onair-(bancada|academia-bancada)-/.test(key)) keys.push(key);
    }
  } catch {}
  let first = null;
  for (const key of [...new Set(keys)]) {
    const raw = readJSON(key);
    const state = raw?.state?.devices ? raw.state : raw?.devices ? raw : null;
    if (!state) continue;
    if (!first) first = state;
    if (uid && state.devices.some((d) => d.uid === uid)) return { state, source: key };
  }
  return { state: uid ? null : first, source: null, any: first };
}

function domDevice(uid) {
  if (!uid) return null;
  return [...document.querySelectorAll('.dev[data-uid]')].find((el) => el.dataset.uid === uid) || null;
}

function groupPorts(model, dir) {
  const groups = [];
  for (const p of (model.ports || []).filter((x) => x.dir === dir)) {
    let group = groups.find((g) => g.type === p.type);
    if (!group) {
      group = { type: p.type, ports: [] };
      groups.push(group);
    }
    group.ports.push(p);
  }
  return groups;
}

function portGroupsHtml(model, dir) {
  const groups = groupPorts(model, dir);
  if (!groups.length) return `<p class="oix-empty">${t('inspector.noPorts')}</p>`;
  return groups.map((g) => {
    const req = g.ports.filter((p) => p.req).length;
    return `<h4><span class="oix-dot" style="--c:${esc(portColor(g.type))};display:inline-block;vertical-align:middle;margin-right:5px"></span>${esc(portLabel(g.type))} ×${g.ports.length}${req ? ` <span class="oix-req">${req === g.ports.length ? t('inspector.required') : `${req} ${t('inspector.requiredMany')}`}</span>` : ''}</h4>
      ${g.ports.map((p) => `<div class="oix-port"><span class="oix-dot" style="--c:${esc(portColor(p.type))}"></span><b>${esc(p.label || portLabel(p.type))}</b><span class="x">${p.dir === 'in' ? t('inspector.input') : t('inspector.output')}${p.req ? ` · ${t('inspector.powers')}` : ''}</span></div>`).join('')}`;
  }).join('');
}

function deviceName(state, uid) {
  const d = state?.devices?.find((x) => x.uid === uid);
  return d ? (CATALOG[d.type]?.name || d.type) : uid;
}

function connectionsHtml(state, uid, model) {
  if (!state) {
    return `<section class="oix-panel full"><h3>${t('inspector.connections')}</h3><p class="oix-empty">${t('inspector.benchUnavailableFull')}</p></section>`;
  }
  const cables = Array.isArray(state.cables) ? state.cables : [];
  const incoming = cables.filter((c) => c.to?.uid === uid);
  const outgoing = cables.filter((c) => c.from?.uid === uid);
  const portName = (id) => model.ports?.find((p) => p.id === id)?.label || id;
  const line = (c, dir) => {
    const own = dir === 'in' ? c.to : c.from;
    const other = dir === 'in' ? c.from : c.to;
    const arrow = dir === 'in' ? '←' : '→';
    return `<li><span class="k">${esc(portName(own.port))}</span> ${arrow} <b>${esc(deviceName(state, other.uid))}</b> <em>${esc(portLabel(c.type))}</em></li>`;
  };
  const inList = incoming.length
    ? `<ul class="oix-conn">${incoming.map((c) => line(c, 'in')).join('')}</ul>`
    : `<p class="oix-empty">${t('inspector.noIncoming')}</p>`;
  const outList = outgoing.length
    ? `<ul class="oix-conn">${outgoing.map((c) => line(c, 'out')).join('')}</ul>`
    : `<p class="oix-empty">${t('inspector.noOutgoing')}</p>`;
  let pending = '';
  try {
    const active = computeActive(CATALOG, expand(state));
    const falta = missing(CATALOG, state, uid, active);
    if (falta.length) pending = `<p class="oix-note bad" id="oixMissing">${t('inspector.toActivate')} ${falta.map(esc).join(' · ')}</p>`;
  } catch {}
  return `<section class="oix-panel full"><h3>${t('inspector.benchConnections')}</h3>
    <h4>${t('inspector.inputsConnected')}</h4>${inList}
    <h4>${t('inspector.outputsConnected')}</h4>${outList}
    ${pending}</section>`;
}

function renderEmpty(message) {
  return `<header class="oix-head"><p class="cl">${t('inspector.title')}</p><h2 id="oixTitle">${t('inspector.notFound')}</h2></header>
    <p class="oix-desc">${esc(message)}</p>
    <div class="oix-foot"><button class="btn" id="oixClose" type="button">${t('act.close')}</button></div>`;
}

export function openInspector(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const modal = ensureModal();
  const sheet = document.getElementById('oixSheet');
  const uid = typeof opts.uid === 'string' ? opts.uid : null;
  const bench = uid ? benchState(uid) : { state: null, source: null };
  const state = opts.state?.devices ? opts.state : bench.state;
  const device = uid && state?.devices ? state.devices.find((d) => d.uid === uid) : null;
  const type = opts.type || device?.type || null;
  const model = type ? CATALOG[type] : null;

  lastFocus = document.activeElement;
  if (!model) {
    sheet.innerHTML = renderEmpty(uid
      ? `${t('inspector.notFoundMsg', { uid })}`
      : t('inspector.provideType'));
    modal.classList.add('show');
    bindClose();
    sheet.focus();
    return;
  }

  const dept = departmentById(model.department);
  const cat = categoryById(model.department, model.category);
  const crumb = [dept?.name, cat?.name, model.subcategory].filter(Boolean).join(' › ') || model.cat || '';
  const dom = uid && !device ? domDevice(uid) : null;
  let active = null;
  if (device && state) {
    try { active = computeActive(CATALOG, expand(state)).get(uid) === true; } catch { active = null; }
  } else if (dom) {
    active = !dom.classList.contains('off');
  }

  const stateText = device
    ? (active === null ? t('inspector.indeterminate') : active ? t('inspector.activeBench') : t('inspector.inactiveBench'))
    : dom ? (active ? t('inspector.activeBench') : t('inspector.inactiveBench')) : '';
  const stateCls = active === null ? '' : active ? 'on' : 'off';
  const stateBlock = uid
    ? `<div class="oix-state ${stateCls}" id="oixState" data-active="${active === null ? 'unknown' : active}">
        <span class="dot" aria-hidden="true"></span><b>${esc(stateText || t('inspector.benchUnavailable'))}</b>
        ${device ? `<span>uid: ${esc(uid)}</span>` : dom ? `<span>uid: ${esc(uid)}</span>` : ''}
      </div>`
    : '';
  const note = uid && !device && !dom
    ? `<p class="oix-note" id="oixNotFound">${t('inspector.notOnBench')}</p>`
    : uid && !device && dom
      ? `<p class="oix-note" id="oixNotFound">${t('inspector.domOnly')}</p>`
      : '';

  const roles = (model.roles || []).length
    ? `<div class="oix-badges">${model.roles.map((r) => `<span class="oix-badge">${esc(r)}</span>`).join('')}</div>`
    : `<p class="oix-empty">${t('inspector.noRole')}</p>`;

  const capacity = model.capacity ? esc(model.capacity) : t('inspector.notApplicable');
  const price = model.fixed ? t('inspector.fixedLocal') : money(model.price);

  sheet.innerHTML = `<header class="oix-head">
      <p class="cl">${t('inspector.title')}</p>
      <h2 id="oixTitle">${esc(model.name)}</h2>
      <p class="oix-crumb">${esc(crumb)}</p>
    </header>
    <div class="oix-badges">
      <span class="oix-badge tier">${esc(model.tier || t('inspector.noTier'))}</span>
      ${model.fixed ? '<span class="oix-badge">fixo do local</span>' : ''}
      <span class="oix-badge">${esc(model.kind === 'professional' ? t('inspector.crew') : model.kind === 'support' ? t('inspector.support') : model.kind === 'consumable' ? t('inspector.consumable') : t('inspector.equipment'))}</span>
    </div>
    <p class="oix-desc">${esc(model.desc || t('inspector.noDescription'))}</p>
    <div class="oix-grid">
      <div class="oix-fact"><span>${t('inspector.department')}</span><b>${esc(dept?.name || '—')}</b></div>
      <div class="oix-fact"><span>${t('inspector.category')}</span><b>${esc(cat?.name || '—')}</b></div>
      <div class="oix-fact"><span>${t('inspector.subcategory')}</span><b>${esc(model.subcategory || '—')}</b></div>
      <div class="oix-fact"><span>${t('inspector.capacity')}</span><b>${capacity}</b></div>
      <div class="oix-fact"><span>${t('inspector.priceDaily')}</span><b>${esc(price)}</b></div>
    </div>
    ${stateBlock}
    ${note}
    <section class="oix-panel full"><h3>${t('inspector.roles')}</h3>${roles}</section>
    <div class="oix-secs">
      <section class="oix-panel"><h3>${t('inspector.inputs')}</h3><p class="oix-empty">${t('inspector.groupedPorts')}</p>${portGroupsHtml(model, 'in')}</section>
      <section class="oix-panel"><h3>${t('inspector.outputs')}</h3><p class="oix-empty">${t('inspector.groupedPorts')}</p>${portGroupsHtml(model, 'out')}</section>
    </div>
    ${uid ? connectionsHtml(device ? state : null, uid, model) : ''}
    <div class="oix-foot"><button class="btn" id="oixClose" type="button">${icon('check', 18)} ${t('act.close')}</button></div>`;

  modal.classList.add('show');
  bindClose();
  sheet.focus();
}

function bindClose() {
  const btn = document.getElementById('oixClose');
  if (btn) btn.onclick = closeInspector;
}

export function closeInspector() {
  const modal = document.getElementById(MODAL_ID);
  if (!modal || !modal.classList.contains('show')) return;
  modal.classList.remove('show');
  if (lastFocus?.isConnected && typeof lastFocus.focus === 'function') {
    try { lastFocus.focus(); } catch {}
  } else {
    try { document.getElementById('bEncy')?.focus(); } catch {}
  }
  lastFocus = null;
}

function onKeydown(e) {
  if (!isOpen()) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    closeInspector();
    return;
  }
  if (e.key !== 'Tab') return;
  const modal = document.getElementById(MODAL_ID);
  const focusable = [...modal.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!focusable.length) { e.preventDefault(); document.getElementById('oixSheet')?.focus(); return; }
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === document.getElementById('oixSheet'))) {
    e.preventDefault(); last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault(); first.focus();
  }
}

document.addEventListener('keydown', onKeydown, true);

if (typeof window !== 'undefined') window.OnAirInspector = { open: openInspector };
