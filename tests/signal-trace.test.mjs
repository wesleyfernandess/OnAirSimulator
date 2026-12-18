// Regressão do rastreador de sinal: mesma regra do motor (onAir) e mesma direção do sinal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { referenceF1, referenceF4 } from '../src/data/solutions.js';
import { computeActive, onAir } from '../src/engine/graph.js';
import { tracePath, traceSources } from '../src/ui/signal-trace.js';

const isNet = (uid, state) => (CATALOG[state.devices.find((d) => d.uid === uid).type].roles || []).includes('internet');

for (const [name, ref] of [['F1', referenceF1], ['F4', referenceF4]]) {
  test(`rastreio concorda com o onAir em todo equipamento (${name})`, () => {
    const state = ref();
    const active = computeActive(CATALOG, state);
    const air = onAir(CATALOG, state, active);
    for (const d of state.devices) {
      const { path } = tracePath(state, d.uid);
      assert.equal(path.length > 0, air.has(d.uid), d.uid);
      if (!path.length) continue;
      assert.equal(path[0], d.uid, d.uid);
      assert.ok(path.every((u) => air.has(u)), d.uid);
      assert.ok(isNet(path.at(-1), state), d.uid);
    }
  });
}

test('não inventa caminho quando a mesa está ligada mas sem saída para a internet', () => {
  const state = {
    devices: [
      { uid: 'tomada', type: 'local-tomada', x: 0, y: 0 },
      { uid: 'net', type: 'local-internet', x: 0, y: 0 },
      { uid: 'cam', type: 'cam-fixa', x: 0, y: 0 },
      { uid: 'sw', type: 'switcher', x: 0, y: 0 },
      { uid: 'mesa8', type: 'switcher-sdi', x: 0, y: 0 },
    ],
    cables: [
      { id: 'c1', from: { uid: 'tomada', port: 'out-ac-1' }, to: { uid: 'cam', port: 'in-ac-1' }, type: 'ac' },
      { id: 'c2', from: { uid: 'tomada', port: 'out-ac-2' }, to: { uid: 'sw', port: 'in-ac-1' }, type: 'ac' },
      { id: 'c3', from: { uid: 'tomada', port: 'out-ac-3' }, to: { uid: 'mesa8', port: 'in-ac-1' }, type: 'ac' },
      { id: 'c4', from: { uid: 'cam', port: 'out-hdmi-1' }, to: { uid: 'sw', port: 'in-hdmi-1' }, type: 'hdmi' },
      { id: 'c5', from: { uid: 'sw', port: 'out-rj45-1' }, to: { uid: 'net', port: 'in-rj45-1' }, type: 'rj45' },
      { id: 'c6', from: { uid: 'cam', port: 'out-sdi-1' }, to: { uid: 'mesa8', port: 'in-sdi-1' }, type: 'sdi' },
    ],
  };
  assert.ok(tracePath(state, 'cam').path.length > 0);
  const r = tracePath(state, 'mesa8');
  assert.deepEqual(r.path, []);
  assert.equal(r.stoppedAt, 'mesa8');
});

test('seletor lista todo equipamento de sinal e numera nomes repetidos', () => {
  const state = { devices: [
    { uid: 'cam1', type: 'cam-fixa' }, { uid: 'cam2', type: 'cam-fixa' }, { uid: 'cam3', type: 'cam-fixa' },
    { uid: 'enc', type: 'pc-encoder' }, { uid: 'nb', type: 'notebook' }, { uid: 'tomada', type: 'local-tomada' },
  ] };
  const list = traceSources(state);
  assert.deepEqual(list.map((o) => o.uid), ['cam1', 'cam2', 'cam3', 'enc', 'nb']);
  assert.match(list[0].name, /\(1\)$/);
  assert.match(list[2].name, /\(3\)$/);
});
