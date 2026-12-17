// Extensão de slots do catálogo: funciona sem #50 e aceita injeção opcional dele.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CATALOG_SLOT_CONTRACT, CATALOG_SLOT_DEFS, CATALOG_SLOT_KIND,
  createCatalogSlots, slotsFor, isCompatible, attachAccessory, detachAccessory,
  slotSummary, slotLabel,
} from '../src/data/catalog-slots.js';
import { CATALOG } from '../src/data/equipment.js';
import { bill } from '../src/engine/graph.js';

const state = (type = 'cam-mirrorless', uid = 'cam#1') => ({
  devices: [{ uid, type, x: 0, y: 0 }], cables: [], seq: 1,
});

test('contrato de extensão e definições imutáveis, todas opcionais', () => {
  assert.equal(CATALOG_SLOT_CONTRACT, 'onair.catalog.slots/1');
  assert.deepEqual(CATALOG_SLOT_KIND, { MECHANICAL: 'mechanical', OPTICAL: 'optical', POWER: 'power' });
  assert.ok(Object.isFrozen(CATALOG_SLOT_DEFS));
  for (const [type, defs] of Object.entries(CATALOG_SLOT_DEFS)) {
    assert.ok(Array.isArray(defs) && defs.length > 0, type);
    for (const s of defs) {
      assert.equal(s.optional, true, `${type}/${s.id}: acessório opcional`);
      assert.ok(s.accepts.length, `${type}/${s.id}: sem acessórios aceitos`);
      for (const lang of ['pt', 'en', 'es']) assert.ok(s.label[lang]?.trim(), `${type}/${s.id}/${lang}`);
    }
  }
});

test('positivo: câmera aceita lente, tripé e pilhas; troca e remoção', () => {
  const s = state();
  assert.equal(isCompatible('cam-mirrorless', 'lens', 'lente'), true);
  assert.equal(isCompatible('cam-mirrorless', 'mount', 'tripe'), true);
  assert.equal(isCompatible('cam-mirrorless', 'power', 'pilhas'), true);
  assert.equal(attachAccessory(s, 'cam#1', 'lens', 'lente').ok, true);
  assert.equal(attachAccessory(s, 'cam#1', 'mount', 'tripe').ok, true);
  assert.equal(attachAccessory(s, 'cam#1', 'power', 'pilhas').ok, true);
  assert.deepEqual(s.cables, [], 'extensão não cria cabos');
  assert.deepEqual(slotSummary(s, 'cam#1'), { filled: 3, total: 3 });
  assert.equal(detachAccessory(s, 'cam#1', 'lens').ok, true);
  assert.equal(slotSummary(s, 'cam#1').filled, 2);
  assert.equal(attachAccessory(s, 'cam#1', 'mount', 'pedestal').ok, true);
  assert.equal(s.devices[0].accessories.filter((a) => a.slotId === 'mount').length, 1);
});

test('negativo: host incompatível, slot errado, acessório errado e duplicata', () => {
  const s = state('mesa-som', 'mesa#1');
  assert.deepEqual(slotsFor('mesa-som'), []);
  assert.equal(attachAccessory(s, 'mesa#1', 'lens', 'lente').reason, 'incompatible');
  assert.equal(isCompatible('cam-mirrorless', 'lens', 'tripe'), false);
  assert.equal(isCompatible('cam-mirrorless', 'power', 'lente'), false);
  assert.equal(isCompatible('cam-mirrorless', 'inexistente', 'lente'), false);
  const s2 = state();
  assert.equal(attachAccessory(s2, 'cam#1', 'lens', 'lente').ok, true);
  assert.equal(attachAccessory(s2, 'cam#1', 'lens', 'lente').reason, 'duplicate');
  assert.equal(attachAccessory(s2, 'cam#1', 'lens', 'tripe').reason, 'incompatible');
  assert.equal(attachAccessory(s2, 'cam#1', 'inexistente', 'lente').reason, 'incompatible');
  assert.equal(detachAccessory(s2, 'cam#1', 'inexistente').reason, 'not-found');
  assert.equal(slotSummary(s2, 'desconhecido').total, 0);
});

test('sem #50: módulo é autônomo, não importa equipment-slots e não mexe em custo', () => {
  const src = readFileSync(new URL('../src/data/catalog-slots.js', import.meta.url), 'utf8');
  assert.ok(!/from\s+['"][^'"]*equipment-slots\.js['"]/.test(src), 'sem dependência estática do #50');
  const api = createCatalogSlots();
  assert.equal(api.engine.withSlotEffects, null);
  assert.equal(api.engine.evaluateWithSlots, null);
  assert.equal(api.engine.bill, null);
  const s = state();
  attachAccessory(s, 'cam#1', 'lens', 'lente');
  attachAccessory(s, 'cam#1', 'power', 'pilhas');
  assert.deepEqual(bill(CATALOG, s), bill(CATALOG, state()), 'acessório não altera custo');
  assert.equal(api.slotsFor('cam-mirrorless').length, 3, 'consulta funciona sem #50');
});

test('i18n: rótulos pt/en/es pelo resolvedor canônico, sem dicionário concorrente', () => {
  assert.equal(slotLabel('cam-mirrorless', 'lens', 'pt'), 'Encaixe de lente');
  assert.equal(slotLabel('cam-mirrorless', 'lens', 'en'), 'Lens mount');
  assert.equal(slotLabel('cam-mirrorless', 'lens', 'es'), 'Montura de lente');
  assert.equal(slotLabel('cam-mirrorless', 'mount', 'pt'), 'Encaixe de tripé');
  assert.equal(slotLabel('cam-mirrorless', 'power', 'es'), 'Compartimento de pilas');
  assert.equal(slotLabel('cam-mirrorless', 'inexistente', 'pt'), '');
});

test('host novo sem editar arquivos: register() e descoberta por porta/role', () => {
  const api = createCatalogSlots();
  assert.equal(api.register('cam-nova-63', [
    { id: 'lens', kind: 'optical', accepts: ['lente'], optional: true, label: { pt: 'Lente nova', en: 'New lens', es: 'Lente nueva' } },
  ]), true);
  assert.equal(api.isCompatible('cam-nova-63', 'lens', 'lente'), true);
  assert.equal(isCompatible('cam-nova-63', 'lens', 'lente'), false, 'registro é por instância');
  const catalog = {
    'cam-injetada': {
      ports: [{ dir: 'in', type: 'lente', id: 'in-lente-1' }, { dir: 'in', type: 'pilha', id: 'in-pilha-1' }],
      roles: ['camera', 'camera-nova'],
    },
  };
  const api2 = createCatalogSlots({ catalog });
  assert.deepEqual(api2.slotsFor('cam-injetada').map((s) => s.id).sort(), ['lens', 'mount', 'power']);
  assert.equal(api2.isCompatible('cam-injetada', 'power', 'pilhas'), true);
  assert.equal(api2.isCompatible('cam-injetada', 'mount', 'tripe-pesado'), true);
});

test('injeção opcional do #50: defs dele prevalecem, funções são delegadas, sem duplicar custo', () => {
  let attachCalls = 0;
  const base = {
    slotsFor: (type) => type === 'cam-mirrorless'
      ? [{ id: 'lens', kind: 'optical', accepts: ['lente'], optional: false, label: { pt: 'Lente #50', en: '#50 lens', es: 'Lente #50' } }]
      : [],
    attachAccessory: () => { attachCalls++; return { ok: true, delegated: true }; },
    detachAccessory: () => ({ ok: true, delegated: true }),
    withSlotEffects: (st) => ({ ...st, injected: true }),
    evaluateWithSlots: () => ({ injected: true }),
    computeActiveWithSlots: () => [],
    onAirWithSlots: () => true,
    bill: () => 999,
    onAir: () => true,
  };
  const api = createCatalogSlots({ ...base, engine: base });
  const lensDef = api.slotsFor('cam-mirrorless').find((s) => s.id === 'lens');
  assert.equal(lensDef.optional, false, '#50 é a fonte do que ele define');
  assert.deepEqual(lensDef.label, { pt: 'Lente #50', en: '#50 lens', es: 'Lente #50' });
  assert.ok(api.slotsFor('cam-mirrorless').some((s) => s.id === 'mount'), 'extensão acrescenta o que falta');
  assert.deepEqual(api.attachAccessory(state(), 'cam#1', 'lens', 'lente'), { ok: true, delegated: true });
  assert.equal(attachCalls, 1);
  assert.deepEqual(api.detachAccessory(state(), 'cam#1', 'lens'), { ok: true, delegated: true });
  assert.equal(api.engine.evaluateWithSlots, base.evaluateWithSlots, 'mesma função, sem reimplementação');
  assert.equal(api.engine.computeActiveWithSlots, base.computeActiveWithSlots);
  assert.equal(api.engine.onAirWithSlots, base.onAirWithSlots);
  assert.equal(api.engine.withSlotEffects, base.withSlotEffects);
  assert.equal(api.engine.bill, base.bill, 'custo continua só no motor');
  assert.equal(api.engine.onAir, base.onAir);
});
