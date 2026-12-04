// Rode com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { canConnect, computeActive, onAir, evaluate, bill } from '../src/engine/graph.js';
import { referenceF1 } from '../src/data/solutions.js';

const F1 = BRIEFINGS[0];
const clone = (s) => JSON.parse(JSON.stringify(s));

test('solução de referência passa em todos os requisitos', () => {
  const r = evaluate(CATALOG, referenceF1(), F1);
  for (const q of r.reqs) assert.ok(q.ok, `falhou: ${q.label} (${q.detail})`);
  assert.ok(r.allOk);
});

test('custo da referência é calculado', () => {
  const b = bill(CATALOG, referenceF1());
  assert.ok(b.total > 0);
  assert.equal(b.cables.sdi, 4);
});

test('HDMI não liga em SDI e sugere conversor', () => {
  const s = { devices: [{ uid: 'a', type: 'notebook' }, { uid: 'b', type: 'cap-sdi' }], cables: [] };
  const r = canConnect(CATALOG, s, { uid: 'a', port: 'out-hdmi-1' }, { uid: 'b', port: 'in-sdi-1' });
  assert.equal(r.ok, false);
  assert.match(r.msg, /conversor HDMI → SDI/);
});

test('entrada com entrada é recusado e ordem das portas não importa', () => {
  const s = { devices: [{ uid: 'a', type: 'cam-fixa' }, { uid: 'b', type: 'cap-sdi' }], cables: [] };
  assert.equal(canConnect(CATALOG, s, { uid: 'b', port: 'in-sdi-1' }, { uid: 'b', port: 'in-sdi-2' }).ok, false);
  const r = canConnect(CATALOG, s, { uid: 'b', port: 'in-sdi-1' }, { uid: 'a', port: 'out-sdi-1' });
  assert.ok(r.ok);
  assert.equal(r.cable.from.uid, 'a');
});

test('porta ocupada é recusada', () => {
  const s = referenceF1();
  const cam = s.devices.find(d => d.type === 'cam-fixa').uid;
  const cap = s.devices.find(d => d.type === 'cap-sdi').uid;
  assert.equal(canConnect(CATALOG, s, { uid: cam, port: 'out-sdi-1' }, { uid: cap, port: 'in-sdi-1' }).ok, false);
});

test('microfone sem fio sem pilhas não chega no ar', () => {
  const s = clone(referenceF1());
  s.cables = s.cables.filter(c => c.type !== 'pilha');
  const r = evaluate(CATALOG, s, F1);
  assert.equal(r.reqs.find(q => q.id === 'mic-sf').ok, false);
  assert.equal(r.reqs.find(q => q.id === 'power').ok, false);
});

test('tirar a tomada do computador derruba tudo', () => {
  const s = clone(referenceF1());
  const pc = s.devices.find(d => d.type === 'pc').uid;
  s.cables = s.cables.filter(c => !(c.to.uid === pc && c.type === 'ac'));
  const air = onAir(CATALOG, s);
  assert.equal([...air].filter(u => !u.startsWith('local')).length, 0);
});

test('mirrorless sem lente não funciona', () => {
  const s = { devices: [{ uid: 't', type: 'local-tomada' }, { uid: 'm', type: 'cam-mirrorless' }], cables: [{ id: 1, from: { uid: 't', port: 'out-ac-1' }, to: { uid: 'm', port: 'in-ac-1' }, type: 'ac' }] };
  assert.equal(computeActive(CATALOG, s).get('m'), false);
  s.devices.push({ uid: 'l', type: 'lente' });
  s.cables.push({ id: 2, from: { uid: 'l', port: 'out-lente-1' }, to: { uid: 'm', port: 'in-lente-1' }, type: 'lente' });
  assert.equal(computeActive(CATALOG, s).get('m'), true);
});

test('mesa de corte de hardware também resolve a fase', () => {
  const s = { devices: [], cables: [] }; let n = 0;
  const add = (t) => { const u = t + ++n; s.devices.push({ uid: u, type: t }); return u; };
  const L = (a, ap, b, bp, t) => s.cables.push({ id: s.cables.length, from: { uid: a, port: ap }, to: { uid: b, port: bp }, type: t });
  const tom = add('local-tomada'), net = add('local-internet'), r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  [r1, r2, r3].forEach((r, i) => L(tom, `out-ac-${i + 1}`, r, 'in-ac-1', 'ac'));
  const outs = [r1, r2, r3].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]));
  const pw = (u) => { const [r, p] = outs.shift(); L(r, p, u, 'in-ac-1', 'ac'); };
  const sw = add('switcher'); pw(sw);
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); pw(c); L(c, 'out-hdmi-1', sw, `in-hdmi-${i}`, 'hdmi'); add('tripe'); }
  const nb = add('notebook'); pw(nb); L(nb, 'out-hdmi-1', sw, 'in-hdmi-4', 'hdmi');
  const mx = add('mesa-som'); pw(mx); L(mx, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); pw(rx);
  L(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); L(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); L(rx, 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  L(add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-2', 'xlr'); L(add('mic-amb'), 'out-xlr-1', mx, 'in-xlr-3', 'xlr');
  const mon = add('monitor'); pw(mon); L(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  L(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45'); add('operador');
  const r = evaluate(CATALOG, s, F1);
  for (const q of r.reqs) assert.ok(q.ok, `falhou: ${q.label}`);
});
