// Roteamento interno por família, rede/protocolos, energia e distância.
// Rode com: node --test tests/engine-internal.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import {
  canConnect, computeActive, onAir, evaluate, showing, sourcesOf, liveCables, fedFromRoles,
  programOutput, previewOutput, switcherInputs, matrixRoute, selectedInput, selectedPort, encoderOutput,
  protocolOf, networkWarnings, powerBudget, cableLimit, lengthProblems,
} from '../src/engine/graph.js';

const bench = (pairs) => ({ devices: pairs.map(([uid, type]) => ({ uid, type })), cables: [] });
const wire = (state, from, to, type) => {
  const device = state.devices.find((d) => d.uid === from.uid);
  const port = CATALOG[device.type].ports.find((p) => p.id === from.port);
  state.cables.push({ id: `c${state.cables.length + 1}`, from, to, type: type ?? port?.type ?? 'sdi' });
  return state;
};
const feedAc = (state, uid, outlet = 'ac', n = 1) =>
  wire(state, { uid: outlet, port: `out-ac-${n}` }, { uid, port: 'in-ac-1' }, 'ac');

function switcherBench() {
  const s = bench([
    ['ac', 'local-tomada'], ['sw', 'switcher-sdi'],
    ['cam1', 'cam-fixa'], ['cam2', 'cam-fixa'], ['net', 'local-internet'],
  ]);
  feedAc(s, 'sw', 'ac', 1);
  feedAc(s, 'cam1', 'ac', 2);
  feedAc(s, 'cam2', 'ac', 3);
  wire(s, { uid: 'cam1', port: 'out-sdi-1' }, { uid: 'sw', port: 'in-sdi-1' });
  wire(s, { uid: 'cam2', port: 'out-sdi-1' }, { uid: 'sw', port: 'in-sdi-2' });
  wire(s, { uid: 'sw', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });
  return s;
}

// --- Switcher: PGM/PVW declarados e aplicados no ar ------------------------
test('switcher: PGM/PVW declarados em state.routes determinam o que vai ao ar', () => {
  const s = switcherBench();
  s.routes = {
    sw: {
      program: { uid: 'cam2', port: 'out-sdi-1' },
      preview: { uid: 'cam1', port: 'out-sdi-1' },
    },
  };
  assert.deepEqual(programOutput(s, 'sw'), { uid: 'cam2', port: 'out-sdi-1' });
  assert.deepEqual(previewOutput(s, 'sw'), { uid: 'cam1', port: 'out-sdi-1' });

  const air = onAir(CATALOG, s);
  assert.ok(air.has('cam2'), 'a câmera em PGM chega na internet');
  assert.equal(air.has('cam1'), false, 'a câmera em PVW não entra no ar');

  const brief = (min) => ({ requirements: [{ id: 'cam', check: { type: 'reach', role: 'camera', min } }] });
  assert.equal(evaluate(CATALOG, s, brief(1)).reqs[0].ok, true);
  assert.equal(evaluate(CATALOG, s, brief(2)).reqs[0].ok, false, 'evaluate respeita o PGM');

  s.routes.sw = { program: { uid: 'cam1', port: 'out-sdi-1' }, preview: { uid: 'cam2', port: 'out-sdi-1' } };
  const flipped = onAir(CATALOG, s);
  assert.ok(flipped.has('cam1'));
  assert.equal(flipped.has('cam2'), false);
});

test('switcher: rota pode apontar para a entrada real por índice (in-sdi-2)', () => {
  const s = switcherBench();
  s.routes = {
    sw: { program: { uid: 'sw', port: 'in-sdi-2' }, preview: { uid: 'sw', port: 'in-sdi-1' } },
  };
  assert.deepEqual(programOutput(s, 'sw'), { uid: 'sw', port: 'in-sdi-2' });
  assert.deepEqual(previewOutput(s, 'sw'), { uid: 'sw', port: 'in-sdi-1' });
  const air = onAir(CATALOG, s);
  assert.ok(air.has('cam2'));
  assert.equal(air.has('cam1'), false);
});

test('switcher: sem rota, fallback determinístico é a primeira entrada ativa', () => {
  const s = switcherBench();
  assert.deepEqual(switcherInputs(s, 'sw', CATALOG).map((i) => [i.index, i.port, i.sourceUid, i.active]), [
    [1, 'in-sdi-1', 'cam1', true], [2, 'in-sdi-2', 'cam2', true],
  ]);
  assert.deepEqual(programOutput(s, 'sw'), { uid: 'cam1', port: 'out-sdi-1' });
  assert.deepEqual(previewOutput(s, 'sw'), { uid: 'cam1', port: 'out-sdi-1' });
  const active = computeActive(CATALOG, s);
  active.set('cam1', false);
  s.active = active;
  assert.deepEqual(programOutput(s, 'sw'), { uid: 'cam2', port: 'out-sdi-1' });
  assert.equal(onAir(CATALOG, s, active).has('cam1'), false, 'sem rota, inativo continua fora do ar');
  assert.equal(programOutput(s, 'inexistente'), null);
});

// --- Distribuidor ----------------------------------------------------------
test('distribuidor: uma entrada ativa replica para todas as saídas', () => {
  const s = bench([
    ['ac', 'local-tomada'], ['ac2', 'local-tomada-palco'], ['cam', 'cam-fixa'],
    ['dist', 'dist-hdmi'], ['m1', 'monitor'], ['m2', 'tv-retorno'],
    ['telao', 'local-telao'], ['enc', 'encoder-hdmi'], ['net', 'local-internet'],
  ]);
  feedAc(s, 'cam', 'ac', 1);
  feedAc(s, 'dist', 'ac', 2);
  feedAc(s, 'm1', 'ac2', 1);
  feedAc(s, 'm2', 'ac2', 2);
  feedAc(s, 'enc', 'ac2', 3);
  wire(s, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'dist', port: 'in-hdmi-1' });
  wire(s, { uid: 'dist', port: 'out-hdmi-1' }, { uid: 'm1', port: 'in-hdmi-1' });
  wire(s, { uid: 'dist', port: 'out-hdmi-2' }, { uid: 'm2', port: 'in-hdmi-1' });
  wire(s, { uid: 'dist', port: 'out-hdmi-3' }, { uid: 'telao', port: 'in-hdmi-1' });
  wire(s, { uid: 'dist', port: 'out-hdmi-4' }, { uid: 'enc', port: 'in-hdmi-1' });
  wire(s, { uid: 'enc', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });

  const active = computeActive(CATALOG, s);
  const air = onAir(CATALOG, s, active);
  for (const uid of ['dist', 'enc', 'net']) assert.ok(air.has(uid), `${uid} está no caminho do ar`);
  const fed = fedFromRoles(CATALOG, s, 'camera', active);
  for (const uid of ['dist', 'm1', 'm2', 'telao', 'enc', 'net']) assert.ok(fed.has(uid), `${uid} recebe a cópia`);
  assert.equal(liveCables(s, air).filter((c) => c.from.uid === 'dist').length, 1, 'no ar só o ramo que segue para a internet');
  for (const uid of ['m1', 'm2', 'telao']) {
    assert.ok(sourcesOf(CATALOG, s, uid, active).has('cam'), `${uid}: a fonte atravessa o distribuidor transparente`);
  }
});

// --- Matriz ----------------------------------------------------------------
function matrixBench() {
  const s = bench([
    ['ac', 'local-tomada'], ['ac2', 'local-tomada-palco'], ['mx', 'matriz-hdmi'],
    ['nb1', 'notebook'], ['nb2', 'notebook'], ['m1', 'monitor'], ['m2', 'monitor'],
  ]);
  feedAc(s, 'mx', 'ac', 1);
  feedAc(s, 'nb1', 'ac', 2);
  feedAc(s, 'nb2', 'ac', 3);
  feedAc(s, 'm1', 'ac2', 1);
  feedAc(s, 'm2', 'ac2', 2);
  wire(s, { uid: 'nb1', port: 'out-hdmi-1' }, { uid: 'mx', port: 'in-hdmi-1' });
  wire(s, { uid: 'nb2', port: 'out-hdmi-1' }, { uid: 'mx', port: 'in-hdmi-3' });
  wire(s, { uid: 'mx', port: 'out-hdmi-1' }, { uid: 'm1', port: 'in-hdmi-1' });
  wire(s, { uid: 'mx', port: 'out-hdmi-3' }, { uid: 'm2', port: 'in-hdmi-1' });
  return s;
}

test('matriz: crosspoint por índice real, com pareamento determinístico i → i', () => {
  const s = matrixBench();
  const route = matrixRoute(s, 'mx');
  assert.deepEqual(route.map((p) => [p.from, p.to]), [[1, 1], [3, 3]]);
  assert.equal(route[0].input, 'in-hdmi-1');
  assert.equal(route[0].output, 'out-hdmi-1');
  assert.equal(route[0].sourceUid, 'nb1');
  assert.equal(route[0].targetUid, 'm1');
  assert.deepEqual(matrixRoute(s, 'nb1'), [], 'fonte não é matriz');
});

test('matriz: crosspoint declarado preserva os índices (3 → 1 e 1 → 3)', () => {
  const s = matrixBench();
  s.routes = { mx: { matrix: [{ from: 3, to: 1 }, { from: 1, to: 3 }] } };
  const route = matrixRoute(s, 'mx');
  assert.deepEqual(route.map((p) => [p.from, p.to]), [[1, 3], [3, 1]]);
  assert.equal(route.find((p) => p.from === 3).sourceUid, 'nb2');
  assert.equal(route.find((p) => p.from === 3).targetUid, 'm1');
  assert.equal(route.find((p) => p.from === 1).targetUid, 'm2');
  // Também aceito como índices em strings/id de porta.
  s.routes = { mx: { matrix: [{ input: 'in-hdmi-3', output: 'out-hdmi-1' }] } };
  assert.deepEqual(matrixRoute(s, 'mx').map((p) => [p.from, p.to]), [[3, 1]]);
});

// --- Monitor: entrada selecionada ------------------------------------------
function monitorBench() {
  const s = bench([['ac', 'local-tomada'], ['cam', 'cam-fixa'], ['nb', 'notebook'], ['mon', 'monitor-4k']]);
  feedAc(s, 'cam', 'ac', 1);
  feedAc(s, 'nb', 'ac', 2);
  feedAc(s, 'mon', 'ac', 3);
  wire(s, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'mon', port: 'in-hdmi-1' });
  wire(s, { uid: 'nb', port: 'out-hdmi-1' }, { uid: 'mon', port: 'in-hdmi-2' });
  return s;
}

test('monitor: state.selected escolhe a entrada e showing() respeita a seleção', () => {
  const s = monitorBench();
  assert.equal(selectedInput(s, 'mon'), null, 'sem seleção, nada é declarado');
  assert.ok(showing(CATALOG, s, 'monitor', 'camera').has('mon'), 'sem seleção vale a fonte antiga');

  s.selected = { mon: 'in-hdmi-2' };
  assert.deepEqual(selectedInput(s, 'mon'), { uid: 'nb', port: 'out-hdmi-1' });
  assert.equal(selectedPort(s, 'mon'), 'in-hdmi-2');
  assert.equal(showing(CATALOG, s, 'monitor', 'camera').has('mon'), false);
  assert.ok(showing(CATALOG, s, 'monitor', 'slides').has('mon'));

  s.selected = { mon: { uid: 'cam', port: 'out-hdmi-1' } };
  assert.ok(showing(CATALOG, s, 'monitor', 'camera').has('mon'));
  assert.equal(showing(CATALOG, s, 'monitor', 'slides').has('mon'), false);
  assert.equal(selectedInput(s, 'inexistente'), null);
});

// --- Encoder ---------------------------------------------------------------
test('encoder: programa na entrada gera saída de rede e chega na internet', () => {
  const s = bench([['ac', 'local-tomada'], ['cam', 'cam-fixa'], ['enc', 'encoder-hdmi'], ['net', 'local-internet']]);
  feedAc(s, 'cam', 'ac', 1);
  feedAc(s, 'enc', 'ac', 2);
  wire(s, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'enc', port: 'in-hdmi-1' });
  wire(s, { uid: 'enc', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });
  assert.deepEqual(encoderOutput(s, 'enc', CATALOG), { uid: 'enc', port: 'out-rj45-1' });
  const air = onAir(CATALOG, s);
  assert.ok(air.has('cam'));
  assert.ok(air.has('enc'));
  assert.equal(encoderOutput(s, 'cam', CATALOG), null, 'câmera não é encoder');
});

test('encoder: controle e tally não contam como programa', () => {
  for (const [controlType, from] of [
    ['ctrl', { uid: 'sw', port: 'out-ctrl-1' }],
    ['tally', { uid: 'tally', port: 'out-tally-1' }],
  ]) {
    const s = bench([
      ['ac', 'local-tomada'], ['sw', 'switcher-sdi'], ['tally', 'tally-controller'],
      ['enc', 'encoder-hdmi'], ['net', 'local-internet'],
    ]);
    feedAc(s, 'sw', 'ac', 1);
    feedAc(s, 'tally', 'ac', 2);
    feedAc(s, 'enc', 'ac', 3);
    wire(s, from, { uid: 'enc', port: 'in-hdmi-1' }, controlType);
    wire(s, { uid: 'enc', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });

    assert.equal(encoderOutput(s, 'enc', CATALOG), null, `${controlType} não alimenta o encoder`);
    assert.equal(onAir(CATALOG, s).has('enc'), false, `${controlType} não vira programa`);
  }
  const bad = bench([['sw', 'switcher-sdi'], ['enc', 'encoder-hdmi']]);
  assert.equal(canConnect(CATALOG, bad, { uid: 'sw', port: 'out-ctrl-1' }, { uid: 'enc', port: 'in-hdmi-1' }).reason, 'type');
});

// --- Rede/protocolos -------------------------------------------------------
test('rede: protocolOf classifica NDI, Dante, PoE e RJ45', () => {
  assert.equal(protocolOf('ndi'), 'NDI');
  assert.equal(protocolOf('dante'), 'Dante');
  assert.equal(protocolOf('poe'), 'PoE');
  assert.equal(protocolOf('rj45'), 'RJ45');
  assert.equal(protocolOf('ctrl'), 'Controle');
  assert.equal(protocolOf('cabo-inexistente'), null);
});

test('rede: PoE nunca é programa; NDI e Dante coexistem sem aviso de conflito', () => {
  const s = bench([
    ['ac', 'local-tomada'], ['sw', 'switch-rede-poe-8'], ['cam', 'cam-ptz-ndi'],
    ['box', 'stagebox-digital-16'], ['net', 'local-internet'],
  ]);
  feedAc(s, 'sw', 'ac', 1);
  feedAc(s, 'box', 'ac', 2);
  wire(s, { uid: 'sw', port: 'out-poe-1' }, { uid: 'cam', port: 'in-poe-1' }, 'poe');
  wire(s, { uid: 'cam', port: 'out-ndi-1' }, { uid: 'sw', port: 'in-rj45-1' }, 'ndi');
  wire(s, { uid: 'box', port: 'out-dante-1' }, { uid: 'sw', port: 'in-rj45-2' }, 'dante');
  wire(s, { uid: 'sw', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' }, 'rj45');

  const warnings = networkWarnings(s);
  assert.equal(warnings.some((w) => /conflito/i.test(w.msg)), false, 'NDI + Dante não é proibido');
  assert.equal(warnings.some((w) => w.kind === 'poe-not-program'), false, 'PoE sozinho é só alimentação');
  const congestion = warnings.find((w) => w.kind === 'congestion');
  assert.ok(congestion, 'switch sem capacidade declarada avisa congestionamento');
  assert.equal(congestion.uid, 'sw');
  assert.deepEqual([...congestion.protocols].sort(), ['Dante', 'NDI', 'RJ45']);
  assert.equal(congestion.streams, 3, 'o cabo PoE não entra na conta de fluxos');

  const air = onAir(CATALOG, s);
  assert.equal(liveCables(s, air).some((c) => c.type === 'poe'), false, 'PoE nunca é cabo de programa');
  const onlyPoe = bench([['ac', 'local-tomada'], ['sw', 'switch-rede-poe-8'], ['cam', 'cam-ptz-ndi']]);
  feedAc(onlyPoe, 'sw', 'ac', 1);
  wire(onlyPoe, { uid: 'sw', port: 'out-poe-1' }, { uid: 'cam', port: 'in-poe-1' }, 'poe');
  assert.equal(onAir(CATALOG, onlyPoe).has('sw'), false, 'PoE não coloca o switch no ar');

  s.routes = { cam: { program: { uid: 'cam', port: 'in-poe-1' } } };
  assert.ok(networkWarnings(s).some((w) => w.kind === 'poe-not-program'), 'rota declarada sobre PoE avisa');

  const switched = s.devices.find((d) => d.uid === 'sw');
  switched.capacityVa = 1000;
  assert.equal(networkWarnings(s).some((w) => w.kind === 'congestion'), false, 'capacidade declarada calma o aviso');
});

// --- Energia ---------------------------------------------------------------
test('energia: soma consumo declarado vs capacidade, sem inventar dados', () => {
  const s = bench([
    ['ac', 'local-tomada'], ['pc', 'pc'], ['cam', 'cam-fixa'],
    ['mic', 'mic-fio'], ['gen', 'gerador'],
  ]);
  feedAc(s, 'pc', 'ac', 1);
  feedAc(s, 'cam', 'ac', 2);
  const b = powerBudget(s, CATALOG);
  assert.equal(b.consumption, 385, 'pc 350 VA + câmera 35 VA');
  assert.equal(b.capacity, 1800 + 7000, 'tomada 1800 VA + gerador 7000 VA');
  assert.equal(b.overloaded, false);
  assert.deepEqual(b.unknown, ['mic'], 'microfone não declara consumo: não inventamos 0 como fato');
  assert.equal(b.bySource.find((x) => x.uid === 'ac').load, 385);
});

test('energia: sobrecarga quando o consumo passa da capacidade declarada', () => {
  const s = bench([['ac', 'local-tomada'], ['pc', 'pc'], ['cam', 'cam-fixa']]);
  feedAc(s, 'pc', 'ac', 1);
  feedAc(s, 'cam', 'ac', 2);
  const small = { ...CATALOG, 'local-tomada': { ...CATALOG['local-tomada'], capacityVa: 100 } };
  const b = powerBudget(s, small);
  assert.equal(b.capacity, 100);
  assert.equal(b.overloaded, true);
  assert.equal(b.headroom, -285);
  assert.equal(b.bySource.find((x) => x.uid === 'ac').overloaded, true);
  assert.equal(powerBudget(s, CATALOG).overloaded, false);
});

test('energia: sem capacidade declarada não há veredito de sobrecarga', () => {
  const s = bench([['ac', 'local-tomada'], ['cam', 'cam-fixa']]);
  feedAc(s, 'cam', 'ac', 1);
  const catalog = { ...CATALOG, 'local-tomada': { ...CATALOG['local-tomada'], capacityVa: undefined } };
  const b = powerBudget(s, catalog);
  assert.equal(b.consumption, 35);
  assert.equal(b.capacity, null);
  assert.equal(b.overloaded, false);
  assert.equal(powerBudget(null, CATALOG).overloaded, false);
});

// --- Distância -------------------------------------------------------------
test('distância: perfis didáticos e problemas de comprimento', () => {
  assert.equal(cableLimit('hdmi'), 10);
  assert.equal(cableLimit('sdi'), 100);
  assert.equal(cableLimit('fiber'), 2000);
  assert.equal(cableLimit('rj45'), 100);
  assert.equal(cableLimit('xlr'), 100);
  assert.equal(cableLimit('p10'), 30);
  assert.equal(cableLimit('ac'), null, 'sem perfil, não inventamos limite');

  const problems = lengthProblems([
    { id: 'h1', type: 'hdmi', length: 12 },
    { id: 's1', type: 'sdi', length: 80 },
    { id: 'f1', type: 'fiber', meters: 1500 },
    { id: 'r1', type: 'rj45', length: 120 },
    { id: 'x1', type: 'xlr', length: 200 },
    { id: 'p1', type: 'p10', length: 31 },
    { id: 'u1', type: 'usb', length: 99 },
    { id: 'n1', type: 'ndi', length: 500 },
  ]);
  assert.deepEqual(problems.map((p) => p.id), ['h1', 'r1', 'x1', 'p1']);
  assert.equal(problems[0].limit, 10);
  assert.match(problems[0].msg, /10 m/);
  assert.deepEqual(lengthProblems([]), []);
  assert.deepEqual(lengthProblems(null), []);
  assert.equal(canConnect(CATALOG, bench([['a', 'cam-fixa'], ['b', 'conv-sdi-hdmi']]),
    { uid: 'a', port: 'out-hdmi-1' }, { uid: 'b', port: 'in-sdi-1' }).reason, 'type', 'canConnect continua igual');
});
