import { cableBendPoints, sameFlow, harnessOffset } from './board.js';

// Roteamento ortogonal dos cabos da bancada (módulo puro, sem DOM).
// routeCables(boxes, cables, opts) → Map(cableId → [{x,y}, …] | null)
//   boxes:  retângulos dos cards { id, x, y, w, h }
//   cables: { id, a: { x, y, side }, b: { x, y, side } }  (side = 'left' | 'right': lado do card onde fica a porta)
// Cada rota sai da porta para fora do card (stub), contorna todos os cards com margem e volta para a porta de destino,
// só com segmentos horizontais e verticais. Busca A* numa grade esparsa formada pelas bordas (com margem) dos cards,
// pelos meios dos corredores entre elas e pelas pontas dos stubs, com custo extra por curva.
// Depois, cabos que dividem o mesmo corredor são afastados lado a lado (sem invadir nenhum card).
// null = sem rota (caso degenerado): quem desenha cai para a curva.

const DEF = { margin: 10, stub: 16, spacing: 6, bend: 40, clear: 6, pad: 40 };
const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
const REV = [1, 0, 3, 2];
const outDir = (side) => (side === 'left' ? 1 : 0);

export function routeCables(boxes, cables, opts = {}) {
  const o = { ...DEF, ...opts };
  const out = new Map();
  if (!cables.length) return out;
  // Tenta com a margem pedida; se os cards estiverem colados demais, tenta com margem mínima.
  const grids = [o.margin, Math.min(o.margin, 3)].map((m) => baseGrid(boxes, cables, m, o));
  // Stubs de todas as portas ligadas: uma rota não corre por cima do stub de outro cabo.
  const stubs = cables.flatMap((c) => [c.a, c.b].map((p) => {
    const x2 = p.x + DX[outDir(p.side)] * o.stub;
    return { id: c.id, y: p.y, x0: Math.min(p.x, x2), x1: Math.max(p.x, x2) };
  }));
  const fixed = new Set(cables.filter((c) => cableBendPoints(c).length).map((c) => c.id));
  for (const c of cables) {
    let pts = null;
    if (fixed.has(c.id)) {
      // Dobra do usuário: a rota passa exatamente pelo ponto escolhido, em segmentos H/V.
      pts = routeThroughBends(c, o);
    } else {
      for (const g of grids) { pts = routeOne(g, c, o, stubs); if (pts) break; }
    }
    out.set(c.id, pts);
  }
  nudge(out, boxes, o, fixed);
  // Chicote é só desenho: desloca o miolo das rotas sem tocar nas portas nem no estado.
  return o.harness ? applyHarness(out, cables) : out;
}

/* ---------- dobras ajustáveis e chicote (#23) ---------- */
// Cabo com dobra ignora a grade: sai da porta, atravessa os pontos na ordem e entra na porta de destino.
// As duas pontas ficam exatamente onde estavam; a dobra principal não é afastada pelo `nudge`.
function routeThroughBends(c, o) {
  const stops = cableBendPoints(c);
  if (!stops.length) return null;
  const dirA = outDir(c.a.side), dirB = outDir(c.b.side);
  const sa = { x: c.a.x + DX[dirA] * o.stub, y: c.a.y };
  const sb = { x: c.b.x + DX[dirB] * o.stub, y: c.b.y };
  const way = [sa, ...stops, sb];
  const pts = [c.a, sa];
  for (let i = 1; i < way.length; i++) {
    const p = way[i - 1], q = way[i];
    if (i === 1) {
      // Ao sair da porta, nunca volta por cima do próprio stub.
      pts.push((q.x - p.x) * dirA >= 0 ? { x: q.x, y: p.y } : { x: p.x, y: q.y });
    } else if (i === way.length - 1) {
      // Ao entrar, o último trecho até a porta precisa chegar pelo lado de fora do card.
      pts.push((p.x - q.x) * dirB >= 0 ? { x: p.x, y: q.y } : { x: q.x, y: p.y });
    } else {
      pts.push({ x: q.x, y: p.y });
    }
    pts.push(q);
  }
  pts.push(c.b);
  return simplify(pts);
}

// Agrupa cabos do mesmo fluxo (paralelos ou em sequência) por união-find; a ordem é a de S.cables.
function flowGroups(cables) {
  const parent = cables.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < cables.length; i++) for (let j = i + 1; j < cables.length; j++) {
    if (sameFlow(cables[i], cables[j], cables)) parent[find(i)] = find(j);
  }
  const groups = new Map();
  cables.forEach((_, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(i);
  });
  return groups;
}

// Desloca só os pontos internos: as pontas (índices 0 e n-1) ficam fixas.
// Quando o deslocamento muda entre pontos consecutivos, insere um cotovelo para manter H/V.
function shiftInterior(pts, d, axis) {
  const n = pts.length;
  if (n < 3) return pts;
  const at = (i) => {
    const f = i === 0 || i === n - 1 ? 0 : 1;
    const p = pts[i];
    return axis === 'y' ? { x: p.x, y: p.y + d * f } : { x: p.x + d * f, y: p.y };
  };
  const out = [at(0)];
  for (let i = 1; i < n; i++) {
    const a = at(i - 1), b = at(i);
    if (Math.abs(a.x - b.x) > 0.01 && Math.abs(a.y - b.y) > 0.01) {
      const horiz = Math.abs(pts[i].y - pts[i - 1].y) < 0.01;
      out.push(horiz ? { x: b.x, y: a.y } : { x: a.x, y: b.y });
    }
    out.push(b);
  }
  return simplify(out);
}

// Eixo dominante do miolo da rota: chicote horizontal afasta em y, vertical afasta em x.
function harnessAxis(pts) {
  let h = 0, v = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = Math.abs(pts[i].x - pts[i - 1].x), dy = Math.abs(pts[i].y - pts[i - 1].y);
    if (dx >= dy) h += dx; else v += dy;
  }
  return h >= v ? 'y' : 'x';
}

function applyHarness(routes, cables) {
  const out = new Map(routes);
  for (const idxs of flowGroups(cables).values()) {
    idxs.forEach((idx, order) => {
      const c = cables[idx], pts = routes.get(c.id);
      if (!pts || cableBendPoints(c).length) return; // dobra do usuário não é deslocada
      const d = harnessOffset(order);
      if (d) out.set(c.id, shiftInterior(pts, d, harnessAxis(pts)));
    });
  }
  return out;
}

/* ---------- grade ---------- */
function uniq(arr) {
  arr.sort((p, q) => p - q);
  const r = [];
  for (const v of arr) if (!r.length || v - r[r.length - 1] > 0.5) r.push(v);
  return r;
}
function withMids(arr) {
  const r = [];
  for (let i = 0; i < arr.length; i++) {
    r.push(arr[i]);
    if (i + 1 < arr.length && arr[i + 1] - arr[i] > 8) r.push((arr[i] + arr[i + 1]) / 2);
  }
  return r;
}
function baseGrid(boxes, cables, m, o) {
  const inf = boxes.map((b) => ({ l: b.x - m, r: b.x + b.w + m, t: b.y - m, b: b.y + b.h + m }));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const b of inf) { x0 = Math.min(x0, b.l); x1 = Math.max(x1, b.r); y0 = Math.min(y0, b.t); y1 = Math.max(y1, b.b); }
  for (const c of cables) for (const p of [c.a, c.b]) {
    x0 = Math.min(x0, p.x - o.stub); x1 = Math.max(x1, p.x + o.stub); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
  }
  // Moldura externa: deixa contornar por fora de todos os cards, sem sair da bancada (coordenadas negativas).
  const fx0 = Math.max(2, x0 - o.pad), fy0 = Math.max(2, y0 - o.pad), fx1 = x1 + o.pad, fy1 = y1 + o.pad;
  const xs = withMids(uniq([fx0, fx1, ...inf.flatMap((b) => [b.l, b.r])].filter((v) => v >= fx0 && v <= fx1)));
  const ys = withMids(uniq([fy0, fy1, ...inf.flatMap((b) => [b.t, b.b])].filter((v) => v >= fy0 && v <= fy1)));
  return { inf, xs, ys };
}
// Primeiro índice com arr[i] >= v (busca binária).
function lower(arr, v) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < v) lo = mid + 1; else hi = mid; }
  return lo;
}
function insert(arr, v) {
  const i = lower(arr, v);
  if (i < arr.length && Math.abs(arr[i] - v) < 0.01) return arr;
  return [...arr.slice(0, i), v, ...arr.slice(i)];
}

/* ---------- A* de um cabo ---------- */
function routeOne(g, c, o, stubs = []) {
  const da = outDir(c.a.side), db = outDir(c.b.side);
  const sa = { x: c.a.x + DX[da] * o.stub, y: c.a.y }, sb = { x: c.b.x + DX[db] * o.stub, y: c.b.y };
  const xs = insert(insert(g.xs, sa.x), sb.x), ys = insert(insert(g.ys, sa.y), sb.y);
  const nx = xs.length, ny = ys.length, N = nx * ny;
  const node = new Uint8Array(N), hb = new Uint8Array(N), vb = new Uint8Array(N);
  for (const b of g.inf) {
    // nós estritamente dentro
    const i0 = lower(xs, b.l + 0.01), i1 = lower(xs, b.r - 0.01), j0 = lower(ys, b.t + 0.01), j1 = lower(ys, b.b - 0.01);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) node[j * nx + i] = 1;
    // arestas horizontais (i → i+1) na linha j dentro do card: t < y < b e l <= x_i, x_{i+1} <= r
    const hi0 = lower(xs, b.l - 0.01), hi1 = lower(xs, b.r + 0.01) - 1;
    for (let j = j0; j < j1; j++) for (let i = hi0; i < hi1; i++) hb[j * nx + i] = 1;
    // arestas verticais (j → j+1) na coluna i
    const vj0 = lower(ys, b.t - 0.01), vj1 = lower(ys, b.b + 0.01) - 1;
    for (let j = vj0; j < vj1; j++) for (let i = i0; i < i1; i++) vb[j * nx + i] = 1;
  }
  for (const st of stubs) {
    if (st.id === c.id) continue;
    const j = lower(ys, st.y - 0.01);
    if (j >= ny || Math.abs(ys[j] - st.y) > 0.01) continue;
    const x0 = st.x0 - 2, x1 = st.x1 + 2;
    for (let i = Math.max(0, lower(xs, x0) - 1); i < nx - 1 && xs[i] < x1; i++) if (xs[i + 1] > x0) hb[j * nx + i] = 1;
  }
  const si = lower(xs, sa.x - 0.01), sj = lower(ys, sa.y - 0.01), gi = lower(xs, sb.x - 0.01), gj = lower(ys, sb.y - 0.01);
  const sN = sj * nx + si, gN = gj * nx + gi;
  if (node[sN] || node[gN]) return null;
  const gx = xs[gi], gy = ys[gj];
  const inward = REV[db], goalOut = db;

  const S = N * 4, gs = new Float64Array(S).fill(Infinity), prev = new Int32Array(S).fill(-1), done = new Uint8Array(S);
  const heap = new Heap();
  const h = (n) => Math.abs(xs[n % nx] - gx) + Math.abs(ys[(n / nx) | 0] - gy);
  const s0 = sN * 4 + da;
  gs[s0] = 0; heap.push(s0, h(sN));
  let best = Infinity, bestS = -1;
  while (heap.size) {
    const f = heap.topKey();
    if (f >= best) break;
    const s = heap.pop();
    if (done[s]) continue;
    done[s] = 1;
    const n = s >> 2, d = s & 3, g0 = gs[s];
    if (n === gN && d !== goalOut) {
      const tot = g0 + (d === inward ? 0 : o.bend);
      if (tot < best) { best = tot; bestS = s; }
    }
    const i = n % nx, j = (n / nx) | 0;
    for (let nd = 0; nd < 4; nd++) {
      if (nd === REV[d]) continue;
      let ni = i + DX[nd], nj = j + DY[nd];
      if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
      if (nd === 0 && hb[j * nx + i]) continue;
      if (nd === 1 && hb[j * nx + ni]) continue;
      if (nd === 2 && vb[j * nx + i]) continue;
      if (nd === 3 && vb[nj * nx + i]) continue;
      const m = nj * nx + ni;
      if (node[m]) continue;
      const ns = m * 4 + nd;
      const ng = g0 + Math.abs(xs[ni] - xs[i]) + Math.abs(ys[nj] - ys[j]) + (nd !== d ? o.bend : 0);
      if (ng < gs[ns]) { gs[ns] = ng; prev[ns] = s; heap.push(ns, ng + h(m)); }
    }
  }
  if (bestS < 0) return null;
  const mid = [];
  for (let s = bestS; s >= 0; s = prev[s]) { const n = s >> 2; mid.push({ x: xs[n % nx], y: ys[(n / nx) | 0] }); }
  mid.reverse();
  return simplify([{ x: c.a.x, y: c.a.y }, ...mid, { x: c.b.x, y: c.b.y }]);
}
// Tira pontos repetidos e pontos no meio de uma reta.
function simplify(pts) {
  const r = [];
  for (const p of pts) {
    const q = r[r.length - 1];
    if (q && Math.abs(q.x - p.x) < 0.01 && Math.abs(q.y - p.y) < 0.01) continue;
    if (r.length >= 2) {
      const a = r[r.length - 2];
      if ((Math.abs(a.x - q.x) < 0.01 && Math.abs(q.x - p.x) < 0.01) || (Math.abs(a.y - q.y) < 0.01 && Math.abs(q.y - p.y) < 0.01)) r.pop();
    }
    r.push({ x: p.x, y: p.y });
  }
  return r;
}

class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.v.length; }
  topKey() { return this.k[0]; }
  push(v, key) {
    const k = this.k, a = this.v;
    let i = a.length; k.push(key); a.push(v);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p]; a[i] = a[p]; i = p;
    }
    k[i] = key; a[i] = v;
  }
  pop() {
    const k = this.k, a = this.v, top = a[0], lk = k.pop(), lv = a.pop(), n = a.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c]; a[i] = a[c]; i = c;
      }
      k[i] = lk; a[i] = lv;
    }
    return top;
  }
}

/* ---------- cabos lado a lado ---------- */
// Segmentos internos (sem o primeiro e o último, presos nas portas) de cabos diferentes que correm na mesma reta
// (ou a menos de `spacing` px) com trecho em comum viram trilhas paralelas espaçadas de `spacing`, sem chegar a
// menos de `clear` px de nenhum card, sem encostar em outros cabos vizinhos e sem esticar o segmento de uma porta
// por cima do de outra. Duas rodadas por eixo: afastar os horizontais muda a ponta dos verticais e vice-versa.
function nudge(routes, boxes, o, fixed = new Set()) {
  for (const axis of ['v', 'h', 'v', 'h']) {
    const segs = collect(routes, axis, fixed);
    segs.sort((p, q) => p.c - q.c);
    const parent = segs.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length && segs[j].c - segs[i].c < o.spacing - 0.5; j++) {
      const s = segs[i], t = segs[j];
      if (s.id !== t.id && touch(s, t)) parent[find(i)] = find(j);
    }
    const groups = new Map();
    segs.forEach((s, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(s); });
    for (const gr of groups.values()) if (gr.length > 1) spread(gr, axis, segs, routes, boxes, o);
  }
}
function collect(routes, axis, fixed = new Set()) {
  const segs = [];
  for (const [id, pts] of routes) {
    if (!pts || fixed.has(id)) continue;
    for (let i = 1; i < pts.length - 2; i++) {
      const p = pts[i], q = pts[i + 1], vert = Math.abs(p.x - q.x) < 0.01;
      if ((axis === 'v') !== vert) continue;
      const [c, a, b] = vert ? [p.x, p.y, q.y] : [p.y, p.x, q.x];
      if (Math.abs(a - b) < 0.01) continue;
      segs.push({ id, pts, i, c, lo: Math.min(a, b), hi: Math.max(a, b) });
    }
  }
  return segs;
}
const touch = (s, t) => Math.min(s.hi, t.hi) - Math.max(s.lo, t.lo) > -0.5;
// Pontas do segmento presas ao segmento de uma porta: [linha, x da porta].
function portEnds(s) {
  const r = [], last = s.pts.length - 1;
  if (s.i === 1) r.push([s.pts[0].y, s.pts[0].x]);
  if (s.i + 2 === last) r.push([s.pts[last].y, s.pts[last].x]);
  return r;
}
// Para que lado o cabo segue nas duas pontas (-1 negativo, +1 positivo); a ponta presa a uma porta pesa mais.
function score(s, K) {
  const last = s.pts.length - 1, a = s.pts[s.i - 1], b = s.pts[s.i + 2];
  return Math.sign(a[K] - s.c) * (s.i - 1 === 0 ? 10 : 1) + Math.sign(b[K] - s.c) * (s.i + 2 === last ? 10 : 1);
}
function spread(gr, axis, all, routes, boxes, o) {
  const V = axis === 'v', K = V ? 'x' : 'y';
  // Ordem lateral: portas na mesma linha mandam (a porta mais à esquerda/acima fica do lado negativo, senão os
  // segmentos das portas passariam um por cima do outro); depois, quem segue para o lado negativo fica no negativo.
  const sorted = [...gr].sort((p, q) => {
    for (const [y1, x1] of portEnds(p)) for (const [y2, x2] of portEnds(q)) if (Math.abs(y1 - y2) < 0.01 && x1 !== x2) return x1 - x2;
    return score(p, K) - score(q, K);
  });
  // Trilha = uma depois da maior trilha dos que já foram colocados e encostam neste (os que não se tocam dividem).
  for (const [k, s] of sorted.entries()) s.track = Math.max(-1, ...sorted.slice(0, k).filter((t) => t.id !== s.id && touch(s, t)).map((t) => t.track)) + 1;
  const n = Math.max(...sorted.map((s) => s.track)) + 1;
  if (n < 2) return;
  // Faixa permitida de cada segmento: longe `clear` px dos cards e `spacing` px dos outros cabos ao lado
  // (a posição atual sempre vale, mesmo se a rota veio com margem menor).
  for (const s of gr) {
    let min = -1e9, max = 1e9;
    const wall = (c0, c1, gap) => {
      if (c1 <= s.c) min = Math.max(min, Math.min(c1 + gap, s.c));
      else if (c0 >= s.c) max = Math.min(max, Math.max(c0 - gap, s.c));
    };
    for (const b of boxes) {
      const [b0, b1, c0, c1] = V ? [b.y, b.y + b.h, b.x, b.x + b.w] : [b.x, b.x + b.w, b.y, b.y + b.h];
      if (b1 > s.lo && b0 < s.hi) wall(c0, c1, o.clear);
    }
    for (const t of all) if (!gr.includes(t) && t.hi > s.lo + 0.5 && t.lo < s.hi - 0.5) wall(t.c, t.c, o.spacing);
    // Vertical preso ao segmento de uma porta: mover muda o comprimento desse segmento, que não pode
    // encostar no segmento da porta de outro cabo na mesma linha (portas frente a frente num corredor).
    if (V) for (const [y] of portEnds(s)) for (const [id, pts] of routes) {
      if (!pts || id === s.id || gr.some((t) => t.id === id)) continue;
      for (const [p, q] of [[pts[0], pts[1]], [pts[pts.length - 2], pts[pts.length - 1]]])
        if (Math.abs(p.y - q.y) < 0.01 && Math.abs(p.y - y) < 0.01) wall(Math.min(p.x, q.x), Math.max(p.x, q.x), 2);
    }
    s.min = min; s.max = max;
  }
  // Maior espaçamento (até `spacing`) em que todas as trilhas cabem nas suas faixas; começo o mais centrado possível.
  const c = gr.reduce((m, s) => m + s.c, 0) / gr.length;
  let step = 0, start = 0;
  for (const st of [o.spacing, 5, 4, 3, 2, 1].filter((v) => v <= o.spacing)) {
    const lo = Math.max(...gr.map((s) => s.min - s.track * st)), hi = Math.min(...gr.map((s) => s.max - s.track * st));
    if (lo <= hi) { step = st; start = Math.max(lo, Math.min(hi, c - ((n - 1) * st) / 2)); break; }
  }
  if (!step) return;
  for (const s of gr) { const v = start + s.track * step; s.pts[s.i][K] = v; s.pts[s.i + 1][K] = v; s.c = v; }
}

/* ---------- desenho ---------- */
// Caminho SVG da polilinha com cantos arredondados (raio r, limitado à metade dos segmentos vizinhos).
export function roundedPath(pts, r = 6) {
  const f = (v) => Math.round(v * 10) / 10;
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], p = pts[i], b = pts[i + 1];
    const l1 = Math.hypot(p.x - a.x, p.y - a.y), l2 = Math.hypot(b.x - p.x, b.y - p.y);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    if (rr < 0.5) { d += `L${f(p.x)} ${f(p.y)}`; continue; }
    const p1 = { x: p.x + ((a.x - p.x) / l1) * rr, y: p.y + ((a.y - p.y) / l1) * rr };
    const p2 = { x: p.x + ((b.x - p.x) / l2) * rr, y: p.y + ((b.y - p.y) / l2) * rr };
    d += `L${f(p1.x)} ${f(p1.y)}Q${f(p.x)} ${f(p.y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  const z = pts[pts.length - 1];
  return d + `L${f(z.x)} ${f(z.y)}`;
}
