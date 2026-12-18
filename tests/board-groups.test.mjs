import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUP_CONTRACT, createGroup, renameGroup, ungroup,
  setCollapsed, groupStatus, hydrateGroups, snapshot, restore } from '../src/data/board-groups.js';

const fresh = () => ({
  devices: [
    { uid: 'cam1', type: 'cam-fixa', x: 100, y: 100, accessories: [{ uid: 'lente@1', slotId: 'lens', type: 'lente' }] },
    { uid: 'cam2', type: 'cam-fixa', x: 400, y: 100 },
    { uid: 'cam3', type: 'cam-fixa', x: 700, y: 100 },
  ],
  cables: [{ id: 'c1', type: 'sdi', from: { uid: 'cam1', port: 'out-sdi-1' }, to: { uid: 'cam3', port: 'in-sdi-1' } }],
  groups: [], groupSeq: 0,
});

test('contrato e mínimo de dois membros', () => {
  assert.equal(GROUP_CONTRACT, 'onair.board.groups/1');
  const s = fresh();
  assert.equal(createGroup(s, ['cam1']).ok, false);
  assert.equal(s.groups.length, 0);
});

test('cria grupo sem duplicar equipamentos', () => {
  const s = fresh();
  const r = createGroup(s, ['cam1', 'cam2', 'cam1'], 'Cinegrafia');
  assert.equal(r.ok, true);
  assert.deepEqual(r.group.uids, ['cam1', 'cam2']);
  assert.equal(s.devices.length, 3);
  assert.equal(groupStatus(s, r.group.id).count, 2);
});

test('um device pertence a no máximo um grupo', () => {
  const s = fresh();
  const a = createGroup(s, ['cam1', 'cam2'], 'A').group;
  const b = createGroup(s, ['cam2', 'cam3'], 'B').group;
  assert.deepEqual(s.groups.find((g) => g.id === a.id).uids, ['cam1']);
  assert.deepEqual(s.groups.find((g) => g.id === b.id).uids, ['cam2', 'cam3']);
});

test('renomeia e desfaz grupo', () => {
  const s = fresh();
  const g = createGroup(s, ['cam1', 'cam2'], 'A').group;
  assert.equal(renameGroup(s, g.id, 'Cinegrafia').ok, true);
  assert.equal(s.groups[0].name, 'Cinegrafia');
  assert.equal(ungroup(s, g.id).ok, true);
  assert.equal(s.groups.length, 0);
});

test('restore recusa foto anterior ao Recomeçar (seq reiniciado)', () => {
  const s = fresh(); s.seq = 10;
  createGroup(s, ['cam1', 'cam2'], 'A');
  const before = snapshot(s);
  s.seq = 0; s.groups = [];
  assert.equal(restore(s, before).ok, false);
  assert.equal(s.groups.length, 0);
});

test('recolhimento é apenas estado visual', () => {
  const s = fresh();
  const g = createGroup(s, ['cam1', 'cam2'], 'A').group;
  const before = JSON.stringify({ devices: s.devices, cables: s.cables });
  assert.equal(setCollapsed(s, g.id, true).ok, true);
  assert.equal(groupStatus(s, g.id).collapsed, true);
  assert.equal(JSON.stringify({ devices: s.devices, cables: s.cables }), before);
  setCollapsed(s, g.id, false);
  assert.equal(groupStatus(s, g.id).collapsed, false);
});

test('status conta falhas internas e conexões externas', () => {
  const s = fresh();
  const g = createGroup(s, ['cam1', 'cam2'], 'A').group;
  const st = groupStatus(s, g.id);
  assert.ok(st.faults >= 0);
  assert.equal(st.external, 1); // cam1 -> cam3 (fora do grupo)
});

test('contador ignora membro excluído da bancada', () => {
  const s = fresh();
  const g = createGroup(s, ['cam1', 'cam2'], 'A').group;
  s.devices = s.devices.filter((d) => d.uid !== 'cam2');
  const st = groupStatus(s, g.id);
  assert.equal(st.count, 1);
  assert.ok(Number.isFinite(st.faults));
});

test('hydrate remove uids órfãos e grupos duplicados', () => {
  const s = fresh();
  s.groups = [{ id: 'g1', uids: ['cam1', 'nope'], name: 'A' }, { id: 'g1', uids: ['cam2'] }];
  const hs = hydrateGroups(s);
  assert.equal(hs.length, 1);
  assert.deepEqual(hs[0].uids, ['cam1']);
});

test('snapshot e restore preservam posições e grupos', () => {
  const s = fresh();
  createGroup(s, ['cam1', 'cam2'], 'A');
  const before = snapshot(s);
  s.devices[0].x = 200; s.groups = [];
  assert.equal(restore(s, before).ok, true);
  assert.equal(s.devices[0].x, 100);
  assert.equal(s.groups.length, 1);
});
