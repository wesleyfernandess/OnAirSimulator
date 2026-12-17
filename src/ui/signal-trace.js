// Rastreador de sinal: mostra o caminho real de uma fonte até a internet.
import { CATALOG } from '../data/equipment.js';
import { PORTS, carriesProgram } from '../data/ports.js';
import { computeActive, missing } from '../engine/graph.js';
import { t, tx, lang } from '../i18n/i18n.js';

export const TRACE_CONTRACT = 'onair.signal.trace/1';
const ID = 'onair-signal-trace';
let lastFocus = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nameOf = (d) => tx(CATALOG[d?.type]?.name, lang()) || d?.type || '?';

export function tracePath(state, uid) {
  const active = computeActive(CATALOG, state);
  const internet = new Set(state.devices.filter((d) => (CATALOG[d.type]?.roles || []).includes('internet')).map((d) => d.uid));
  const queue = [[uid]], seen = new Set([uid]);
  while (queue.length) {
    const path = queue.shift();
    const current = path[path.length - 1];
    if (internet.has(current)) return { path, active, internet };
    for (const c of state.cables) {
      const next = c.from.uid === current ? c.to.uid : c.to.uid === current ? c.from.uid : null;
      if (!next || seen.has(next) || !carriesProgram(c.type)) continue;
      if (!active.get(current) || !active.get(next)) continue;
      seen.add(next);
      queue.push([...path, next]);
    }
  }
  return { path: [], active, internet };
}

export function openSignalTrace({ uid = null, state = null, doc = globalThis.document } = {}) {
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
  const options = state.devices.filter((d) => (CATALOG[d.type]?.roles || []).some((r) => ['camera', 'mixer', 'internet', 'mic'].includes(r)));
  const selected = options.find((d) => d.uid === uid) || options[0];
  const list = doc.createElement('select');
  list.setAttribute('aria-label', t('trace.source'));
  for (const d of options) {
    const o = doc.createElement('option');
    o.value = d.uid;
    o.textContent = nameOf(d);
    list.appendChild(o);
  }
  if (selected) list.value = selected.uid;
  body.replaceChildren(list);

  function draw() {
    const d = state.devices.find((x) => x.uid === list.value);
    if (!d) return;
    const { path, active } = tracePath(state, d.uid);
    const out = doc.createElement('div');
    out.className = 'trace-result';
    if (!path.length) {
      const miss = missing(CATALOG, state, d.uid, active);
      out.innerHTML = '<p class="trace-fail">' + esc(t('trace.noPath')) + '</p>' +
        (miss.length ? '<ul>' + miss.map((m) => '<li>' + esc(m.msg || m) + '</li>').join('') + '</ul>' : '');
    } else {
      out.innerHTML = '<p class="trace-ok">' + esc(t('trace.pathFound')) + '</p><ol>' +
        path.map((u) => {
          const dev = state.devices.find((x) => x.uid === u);
          return '<li>' + esc(nameOf(dev)) + (active.get(u) ? '' : ' · ' + esc(t('trace.inactive'))) + '</li>';
        }).join('') + '</ol>';
    }
    body.appendChild(out);
    doc.querySelectorAll('#board .dev').forEach((el) => {
      el.classList.toggle('trace-node', path.includes(el.dataset.uid));
    });
    doc.querySelectorAll('#wires [data-cable]').forEach((el) => {
      const c = state.cables.find((k) => k.id === el.dataset.cable);
      const hit = c && path.some((u, i) => i + 1 < path.length &&
        ((c.from.uid === u && c.to.uid === path[i + 1]) || (c.to.uid === u && c.from.uid === path[i + 1])));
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
document.addEventListener('keydown', onKeydown, true);
