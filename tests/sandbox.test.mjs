// Sandbox (modo livre): bancada sem carreira e diagnóstico próprio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { SANDBOX, freshSandboxState, evaluateSandbox } from '../src/data/sandbox.js';

test('sandbox: bancada nova tem os fixos do local e nada mais', () => {
  const s = freshSandboxState(CATALOG);
  assert.deepEqual(s.devices.map((d) => d.type).sort(), [...SANDBOX.venue].sort());
  assert.equal(s.cables.length, 0);
  // cada entrada é uma cópia nova, sem compartilhar objetos com a definição
  const a = freshSandboxState(CATALOG), b = freshSandboxState(CATALOG);
  a.devices[0].x = 999;
  assert.notEqual(b.devices[0].x, 999);
});

test('sandbox: sem energia e sem sinal reprova', () => {
  const s = freshSandboxState(CATALOG);
  s.devices.push({ uid: 'pc#9', type: 'pc', x: 0, y: 0 });
  const ev = evaluateSandbox(CATALOG, s);
  assert.equal(ev.reqs.find((r) => r.id === 'ligados').ok, false);
  assert.equal(ev.reqs.find((r) => r.id === 'sinal').ok, false);
  assert.equal(ev.allOk, false);
});

test('sandbox: com energia e caminho até a internet passa', () => {
  const s = freshSandboxState(CATALOG);
  const tomada = s.devices.find((d) => d.type === 'local-tomada');
  const net = s.devices.find((d) => d.type === 'local-internet');
  s.devices.push({ uid: 'pc#9', type: 'pc', x: 0, y: 0 });
  s.cables.push({ id: 'c1', type: 'ac', from: { uid: tomada.uid, port: 'out-ac-1' }, to: { uid: 'pc#9', port: 'in-ac-1' } });
  s.cables.push({ id: 'c2', type: 'rj45', from: { uid: 'pc#9', port: 'out-rj45-1' }, to: { uid: net.uid, port: 'in-rj45-1' } });
  const ev = evaluateSandbox(CATALOG, s);
  assert.equal(ev.reqs.find((r) => r.id === 'ligados').ok, true);
  assert.equal(ev.reqs.find((r) => r.id === 'sinal').ok, true);
  assert.equal(ev.allOk, true);
});
