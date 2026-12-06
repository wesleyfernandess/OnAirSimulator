// Organização visual de cabos: dobras, chicote e etiquetas.
// A topologia lógica (S.cables) não é alterada — apenas metadados de desenho.
import { PORTS } from '../data/ports.js';
import { tx, t, lang } from '../i18n/i18n.js';

export const CABLE_TOOLS_CONTRACT = 'onair.cable.tools/1';
const SVG_NS = 'http://www.w3.org/2000/svg';

export function mountCableTools({ doc = globalThis.document, host = null,
  getDevices = () => [], getCables = () => [], onChange = () => {} } = {}) {
  if (!doc || !host) return { destroy: () => {} };
  const bar = doc.createElement('div');
  bar.className = 'cablebar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', t('cable.tools'));
  const overlay = doc.createElementNS(SVG_NS, 'svg');
  overlay.id = 'cableOverlay';
  overlay.setAttribute('aria-hidden', 'true');
  host.appendChild(bar);
  host.appendChild(overlay);

  const state = { folds: true, harness: false, labels: false };
  const buttons = [
    ['folds', 'cable.folds'], ['harness', 'cable.harness'], ['labels', 'cable.labels'],
  ];
  const handlers = [];
  for (const [id, key] of buttons) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.dataset.cableTool = id;
    b.textContent = t(key);
    b.setAttribute('aria-pressed', String(state[id]));
    const fn = () => { state[id] = !state[id]; b.setAttribute('aria-pressed', String(state[id])); paint(); };
    b.addEventListener('click', fn);
    handlers.push([b, fn]);
    bar.appendChild(b);
  }

  function midpoint(c, devices) {
    const a = devices.find((d) => d.uid === c.from?.uid);
    const b = devices.find((d) => d.uid === c.to?.uid);
    if (!a || !b) return null;
    const shift = state.harness ? 18 : 0;
    return [((Number(a.x) || 0) + (Number(b.x) || 0)) / 2 + shift,
      ((Number(a.y) || 0) + (Number(b.y) || 0)) / 2 - shift];
  }

  function paint() {
    const devices = getDevices(), cables = getCables();
    overlay.replaceChildren();
    overlay.setAttribute('viewBox', '0 0 2200 1500');
    for (const c of cables) {
      const p = c.bend || midpoint(c, devices);
      if (!p) continue;
      if (state.folds && c.bend) {
        const dot = doc.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('cx', String(p[0])); dot.setAttribute('cy', String(p[1]));
        dot.setAttribute('r', '8'); dot.setAttribute('class', 'cable-fold');
        dot.dataset.cable = c.id;
        overlay.appendChild(dot);
      }
      if (state.labels) {
        const label = doc.createElementNS(SVG_NS, 'text');
        label.setAttribute('x', String(p[0] + 12)); label.setAttribute('y', String(p[1] - 10));
        label.setAttribute('class', 'cable-label');
        label.textContent = tx(PORTS[c.type]?.label, lang()) || c.type;
        overlay.appendChild(label);
      }
    }
  }

  function onClick(e) {
    const dot = e.target.closest?.('[data-cable]');
    if (!dot || !state.folds) return;
    const cable = getCables().find((c) => c.id === dot.dataset.cable);
    if (!cable) return;
    delete cable.bend;
    onChange(); paint();
  }
  overlay.addEventListener('click', onClick);
  paint();
  return {
    contract: CABLE_TOOLS_CONTRACT,
    state: () => ({ ...state }),
    paint,
    addBend: (cableId, x, y) => {
      const c = getCables().find((k) => k.id === cableId);
      if (!c) return false;
      c.bend = [Math.round(x), Math.round(y)];
      onChange(); paint(); return true;
    },
    destroy: () => { overlay.removeEventListener('click', onClick); bar.remove(); overlay.remove();
      for (const [b, fn] of handlers) b.removeEventListener('click', fn); },
  };
}
