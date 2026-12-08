import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
const ids = ["switch-rede-5","switch-rede-7","switch-rede-10","switch-rede-12","switch-rede-20","switch-rede-poe-4","switch-rede-poe-16","roteador-wifi-6","roteador-failover-3","modem-5g","modem-fibra","decoder-hdmi-4k","decoder-sdi-4k","encoder-rede-hdmi","encoder-rede-sdi","access-point-poe","conversor-fibra-poe","regua-5","regua-6","regua-10","regua-12","regua-rack-9","extensao-10m","extensao-20m","nobreak-1kva-rack","nobreak-3kva","nobreak-6kva","gerador-12","gerador-silencioso-6","carregador-pilhas-8","fonte-12v-3saidas"];
test('lote 64: equipamentos presentes e sem duplicatas', () => {
  for (const id of ids) assert.ok(CATALOG[id], id + ' ausente');
  assert.equal(new Set(Object.keys(CATALOG)).size, Object.keys(CATALOG).length);
});
test('lote 64: traducao e portas', () => {
  for (const id of ids) {
    const e = CATALOG[id];
    assert.ok(e.name.pt && e.name.en && e.name.es, id);
    assert.ok(e.desc.pt && e.desc.en && e.desc.es, id);
    for (const p of e.ports) assert.ok(p.label.pt && p.label.en && p.label.es, id + '/' + p.id);
  }
});
