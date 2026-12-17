import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { computeActive } from '../src/engine/graph.js';
import {
  POE_CONTRACT, poeClassify, poeSources, poeConsumers, poePowerState, poeAnalysis, poeDataPaths,
} from '../src/data/poe.js';

// Catálogo mínimo e explícito: a main ainda não tem consumidores PoE (chegam com
// o catálogo profissional), então os testes não dependem de PRs ainda não incorporados.
const cat = {
  'local-tomada': { ports: [{ id: 'out-ac-1', dir: 'out', type: 'ac' }] },
  sw: { ports: [{ id: 'in-ac-1', dir: 'in', type: 'ac', req: true }, { id: 'out-poe-1', dir: 'out', type: 'poe' }, { id: 'out-poe-2', dir: 'out', type: 'poe' }, { id: 'out-rj45-1', dir: 'out', type: 'rj45' }] },
  sw1: { ports: [{ id: 'in-ac-1', dir: 'in', type: 'ac', req: true }, { id: 'out-poe-1', dir: 'out', type: 'poe' }] },
  plain: { ports: [{ id: 'in-ac-1', dir: 'in', type: 'ac', req: true }, { id: 'out-rj45-1', dir: 'out', type: 'rj45' }] },
  ap: { ports: [{ id: 'in-poe-1', dir: 'in', type: 'poe' }] },
  apAc: { ports: [{ id: 'in-poe-1', dir: 'in', type: 'poe' }, { id: 'in-ac-1', dir: 'in', type: 'ac', req: true }] },
};
const dev = (uid, type, x = 0) => ({ uid, type, x, y: 0 });
const cable = (id, fu, fp, tu, tp, type) => ({ id, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });

function rig({ switchType = 'sw1', n = 1, plugSwitch = true, poeCables = true } = {}) {
  const devices = [dev('tomada#1', 'local-tomada'), dev('sw#1', switchType)];
  const cables = [cable('ac0', 'tomada#1', 'out-ac-1', 'sw#1', 'in-ac-1', 'ac')];
  if (!plugSwitch) cables.length = 0;
  for (let i = 1; i <= n; i++) {
    devices.push(dev(`ap#${i}`, 'ap', i * 40));
    if (poeCables) cables.push(cable(`poe${i}`, 'sw#1', `out-poe-${i}`, `ap#${i}`, 'in-poe-1', 'poe'));
  }
  return { devices, cables };
}

test('PoE: contrato e classificação de portas', () => {
  assert.equal(POE_CONTRACT, 'onair.power.poe/1');
  assert.equal(poeClassify('poe'), 'power');
  assert.equal(poeClassify('ac'), 'power');
  assert.equal(poeClassify('dmx'), 'control');
  assert.equal(poeClassify('rj45'), 'data');
  assert.equal(poeClassify('ndi'), 'data');
  assert.equal(poeClassify('hdmi'), 'signal');
  assert.ok(CATALOG['poe-injector']?.ports.some((p) => p.type === 'poe'));
});

test('switch sem PoE não alimenta ninguém', () => {
  const s = rig({ switchType: 'plain' });
  const a = poeAnalysis(cat, s, computeActive(cat, s));
  assert.equal(poeSources(cat, s).length, 0);
  assert.ok(a.problems.some((p) => p.code === 'wrong-source'));
  assert.equal(a.powered.length, 0);
});

test('switch com PoE alimenta equipamento compatível', () => {
  const s = rig();
  const active = computeActive(cat, s);
  assert.equal(active.get('sw#1'), true);
  const a = poeAnalysis(cat, s, active);
  assert.equal(a.capacity, 1);
  assert.equal(a.demand, 1);
  assert.deepEqual(a.powered, ['ap#1']);
  assert.equal(a.ok, true);
  for (const m of a.problems) for (const c of ['pt', 'en', 'es']) assert.ok(m.message[c]);
});

test('potência insuficiente e orçamento excedido', () => {
  const s = rig({ n: 2 });
  const a = poeAnalysis(cat, s, computeActive(cat, s));
  assert.ok(a.capacity < a.demand);
  assert.ok(a.problems.some((p) => p.code === 'budget'));
  assert.equal(a.powered.length, 1);
});

test('cabo desconectado e fonte sem energia', () => {
  const off = rig({ poeCables: false });
  assert.equal(poeAnalysis(cat, off).powered.length, 0);
  const noPower = rig();
  const active = new Map(computeActive(cat, noPower));
  active.set('sw#1', false);
  const a = poeAnalysis(cat, noPower, active);
  assert.equal(a.powered.length, 0);
  assert.ok(a.problems.some((p) => p.code === 'source-off'));
});

test('dados propagam sem depender da alimentação remota', () => {
  const s = rig({ poeCables: false });
  s.cables.push(cable('data', 'tomada#1', 'out-ac-1', 'sw#1', 'out-rj45-1', 'rj45'));
  const paths = poeDataPaths(cat, s);
  assert.equal(paths.length, 1);
  assert.equal(paths[0].type, 'rj45');
  assert.equal(poeConsumers(cat, s).length, 1);
  assert.equal(poePowerState(cat, s).powered.get('ap#1'), false);
  assert.equal(poePowerState(cat, { devices: [dev('a#1', 'apAc')], cables: [] }).powered.get('a#1'), false);
});
