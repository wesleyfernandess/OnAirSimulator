// Testes do roteamento ortogonal dos cabos (src/ui/route.js, módulo puro).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { routeCables, roundedPath } from '../src/ui/route.js';
import { referenceF4 } from '../src/data/solutions.js';
import { CATALOG } from '../src/data/equipment.js';

const EPS = 0.01;
const orth = (pts) => pts.every((p, i) => i === 0 || Math.abs(p.x - pts[i - 1].x) < EPS || Math.abs(p.y - pts[i - 1].y) < EPS);
// Segmento atravessa o interior (estrito) do retângulo?
function hits([p, q], b) {
  const x0 = Math.min(p.x, q.x), x1 = Math.max(p.x, q.x), y0 = Math.min(p.y, q.y), y1 = Math.max(p.y, q.y);
  return x0 < b.x + b.w - EPS && x1 > b.x + EPS && y0 < b.y + b.h - EPS && y1 > b.y + EPS;
}
const segs = (pts) => pts.slice(1).map((q, i) => [pts[i], q]);
function assertClean(routes, boxes, cables) {
  for (const c of cables) {
    const pts = routes.get(c.id);
    assert.ok(pts, `rota de ${c.id}`);
    assert.ok(orth(pts), `${c.id}: só segmentos horizontais/verticais`);
    assert.deepEqual([pts[0].x, pts[0].y], [c.a.x, c.a.y], `${c.id}: começa na porta`);
    assert.deepEqual([pts.at(-1).x, pts.at(-1).y], [c.b.x, c.b.y], `${c.id}: termina na porta`);
    for (const s of segs(pts)) for (const b of boxes) assert.ok(!hits(s, b), `${c.id} atravessa ${b.id}`);
  }
}
// Dois segmentos de cabos diferentes na mesma reta e com trecho em comum (sobrepostos).
function overlaps(routes) {
  const all = [];
  for (const [id, pts] of routes) if (pts) for (const [p, q] of segs(pts)) all.push({ id, p, q });
  const bad = [];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const s = all[i], t = all[j];
    if (s.id === t.id) continue;
    const sv = Math.abs(s.p.x - s.q.x) < EPS, tv = Math.abs(t.p.x - t.q.x) < EPS;
    if (sv !== tv) continue;
    const [c1, c2] = sv ? [s.p.x, t.p.x] : [s.p.y, t.p.y];
    if (Math.abs(c1 - c2) > 0.5) continue;
    const r = (a, b) => sv ? [Math.min(a.y, b.y), Math.max(a.y, b.y)] : [Math.min(a.x, b.x), Math.max(a.x, b.x)];
    const [a0, a1] = r(s.p, s.q), [b0, b1] = r(t.p, t.q);
    if (Math.min(a1, b1) - Math.max(a0, b0) > 1) bad.push([s.id, t.id]);
  }
  return bad;
}

test('rota simples entre dois cards contorna o card do meio', () => {
  const boxes = [{ id: 'A', x: 20, y: 100, w: 200, h: 100 }, { id: 'M', x: 300, y: 60, w: 200, h: 200 }, { id: 'B', x: 600, y: 100, w: 200, h: 100 }];
  const cables = [{ id: 'c', a: { x: 220, y: 150, side: 'right' }, b: { x: 600, y: 150, side: 'left' } }];
  const r = routeCables(boxes, cables);
  assertClean(r, boxes, cables);
  const pts = r.get('c');
  assert.ok(pts[1].x > 220 && pts[1].y === 150, 'sai da porta para fora do card');
  assert.ok(pts.length <= 6, `poucas curvas (${pts.length} pontos)`);
});

test('caminho livre e alinhado vira uma reta só', () => {
  const boxes = [{ id: 'A', x: 0, y: 0, w: 100, h: 60 }, { id: 'B', x: 300, y: 0, w: 100, h: 60 }];
  const r = routeCables(boxes, [{ id: 'c', a: { x: 100, y: 30, side: 'right' }, b: { x: 300, y: 30, side: 'left' } }]);
  assert.deepEqual(r.get('c'), [{ x: 100, y: 30 }, { x: 300, y: 30 }]);
});

test('entrada à direita da saída: volta por fora sem atravessar os cards', () => {
  const boxes = [{ id: 'A', x: 400, y: 40, w: 200, h: 120 }, { id: 'B', x: 40, y: 260, w: 200, h: 120 }];
  const cables = [{ id: 'c', a: { x: 600, y: 100, side: 'right' }, b: { x: 40, y: 320, side: 'left' } }];
  assertClean(routeCables(boxes, cables), boxes, cables);
});

test('dois cabos paralelos no mesmo corredor ficam lado a lado', () => {
  // Régua à esquerda alimentando dois equipamentos em baixo: as descidas dividem o corredor.
  const boxes = [{ id: 'R', x: 40, y: 40, w: 200, h: 140 }, { id: 'X', x: 300, y: 300, w: 200, h: 80 }, { id: 'Y', x: 300, y: 420, w: 200, h: 80 }];
  const cables = [
    { id: 'c1', a: { x: 240, y: 80, side: 'right' }, b: { x: 300, y: 340, side: 'left' } },
    { id: 'c2', a: { x: 240, y: 110, side: 'right' }, b: { x: 300, y: 460, side: 'left' } }
  ];
  const r = routeCables(boxes, cables);
  assertClean(r, boxes, cables);
  assert.deepEqual(overlaps(r), []);
});

test('sem saída possível: devolve null (desenho cai para a curva)', () => {
  // A porta de destino está cercada por cards colados: não há corredor até ela.
  const boxes = [
    { id: 'B', x: 300, y: 300, w: 100, h: 60 },
    { id: 'W', x: 200, y: 200, w: 100, h: 260 }, { id: 'N', x: 300, y: 200, w: 200, h: 100 },
    { id: 'S', x: 300, y: 360, w: 200, h: 100 }, { id: 'E', x: 400, y: 300, w: 100, h: 60 },
    { id: 'A', x: 700, y: 300, w: 100, h: 60 }
  ];
  const r = routeCables(boxes, [{ id: 'c', a: { x: 800, y: 330, side: 'right' }, b: { x: 300, y: 330, side: 'left' } }]);
  assert.equal(r.get('c'), null);
});

test('F4 de referência (36 cards, 40 cabos): rotas limpas, sem sobreposição e rápido', () => {
  // Layout em grade igual ao dos e2e; altura do card estimada pelas portas, portas a cada 25 px.
  const ref = referenceF4();
  const boxes = ref.devices.map((d, i) => {
    const e = CATALOG[d.type], n = Math.max(e.ports.filter((p) => p.dir === 'in').length, e.ports.filter((p) => p.dir === 'out').length);
    return { id: d.uid, x: 20 + (i % 8) * 250, y: 20 + Math.floor(i / 8) * 340, w: 210, h: 60 + Math.max(1, n) * 25 };
  });
  const at = Object.fromEntries(boxes.map((b) => [b.id, b]));
  const port = (uid, pid) => {
    const e = CATALOG[ref.devices.find((d) => d.uid === uid).type], p = e.ports.find((q) => q.id === pid);
    const k = e.ports.filter((q) => q.dir === p.dir).indexOf(p), b = at[uid];
    return { x: p.dir === 'in' ? b.x : b.x + b.w, y: b.y + 58 + k * 25, side: p.dir === 'in' ? 'left' : 'right' };
  };
  const cables = ref.cables.map((c) => ({ id: c.id, a: port(c.from.uid, c.from.port), b: port(c.to.uid, c.to.port) }));
  routeCables(boxes, cables); // aquece o JIT
  const t0 = performance.now();
  const r = routeCables(boxes, cables);
  const ms = performance.now() - t0;
  assertClean(r, boxes, cables);
  assert.deepEqual(overlaps(r), []);
  console.log(`# roteamento F4: ${cables.length} cabos, ${boxes.length} cards em ${ms.toFixed(1)} ms`);
  assert.ok(ms < 150, `roteamento lento: ${ms.toFixed(1)} ms`);
});

test('roundedPath: cantos com curva e pontas nas portas', () => {
  const d = roundedPath([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 40 }, { x: 100, y: 40 }]);
  assert.match(d, /^M0 0L44 0Q50 0 50 6L50 34Q50 40 56 40L100 40$/);
});
