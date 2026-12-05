import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { injectFailure, rehearsalReport, rehearsalTimeline, simulateRehearsal } from '../src/data/rehearsal.js';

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

// --- Injeção de falhas (#4): o relatório antigo continua intacto; as falhas só passam
// quando a contingência existe de verdade na bancada. ---
const spare = [
  { uid: 'pilha#1', type: 'pilhas' }, { uid: 'pilha#2', type: 'pilhas' },
  { id: 'p1', from: { uid: 'pilha#1', port: 'out-pilha-1' }, to: { uid: 'mic#1', port: 'in-pilha-1' }, type: 'pilha' },
];
const wireless = (withSpare = false) => base(
  [fixed, { uid: 'mic#1', type: 'mic-sf' }, { uid: 'rx#1', type: 'mic-rx' }, ...(withSpare ? spare.slice(0, 2) : [])],
  [ac('rx#1'), ...(withSpare ? [spare[2]] : [])],
);

test('ensaio: injectFailure é puro, marca o evento e devolve timeline/score', () => {
  const report = rehearsalReport(CATALOG, wireless(), { distanceM: 5 });
  const original = JSON.parse(JSON.stringify(report));
  const injected = injectFailure(report, 'bateria');
  assert.deepEqual(report, original, 'o relatório de entrada não é mutado');
  const event = injected.events.find((e) => e.id === 'wireless');
  assert.equal(event.ok, false);
  assert.equal(event.injected, true);
  assert.equal(event.failureId, 'bateria');
  assert.deepEqual(injected.injected, ['bateria']);
  assert.equal(injected.stable, false);
  assert.ok(injected.timeline.some((e) => e.type === 'inject' && e.failureId === 'bateria'));
  assert.ok(injected.timeline.some((e) => e.type === 'failed' && e.failureId === 'bateria'));
  assert.equal(injected.score, Math.round(injected.events.filter((e) => e.ok).length / injected.events.length * 100));

  const covered = injectFailure(rehearsalReport(CATALOG, wireless(true), { distanceM: 5 }), 'bateria');
  assert.equal(covered.events.find((e) => e.id === 'wireless').ok, true, 'pilha reserva cobre a falha');
  assert.equal(covered.stable, true);
  assert.equal(covered.score, 100);
  assert.ok(covered.timeline.some((e) => e.type === 'mitigated' && e.failureId === 'bateria'));
});

test('ensaio: bateria, notebook, HDMI, internet e phantom só passam com a contingência', () => {
  // Pilha reserva fora do circuito.
  assert.equal(simulateRehearsal(CATALOG, wireless(), { distanceM: 5, failures: ['bateria'] }).failures[0].mitigated, false);
  const bat = simulateRehearsal(CATALOG, wireless(true), { distanceM: 5, failures: ['bateria'] });
  assert.equal(bat.failures[0].mitigated, true);

  // Notebook na tomada.
  const nb = base([fixed, { uid: 'nb#1', type: 'notebook' }]);
  assert.equal(simulateRehearsal(CATALOG, nb, { distanceM: 5, failures: ['notebook-sem-ac'] }).failures[0].mitigated, false);
  const nbAc = base([fixed, { uid: 'nb#1', type: 'notebook' }], [ac('nb#1')]);
  assert.equal(simulateRehearsal(CATALOG, nbAc, { distanceM: 5, failures: ['notebook-sem-ac'] }).failures[0].mitigated, true);

  // HDMI longo: conversor/SDI; a falha é avaliada em distância longa mesmo se o briefing for curto.
  const cam = base([fixed, { uid: 'cam#1', type: 'cam-fixa' }], [ac('cam#1')]);
  assert.equal(simulateRehearsal(CATALOG, cam, { distanceM: 30, failures: ['hdmi-longo'] }).failures[0].mitigated, false);
  assert.equal(simulateRehearsal(CATALOG, cam, { distanceM: 5, failures: ['hdmi-longo'] }).failures[0].mitigated, false);
  const camConv = base([fixed, { uid: 'cam#1', type: 'cam-fixa' }, { uid: 'conv#1', type: 'conv-hdmi-sdi' }], [ac('cam#1'), ac('conv#1')]);
  assert.equal(simulateRehearsal(CATALOG, camConv, { distanceM: 30, failures: ['hdmi-longo'] }).failures[0].mitigated, true);

  // Internet do local com modem 4G ativo.
  const net = base([fixed, { uid: 'net#1', type: 'local-internet' }]);
  assert.equal(simulateRehearsal(CATALOG, net, { distanceM: 5, failures: ['internet-oscila'] }).failures[0].mitigated, false);
  const net4g = base([fixed, { uid: 'net#1', type: 'local-internet' }, { uid: 'modem#1', type: 'modem-4g' }], [ac('modem#1')]);
  assert.equal(simulateRehearsal(CATALOG, net4g, { distanceM: 5, failures: ['internet-oscila'] }).failures[0].mitigated, true);

  // Phantom no condensador explícito.
  const cat = {
    ...CATALOG,
    'mic-condensador-palco': { cat: 'Áudio', roles: ['mic'], ports: [P('in-phantom-1', 'in', 'phantom', true), P('out-xlr-1', 'out', 'xlr')] },
    'mesa-teste': { cat: 'Áudio', roles: ['mixer'], ports: [P('in-ac-1', 'in', 'ac', true), P('out-phantom-1', 'out', 'phantom'), P('out-xlr-1', 'out', 'xlr')] },
    'ac-teste': { cat: 'Local', roles: [], ports: [P('out-ac-1', 'out', 'ac')] },
  };
  const cond = (withPhantom = false) => base([
    { uid: 'ac#1', type: 'ac-teste' }, { uid: 'cond#1', type: 'mic-condensador-palco' }, { uid: 'mesa#1', type: 'mesa-teste' },
  ], [
    ac('mesa#1'),
    ...(withPhantom ? [{ id: 'p', from: { uid: 'mesa#1', port: 'out-phantom-1' }, to: { uid: 'cond#1', port: 'in-phantom-1' }, type: 'phantom' }] : []),
  ]);
  assert.equal(simulateRehearsal(cat, cond(), { distanceM: 5, failures: ['phantom'] }).failures[0].mitigated, false);
  assert.equal(simulateRehearsal(cat, cond(true), { distanceM: 5, failures: ['phantom'] }).failures[0].mitigated, true);
});

test('ensaio: câmera sem foco exige câmera ativa e operador', () => {
  const cam = base([fixed, { uid: 'cam#1', type: 'cam-fixa' }], [ac('cam#1')]);
  const sem = simulateRehearsal(CATALOG, cam, { distanceM: 5, failures: ['camera-sem-foco'] });
  assert.equal(sem.failures[0].mitigated, false);
  assert.equal(sem.events.find((e) => e.id === 'signal').ok, false, 'a contingência de foco sobrescreve o evento genérico');
  const com = base([fixed, { uid: 'cam#1', type: 'cam-fixa' }, { uid: 'cine#1', type: 'cinegrafista' }], [ac('cam#1')]);
  const comRun = simulateRehearsal(CATALOG, com, { distanceM: 5, failures: ['camera-sem-foco'] });
  assert.equal(comRun.failures[0].mitigated, true);
  assert.equal(comRun.timeline.find((e) => e.type === 'mitigated' && e.failureId === 'camera-sem-foco').ok, true);
});

test('ensaio: várias falhas geram timeline inject → mitigated/failed → stable sem mutar a bancada', () => {
  const state = base([fixed, { uid: 'nb#1', type: 'notebook' }, { uid: 'net#1', type: 'local-internet' }], [ac('nb#1')]);
  const before = JSON.stringify(state);
  const r = simulateRehearsal(CATALOG, state, {
    distanceM: 5,
    failures: ['notebook-sem-ac', 'internet-oscila', 'hdmi-longo', 'inexistente', 'notebook-sem-ac'],
    ticks: 6,
  });
  assert.equal(JSON.stringify(state), before, 'a bancada não é alterada');
  assert.equal(r.ticks, 6);
  assert.deepEqual(r.injected, ['notebook-sem-ac', 'internet-oscila', 'hdmi-longo', 'inexistente'], 'falha repetida é ignorada');
  assert.equal(r.failures.find((f) => f.id === 'notebook-sem-ac').mitigated, true);
  assert.equal(r.failures.find((f) => f.id === 'internet-oscila').mitigated, false);
  assert.equal(r.failures.find((f) => f.id === 'inexistente').unknown, true);
  assert.ok(r.timeline.some((e) => e.type === 'inject' && e.failureId === 'notebook-sem-ac'));
  assert.ok(r.timeline.some((e) => e.type === 'mitigated' && e.failureId === 'notebook-sem-ac'));
  assert.ok(r.timeline.some((e) => e.type === 'failed' && e.failureId === 'internet-oscila'));
  assert.equal(r.timeline[0].pct, 0);
  assert.equal(r.timeline.at(-1).type, 'stable');
  assert.equal(r.timeline.at(-1).pct, 100);
  for (let i = 1; i < r.timeline.length; i++) assert.ok(r.timeline[i].at >= r.timeline[i - 1].at, 'timeline ordenada');
  assert.equal(r.stable, false);
  assert.equal(r.score, Math.round(r.events.filter((e) => e.ok).length / r.events.length * 100));
  assert.equal(rehearsalReport(CATALOG, state, { distanceM: 5 }).events[0].injected, undefined, 'rehearsalReport permanece intocado');
});
