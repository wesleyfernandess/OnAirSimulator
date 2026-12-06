// AGENTE 2 (Motor técnico) — C02 redundância real de internet.
// Rode com: node --test tests/engine-redundancy.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { computeActive, onAir, evaluate, linkState, linkUsable, switchLink,
  internetHealth, linkContingencies } from '../src/engine/graph.js';
import { rehearsalReport, injectFailure } from '../src/data/rehearsal.js';

const bench = (pairs) => ({ devices: pairs.map(([uid, type]) => ({ uid, type })), cables: [] });
const wire = (state, from, to, type) => {
  state.cables.push({ id: `c${state.cables.length + 1}`, from, to, type });
  return state;
};
const feedAc = (state, uid, outlet = 'ac', n = 1) =>
  wire(state, { uid: outlet, port: `out-ac-${n}` }, { uid, port: 'in-ac-1' }, 'ac');

// Dois encoders independentes: o link principal sai por um, o 4G pelo outro.
// Assim a comutação muda o CAMINHO DE SINAL, não apenas uma etiqueta de role.
function redundantBench() {
  const s = bench([
    ['ac', 'local-tomada'], ['ac2', 'local-tomada-palco'],
    ['cam', 'cam-fixa'], ['dist', 'dist-hdmi'],
    ['enc1', 'encoder-hdmi'], ['enc2', 'encoder-hdmi'],
    ['net', 'local-internet'], ['modem', 'modem-4g'],
  ]);
  feedAc(s, 'cam', 'ac', 1);
  feedAc(s, 'dist', 'ac', 2);
  feedAc(s, 'enc1', 'ac', 3);
  feedAc(s, 'enc2', 'ac2', 1);
  feedAc(s, 'modem', 'ac2', 2);
  wire(s, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'dist', port: 'in-hdmi-1' });
  wire(s, { uid: 'dist', port: 'out-hdmi-1' }, { uid: 'enc1', port: 'in-hdmi-1' });
  wire(s, { uid: 'dist', port: 'out-hdmi-2' }, { uid: 'enc2', port: 'in-hdmi-1' });
  wire(s, { uid: 'enc1', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });
  wire(s, { uid: 'enc2', port: 'out-rj45-1' }, { uid: 'modem', port: 'in-rj45-1' });
  return s;
}

const reachBrief = { requirements: [{ id: 'cam', check: { type: 'reach', role: 'camera', min: 1 } }] };
const redundancyBrief = { requirements: [{ id: 'red', check: { type: 'redundancy' } }] };

// --- Estado de link e retrocompatibilidade ---------------------------------

test('C02.01 sem declaração o modem 4G continua valendo por role, mas o relatório é honesto', () => {
  const s = redundantBench();
  const state = linkState(s, 'modem', CATALOG);
  assert.equal(state.declared, false);
  assert.equal(state.role, 'backup', 'o tipo do equipamento define a reserva');
  assert.equal(state.status, 'up');
  assert.equal(state.active, true);
  assert.equal(linkUsable(s, 'modem', CATALOG), true);
  const h = internetHealth(CATALOG, s);
  assert.equal(h.declared, false);
  assert.equal(h.status, 'undeclared');
  assert.equal(h.warning, 'redundância não declarada');
  assert.equal(h.resilient, false, 'não afirmamos redundância não declarada');
  assert.equal(h.healthy, true);
  assert.equal(evaluate(CATALOG, s, reachBrief).reqs[0].ok, true, 'bancada antiga continua no ar');
});

test('C02.02 linkState normaliza role/status, aceita device.link e ignora dados tortos', () => {
  const s = redundantBench();
  s.links = {
    net: { role: 'primary', status: 'up' },
    modem: { role: 'backup', status: 'standby', switchedAt: 0 },
  };
  assert.deepEqual([linkState(s, 'net').role, linkState(s, 'net').status], ['primary', 'up']);
  assert.deepEqual([linkState(s, 'modem').role, linkState(s, 'modem').status], ['backup', 'standby']);
  assert.equal(linkState(s, 'modem').active, false);
  assert.equal(linkState(s, 'modem').declared, true);
  s.links.modem = { status: 'galactico', failed: 'sim' };
  assert.equal(linkState(s, 'modem').status, 'up', 'status desconhecido volta para up (contrato antigo)');
  const inline = redundantBench();
  inline.devices.find((d) => d.uid === 'modem').link = { status: 'down', failedAt: 9 };
  assert.equal(linkState(inline, 'modem').status, 'down');
  assert.equal(linkState(s, 'inexistente'), null);
});

// --- Falha, comutação e recuperação ----------------------------------------

test('C02.03 switchLink é puro: falha do principal comuta para o 4G e registra o tempo', () => {
  const s = redundantBench();
  s.links = {
    net: { role: 'primary', status: 'up' },
    modem: { role: 'backup', status: 'standby' },
  };
  const before = JSON.stringify(s);
  const after = switchLink(s, { failedUid: 'net', backupUid: 'modem', at: 12, interruptionMs: 3500 });
  assert.equal(JSON.stringify(s), before, 'a bancada de entrada não é mutada');
  assert.equal(linkState(after, 'net').status, 'down');
  assert.equal(linkState(after, 'net').failedAt, 12);
  assert.equal(linkState(s, 'net').status, 'up', 'a cópia antiga continua intacta');
  assert.equal(linkState(after, 'modem').status, 'up');
  assert.equal(linkState(after, 'modem').switchedAt, 12);
  assert.equal(linkState(after, 'modem').outages.length, 1);
  assert.deepEqual(linkState(after, 'modem').outages[0],
    { failedUid: 'net', backupUid: 'modem', startedAt: 12, endedAt: 3512, ms: 3500 });
  const h = internetHealth(CATALOG, after);
  assert.equal(h.status, 'switched');
  assert.equal(h.activeUid, 'modem');
  assert.equal(h.interruptionMs, 3500);
  assert.equal(h.outageCount, 1);
  assert.equal(h.resilient, true);
});

test('C02.04 comutação automática escolhe a reserva declarada sem backupUid explícito', () => {
  const s = redundantBench();
  s.links = {
    net: { role: 'primary', status: 'up' },
    modem: { role: 'backup', status: 'standby' },
  };
  const after = switchLink(s, { failedUid: 'net', at: 5 });
  assert.equal(linkState(after, 'modem').status, 'up');
  assert.equal(linkState(after, 'modem').switchedAt, 5);
  assert.equal(internetHealth(CATALOG, after).activeUid, 'modem');
});

test('C02.05 recuperação devolve o principal e recoloca a reserva em standby', () => {
  const s = redundantBench();
  s.links = {
    net: { role: 'primary', status: 'up' },
    modem: { role: 'backup', status: 'standby' },
  };
  const down = switchLink(s, { failedUid: 'net', backupUid: 'modem', at: 1, interruptionMs: 250 });
  const restored = switchLink(down, { restoreUid: 'net', at: 20 });
  assert.equal(linkState(restored, 'net').status, 'up');
  assert.equal(linkState(restored, 'net').switchedAt, 20);
  assert.equal(linkState(restored, 'modem').status, 'standby');
  assert.equal(internetHealth(CATALOG, restored).status, 'healthy');
  assert.equal(internetHealth(CATALOG, restored).interruptionMs, 250, 'o histórico da interrupção permanece');
});

test('C02.06 forma curta da API aceita uid + status + instante', () => {
  const s = redundantBench();
  const down = switchLink(s, 'modem', 'down', 7);
  assert.equal(linkState(down, 'modem').status, 'down');
  assert.equal(linkState(down, 'modem').failedAt, 7);
  const up = switchLink(down, 'modem', 'restore', 9);
  assert.equal(linkState(up, 'modem').status, 'up');
  assert.equal(linkState(up, 'modem').switchedAt, 9);
  assert.deepEqual(switchLink(null, 'modem', 'down'), null);
});

// --- Consequência real no grafo e no evaluate ------------------------------

test('C02.07 falha do principal não derruba o ar quando a reserva assume', () => {
  const s = redundantBench();
  s.links = {
    net: { role: 'primary', status: 'up' },
    modem: { role: 'backup', status: 'standby' },
  };
  const before = onAir(CATALOG, s);
  assert.ok(before.has('cam') && before.has('enc1'));
  assert.equal(before.has('enc2'), false, 'reserva em standby não carrega programa');
  const after = switchLink(s, { failedUid: 'net', backupUid: 'modem', at: 0 });
  const air = onAir(CATALOG, after);
  assert.ok(air.has('cam') && air.has('enc2'), 'o sinal agora passa pelo 4G');
  assert.equal(air.has('enc1'), false, 'o caminho antigo caiu');
  assert.equal(evaluate(CATALOG, after, reachBrief).reqs[0].ok, true);
});

test('C02.08 principal em falha com reserva em standby não comuta sozinho', () => {
  const s = redundantBench();
  s.links = {
    net: { role: 'primary', status: 'down', failedAt: 0 },
    modem: { role: 'backup', status: 'standby' },
  };
  const active = computeActive(CATALOG, s);
  assert.equal(active.get('net'), false, 'link em falha desenergiza o equipamento');
  assert.equal(linkUsable(s, 'modem', CATALOG), false, 'reserva em standby não assume sem comutação');
  assert.equal(onAir(CATALOG, s, active).has('cam'), false);
  assert.equal(evaluate(CATALOG, s, reachBrief).allOk, false);
  const h = internetHealth(CATALOG, s);
  assert.equal(h.status, 'down');
  assert.equal(h.healthy, false);
  assert.equal(h.resilient, true, 'a reserva existe e está pronta, mas não foi comutada');
});

test('C02.09 os dois links em falha derrubam evaluate e o check redundancy', () => {
  const s = redundantBench();
  s.links = {
    net: { role: 'primary', status: 'down', failedAt: 1 },
    modem: { role: 'backup', status: 'down', failedAt: 1 },
  };
  assert.equal(evaluate(CATALOG, s, reachBrief).allOk, false);
  assert.equal(evaluate(CATALOG, s, redundancyBrief).reqs[0].ok, false);
  const h = internetHealth(CATALOG, s);
  assert.equal(h.status, 'down');
  assert.equal(h.healthy, false);
  assert.equal(h.activeUid, null);
});

test('C02.10 check redundancy só passa com declaração + reserva pronta', () => {
  const s = redundantBench();
  assert.equal(evaluate(CATALOG, s, redundancyBrief).reqs[0].ok, false, 'sem declaração não é redundância');
  s.links = {
    net: { role: 'primary', status: 'up' },
    modem: { role: 'backup', status: 'standby' },
  };
  assert.equal(evaluate(CATALOG, s, redundancyBrief).reqs[0].ok, true);
  const ev = evaluate(CATALOG, s, redundancyBrief);
  assert.equal(ev.link.declared, true);
  assert.equal(ev.link.warning, null);
});

test('C02.11 evaluate expõe o relatório de link sem alterar os requisitos antigos', () => {
  const s = redundantBench();
  const ev = evaluate(CATALOG, s, reachBrief);
  assert.equal(ev.reqs.length, 1);
  assert.deepEqual(Object.keys(ev.reqs[0]).sort(), ['check', 'detail', 'id', 'ok']);
  assert.equal(typeof ev.link, 'object');
  assert.equal(ev.link.warning, 'redundância não declarada');
});

// --- Ensaio (rehearsal.js é read-only nesta tarefa) -------------------------

test('C02.12 o ensaio vê a falha declarada via computeActive', () => {
  const s = redundantBench();
  const reportUndeclared = rehearsalReport(CATALOG, s, { distanceM: 5 });
  assert.equal(reportUndeclared.events.find((e) => e.id === 'internet').ok, true, 'modem por role cobria');
  s.links = { modem: { role: 'backup', status: 'down', failedAt: 3 } };
  const snapshot = JSON.stringify(s);
  const reportFailed = rehearsalReport(CATALOG, s, { distanceM: 5 });
  assert.equal(reportFailed.events.find((e) => e.id === 'internet').ok, false, 'reserva em falha não cobre');
  assert.equal(JSON.stringify(s), snapshot, 'o relatório não mutou a bancada');
});

test('C02.13 linkContingencies altera a mitigação de internet-oscila no ensaio', () => {
  const s = redundantBench();
  const report = rehearsalReport(CATALOG, s, { distanceM: 5 });
  const undeclared = injectFailure(report, 'internet-oscila', linkContingencies(CATALOG, s));
  assert.equal(undeclared.failures[0].mitigated, false, 'sem declaração não se pode prometer comutação');
  s.links = {
    net: { role: 'primary', status: 'up' },
    modem: { role: 'backup', status: 'standby' },
  };
  const declared = injectFailure(rehearsalReport(CATALOG, s, { distanceM: 5 }),
    'internet-oscila', linkContingencies(CATALOG, s));
  assert.equal(declared.failures[0].mitigated, true, 'reserva declarada cobre a queda');
  assert.ok(declared.timeline.some((t) => t.type === 'mitigated' && t.failureId === 'internet-oscila'));
  s.links.modem.status = 'down';
  const failed = injectFailure(rehearsalReport(CATALOG, s, { distanceM: 5 }),
    'internet-oscila', linkContingencies(CATALOG, s));
  assert.equal(failed.failures[0].mitigated, false);
});

test('C02.14 tempo de interrupção soma vários eventos e nunca é negativo', () => {
  const s = redundantBench();
  s.links = { net: { role: 'primary', status: 'up' }, modem: { role: 'backup', status: 'standby' } };
  let after = switchLink(s, { failedUid: 'net', backupUid: 'modem', at: 0, interruptionMs: 1200 });
  after = switchLink(after, { restoreUid: 'net', at: 10 });
  after = switchLink(after, { failedUid: 'net', backupUid: 'modem', at: 20, interruptionMs: -50 });
  const h = internetHealth(CATALOG, after);
  assert.equal(h.outageCount, 2);
  assert.equal(h.interruptionMs, 1200, 'intervalo negativo é descartado');
  assert.equal(h.status, 'switched');
});
