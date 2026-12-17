import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT_CONTRACT, STAGES, stageOf, alignLayout, distributeLayout, organizeLayout } from '../src/data/board-layout.js';

const devices = [
  { uid: 'c1', type: 'cam-fixa', x: 100, y: 100 },
  { uid: 'c2', type: 'cam-fixa', x: 300, y: 100 },
  { uid: 'c3', type: 'cam-fixa', x: 500, y: 100 },
];
const sizes = Object.fromEntries(devices.map((d) => [d.uid, { w: 200, h: 90 }]));

test('contrato e estágios do workflow', () => {
  assert.equal(LAYOUT_CONTRACT, 'onair.board.layout/1');
  assert.deepEqual(STAGES, ['source', 'processing', 'mix', 'distribution', 'destination', 'support']);
  assert.equal(stageOf('cam-fixa'), 'source');
  assert.equal(stageOf('conv-hdmi-sdi'), 'distribution');
  assert.equal(stageOf('pc'), 'mix');
  assert.equal(stageOf('monitor'), 'destination');
  assert.equal(stageOf('tripe'), 'support');
});

test('alinha bordas e centros', () => {
  const left = alignLayout(devices, 'left', sizes);
  assert.deepEqual(left.map((p) => p.x), [100, 100, 100]);
  const right = alignLayout(devices, 'right', sizes);
  assert.deepEqual(right.map((p) => p.x), [500, 500, 500]);
  const top = alignLayout(devices, 'top', sizes);
  assert.deepEqual(top.map((p) => p.y), [100, 100, 100]);
  const vc = alignLayout(devices, 'vcenter', sizes);
  assert.equal(new Set(vc.map((p) => p.y)).size, 1);
});

test('distribui uniformemente sem sobrepor', () => {
  const out = distributeLayout(devices, 'x', sizes);
  const xs = out.map((p) => p.x).sort((a, b) => a - b);
  assert.equal(xs[1] - xs[0], xs[2] - xs[1]);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] >= xs[i - 1] + 200 + 12);
});

test('grid usa dimensões reais e não sobrepõe', () => {
  const out = organizeLayout({ devices, sizes, mode: 'grid', gap: 20, origin: { x: 50, y: 50 } });
  assert.equal(out.length, 3);
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    const a = { ...out[i], ...sizes[out[i].uid] }, b = { ...out[j], ...sizes[out[j].uid] };
    assert.ok(a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h);
  }
});

test('horizontal e vertical preservam ordem', () => {
  const h = organizeLayout({ devices: [devices[2], devices[0]], sizes, mode: 'horizontal', gap: 20, origin: { x: 0, y: 0 } });
  assert.ok(h[0].x < h[1].x);
  const v = organizeLayout({ devices: [devices[2], devices[0]], sizes, mode: 'vertical', gap: 20, origin: { x: 0, y: 0 } });
  assert.ok(v[0].y < v[1].y);
});

test('workflow coloca fontes antes de mix e destinos', () => {
  const list = [
    { uid: 'mon', type: 'monitor', x: 900, y: 100 },
    { uid: 'cam', type: 'cam-fixa', x: 100, y: 100 },
    { uid: 'sw', type: 'pc', x: 400, y: 100 },
  ];
  const sz = Object.fromEntries(list.map((d) => [d.uid, { w: 200, h: 90 }]));
  const out = organizeLayout({ devices: list, sizes: sz, mode: 'workflow', gap: 20, origin: { x: 0, y: 0 } });
  const x = (uid) => out.find((p) => p.uid === uid).x;
  assert.ok(x('cam') < x('sw'));
  assert.ok(x('sw') < x('mon'));
});

test('organização não altera quantidade nem uids', () => {
  const out = organizeLayout({ devices, sizes, mode: 'workflow' });
  assert.deepEqual(out.map((p) => p.uid).sort(), devices.map((d) => d.uid).sort());
});
