import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toggleSelection, alignSelection, distributeSelection, snapSelection,
  selectionBounds, selectionSummary,
} from '../src/ui/selection.js';

const devices = [
  { uid: 'a', x: 10, y: 20, w: 100, h: 50 },
  { uid: 'b', x: 200, y: 80, w: 100, h: 50 },
  { uid: 'c', x: 330, y: 140, w: 100, h: 50 },
];

test('seleção: adiciona, remove e limpa sem mutar o Set original', () => {
  const first = toggleSelection(new Set(), 'a', { additive: true });
  const second = toggleSelection(first, 'b', { additive: true });
  assert.deepEqual([...second], ['a', 'b']);
  const removed = toggleSelection(second, 'a', { additive: true });
  assert.deepEqual([...removed], ['b']);
  assert.deepEqual([...second], ['a', 'b']);
  assert.deepEqual([...toggleSelection(second, 'c')], ['c']);
});

test('seleção: limites usam largura/altura e não mudam entradas', () => {
  const b = selectionBounds(devices);
  assert.equal(b.left, 10);
  assert.equal(b.right, 430);
  assert.equal(b.width, 420);
  assert.equal(devices[0].x, 10);
});

test('seleção: alinhar esquerda/centro/direita e topo/meio/base', () => {
  const ids = new Set(['a', 'b', 'c']);
  assert.deepEqual(alignSelection(devices, ids, 'left').map((d) => d.x), [10, 10, 10]);
  assert.deepEqual(alignSelection(devices, ids, 'right').map((d) => d.x), [330, 330, 330]);
  assert.deepEqual(alignSelection(devices, ids, 'top').map((d) => d.y), [20, 20, 20]);
  const center = alignSelection(devices, ids, 'center');
  assert.equal(new Set(center.map((d) => d.x)).size, 1);
  assert.ok(center[0].x > 10 && center[0].x < 200);
});

test('seleção: distribuir mantém primeiro e último e iguala o passo', () => {
  const ids = new Set(['a', 'b', 'c']);
  const out = distributeSelection(devices, ids, 'x');
  assert.equal(out[0].x, 10);
  assert.equal(out[2].x, 330);
  assert.equal(out[1].x, 170);
});

test('seleção: snap usa grade e preserva não selecionados', () => {
  const out = snapSelection([{ uid: 'a', x: 13, y: 27 }, { uid: 'b', x: 7, y: 9 }], new Set(['a']), 20);
  assert.deepEqual(out[0], { uid: 'a', x: 20, y: 20 });
  assert.deepEqual(out[1], { uid: 'b', x: 7, y: 9 });
});

test('seleção: resumo vazio não quebra', () => {
  const s = selectionSummary(devices, new Set());
  assert.equal(s.count, 0);
  assert.equal(s.bounds, null);
});
