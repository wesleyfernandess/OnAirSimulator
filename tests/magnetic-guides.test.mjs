import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAGNETIC_CONTRACT, GRID, snapPosition } from '../src/data/magnetic-guides.js';

const base = { uid: 'm', x: 100, y: 100, w: 200, h: 80 };
const other = (uid, x, y, w = 200, h = 80) => ({ uid, x, y, w, h });

test('contrato e grade', () => {
  assert.equal(MAGNETIC_CONTRACT, 'onair.magnetic.guides/1');
  assert.equal(GRID, 20);
});

test('alinha borda esquerda dentro da tolerância', () => {
  const r = snapPosition({ moving: { ...base, x: 296 }, others: [other('a', 300, 100)], tolerance: 7 });
  assert.equal(r.x, 300);
  assert.ok(r.guides.some((g) => g.axis === 'x' && g.kind === 'left'));
});

test('alinha centro horizontal', () => {
  const r = snapPosition({ moving: { ...base, x: 178 }, others: [other('a', 200, 100, 160)], tolerance: 8 });
  assert.equal(r.x, 180); // centro de a (280) menos metade de moving (100)
  assert.ok(r.guides.some((g) => g.kind === 'center'));
});

test('alinha topo/base', () => {
  const r = snapPosition({ moving: { ...base, y: 203 }, others: [other('a', 600, 200)], tolerance: 7 });
  assert.equal(r.y, 200);
  assert.ok(r.guides.some((g) => g.axis === 'y'));
});

test('fora da tolerância mantém snap à grade', () => {
  const r = snapPosition({ moving: { ...base, x: 133, y: 141 }, others: [other('a', 600, 600)], tolerance: 5 });
  assert.equal(r.x, 140);
  assert.equal(r.y, 140);
  assert.equal(r.snapped, false);
});

test('Alt suspende magnetismo mas preserva grade', () => {
  const r = snapPosition({ moving: { ...base, x: 297, y: 203 }, others: [other('a', 300, 200)], tolerance: 7, suspend: true });
  assert.equal(r.x, 300);
  assert.equal(r.guides.length, 0);
});

test('zoom ajusta a tolerância efetiva', () => {
  const far = snapPosition({ moving: { ...base, x: 294 }, others: [other('a', 300, 100)], tolerance: 7, zoom: 2 });
  assert.equal(far.guides.some((g) => g.axis === 'x'), false);
  const near = snapPosition({ moving: { ...base, x: 296 }, others: [other('a', 300, 100)], tolerance: 7, zoom: 1 });
  assert.ok(near.guides.some((g) => g.axis === 'x'));
});

test('detecta espaçamento uniforme', () => {
  const r = snapPosition({ moving: { ...base, x: 415, y: 100 }, others: [other('a', 100, 100), other('b', 740, 100)], tolerance: 7 });
  assert.ok(r.guides.some((g) => g.kind === 'spacing'));
});

test('não duplica guias para o próprio equipamento', () => {
  const r = snapPosition({ moving: base, others: [base], tolerance: 20 });
  assert.equal(r.guides.length, 0);
});
