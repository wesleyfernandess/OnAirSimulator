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
  bar.setAttribute('data-i18n-attr', 'aria-label:cable.tools');
  bar.setAttribute('aria-label', t('cable.tools'));
  const overlay = doc.createElementNS(SVG_NS, 'svg');
  overlay.id = 'cableOverlay';
  overlay.setAttribute('aria-hidden', 'true');
  host.appendChild(bar);
  host.appendChild(overlay);

  const state = { folds: false, harness: false, labels: false };
  const buttons = [
    ['folds', 'cable.folds'], ['harness', 'cable.harness'], ['labels', 'cable.labels'],
  ];
  const handlers = [];
  for (const [id, key] of buttons) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.dataset.cableTool = id;
    b.dataset.i18n = key;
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
    return [((Number(a.x) || 0) + (Number(b.x) || 0)) / 2,
      ((Number(a.y) || 0) + (Number(b.y) || 0)) / 2];
  }

  function paint() {
    const devices = getDevices(), cables = getCables();
    const wires = doc.getElementById('wires');
    overlay.replaceChildren();
    overlay.setAttribute('viewBox', '0 0 2200 1500');
    for (const c of cables) {
      const mid = c.bend || midpoint(c, devices);
      if (!mid) continue;
      if (state.folds) {
        // Faixa invisivel sobre o traco do cabo: com a ferramenta ligada, o clique cria/move a dobra
        // em vez de remover o cabo (o desenho do cabo ja existe em #wires).
        const d = wires?.querySelector(`path[data-cable="${c.id}"]`)?.getAttribute('d');
        if (d) {
          const hit = doc.createElementNS(SVG_NS, 'path');
          hit.setAttribute('d', d); hit.setAttribute('class', 'cable-hit'); hit.dataset.cable = c.id;
          overlay.appendChild(hit);
        }
        if (c.bend) {
          const dot = doc.createElementNS(SVG_NS, 'circle');
          dot.setAttribute('cx', String(mid[0])); dot.setAttribute('cy', String(mid[1]));
          dot.setAttribute('r', '8'); dot.setAttribute('class', 'cable-fold');
          dot.dataset.cable = c.id;
          overlay.appendChild(dot);
        }
      }
      if (state.labels) {
        const shift = state.harness ? 18 : 0;
        const label = doc.createElementNS(SVG_NS, 'text');
        label.setAttribute('x', String(mid[0] + 12 + shift)); label.setAttribute('y', String(mid[1] - 10 - shift));
        label.setAttribute('class', 'cable-label');
        label.textContent = tx(PORTS[c.type]?.label, lang()) || c.type;
        overlay.appendChild(label);
      }
    }
  }

  function onClick(e) {
    // O clique tambem chega no board (que remove cabos): a ferramenta de dobras responde primeiro.
    if (!state.folds) return;
    const el = e.target.closest?.('[data-cable]');
    if (!el) return;
    e.stopPropagation();
    const cable = getCables().find((c) => c.id === el.dataset.cable);
    if (!cable) return;
    if (el.classList.contains('cable-fold')) delete cable.bend;
    else {
      // Coordenada do clique no mesmo sistema do board (viewBox 1:1 com #board).
      const r = overlay.getBoundingClientRect(), vb = overlay.viewBox.baseVal;
      const x = vb.x + (e.clientX - r.left) * (r.width ? vb.width / r.width : 1);
      const y = vb.y + (e.clientY - r.top) * (r.height ? vb.height / r.height : 1);
      cable.bend = [Math.round(x), Math.round(y)];
    }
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
