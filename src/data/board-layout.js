// Organização espacial pura da bancada: alinhamento, distribuição e quatro modos de layout.
// Nenhuma função aqui toca DOM ou altera o estado canônico; devolve apenas posições.
import { CATALOG } from '../data/equipment.js';

export const LAYOUT_CONTRACT = 'onair.board.layout/1';
export const STAGES = ['source', 'processing', 'mix', 'distribution', 'destination', 'support'];
export const GAP = 28;
export const BOARD = { w: 2200, h: 1500 };

const lower = (s) => String(s ?? '').toLowerCase();

export function stageOf(type, catalog = CATALOG) {
  const e = catalog[type] || {};
  const roles = (e.roles || []).map(lower);
  const cat = lower(e.cat);
  const sub = lower(e.subcategory?.pt);
  if (roles.some((r) => ['camera', 'microphone', 'mic', 'source', 'audio-source'].includes(r))) return 'source';
  if (roles.some((r) => ['switcher', 'mixer', 'replay', 'graphics', 'director', 'control'].includes(r))) return 'mix';
  if (roles.some((r) => ['monitor', 'display', 'recorder', 'server', 'speaker', 'destination', 'playback'].includes(r))) return 'destination';
  if (roles.some((r) => ['converter', 'capture', 'distributor', 'splitter', 'encoder', 'decoder',
    'stream', 'network', 'transmitter', 'router', 'processor', 'interface'].includes(r))) return 'distribution';
  if (/energia|suporte|ilumina/.test(cat) || roles.some((r) => ['tripod', 'power', 'lighting', 'support'].includes(r))) return 'support';
  if (/lente|microfone|camcorder|mirrorless/.test(sub)) return 'source';
  return 'processing';
}

const box = (d, sizes, catalog) => {
  const s = sizes?.[d.uid] || {};
  return {
    uid: d.uid,
    x: Number(d.x) || 0, y: Number(d.y) || 0,
    w: Number(s.w) || 210,
    h: Number(s.h) || 60 + 30 * (catalog[d.type]?.ports?.length || 0),
  };
};
const boxesOf = (devices, sizes, catalog) => devices.map((d) => box(d, sizes, catalog));
const rounded = (n) => Math.round(n * 100) / 100;

export function alignLayout(devices, mode, sizes = null, catalog = CATALOG) {
  const b = boxesOf(devices, sizes, catalog);
  if (!b.length) return [];
  const xs = b.map((o) => o.x), ys = b.map((o) => o.y);
  const right = Math.max(...b.map((o) => o.x + o.w)), bottom = Math.max(...b.map((o) => o.y + o.h));
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const cx = (minX + right) / 2, cy = (minY + bottom) / 2;
  return b.map((o) => ({
    uid: o.uid,
    x: rounded(mode === 'left' ? minX : mode === 'hcenter' ? cx - o.w / 2 : mode === 'right' ? right - o.w : o.x),
    y: rounded(mode === 'top' ? minY : mode === 'vcenter' ? cy - o.h / 2 : mode === 'bottom' ? bottom - o.h : o.y),
  }));
}

export function distributeLayout(devices, axis = 'x', sizes = null, catalog = CATALOG) {
  const b = boxesOf(devices, sizes, catalog).sort((a, c) => (axis === 'x' ? a.x - c.x : a.y - c.y));
  if (b.length < 2) return b.map(({ uid, x, y }) => ({ uid, x: rounded(x), y: rounded(y) }));
  const start = axis === 'x' ? 'x' : 'y', size = axis === 'x' ? 'w' : 'h';
  const first = b[0][start];
  const last = b[b.length - 1][start] + b[b.length - 1][size];
  const used = b.reduce((s, o) => s + o[size], 0);
  const gap = Math.max(12, (last - first - used) / (b.length - 1));
  let cursor = first;
  return b.map((o) => {
    const pos = { uid: o.uid, x: o.x, y: o.y };
    pos[start] = rounded(cursor); cursor += o[size] + gap;
    return pos;
  });
}

function clamp(x, y, o, board) {
  return {
    uid: o.uid,
    x: rounded(Math.max(0, Math.min((board || BOARD).w - o.w, Math.round(x)))),
    y: rounded(Math.max(0, Math.min((board || BOARD).h - o.h, Math.round(y)))),
  };
}

export function organizeLayout({ devices = [], catalog = CATALOG, sizes = null,
  mode = 'grid', gap = GAP, origin = null, board = BOARD } = {}) {
  const b = boxesOf(devices, sizes, catalog);
  if (!b.length) return [];
  const ordered = b.slice().sort((a, z) => {
    const sa = STAGES.indexOf(stageOf(devices.find((d) => d.uid === a.uid)?.type, catalog));
    const sz = STAGES.indexOf(stageOf(devices.find((d) => d.uid === z.uid)?.type, catalog));
    if (mode === 'workflow' && sa !== sz) return sa - sz;
    return a.y - z.y || a.x - z.x;
  });
  const ox = origin?.x ?? Math.min(...ordered.map((o) => o.x));
  const oy = origin?.y ?? Math.min(...ordered.map((o) => o.y));
  const out = [];

  if (mode === 'horizontal' || mode === 'vertical') {
    const start = mode === 'horizontal' ? 'x' : 'y';
    let cursor = start === 'x' ? ox : oy;
    for (const o of ordered) {
      const pos = { uid: o.uid, x: o.x, y: o.y };
      pos[start] = cursor;
      out.push(clamp(pos.x, pos.y, o, board));
      cursor += o[start === 'x' ? 'w' : 'h'] + gap;
    }
    return out;
  }

  if (mode === 'workflow') {
    let x = ox;
    for (const stage of STAGES) {
      const group = ordered.filter((o) => stageOf(devices.find((d) => d.uid === o.uid)?.type, catalog) === stage);
      if (!group.length) continue;
      const width = Math.max(...group.map((o) => o.w));
      let y = oy;
      for (const o of group) { out.push(clamp(x, y, o, board)); y += o.h + gap; }
      x += width + gap;
    }
    return out;
  }

  // Grade: larguras por coluna e alturas por linha usam as medidas reais dos cards.
  const cols = Math.max(1, Math.ceil(Math.sqrt(ordered.length)));
  const colW = [], rowH = [];
  ordered.forEach((o, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    colW[c] = Math.max(colW[c] || 0, o.w); rowH[r] = Math.max(rowH[r] || 0, o.h);
  });
  ordered.forEach((o, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const x = ox + colW.slice(0, c).reduce((s, w) => s + w + gap, 0);
    const y = oy + rowH.slice(0, r).reduce((s, h) => s + h + gap, 0);
    out.push(clamp(x, y, o, board));
  });
  return out;
}
