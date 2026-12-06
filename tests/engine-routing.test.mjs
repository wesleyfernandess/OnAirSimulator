// AGENTE 2 (Motor técnico) — C01 crosspoint real, C03 distância por cenário,
// C04–C07 perfis simplificados e C08 integridade das 61 fases.
// Rode com: node --test tests/engine-routing.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import {
  canConnect, computeActive, onAir, evaluate, showing, sourcesOf, liveCables,
  matrixRoute, matrixPlan, matrixCableAllowed, programOutput, encoderOutput,
  cableLengthCheck, cableLimit, CABLE_LIMITS, transportClass, separationWarnings,
  videoProfile, audioProfile, powerProfile, conversionNeeded, VIDEO_FAMILY, bill, stars,
} from '../src/engine/graph.js';
import { cableLimitsFor, phaseCableLimits, cableLengths } from '../src/data/venues.js';
import { ALL_PHASES } from '../src/data/briefings.js';
import { REFERENCES, ALTERNATIVES } from '../src/data/solutions.js';
import { carriesProgram } from '../src/data/ports.js';
import { rehearsalReport } from '../src/data/rehearsal.js';

const bench = (pairs) => ({ devices: pairs.map(([uid, type]) => ({ uid, type })), cables: [] });
const wire = (state, from, to, type) => {
  const device = state.devices.find((d) => d.uid === from.uid);
  const port = CATALOG[device.type].ports.find((p) => p.id === from.port);
  state.cables.push({ id: `c${state.cables.length + 1}`, from, to, type: type ?? port?.type ?? 'hdmi' });
  return state;
};
const feedAc = (state, uid, outlet = 'ac', n = 1) =>
  wire(state, { uid: outlet, port: `out-ac-${n}` }, { uid, port: 'in-ac-1' }, 'ac');

// Matriz 4×4: câmeras nas entradas 1 e 2; saídas 1 (para o encoder/ar) e 2
// (para um monitor). Nenhum cabo é tocado quando a rota muda.
function matrixBench() {
  const s = bench([
    ['ac', 'local-tomada'], ['ac2', 'local-tomada-palco'], ['mx', 'matriz-hdmi'],
    ['cam1', 'cam-fixa'], ['cam2', 'cam-fixa'], ['enc', 'encoder-hdmi'],
    ['mon', 'monitor'], ['net', 'local-internet'],
  ]);
  feedAc(s, 'mx', 'ac', 1);
  feedAc(s, 'cam1', 'ac', 2);
  feedAc(s, 'cam2', 'ac', 3);
  feedAc(s, 'enc', 'ac2', 1);
  feedAc(s, 'mon', 'ac2', 2);
  wire(s, { uid: 'cam1', port: 'out-hdmi-1' }, { uid: 'mx', port: 'in-hdmi-1' });
  wire(s, { uid: 'cam2', port: 'out-hdmi-1' }, { uid: 'mx', port: 'in-hdmi-2' });
  wire(s, { uid: 'mx', port: 'out-hdmi-1' }, { uid: 'enc', port: 'in-hdmi-1' });
  wire(s, { uid: 'mx', port: 'out-hdmi-2' }, { uid: 'mon', port: 'in-hdmi-1' });
  wire(s, { uid: 'enc', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });
  return s;
}

// --- C01: crosspoint declarado passa a ter consequência real ----------------

test('C01.01 sem declaração o contrato histórico permanece (toda entrada repassa)', () => {
  const s = matrixBench();
  assert.equal(matrixPlan(s, 'mx', CATALOG), null, 'sem declaração não há restrição');
  assert.deepEqual(matrixRoute(s, 'mx').map((p) => [p.from, p.to]), [[1, 1], [2, 2]], 'padrão é o pareamento i → i');
  const air = onAir(CATALOG, s);
  assert.ok(air.has('cam1') && air.has('cam2'), 'as duas câmeras chegam ao ar');
  const brief = { requirements: [{ id: 'cam', check: { type: 'reach', role: 'camera', min: 2 } }] };
  assert.equal(evaluate(CATALOG, s, brief).reqs[0].ok, true);
});

test('C01.02 entrada 1 → saída 1: a câmera 2 para de ir ao ar sem mexer nos cabos', () => {
  const s = matrixBench();
  const antes = JSON.stringify(s.cables);
  s.routes = { mx: { matrix: [{ from: 1, to: 1 }] } };
  assert.equal(JSON.stringify(s.cables), antes, 'a declaração não altera cabos');
  assert.deepEqual(matrixPlan(s, 'mx', CATALOG).pairs.map((p) => [p.from, p.to]), [[1, 1]]);
  const air = onAir(CATALOG, s);
  assert.ok(air.has('cam1'), 'entrada 1 alimenta a saída 1');
  assert.equal(air.has('cam2'), false, 'entrada 2 não está roteada');
  assert.equal(matrixCableAllowed(s, s.cables.find((c) => c.to.port === 'in-hdmi-2'), CATALOG), false);
});

test('C01.03 trocar a rota para entrada 2 → saída 1 inverte o ar sem religar nada', () => {
  const s = matrixBench();
  s.routes = { mx: { matrix: [{ from: 2, to: 1 }] } };
  const air = onAir(CATALOG, s);
  assert.ok(air.has('cam2'));
  assert.equal(air.has('cam1'), false);
  s.routes = { mx: { matrix: [{ from: 1, to: 1 }] } };
  const deNovo = onAir(CATALOG, s);
  assert.ok(deNovo.has('cam1'));
  assert.equal(deNovo.has('cam2'), false);
});

test('C01.04 uma entrada pode alimentar várias saídas', () => {
  const s = matrixBench();
  s.routes = { mx: { matrix: [{ from: 1, to: 1 }, { from: 1, to: 2 }] } };
  const plan = matrixPlan(s, 'mx', CATALOG);
  assert.deepEqual([...plan.outputs.keys()].sort(), [1, 2]);
  assert.deepEqual([...plan.inputs], [1]);
  const air = onAir(CATALOG, s);
  assert.ok(air.has('cam1'));
  assert.equal(air.has('cam2'), false);
  assert.deepEqual([...plan.outputs.keys()].sort(), [1, 2], 'as duas saídas estão habilitadas');
  assert.ok(showing(CATALOG, s, 'monitor', 'camera').has('mon'), 'o monitor mostra a fonte roteada');
});

test('C01.05 entrada desconectada não cria sinal', () => {
  const s = matrixBench();
  s.routes = { mx: { matrix: [{ from: 3, to: 1 }] } };
  assert.deepEqual(matrixPlan(s, 'mx', CATALOG).pairs, [], 'não existe cabo na entrada 3');
  const air = onAir(CATALOG, s);
  assert.equal(air.has('cam1'), false);
  assert.equal(air.has('cam2'), false);
  assert.equal(air.has('mx'), false, 'a matriz não entra no ar sem crosspoint válido');
  assert.equal(encoderOutput(s, 'enc', CATALOG), null, 'o encoder fica sem programa');
});

test('C01.06 fonte desenergizada não habilita o crosspoint', () => {
  const s = matrixBench();
  s.routes = { mx: { matrix: [{ from: 2, to: 1 }] } };
  s.cables = s.cables.filter((c) => !(c.to.uid === 'cam2' && c.type === 'ac'));
  assert.equal(computeActive(CATALOG, s).get('cam2'), false);
  assert.deepEqual(matrixPlan(s, 'mx', CATALOG).pairs, []);
  assert.equal(onAir(CATALOG, s).has('cam2'), false);
});

test('C01.07 rota inválida não cria sinal (índice fora da porta, alvo fantasma ou dado torto)', () => {
  for (const matrix of [
    [{ from: 9, to: 1 }],
    [{ from: 1, to: 9 }],
    [{ from: 'cam-fantasma', to: 1 }],
    [{ sourceUid: 'cam1', targetUid: 'enc' }],
    'invalido',
  ]) {
    const s = matrixBench();
    s.routes = { mx: { matrix } };
    const plan = matrixPlan(s, 'mx', CATALOG);
    assert.ok(plan, 'declaração existe');
    assert.deepEqual(plan.pairs, [], `sem pareamento válido: ${JSON.stringify(matrix)}`);
    assert.equal(onAir(CATALOG, s).has('cam1'), false);
    assert.equal(onAir(CATALOG, s).has('cam2'), false);
  }
});

test('C01.08 state.crosspoints e state.matrix são aceitos como declaração', () => {
  for (const field of ['crosspoints', 'matrix']) {
    const s = matrixBench();
    s[field] = { mx: [{ input: 'in-hdmi-2', output: 'out-hdmi-1' }] };
    assert.deepEqual(matrixPlan(s, 'mx', CATALOG).pairs.map((p) => [p.from, p.to]), [[2, 1]]);
    assert.ok(onAir(CATALOG, s).has('cam2'));
    assert.equal(onAir(CATALOG, s).has('cam1'), false);
  }
});

test('C01.09 showing() e sourcesOf() respeitam o crosspoint declarado', () => {
  const s = matrixBench();
  s.routes = { mx: { matrix: [{ from: 1, to: 2 }] } };
  assert.ok(showing(CATALOG, s, 'monitor', 'camera').has('mon'));
  s.routes = { mx: { matrix: [{ from: 2, to: 2 }] } };
  assert.ok(showing(CATALOG, s, 'monitor', 'camera').has('mon'), 'a câmera 2 também é câmera');
  const source = [...sourcesOf(CATALOG, s, 'mon', computeActive(CATALOG, s))];
  assert.deepEqual(source, ['cam2'], 'somente a entrada roteada aparece como fonte');
});

test('C01.10 encoderOutput e programOutput não usam saída bloqueada pela matriz', () => {
  const s = matrixBench();
  s.routes = { mx: { matrix: [{ from: 1, to: 2 }] } };
  assert.equal(encoderOutput(s, 'enc', CATALOG), null, 'a saída 1 (encoder) não está roteada');
  const ar = onAir(CATALOG, s);
  assert.ok(ar.has('enc'), 'o encoder em si continua no ar pelo próprio RJ45');
  assert.equal(ar.has('mx'), false, 'mas a matriz não repassa para ele');
  assert.equal(ar.has('cam1'), false);
  s.routes = { mx: { matrix: [{ from: 1, to: 1 }] } };
  assert.deepEqual(encoderOutput(s, 'enc', CATALOG), { uid: 'enc', port: 'out-rj45-1' });
  assert.equal(programOutput(s, 'enc', CATALOG).uid, 'mx', 'fallback do switcher/encoder vem da matriz');
});

test('C01.11 evaluate() reflete a restrição do crosspoint no requisito de alcance', () => {
  const s = matrixBench();
  const brief = { requirements: [{ id: 'cam', check: { type: 'reach', role: 'camera', min: 1 } }] };
  s.routes = { mx: { matrix: [{ from: 2, to: 1 }] } };
  assert.deepEqual([...onAir(CATALOG, s)].filter((u) => u.startsWith('cam')), ['cam2']);
  const ev = evaluate(CATALOG, s, brief);
  assert.equal(ev.reqs[0].ok, true);
  s.routes = { mx: { matrix: [{ from: 3, to: 1 }] } };
  assert.equal(evaluate(CATALOG, s, brief).reqs[0].ok, false, 'rota inválida derruba o requisito');
});

test('C01.12 computeActive continua elétrico: crosspoint não inventa energia', () => {
  const s = matrixBench();
  const antes = computeActive(CATALOG, s);
  s.routes = { mx: { matrix: [{ from: 1, to: 1 }] } };
  const depois = computeActive(CATALOG, s);
  assert.deepEqual([...antes], [...depois], 'energia não muda com rota interna');
});

test('C01.13 canConnect continua com o contrato físico de portas', () => {
  const s = bench([['a', 'cam-fixa'], ['b', 'conv-sdi-hdmi']]);
  assert.equal(canConnect(CATALOG, s, { uid: 'a', port: 'out-hdmi-1' }, { uid: 'b', port: 'in-sdi-1' }).reason, 'type');
});

// --- C03: distância com limites do cenário ---------------------------------

test('C03.01 cableLengthCheck usa x/y e limites por tipo (padrão didático)', () => {
  const s = bench([['cam', 'cam-fixa'], ['mix', 'pc']]);
  s.devices[0].x = 0; s.devices[0].y = 0;
  s.devices[1].x = 12; s.devices[1].y = 5;
  wire(s, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'mix', port: 'in-usb-1' });
  assert.equal(cableLimit('hdmi'), 10);
  const bad = cableLengthCheck(CATALOG, s);
  assert.equal(bad.length, 1);
  assert.equal(bad[0].length, 13);
  assert.equal(bad[0].limit, 10);
});

test('C03.02 limites por fase sobrepõem o universal e viram check de evaluate', () => {
  const s = bench([['cam', 'cam-fixa'], ['mix', 'pc']]);
  s.devices[0].x = 0; s.devices[0].y = 0;
  s.devices[1].x = 6; s.devices[1].y = 0;
  wire(s, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'mix', port: 'in-usb-1' });
  const briefing = { requirements: [{ id: 'cab', check: { type: 'cableLength', cable: 'hdmi' } }] };
  assert.equal(evaluate(CATALOG, s, briefing).reqs[0].ok, true, '6 m passa no limite universal');
  const limits = { hdmi: 5 };
  const ev = evaluate(CATALOG, s, briefing, { limits });
  assert.equal(ev.reqs[0].ok, false, 'a mesma bancada falha com limite da fase');
  assert.equal(ev.length[0].length, 6);
  assert.equal(ev.length[0].limit, 5);
  s.devices[1].x = 4;
  assert.equal(evaluate(CATALOG, s, briefing, { limits }).reqs[0].ok, true);
});

test('C03.03 planta fornece limites por cenário; universal é só fallback', () => {
  const venue = {
    measurements: { hdmiMax: 7 },
    limits: { sdi: 40 },
    visit: { minSdiDistance: 7 },
    placements: [{ uid: 'a', x: 0, y: 0 }, { uid: 'b', x: 12, y: 0 }],
    cables: [
      { id: 'h', type: 'hdmi', from: { uid: 'a' }, to: { uid: 'b' } },
      { id: 's', type: 'sdi', from: { uid: 'a' }, to: { uid: 'b' } },
    ],
  };
  const limits = cableLimitsFor(venue);
  assert.equal(limits.hdmi, 7);
  assert.equal(limits.sdi, 40);
  const list = cableLengths(venue);
  assert.deepEqual(list.map((c) => [c.id, c.limit, c.over]), [['h', 7, true], ['s', 40, false]]);
  assert.equal(phaseCableLimits({ cableLimits: { hdmi: 5, sdi: 60 } }).hdmi, 5);
  assert.equal(phaseCableLimits('f3-culto').hdmi, cableLimit('hdmi'), 'fase sem limite não inventa valor');
});

test('C03.04 cableLengthCheck prefere placements da planta e aplica bônus da visita', () => {
  const s = bench([['cam', 'cam-fixa'], ['mix', 'pc']]);
  s.devices[0].x = 900; s.devices[0].y = 400; // pixels do editor
  s.devices[1].x = 910; s.devices[1].y = 400;
  wire(s, { uid: 'cam', port: 'out-hdmi-1' }, { uid: 'mix', port: 'in-usb-1' });
  const venue = {
    placements: [{ uid: 'cam', x: 0, y: 0 }, { uid: 'mix', x: 8, y: 0 }],
    measurements: { hdmiMax: 6 },
    visit: { cableLengthBonus: 4 },
  };
  const bad = cableLengthCheck(CATALOG, s, { venue });
  assert.equal(bad[0].length, 12, '8 m de planta + 4 m de passagem ruim');
  assert.equal(evaluate(CATALOG, s, { requirements: [{ check: { type: 'length', cable: 'hdmi' } }] }, { venue }).allOk, false);
});

// --- C04–C07: perfis documentados e verificáveis ----------------------------

test('C04: vídeo tem família/conversão declarada, sem inventar resolução', () => {
  const p = videoProfile(CATALOG['cam-fixa']);
  assert.ok(p.families.includes('baseband'));
  assert.equal(p.resolution, null);
  assert.equal(p.frameRate, null);
  assert.equal(conversionNeeded('hdmi', 'sdi'), false);
  assert.equal(conversionNeeded('hdmi', 'ndi'), true);
  assert.equal(conversionNeeded('sdi', 'fiber'), false);
  assert.deepEqual(Object.keys(VIDEO_FAMILY).length > 0, true);
});

test('C05: áudio distingue mic/line, phantom, ganho, clipping, fader e aux', () => {
  const mesa = audioProfile(CATALOG['mesa-som']);
  assert.equal(mesa.phantom, true);
  assert.equal(mesa.fader, false, 'fader não declarado não é inventado');
  assert.equal(mesa.aux, 1, 'saída rotulada Aux (retorno) é contada');
  const mic = audioProfile(CATALOG['mic-lapela']);
  assert.equal(mic.level, 'mic');
  assert.equal(mic.phantom, false, 'microfone dinâmico não pede phantom');
  const falsa = audioProfile({ level: 'line', phantom: true, gainDb: 12, clipping: false, fader: true, aux: 2 });
  assert.deepEqual([falsa.level, falsa.phantom, falsa.gainDb, falsa.clipping, falsa.fader, falsa.aux],
    ['line', true, 12, false, true, 2]);
});

test('C06: energia separa consumo, capacidade, bateria, PoE e nobreak', () => {
  const tomada = powerProfile(CATALOG['local-tomada']);
  assert.equal(tomada.source, true);
  assert.equal(tomada.capacityVa, 1800);
  assert.equal(tomada.consumptionVa, null);
  const nb = powerProfile(CATALOG['nobreak']);
  assert.equal(nb.battery, true);
  assert.equal(nb.nobreak, true);
  const ptz = powerProfile(CATALOG['cam-ptz-ndi']);
  assert.equal(ptz.poe, true);
  assert.equal(Object.keys(CABLE_LIMITS).length >= 6, true);
});

test('C07: NDI/Dante/fibra/controle/tally/genlock/timecode não viram programa', () => {
  assert.equal(transportClass('sdi'), 'program');
  assert.equal(transportClass('fiber'), 'fiber');
  assert.equal(transportClass('ndi'), 'video-network');
  assert.equal(transportClass('dante'), 'audio-network');
  assert.equal(transportClass('ctrl'), 'control');
  assert.equal(transportClass('tally'), 'tally');
  assert.equal(transportClass('genlock'), 'sync');
  assert.equal(transportClass('timecode'), 'sync');
  assert.equal(transportClass('poe'), 'power');
  for (const type of ['ctrl', 'dmx', 'tally', 'intercom', 'genlock', 'timecode', 'poe', 'phantom', 'ac']) {
    assert.equal(carriesProgram(type), false, `${type} não é programa`);
  }
  const s = matrixBench();
  wire(s, { uid: 'cam1', port: 'out-sdi-1' }, { uid: 'mx', port: 'in-sdi-1' }, 'genlock');
  s.routes = { mx: { program: { uid: 'cam1', port: 'out-sdi-1' } } };
  const warns = separationWarnings(s, CATALOG);
  assert.ok(warns.some((w) => w.kind === 'separation' && w.type === 'genlock'));
  assert.equal(liveCables(s, onAir(CATALOG, s)).some((c) => c.type === 'genlock'), false);
});

// --- C08: integridade real das 61 fases ------------------------------------

test('C08.01 integridade das 61 fases com as APIs reais do motor', () => {
  assert.equal(ALL_PHASES.length, 61, 'a campanha tem 61 fases');
  const summary = { refs: 0, alts: 0, refs3: 0, alts3: 0, dubious: { rehearsalInternet: [], roleOnlyModem: [], congestion: [], noLengthData: [] } };
  for (const phase of ALL_PHASES) {
    const refFn = REFERENCES[phase.id], altFn = ALTERNATIVES[phase.id];
    assert.equal(typeof refFn, 'function', `${phase.id}: sem referência`);
    for (const [kind, fn] of [['ref', refFn], ['alt', altFn]]) {
      if (typeof fn !== 'function') continue;
      const state = fn();
      const ev = evaluate(CATALOG, state, phase);
      assert.equal(ev.allOk, true, `${phase.id}/${kind}: requisito falhou`);
      const cost = bill(CATALOG, state).total;
      const result = stars(CATALOG, state, phase, { refCost: cost, mistakes: 0 });
      assert.equal(result.stars, 3, `${phase.id}/${kind}: não tira 3 estrelas`);
      assert.equal(result.onAir, true);
      if (kind === 'ref') summary.refs++; else summary.alts++;
      if (result.stars === 3) { if (kind === 'ref') summary.refs3++; else summary.alts3++; }
      // Sinais de alerta técnico que o evaluate() NÃO mede (documentados no entrega).
      const net = state.devices.filter((d) => (CATALOG[d.type]?.roles || []).includes('internet'));
      const local = net.filter((d) => d.type === 'local-internet');
      if (local.length) {
        const rr = rehearsalReport(CATALOG, state, { distanceM: 30 });
        if (!rr.events.find((e) => e.id === 'internet')?.ok) summary.dubious.rehearsalInternet.push(`${phase.id}/${kind}`);
      }
      for (const d of net.filter((x) => ['modem-4g', 'modem-bonding'].includes(x.type))) {
        if (!state.cables.some((c) => c.to.uid === d.uid && c.type === 'rj45')) {
          summary.dubious.roleOnlyModem.push(`${phase.id}/${kind}:${d.uid}`);
        }
      }
      for (const w of separationWarnings(state, CATALOG)) {
        if (w.kind === 'separation') summary.dubious.congestion.push(`${phase.id}/${kind}:${w.type}`);
      }
      if (!state.cables.some((c) => Number.isFinite(c.length))) summary.dubious.noLengthData.push(`${phase.id}/${kind}`);
    }
  }
  assert.equal(summary.refs, 61);
  assert.ok(summary.alts > 40, 'a maioria das fases tem alternativa real');
  console.log(`# C08: 61 fases, ${summary.refs} referências e ${summary.alts} alternativas 3 estrelas; ` +
    `ensaio-internet=${summary.dubious.rehearsalInternet.length}, modem-por-role=${summary.dubious.roleOnlyModem.length}, ` +
    `sem-metragem=${summary.dubious.noLengthData.length}`);
});
