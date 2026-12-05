// Enciclopédia: a consulta precisa sair do mesmo catálogo, sem base paralela.
// Estes testes garantem que nomes, papéis, portas e glossário são derivados de
// equipment.js, roles.js e ports.js — e que os filtros usam exatamente esses dados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUIPMENT, CATEGORIES } from '../src/data/equipment.js';
import { PORTS } from '../src/data/ports.js';
import { ROLES } from '../src/data/roles.js';
import {
  CATS, ENTRIES, PORT_TYPES, entryById, entryFor, filterEntries, groupPorts, partnersOf,
} from '../src/ui/encyclopedia.js';

test('enciclopédia: uma ficha por equipamento, sem base duplicada', () => {
  assert.equal(ENTRIES.length, EQUIPMENT.length);
  assert.equal(new Set(ENTRIES.map((e) => e.id)).size, EQUIPMENT.length);
  for (const item of EQUIPMENT) {
    const entry = entryById(item.id);
    assert.ok(entry, `sem ficha para ${item.id}`);
    assert.equal(entry.name, item.name);
    assert.equal(entry.desc, item.desc);
    assert.equal(entry.cat, item.cat);
    assert.equal(entry.price, item.price);
    assert.equal(entry.fixed, !!item.fixed);
    assert.equal(entry.roles.length, (item.roles || []).length);
    assert.equal(entry.ports.reduce((n, g) => n + g.count, 0), (item.ports || []).length);
  }
});

test('enciclopédia: papéis vêm do dicionário canônico', () => {
  for (const entry of ENTRIES) {
    for (const role of entry.roles) {
      assert.ok(ROLES[role.id], `${entry.id}: papel não documentado (${role.id})`);
      assert.equal(role.desc, ROLES[role.id]);
    }
  }
});

test('enciclopédia: categorias cobrem o catálogo e os itens fixos do local', () => {
  for (const e of EQUIPMENT) assert.ok(CATS.includes(e.cat), `${e.id}: categoria fora da enciclopédia`);
  for (const c of CATEGORIES) assert.ok(CATS.includes(c), `categoria do catálogo ausente: ${c}`);
});

test('enciclopédia: portas repetidas viram uma linha com contagem e obrigatoriedade', () => {
  const mixer = EQUIPMENT.find((e) => e.ports.filter((p) => p.dir === 'in' && p.type === 'xlr').length > 1);
  assert.ok(mixer, 'catálogo sem mesa com XLR repetido para testar o agrupamento');
  const groups = groupPorts(mixer);
  const xlr = groups.find((g) => g.dir === 'in' && g.type === 'xlr');
  assert.equal(xlr.count, mixer.ports.filter((p) => p.dir === 'in' && p.type === 'xlr').length);
  assert.equal(groups.reduce((n, g) => n + g.count, 0), mixer.ports.length);
  const powered = EQUIPMENT.find((e) => e.ports.some((p) => p.req));
  assert.ok(groupPorts(powered).some((g) => g.req));
});

test('enciclopédia: parceiros de cabo têm a porta oposta e nunca são o próprio item', () => {
  const ptz = EQUIPMENT.find((e) => e.id === 'cam-ptz');
  assert.ok(ptz, 'câmera PTZ ausente do catálogo');
  const out = ptz.ports.find((p) => p.dir === 'out' && p.type !== 'ac');
  assert.ok(out, 'câmera PTZ sem saída de sinal');
  const partners = partnersOf(ptz.id, out.type, out.dir);
  assert.ok(partners.length > 0, 'nenhum equipamento recebe o cabo da câmera');
  assert.ok(!partners.some((p) => p.id === ptz.id));
  for (const p of partners) {
    const target = EQUIPMENT.find((e) => e.id === p.id);
    assert.ok(target.ports.some((port) => port.dir === 'in' && port.type === out.type));
  }
  // Entrada não pode "ligar em" entrada: parceiros são o oposto da direção consultada.
  assert.equal(partnersOf(ptz.id, out.type, 'in').every((p) => {
    const target = EQUIPMENT.find((e) => e.id === p.id);
    return target.ports.some((port) => port.dir === 'out' && port.type === out.type);
  }), true);
});

test('enciclopédia: filtros usam nome, papel, porta e tipo de cabo', () => {
  assert.equal(filterEntries().length, ENTRIES.length);
  assert.ok(filterEntries({ q: 'teleprompter' }).every((e) => e.search.includes('teleprompter')));
  assert.ok(filterEntries({ q: 'teleprompter' }).length >= 1);
  const video = filterEntries({ cat: 'Vídeo' });
  assert.ok(video.length >= 1 && video.every((e) => e.cat === 'Vídeo'));
  const sdi = filterEntries({ type: 'sdi' });
  assert.ok(sdi.length >= 1 && sdi.every((e) => e.ports.some((g) => g.type === 'sdi')));
  assert.equal(filterEntries({ q: 'zzz-inexistente' }).length, 0);
});

test('enciclopédia: glossário deriva de ports.js e conta os equipamentos', () => {
  assert.deepEqual(PORT_TYPES.map((t) => t.id), Object.keys(PORTS));
  for (const t of PORT_TYPES) {
    assert.equal(t.label, PORTS[t.id].label);
    assert.equal(t.cable, PORTS[t.id].cable);
    assert.equal(t.desc, PORTS[t.id].desc);
    assert.equal(t.count, EQUIPMENT.filter((e) => e.ports.some((p) => p.type === t.id)).length);
  }
});

test('enciclopédia: ficha de um item sem portas não inventa conexões', () => {
  const person = EQUIPMENT.find((e) => !e.ports.length);
  assert.ok(person, 'catálogo sem item de apoio para testar ficha sem portas');
  const entry = entryFor(person);
  assert.deepEqual(entry.ports, []);
  assert.equal(entry.roles.length, (person.roles || []).length);
});
