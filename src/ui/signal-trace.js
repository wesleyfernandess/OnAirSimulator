// Rastreador de sinal: mostra o caminho real de uma fonte até a internet.
import { CATALOG } from '../data/equipment.js';
import { carriesProgram } from '../data/ports.js';
import { computeActive, missing, onAir } from '../engine/graph.js';
import { engText } from './engmsg.js';
import { t, tx, lang } from '../i18n/i18n.js';

export const TRACE_CONTRACT = 'onair.signal.trace/1';
const ID = 'onair-signal-trace';
let lastFocus = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nameOf = (d) => tx(CATALOG[d?.type]?.name, lang()) || d?.type || '?';

// Equipamento que pode ser fonte de rastreio: tem porta de sinal de programa ou é a internet.
export const isTraceable = (type) => {
  const def = CATALOG[type];
  return !!def && ((def.roles || []).includes('internet') || def.ports.some((p) => carriesProgram(p.type)));
};

// Lista do seletor: todos os equipamentos de sinal, com número quando o nome repete.
export function traceSources(state) {
  const devices = state.devices.filter((d) => isTraceable(d.type));
  const total = new Map(), seen = new Map();
  for (const d of devices) { const n = nameOf(d); total.set(n, (total.get(n) || 0) + 1); }
  return devices.map((d) => {
    const n = nameOf(d), k = (seen.get(n) || 0) + 1;
    seen.set(n, k);
    return { uid: d.uid, name: total.get(n) > 1 ? `${n} (${k})` : n };
  });
}

// Último equipamento que o sinal alcança seguindo só a direção saída -> entrada
// (serve para dizer onde parou quando não chega na internet).
function furthest(state, uid, active) {
  const seen = new Set([uid]), queue = [uid];
  let last = uid;
  while (queue.length) {
    const u = queue.shift();
    last = u;
    for (const c of state.cables) {
      if (c.from.uid !== u || !carriesProgram(c.type) || seen.has(c.to.uid) || !active.get(c.to.uid)) continue;
      seen.add(c.to.uid);
      queue.push(c.to.uid);
    }
  }
  return last;
}

// Caminho de sinal de verdade: a mesma regra do motor (onAir: cabo de programa,
// só equipamento ativo, até a internet) e na direção do sinal (saída -> entrada);
// o onAir anda ao contrário (to -> from), por isso o caminho é reconstruído da fonte.
export function tracePath(state, uid) {
  const active = computeActive(CATALOG, state);
  const internet = new Set(state.devices.filter((d) => (CATALOG[d.type]?.roles || []).includes('internet')).map((d) => d.uid));
  const air = onAir(CATALOG, state, active);
  const queue = [[uid]], seen = new Set([uid]);
  while (queue.length) {
    const path = queue.shift();
    const current = path[path.length - 1];
    if (internet.has(current)) return { path, active, internet, stoppedAt: null };
    if (!air.has(current)) continue;
    for (const c of state.cables) {
      if (c.from.uid !== current || seen.has(c.to.uid) || !carriesProgram(c.type) || !air.has(c.to.uid)) continue;
      seen.add(c.to.uid);
      queue.push([...path, c.to.uid]);
    }
  }
  const last = active.get(uid) ? furthest(state, uid, active) : null;
  return { path: [], active, internet, stoppedAt: last };
}

export function openSignalTrace({ uid = null, state = null, doc = globalThis.document, briefing = null } = {}) {
  if (!doc || !state) return null;
  lastFocus = doc.activeElement;
  let modal = doc.getElementById(ID);
  if (!modal) {
    modal = doc.createElement('div');
    modal.id = ID;
    modal.className = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'traceTitle');
    modal.innerHTML = '<div class="sheet"><header><h2 id="traceTitle"></h2></header><div id="traceBody"></div><footer><button type="button" id="traceClose"></button></footer></div>';
    doc.body.appendChild(modal);
  }
  doc.getElementById('traceTitle').textContent = t('trace.title');
  doc.getElementById('traceClose').textContent = t('act.close');
  doc.getElementById('traceClose').onclick = closeSignalTrace;
  modal.onclick = (e) => { if (e.target === modal) closeSignalTrace(); };

  const body = doc.getElementById('traceBody');
  const sources = traceSources(state);
  const selected = sources.find((o) => o.uid === uid) || sources[0];
  const list = doc.createElement('select');
  list.setAttribute('aria-label', t('trace.source'));
  for (const o of sources) {
    const opt = doc.createElement('option');
    opt.value = o.uid;
    opt.textContent = o.name;
    list.appendChild(opt);
  }
  if (selected) list.value = selected.uid;
  body.replaceChildren(list);

  function draw() {
    const d = state.devices.find((x) => x.uid === list.value);
    if (!d) return;
    const { path, active, stoppedAt } = tracePath(state, d.uid);
    const out = doc.createElement('div');
    out.className = 'trace-result';
    if (!path.length) {
      const miss = missing(CATALOG, state, d.uid, active);
      const stop = stoppedAt ? state.devices.find((x) => x.uid === stoppedAt) : null;
      out.innerHTML = '<p class="trace-fail">' + esc(t('trace.noPath')) + '</p>' +
        (stop ? '<p class="trace-stop">' + esc(t('trace.stoppedAt', { name: nameOf(stop) })) + '</p>' : '') +
        (miss.length ? '<ul>' + miss.map((m) => '<li>' + esc(engText(m, lang(), briefing)) + '</li>').join('') + '</ul>' : '');
    } else {
      out.innerHTML = '<p class="trace-ok">' + esc(t('trace.pathFound')) + '</p><ol>' +
        path.map((u) => {
          const dev = state.devices.find((x) => x.uid === u);
          return '<li>' + esc(nameOf(dev)) + (active.get(u) ? '' : ' · ' + esc(t('trace.inactive'))) + '</li>';
        }).join('') + '</ol>';
    }
    const old = body.querySelector('.trace-result');
    if (old) old.replaceWith(out); else body.appendChild(out);
    doc.querySelectorAll('#board .dev').forEach((el) => {
      el.classList.toggle('trace-node', path.includes(el.dataset.uid));
    });
    doc.querySelectorAll('#wires [data-cable]').forEach((el) => {
      const c = state.cables.find((k) => k.id === el.dataset.cable);
      const hit = c && path.some((u, i) => i + 1 < path.length && c.from.uid === u && c.to.uid === path[i + 1]);
      el.classList.toggle('trace-cable', Boolean(hit));
    });
  }
  list.onchange = draw;
  draw();
  modal.classList.add('show');
  list.focus();
  return modal;
}

export function closeSignalTrace() {
  const modal = globalThis.document?.getElementById(ID);
  if (!modal) return;
  modal.classList.remove('show');
  globalThis.document.querySelectorAll('.trace-node,.trace-cable').forEach((el) => el.classList.remove('trace-node', 'trace-cable'));
  if (lastFocus?.isConnected) lastFocus.focus();
  lastFocus = null;
}

// Escape fecha e Tab fica preso na janela (o app também escuta Escape: por isso capture + stop).
function onKeydown(e) {
  const modal = globalThis.document?.getElementById(ID);
  if (!modal?.classList.contains('show')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSignalTrace(); return; }
  if (e.key !== 'Tab') return;
  const list = [...modal.querySelectorAll('button:not([disabled]),select:not([disabled]),[href],input:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!list.length) { e.preventDefault(); return; }
  const first = list[0], last = list[list.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
if (globalThis.document) document.addEventListener('keydown', onKeydown, true);
