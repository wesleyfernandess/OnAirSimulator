// Expansão do motor: novos meios/protocolos e separação entre programa e controle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { PORTS, CONTROL, UTILITY, carriesProgram, POWER, carriesSignal, PHYSICAL_CABLES } from '../src/data/ports.js';
import { canConnect, computeActive, onAir, showing, liveCables, bill } from '../src/engine/graph.js';

const NEW_TYPES = ['p10', 'speakon', 'fiber', 'ndi', 'dante', 'poe', 'dmx', 'tally', 'intercom', 'genlock', 'timecode', 'thunderbolt', 'usbc'];
// NDI e Dante não são cabos: passam pelo cabo de rede (rj45). Decisão do Wesley, docs/contratos/rede-ndi-dante.md.
const NETWORK_FLOWS = ['ndi', 'dante'];
const CONTROL_TYPES = ['dmx', 'tally', 'intercom', 'genlock', 'timecode'];

test('motor: novos tipos de porta têm metadados completos', () => {
  for (const type of NEW_TYPES) {
    const p = PORTS[type];
    assert.ok(p, `${type}: porta ausente`);
    assert.ok(p.label && p.cable && p.desc, `${type}: metadados incompletos`);
    assert.ok(Number.isFinite(p.cost) && p.cost >= 0, `${type}: custo inválido`);
    if (NETWORK_FLOWS.includes(type)) continue;
    assert.ok(PHYSICAL_CABLES.includes(type), `${type}: não entra na lista de cabos`);
  }
});

test('motor: NDI e Dante não são cabos físicos; o cabo é o de rede', () => {
  for (const type of NETWORK_FLOWS) {
    assert.equal(PHYSICAL_CABLES.includes(type), false, `${type}: passa pelo cabo de rede, não é cabo para levar`);
    assert.equal(PORTS[type].cost, 0, `${type}: fluxo de rede não tem custo de cabo`);
  }
  assert.ok(PHYSICAL_CABLES.includes('rj45'), 'o cabo de rede continua na lista');
});

test('motor: programa e controle são separados', () => {
  for (const type of CONTROL_TYPES) {
    assert.ok(CONTROL.has(type), `${type}: deveria ser controle`);
    assert.equal(carriesProgram(type), false, `${type}: controle não pode carregar programa`);
  }
  for (const type of ['hdmi', 'sdi', 'xlr', 'fiber', 'ndi', 'dante', 'p10']) {
    assert.equal(carriesProgram(type), true, `${type}: deveria carregar programa`);
  }
  for (const type of UTILITY) assert.equal(carriesProgram(type), false, `${type}: utilitário não carrega programa`);
  for (const type of POWER) assert.equal(carriesProgram(type), false, `${type}: alimentação não é programa`);
  assert.equal(carriesSignal('poe'), false, 'PoE não transporta programa');
});

function fiberState() {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `m${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  const tomada = add('local-tomada'); add('local-internet');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  const c1 = add('conversor-fibra-sdi'); link(tomada, 'out-ac-2', c1, 'in-ac-1', 'ac');
  const c2 = add('conversor-fibra-hdmi'); link(tomada, 'out-ac-3', c2, 'in-ac-1', 'ac');
  const mon = add('monitor'); link(tomada, 'out-ac-4', mon, 'in-ac-1', 'ac');
  link(cam, 'out-sdi-1', c1, 'in-sdi-1', 'sdi');
  link(c1, 'out-fiber-1', c2, 'in-fiber-1', 'fiber');
  link(c2, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  return { devices, cables };
}

test('motor: fibra leva vídeo da câmera ao monitor e entra no custo', () => {
  const state = fiberState();
  const active = computeActive(CATALOG, state);
  const cam = state.devices.find((d) => d.type === 'cam-fixa');
  assert.equal(active.get(cam.uid), true);
  assert.equal(showing(CATALOG, state, 'monitor', 'camera').size, 1);
  assert.ok(bill(CATALOG, state).cables.fiber >= 1, 'cabo de fibra precisa ser contabilizado');
});

test('motor: tally e DMX não criam caminho de programa', () => {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `c${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  const tomada = add('local-tomada'); add('local-internet');
  const tally = add('tally-controller'); link(tomada, 'out-ac-1', tally, 'in-ac-1', 'ac');
  const lamp = add('tally-lamp');
  link(tally, 'out-tally-1', lamp, 'in-tally-1', 'tally');
  const dmx = add('controlador-dmx'); link(tomada, 'out-ac-2', dmx, 'in-ac-1', 'ac');
  const dimmer = add('dimmer-dmx'); link(dmx, 'out-dmx-1', dimmer, 'in-dmx-1', 'dmx');
  const state = { devices, cables };
  const active = computeActive(CATALOG, state);
  assert.equal(active.get(lamp), true, 'tally pode habilitar a luz');
  assert.equal(active.get(dimmer), true, 'dimmer pode ser ativo');
  const air = onAir(CATALOG, state, active);
  assert.equal(air.has(lamp), false, 'tally não é programa');
  assert.equal(air.has(dimmer), false, 'DMX não é programa');
  assert.equal(liveCables(state, air).some((c) => c.type === 'tally' || c.type === 'dmx'), false);
});

test('motor: conecta fibra e bloqueia controle em porta de programa', () => {
  const fiber = { devices: [
    { uid: 'conversor-fibra-sdi#1', type: 'conversor-fibra-sdi' },
    { uid: 'conversor-fibra-hdmi#1', type: 'conversor-fibra-hdmi' },
  ], cables: [] };
  assert.equal(canConnect(CATALOG, fiber, { uid: 'conversor-fibra-sdi#1', port: 'out-fiber-1' }, { uid: 'conversor-fibra-hdmi#1', port: 'in-fiber-1' }).ok, true);
  const bad = { devices: [
    { uid: 'tally-controller#1', type: 'tally-controller' },
    { uid: 'monitor#1', type: 'monitor' },
  ], cables: [] };
  assert.equal(canConnect(CATALOG, bad, { uid: 'tally-controller#1', port: 'out-tally-1' }, { uid: 'monitor#1', port: 'in-hdmi-1' }).ok, false);
});
