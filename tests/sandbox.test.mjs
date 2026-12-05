// Testes do Sandbox: bancada livre, diagnóstico e isolamento da carreira.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { SANDBOX, freshSandboxState, evaluateSandbox } from '../src/data/sandbox.js';
import { canConnect } from '../src/engine/graph.js';

const wire = (state, fu, fp, tu, tp) => {
  const r = canConnect(CATALOG, state, { uid: fu, port: fp }, { uid: tu, port: tp });
  assert.equal(r.ok, true, r.msg);
  state.cables.push(r.cable);
};

test('sandbox: estado inicial tem só os fixos do local e nenhum cabo', () => {
  const s = freshSandboxState(CATALOG);
  assert.equal(s.devices.length, 2);
  assert.deepEqual(s.devices.map((d) => d.type).sort(), ['local-internet', 'local-tomada']);
  assert.equal(s.cables.length, 0);
  assert.equal(SANDBOX.noCareer, true);
});

test('sandbox: diagnóstico inicial acusa falta de sinal, não de energia', () => {
  const s = freshSandboxState(CATALOG);
  const ev = evaluateSandbox(CATALOG, s);
  assert.equal(ev.allOk, false);
  assert.deepEqual(ev.reqs.map((r) => r.id), ['ligados', 'sinal']);
  assert.equal(ev.reqs[0].ok, true, 'os fixos do local já estão ativos');
  assert.equal(ev.reqs[1].ok, false, 'sem fonte não há sinal');
});

test('sandbox: câmera + switcher + energia + HDMI + rede fecha o diagnóstico', () => {
  const s = freshSandboxState(CATALOG);
  s.devices.push({ uid: 'cam#1', type: 'cam-fixa', x: 0, y: 0 });
  s.devices.push({ uid: 'sw#1', type: 'switcher', x: 0, y: 0 });
  wire(s, 'local-tomada#1', 'out-ac-1', 'cam#1', 'in-ac-1');
  wire(s, 'local-tomada#1', 'out-ac-2', 'sw#1', 'in-ac-1');
  wire(s, 'cam#1', 'out-hdmi-1', 'sw#1', 'in-hdmi-1');
  wire(s, 'sw#1', 'out-rj45-1', 'local-internet#2', 'in-rj45-1');
  const ev = evaluateSandbox(CATALOG, s);
  assert.equal(ev.allOk, true);
  assert.equal(ev.reqs.find((r) => r.id === 'sinal').ok, true);
});

test('sandbox: desligar um equipamento reprova o diagnóstico', () => {
  const s = freshSandboxState(CATALOG);
  s.devices.push({ uid: 'cam#1', type: 'cam-fixa', x: 0, y: 0 });
  const ev = evaluateSandbox(CATALOG, s);
  assert.equal(ev.allOk, false);
  assert.equal(ev.reqs.find((r) => r.id === 'ligados').ok, false);
});

test('sandbox: estado é cópia e não compartilha arrays com a definição', () => {
  const a = freshSandboxState(CATALOG), b = freshSandboxState(CATALOG);
  a.devices.push({ uid: 'x', type: 'cam-fixa', x: 0, y: 0 });
  a.cables.push({ id: 'x' });
  assert.equal(b.devices.length, 2);
  assert.equal(b.cables.length, 0);
});
