// Organização visual de cabos: dobras, chicote e etiquetas.
// A topologia lógica (S.cables) não é alterada: o desenho vive em S.cableDraw
// (contrato CABLE_DRAW_CONTRACT), ao lado da bancada e não dentro do cabo.
import { PORTS } from '../data/ports.js';
import { tx, t, lang } from '../i18n/i18n.js';

export const CABLE_TOOLS_CONTRACT = 'onair.cable.tools/2';
export const CABLE_DRAW_CONTRACT = 'onair.cable.draw/1';
const SVG_NS = 'http://www.w3.org/2000/svg';
const isNum = (v) => Number.isFinite(Number(v));
const pair = (v) => Array.isArray(v) && v.length >= 2 && isNum(v[0]) && isNum(v[1]);

// Contrato persistido na bancada (save.state.cableDraw):
//   { v: 1, bends: { [cableId]: [x, y] }, lanes: { [cableId]: inteiro },
//     tools: { folds, harness, labels } }
// Normaliza lixo de saves antigos e descarta chaves de cabos que não existem mais.
export function normalizeCableDraw(raw, cableIds = null, bounds = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const keep = (id) => !cableIds || cableIds.has(id);
  const clamp = (v, max) => Math.max(0, Math.min(Number.isFinite(max) ? max : 1e9, Math.round(Number(v))));
  const bends = {};
  for (const [id, p] of Object.entries(src.bends && typeof src.bends === 'object' ? src.bends : {})) {
    if (keep(id) && pair(p)) bends[id] = [clamp(p[0], bounds.w), clamp(p[1], bounds.h)];
  }
  const lanes = {};
  for (const [id, n] of Object.entries(src.lanes && typeof src.lanes === 'object' ? src.lanes : {})) {
    if (keep(id) && isNum(n)) lanes[id] = Math.max(0, Math.floor(Number(n)));
  }
  const tools = src.tools && typeof src.tools === 'object' ? src.tools : {};
  return { v: 1, bends, lanes, tools: { folds: !!tools.folds, harness: !!tools.harness, labels: !!tools.labels } };
}

export function mountCableTools({ doc = globalThis.document, host = null, barHost = host,
  getCables = () => [], getDraw = () => ({}), updateDraw = () => {} } = {}) {
  if (!doc || !host) return { destroy: () => {} };
  const bar = doc.createElement('div');
  bar.className = 'cablebar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('data-i18n-attr', 'aria-label:cable.tools');
  bar.setAttribute('aria-label', t('cable.tools'));
  const overlay = doc.createElementNS(SVG_NS, 'svg');
  overlay.id = 'cableOverlay';
  overlay.setAttribute('aria-hidden', 'true');
  // A barra fica no palco (#stage), fora do #board: os cards nunca passam por cima dela.
  barHost.prepend(bar);
  host.appendChild(overlay);

  const tools = () => normalizeCableDraw(getDraw()).tools;
  const buttonEls = new Map();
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
    b.setAttribute('aria-pressed', String(tools()[id]));
    const fn = () => {
      const on = tools()[id];
      // O contrato fica no save da bancada, não no DOM: recarregar mantém o modo ligado.
      updateDraw((d) => { d.tools = { ...normalizeCableDraw(d).tools, [id]: !on }; });
    };
    b.addEventListener('click', fn);
    handlers.push([b, fn]);
    buttonEls.set(id, b);
    bar.appendChild(b);
  }

  // Ponto sobre o traço real do cabo (o mesmo path de #wires), não o meio entre os cards.
  function wirePath(id) {
    return doc.getElementById('wires')?.querySelector(`path[data-cable="${CSS.escape(id)}"]`) || null;
  }
  function anchorOn(pathEl, frac = 0.5) {
    if (!pathEl?.getTotalLength) return null;
    const len = pathEl.getTotalLength();
    if (!(len > 0)) return null;
    const at = Math.max(0, Math.min(1, frac)), pos = len * at;
    const p = pathEl.getPointAtLength(pos);
    const q = pathEl.getPointAtLength(Math.min(len, pos + 2));
    const r = pathEl.getPointAtLength(Math.max(0, pos - 2));
    const dx = q.x - r.x, dy = q.y - r.y, n = Math.hypot(dx, dy) || 1;
    // Normal do trecho: a etiqueta fica 9 px ao lado do cabo, nunca atrás do cabeçalho do card.
    return { x: p.x - (dy / n) * 9, y: p.y - (dx / n) * 9 };
  }
  // Em feixe, cada trilha desloca a etiqueta ao longo do cabo para não empilhar rótulos.
  const laneShift = (lane) => (Number.isFinite(lane) ? ((lane % 5) - 2) * 0.06 : 0);

  function paint() {
    const draw = normalizeCableDraw(getDraw());
    const cables = getCables();
    overlay.replaceChildren();
    for (const [id, b] of buttonEls) b.setAttribute('aria-pressed', String(draw.tools[id]));
    // Sem viewBox: o SVG ocupa exatamente o #board (inset:0), então 1 unidade = 1 px da bancada
    // e a altura dinâmica do board (fitBoard) não precisa ser repetida aqui.
    for (const c of cables) {
      const pathEl = wirePath(c.id), bend = draw.bends[c.id];
      if (draw.tools.folds) {
        // Faixa invisivel sobre o traco do cabo: com a ferramenta ligada, o clique cria/move a dobra
        // em vez de remover o cabo (o desenho do cabo ja existe em #wires).
        if (pathEl) {
          const hit = pathEl.cloneNode(false);
          hit.setAttribute('class', 'cable-hit');
          overlay.appendChild(hit);
        }
        if (bend) {
          const dot = doc.createElementNS(SVG_NS, 'circle');
          dot.setAttribute('cx', String(bend[0])); dot.setAttribute('cy', String(bend[1]));
          dot.setAttribute('r', '8'); dot.setAttribute('class', 'cable-fold');
          dot.dataset.cable = c.id;
          overlay.appendChild(dot);
        }
      }
      if (draw.tools.labels) {
        const at = anchorOn(pathEl, 0.5 + laneShift(draw.lanes[c.id]));
        if (!at) continue;
        const label = doc.createElementNS(SVG_NS, 'text');
        label.setAttribute('x', String(at.x)); label.setAttribute('y', String(at.y));
        label.setAttribute('text-anchor', 'middle'); label.setAttribute('dominant-baseline', 'central');
        label.setAttribute('class', 'cable-label');
        label.textContent = tx(PORTS[c.type]?.label, lang()) || c.type;
        overlay.appendChild(label);
      }
    }
  }

  function onClick(e) {
    // O clique tambem chega no board (que remove cabos): a ferramenta de dobras responde primeiro.
    if (!normalizeCableDraw(getDraw()).tools.folds) return;
    const el = e.target.closest?.('[data-cable]');
    if (!el) return;
    e.stopPropagation();
    const id = el.dataset.cable;
    if (!getCables().some((c) => c.id === id)) return;
    if (el.classList.contains('cable-fold')) updateDraw((d) => { delete d.bends[id]; });
    else {
      // Tela -> bancada pela matriz do próprio SVG (cobre CSS, zoom e rolagem).
      const m = overlay.getScreenCTM();
      if (!m) return;
      const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      const x = Math.round(q.x), y = Math.round(q.y);
      updateDraw((d) => { d.bends[id] = [x, y]; });
    }
  }
  overlay.addEventListener('click', onClick);
  paint();
  return {
    contract: CABLE_TOOLS_CONTRACT,
    drawContract: CABLE_DRAW_CONTRACT,
    state: () => normalizeCableDraw(getDraw()).tools,
    paint,
    addBend: (cableId, x, y) => {
      if (!getCables().some((k) => k.id === cableId)) return false;
      updateDraw((d) => { d.bends[cableId] = [Math.round(x), Math.round(y)]; });
      return true;
    },
    destroy: () => { overlay.removeEventListener('click', onClick); bar.remove(); overlay.remove();
      for (const [b, fn] of handlers) b.removeEventListener('click', fn); },
  };
}
