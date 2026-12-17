// Guias magnéticas e snap inteligente da bancada 2D.
// Contrato puro: detecta alinhamentos de bordas/centros e espaçamento uniforme.
// Nenhuma função aqui toca o DOM; a camada visual vive em src/ui/magnetic-guides.js.
import { CATALOG } from '../data/equipment.js';

export const MAGNETIC_CONTRACT = 'onair.magnetic.guides/1';
export const GRID = 20;
export const DEFAULT_TOLERANCE = 7;

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const boxOf = (d, sizes) => {
  const s = sizes?.[d.uid] || {};
  return {
    uid: d.uid,
    x: num(d.x), y: num(d.y),
    w: num(s.w) || num(d.w) || 210,
    h: num(s.h) || num(d.h) || 60 + 30 * (CATALOG[d.type]?.ports?.length || 0),
  };
};

// Candidatos de alinhamento: borda esquerda/direita/topo/base e centros.
// Cada candidato devolve o deslocamento necessário para alinhar `moving`.
function candidates(moving, other, axis) {
  const m = axis === 'x' ? moving : { ...moving, x: moving.y, w: moving.h };
  const o = axis === 'x' ? other : { ...other, x: other.y, w: other.h };
  return [
    { kind: axis === 'x' ? 'left' : 'top', delta: o.x - m.x, at: o.x },
    { kind: axis === 'x' ? 'right' : 'bottom', delta: o.x + o.w - (m.x + m.w), at: o.x + o.w - m.w },
    { kind: 'center', delta: o.x + o.w / 2 - (m.x + m.w / 2), at: o.x + o.w / 2 - m.w / 2 },
  ];
}

function bestAxis(moving, others, axis, tolerance) {
  let best = null;
  for (const o of others) {
    if (o.uid === moving.uid) continue;
    for (const c of candidates(moving, o, axis)) {
      const d = Math.abs(c.delta);
      if (d <= tolerance && (!best || d < best.distance)) best = { ...c, distance: d, uid: o.uid };
    }
  }
  return best;
}

// Espaçamento uniforme: `moving` fica entre dois vizinhos da mesma faixa.
function spacing(moving, others, axis, tolerance) {
  const size = axis === 'x' ? 'w' : 'h';
  const start = axis === 'x' ? 'x' : 'y';
  const cross = axis === 'x' ? 'y' : 'x';
  const crossSize = axis === 'x' ? 'h' : 'w';
  const mid = moving[cross] + moving[crossSize] / 2;
  const row = others.filter((o) => o.uid !== moving.uid &&
    Math.abs(o[cross] + o[crossSize] / 2 - mid) <= Math.max(o[crossSize], moving[crossSize]))
    .sort((a, b) => a[start] - b[start]);
  for (let i = 0; i < row.length - 1; i++) {
    const a = row[i], b = row[i + 1];
    const aEnd = a[start] + a[size], bStart = b[start];
    if (moving[start] <= aEnd || moving[start] + moving[size] >= bStart) continue;
    const wanted = aEnd + Math.max(0, (bStart - aEnd - moving[size]) / 2);
    const delta = wanted - moving[start];
    if (Math.abs(delta) <= tolerance * 2) {
      return { kind: 'spacing', delta, at: wanted, distance: Math.abs(delta), uid: b.uid };
    }
  }
  return null;
}

/**
 * Calcula a posição magnética. `zoom` ajusta a tolerância em pixels do board.
 * `suspend` (Alt) desliga apenas o magnetismo; o snap à grade permanece.
 */
export function snapPosition({ moving, others = [], tolerance = DEFAULT_TOLERANCE,
  zoom = 1, enabled = true, suspend = false, sizes = null } = {}) {
  const m = boxOf(moving, sizes);
  const list = others.map((o) => boxOf(o, sizes));
  const tol = tolerance / Math.max(0.25, num(zoom) || 1);
  const guides = [];
  let x = m.x, y = m.y;
  if (enabled && !suspend) {
    for (const axis of ['x', 'y']) {
      const g = bestAxis(m, list, axis, tol) || spacing(m, list, axis, tol);
      if (g) {
        if (axis === 'x') x = Math.round(m.x + g.delta); else y = Math.round(m.y + g.delta);
        guides.push({ axis, position: g.at, kind: g.kind, uid: g.uid });
      }
    }
  }
  // Snap à grade é recurso separado: continua mesmo quando o magnetismo é suspenso.
  if (!guides.some((g) => g.axis === 'x')) x = Math.round(x / GRID) * GRID;
  if (!guides.some((g) => g.axis === 'y')) y = Math.round(y / GRID) * GRID;
  return { x, y, guides, snapped: guides.length > 0 };
}

export const stabilize = (state) => state;
