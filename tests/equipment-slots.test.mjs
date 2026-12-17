import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SLOT_CONTRACT, slotsFor, isCompatible, attachAccessory, detachAccessory, evaluateWithSlots, slotSummary } from '../src/data/equipment-slots.js';
import { CATALOG } from '../src/data/equipment.js';

test('contrato e definições por equipamento', () => {
  assert.equal(SLOT_CONTRACT, 'onair.equipment.slots/1');
  assert.equal(slotsFor('cam-mirrorless').length, 3);
  assert.deepEqual(slotsFor('local-tomada'), []);
  assert.equal(isCompatible('cam-mirrorless','lens','lente'), true);
  assert.equal(isCompatible('cam-mirrorless','lens','tripe'), false);
});

test('anexar, substituir e remover acessório', () => {
  const s = { devices:[{uid:'cam#1',type:'cam-mirrorless',x:0,y:0}], cables:[], seq:1 };
  assert.equal(attachAccessory(s,'cam#1','lens','lente').ok, true);
  assert.equal(attachAccessory(s,'cam#1','lens','lente').reason, 'duplicate');
  assert.equal(slotSummary(s,'cam#1').filled, 1);
  assert.equal(attachAccessory(s,'cam#1','mount','tripe').ok, true);
  assert.equal(detachAccessory(s,'cam#1','lens').ok, true);
  assert.equal(slotSummary(s,'cam#1').filled, 1);
});

test('acessórios viram efeito real no motor sem mudar topologia', () => {
  const s = { devices:[{uid:'cam#1',type:'cam-mirrorless',x:0,y:0}], cables:[], seq:1 };
  attachAccessory(s,'cam#1','power','pilhas');
  const before = s.cables.length;
  const ev = evaluateWithSlots(CATALOG, s, { requirements:[] });
  assert.ok(ev.active);
  assert.equal(s.cables.length, before);
});
