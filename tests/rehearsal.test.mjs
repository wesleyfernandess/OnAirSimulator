import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { rehearsalReport, rehearsalTimeline } from '../src/data/rehearsal.js';

const P = (id, dir, type, req = false) => ({ id, dir, type, req, label: type });
const base = (devices, cables = []) => ({ devices, cables });
const fixed = { uid: 'ac#1', type: 'local-tomada' };
const ac = (uid, port = 'in-ac-1') => ({ id: `c-${uid}`, from: { uid: 'ac#1', port: 'out-ac-1' }, to: { uid, port }, type: 'ac' });

test('ensaio: transmissores sem fio precisam de pilha reserva fora do circuito', () => {
  const sem = base([fixed, { uid: 'mic#1', type: 'mic-sf' }, { uid: 'rx#1', type: 'mic-rx' }], [ac('rx#1')]);
  const r1 = rehearsalReport(CATALOG, sem);
  assert.equal(r1.events.find((e) => e.id === 'wireless').ok, false);

  const com = base([
    fixed, { uid: 'mic#1', type: 'mic-sf' }, { uid: 'rx#1', type: 'mic-rx' },
    { uid: 'pilha#1', type: 'pilhas' }, { uid: 'pilha#2', type: 'pilhas' },
  ], [
    ac('rx#1'),
    { id: 'p1', from: { uid: 'pilha#1', port: 'out-pilha-1' }, to: { uid: 'mic#1', port: 'in-pilha-1' }, type: 'pilha' },
  ]);
  const r2 = rehearsalReport(CATALOG, com);
  assert.equal(r2.events.find((e) => e.id === 'wireless').ok, true);
});

test('ensaio: notebook de slides precisa de AC', () => {
  const sem = base([fixed, { uid: 'nb#1', type: 'notebook' }]);
  assert.equal(rehearsalReport(CATALOG, sem).events.find((e) => e.id === 'notebook-power').ok, false);
  const com = base([fixed, { uid: 'nb#1', type: 'notebook' }], [ac('nb#1')]);
  assert.equal(rehearsalReport(CATALOG, com).events.find((e) => e.id === 'notebook-power').ok, true);
});

test('ensaio: HDMI acima de 10 m exige conversor/alternativa', () => {
  const sem = base([fixed, { uid: 'cam#1', type: 'cam-fixa' }]);
  assert.equal(rehearsalReport(CATALOG, sem, { distanceM: 30 }).events.find((e) => e.id === 'hdmi-distance').ok, false);
  const com = base([fixed, { uid: 'cam#1', type: 'cam-fixa' }, { uid: 'conv#1', type: 'conv-hdmi-sdi' }], [ac('conv#1')]);
  assert.equal(rehearsalReport(CATALOG, com, { distanceM: 30 }).events.find((e) => e.id === 'hdmi-distance').ok, true);
  assert.equal(rehearsalReport(CATALOG, sem, { distanceM: 5 }).events.find((e) => e.id === 'hdmi-distance').ok, true);
});

test('ensaio: internet do local sem backup falha; modem 4G ativo cobre', () => {
  const sem = base([fixed, { uid: 'net#1', type: 'local-internet' }]);
  assert.equal(rehearsalReport(CATALOG, sem).events.find((e) => e.id === 'internet').ok, false);
  const com = base([fixed, { uid: 'net#1', type: 'local-internet' }, { uid: 'modem#1', type: 'modem-4g' }], [ac('modem#1')]);
  assert.equal(rehearsalReport(CATALOG, com).events.find((e) => e.id === 'internet').ok, true);
});

test('ensaio: condensador explícito sem phantom falha e com phantom passa', () => {
  const cat = {
    ...CATALOG,
    'mic-condensador-palco': { cat: 'Áudio', roles: ['mic'], ports: [P('in-phantom-1', 'in', 'phantom', true), P('out-xlr-1', 'out', 'xlr')] },
    'mesa-teste': { cat: 'Áudio', roles: ['mixer'], ports: [P('in-ac-1', 'in', 'ac', true), P('out-phantom-1', 'out', 'phantom'), P('out-xlr-1', 'out', 'xlr')] },
    'ac-teste': { cat: 'Local', roles: [], ports: [P('out-ac-1', 'out', 'ac')] },
  };
  const state = base([
    { uid: 'ac#1', type: 'ac-teste' }, { uid: 'cond#1', type: 'mic-condensador-palco' }, { uid: 'mesa#1', type: 'mesa-teste' },
  ], [
    { id: 'a', from: { uid: 'ac#1', port: 'out-ac-1' }, to: { uid: 'mesa#1', port: 'in-ac-1' }, type: 'ac' },
  ]);
  assert.equal(rehearsalReport(cat, state).events.find((e) => e.id === 'phantom').ok, false);
  state.cables.push({ id: 'p', from: { uid: 'mesa#1', port: 'out-phantom-1' }, to: { uid: 'cond#1', port: 'in-phantom-1' }, type: 'phantom' });
  // mesa-teste não tem entrada AC no catálogo fake; o teste isola o caminho phantom.
  assert.equal(rehearsalReport(cat, state).events.find((e) => e.id === 'phantom').ok, true);
});

test('ensaio: timeline é determinística e cobre 0–100%', () => {
  const line = rehearsalTimeline(20, 4);
  assert.equal(line.length, 5);
  assert.equal(line[0].pct, 0);
  assert.equal(line.at(-1).pct, 100);
  assert.deepEqual(rehearsalTimeline(20, 4), line);
});
