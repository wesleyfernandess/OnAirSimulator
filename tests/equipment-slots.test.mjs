import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SLOT_CONTRACT, SLOT_KIND, slotsFor, isCompatible, slotOptions, attachAccessory, detachAccessory, accessoryAt, slotSummary, migrateSlotState } from '../src/data/equipment-slots.js';
import { CATALOG } from '../src/data/equipment.js';
import { computeActive, bill } from '../src/engine/graph.js';

const state = (type = 'cam-mirrorless', uid = 'cam#1') => ({ devices: [{ uid, type, x: 0, y: 0 }], cables: [], seq: 1 });
const power = (s) => {
  s.devices.push({ uid: 'local-tomada#9', type: 'local-tomada', x: 0, y: 0 });
  s.cables.push({ id: 'ac-1', type: 'ac', from: { uid: 'local-tomada#9', port: 'out-ac-1' }, to: { uid: 'cam#1', port: 'in-ac-1' } });
  return s;
};

test('contrato e definições vêm das portas reais do equipamento', () => {
  assert.equal(SLOT_CONTRACT, 'onair.equipment.slots/1');
  assert.deepEqual(SLOT_KIND, { MECHANICAL: 'mechanical', OPTICAL: 'optical', POWER: 'power', EXPANSION: 'expansion' });
  assert.deepEqual(slotsFor('cam-mirrorless').map((s) => s.id).sort(), ['lens', 'mount']);
  assert.deepEqual(slotsFor('cam-ptz').map((s) => s.id), ['mount'], 'câmera AC-only não ganha compartimento de pilha');
  assert.ok(slotsFor('mic-sf').some((s) => s.id === 'power'), 'mic sem fio tem porta de pilha');
  assert.deepEqual(slotsFor('local-tomada'), []);
  assert.equal(isCompatible('cam-mirrorless', 'lens', 'lente'), true);
  assert.equal(isCompatible('cam-mirrorless', 'power', 'pilhas'), false);
  assert.deepEqual(slotOptions('cam-mirrorless', 'lens'), ['lente']);
});

test('lente encaixada vira cabo real na porta in-lente e satisfaz a câmera', () => {
  const s = power(state());
  const before = bill(CATALOG, s).total;
  const r = attachAccessory(s, 'cam#1', 'lens', 'lente');
  assert.equal(r.ok, true);
  assert.equal(s.devices.some((d) => d.uid === r.accessory.uid && d.type === 'lente'), true);
  assert.deepEqual(s.cables.find((c) => c.slot), { id: `slot:lens:${r.accessory.uid}`, type: 'lente', from: { uid: r.accessory.uid, port: 'out-lente-1' }, to: { uid: 'cam#1', port: 'in-lente-1' }, slot: true });
  assert.equal(bill(CATALOG, s).total, before + CATALOG.lente.price, 'acessório entra no custo');
  assert.equal(computeActive(CATALOG, s).get('cam#1'), true, 'câmera com lente + energia fica ativa');
  assert.equal(slotSummary(s, 'cam#1').filled, 1);
  assert.equal(attachAccessory(s, 'cam#1', 'lens', 'lente').reason, 'duplicate');
});

test('pilha AA não encaixa em câmera sem porta de pilha (nada de cabo para porta inexistente)', () => {
  const s = state('cam-ptz', 'ptz#1');
  assert.equal(isCompatible('cam-ptz', 'power', 'pilhas'), false);
  assert.equal(attachAccessory(s, 'ptz#1', 'power', 'pilhas').reason, 'incompatible');
  assert.equal(s.devices.length, 1);
  assert.equal(s.cables.length, 0);
});

test('pilha no microfone sem fio liga in-pilha e custa o preço da pilha', () => {
  const s = state('mic-sf', 'mic#1');
  const before = bill(CATALOG, s).total;
  assert.equal(attachAccessory(s, 'mic#1', 'power', 'pilhas').ok, true);
  assert.equal(s.cables[0].to.port, 'in-pilha-1');
  assert.equal(computeActive(CATALOG, s).get('mic#1'), true);
  assert.equal(bill(CATALOG, s).total, before + CATALOG.pilhas.price);
});

test('tripé encaixado é equipamento real: conta no requisito e no custo', () => {
  const s = state();
  const before = bill(CATALOG, s).total;
  const r = attachAccessory(s, 'cam#1', 'mount', 'tripe');
  assert.equal(r.ok, true);
  assert.equal(s.devices.filter((d) => CATALOG[d.type].roles.includes('tripod')).length, 1, 'tripé deixa de ser virtual de graça');
  assert.equal(bill(CATALOG, s).total, before + CATALOG.tripe.price);
  assert.equal(s.cables.length, 0, 'suporte mecânico não inventa cabo');
});

test('remover encaixe tira o equipamento e o cabo, devolvendo o custo', () => {
  const s = power(state());
  const before = bill(CATALOG, s).total;
  attachAccessory(s, 'cam#1', 'lens', 'lente');
  const r = detachAccessory(s, 'cam#1', 'lens');
  assert.equal(r.ok, true);
  assert.equal(accessoryAt(s, 'cam#1', 'lens'), undefined);
  assert.equal(s.devices.some((d) => d.accessoryOf === 'cam#1'), false);
  assert.equal(s.cables.some((c) => c.slot), false);
  assert.equal(bill(CATALOG, s).total, before);
});

test('porta de encaixe ocupada por outro cabo recusa em vez de duplicar', () => {
  const s = power(state());
  s.devices.push({ uid: 'lente#2', type: 'lente', x: 0, y: 0 });
  s.cables.push({ id: 'manual', type: 'lente', from: { uid: 'lente#2', port: 'out-lente-1' }, to: { uid: 'cam#1', port: 'in-lente-1' } });
  assert.equal(attachAccessory(s, 'cam#1', 'lens', 'lente').reason, 'busy');
});

test('captura no PC ocupa um slot PCIe livre e vira card visível', () => {
  const s = { devices: [{ uid: 'pc#1', type: 'pc', x: 0, y: 0 }], cables: [], seq: 1 };
  const r = attachAccessory(s, 'pc#1', 'capture', 'cap-sdi');
  assert.equal(r.ok, true);
  assert.equal(s.cables[0].to.port, 'in-pcie-1');
  const c2 = attachAccessory(s, 'pc#1', 'capture', 'cap-hdmi');
  assert.equal(c2.ok, true);
  assert.equal(s.devices.some((d) => d.uid === r.accessory.uid), false, 'troca remove o acessório antigo');
  assert.equal(s.cables.filter((c) => c.to.uid === 'pc#1' && c.to.port === 'in-pcie-1').length, 1, 'porta PCIe liberada é reusada');
  assert.equal(attachAccessory(s, 'pc#1', 'capture', 'cap-usb').ok, true, 'USB do PC ainda livre');
  assert.equal(s.cables.some((c) => c.to.uid === 'pc#1' && c.to.port === 'in-usb-1'), true);
});

test('save antigo: materializa encaixe válido, descarta inválido e limpa accessories', () => {
  const s = state('cam-ptz', 'ptz#1');
  s.devices[0].accessories = [
    { slotId: 'power', type: 'pilhas', uid: 'pilhas@ptz#1' },
    { slotId: 'mount', type: 'tripe', uid: 'tripe@ptz#1' },
  ];
  assert.equal(migrateSlotState(s), true);
  assert.equal(s.devices[0].accessories, undefined);
  assert.equal(s.devices.some((d) => d.type === 'pilhas'), false, 'pilha inválida descartada');
  assert.equal(accessoryAt(s, 'ptz#1', 'mount')?.type, 'tripe');
  const s2 = state('mic-sf', 'mic#1');
  s2.devices[0].accessories = [{ slotId: 'power', type: 'pilhas', uid: 'pilhas@mic#1' }];
  migrateSlotState(s2);
  assert.equal(s2.cables[0].to.port, 'in-pilha-1', 'encaixe válido do save antigo vira cabo real');
});
