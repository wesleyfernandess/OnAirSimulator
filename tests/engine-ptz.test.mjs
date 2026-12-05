// Issue #22: câmera PTZ com NDI/PoE e controle separado do programa.
// Rode com: node --test tests/engine-ptz.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { PORTS, CONTROL, PHYSICAL_CABLES, carriesProgram, carriesSignal } from '../src/data/ports.js';
import { canConnect, computeActive, missing, onAir, liveCables } from '../src/engine/graph.js';

const bench = (pairs) => ({ devices: pairs.map(([uid, type]) => ({ uid, type })), cables: [] });
const wire = (cat, state, from, to) => {
  const port = cat[state.devices.find((d) => d.uid === from.uid).type].ports.find((p) => p.id === from.port);
  state.cables.push({ id: `c${state.cables.length + 1}`, from, to, type: port.type });
  return state;
};

test('PTZ: catálogo declara AC ou PoE, duas SDI, HDMI, NDI e controle separado', () => {
  const cam = CATALOG['cam-ptz-ndi'];
  assert.ok(cam, 'cam-ptz-ndi precisa existir');
  assert.equal(cam.name, 'Câmera PTZ 20x NDI');
  assert.equal(cam.cat, 'Vídeo');
  assert.equal(cam.icon, 'camera');
  assert.equal(cam.price, 450);
  assert.ok(cam.roles.includes('camera'));
  assert.ok(cam.roles.includes('camera-ptz'));

  const count = (dir, type) => cam.ports.filter((p) => p.dir === dir && p.type === type).length;
  assert.equal(count('out', 'sdi'), 2, 'a PTZ precisa de duas saídas SDI');
  assert.equal(count('out', 'hdmi'), 1);
  assert.equal(count('out', 'ndi'), 1);
  assert.equal(count('in', 'ac'), 1);
  assert.equal(count('in', 'poe'), 1);
  assert.equal(count('in', 'ctrl'), 1);
  assert.deepEqual(cam.altReq, [['in-ac-1', 'in-poe-1']], 'AC e PoE são fontes alternativas');
  for (const id of ['in-ac-1', 'in-poe-1', 'in-ctrl-1']) {
    const port = cam.ports.find((p) => p.id === id);
    assert.equal(port.req, false, `${id}: a energia alternativa/controle não é req isolado`);
  }

  const sw = CATALOG['switch-rede-poe-8'];
  assert.ok(sw, 'o switch PoE real já existe e deve ser usado');
  assert.ok(sw.ports.some((p) => p.dir === 'in' && p.type === 'rj45'), 'switch precisa de entradas RJ45');
  assert.ok(sw.ports.some((p) => p.dir === 'out' && p.type === 'poe'), 'switch precisa de saídas PoE');
  assert.ok(sw.ports.some((p) => p.dir === 'in' && p.type === 'ac' && p.req), 'switch precisa de AC');

  assert.ok(PORTS.ctrl, 'tipo de porta ctrl precisa existir');
  assert.ok(CONTROL.has('ctrl'), 'ctrl é controle, não programa');
  assert.ok(PHYSICAL_CABLES.includes('ctrl'), 'controle PTZ conta como cabo físico');
  assert.equal(carriesProgram('ndi'), true, 'NDI carrega programa');
  assert.equal(carriesSignal('ndi'), true, 'NDI é caminho de programa');
  assert.equal(carriesProgram('ctrl'), false, 'controle não carrega programa');
  // Compatibilidade: o contrato histórico do catálogo ainda marca poe como tipo "de sinal"
  // (tests/motor-expansion.test.mjs). O motor usa carriesSignal, que exclui poe/phantom, e
  // nenhum caminho de programa atravessa PoE — os testes abaixo provam isso na prática.
  assert.equal(carriesProgram('poe'), true, 'carriesProgram histórico é mantido por compatibilidade');
  assert.equal(carriesSignal('poe'), false, 'PoE alimenta, não transporta programa');
});

test('PTZ: sem AC e sem PoE fica inativa, mesmo com o controle ligado', () => {
  const state = bench([['tomada', 'local-tomada'], ['sw', 'switcher-sdi'], ['cam', 'cam-ptz-ndi']]);
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'sw', port: 'in-ac-1' });
  assert.equal(canConnect(CATALOG, state, { uid: 'sw', port: 'out-ctrl-1' }, { uid: 'cam', port: 'in-ctrl-1' }).ok, true);
  wire(CATALOG, state, { uid: 'sw', port: 'out-ctrl-1' }, { uid: 'cam', port: 'in-ctrl-1' });

  const active = computeActive(CATALOG, state);
  assert.equal(active.get('cam'), false, 'controle não alimenta a câmera');
  assert.deepEqual(missing(CATALOG, state, 'cam', active), ['Sem energia (AC ou PoE)']);
  assert.equal(onAir(CATALOG, state, active).has('cam'), false);
});

test('PTZ: AC alimenta a câmera', () => {
  const state = bench([['tomada', 'local-tomada'], ['cam', 'cam-ptz-ndi']]);
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'cam', port: 'in-ac-1' });
  const active = computeActive(CATALOG, state);
  assert.equal(active.get('cam'), true);
  assert.deepEqual(missing(CATALOG, state, 'cam', active), []);
});

test('PTZ: PoE do switch alimenta a câmera sem cabo AC', () => {
  const state = bench([['tomada', 'local-tomada'], ['sw', 'switch-rede-poe-8'], ['cam', 'cam-ptz-ndi']]);
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'sw', port: 'in-ac-1' });
  wire(CATALOG, state, { uid: 'sw', port: 'out-poe-1' }, { uid: 'cam', port: 'in-poe-1' });
  const active = computeActive(CATALOG, state);
  assert.equal(active.get('sw'), true, 'o switch precisa estar ligado na tomada');
  assert.equal(active.get('cam'), true, 'PoE de um switch ativo alimenta a câmera');
  assert.deepEqual(missing(CATALOG, state, 'cam', active), []);
});

test('PTZ: PoE de switch desligado não alimenta a câmera', () => {
  const state = bench([['tomada', 'local-tomada'], ['sw', 'switch-rede-poe-8'], ['cam', 'cam-ptz-ndi']]);
  wire(CATALOG, state, { uid: 'sw', port: 'out-poe-1' }, { uid: 'cam', port: 'in-poe-1' });
  const active = computeActive(CATALOG, state);
  assert.equal(active.get('sw'), false, 'switch sem AC está desligado');
  assert.equal(active.get('cam'), false, 'PoE só vale se a fonte estiver ativa');
});

test('PTZ: NDI leva programa até a internet', () => {
  const state = bench([
    ['tomada', 'local-tomada'], ['sw', 'switch-rede-poe-8'], ['cam', 'cam-ptz-ndi'],
    ['dec', 'conv-ndi-hdmi'], ['enc', 'encoder-hdmi'], ['net', 'local-internet'],
  ]);
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'sw', port: 'in-ac-1' });
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'dec', port: 'in-ac-1' });
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-3' }, { uid: 'enc', port: 'in-ac-1' });
  wire(CATALOG, state, { uid: 'sw', port: 'out-poe-1' }, { uid: 'cam', port: 'in-poe-1' });
  wire(CATALOG, state, { uid: 'cam', port: 'out-ndi-1' }, { uid: 'dec', port: 'in-ndi-1' });
  wire(CATALOG, state, { uid: 'dec', port: 'out-hdmi-1' }, { uid: 'enc', port: 'in-hdmi-1' });
  wire(CATALOG, state, { uid: 'enc', port: 'out-rj45-1' }, { uid: 'net', port: 'in-rj45-1' });

  const active = computeActive(CATALOG, state);
  for (const uid of ['sw', 'cam', 'dec', 'enc', 'net']) assert.equal(active.get(uid), true, `${uid} deveria estar ativo`);
  const air = onAir(CATALOG, state, active);
  for (const uid of ['cam', 'dec', 'enc', 'net']) assert.ok(air.has(uid), `${uid} deveria estar no ar pelo NDI`);
  assert.equal(air.has('sw'), false, 'o switch PoE não entra no programa');
  assert.equal(liveCables(state, air).some((c) => c.type === 'poe'), false, 'o cabo PoE não é cabo de programa');
  assert.equal(liveCables(state, air).some((c) => c.type === 'ndi'), true, 'o cabo NDI é cabo de programa');
});

test('PTZ: ctrl e tally não levam programa, mesmo com a câmera ligada', () => {
  const state = bench([
    ['tomada', 'local-tomada'], ['cam', 'cam-ptz-ndi'], ['sw', 'switcher-sdi'],
    ['tally', 'tally-controller'], ['lamp', 'tally-lamp'],
  ]);
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'cam', port: 'in-ac-1' });
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'sw', port: 'in-ac-1' });
  wire(CATALOG, state, { uid: 'tomada', port: 'out-ac-3' }, { uid: 'tally', port: 'in-ac-1' });
  wire(CATALOG, state, { uid: 'sw', port: 'out-ctrl-1' }, { uid: 'cam', port: 'in-ctrl-1' });
  wire(CATALOG, state, { uid: 'tally', port: 'out-tally-1' }, { uid: 'lamp', port: 'in-tally-1' });

  const active = computeActive(CATALOG, state);
  for (const uid of ['cam', 'sw', 'tally', 'lamp']) assert.equal(active.get(uid), true, `${uid} deveria estar ativo`);
  const air = onAir(CATALOG, state, active);
  for (const uid of ['cam', 'sw', 'tally', 'lamp']) assert.equal(air.has(uid), false, `${uid}: controle não vira programa`);
  assert.deepEqual(liveCables(state, air), [], 'nenhum cabo de controle pode aparecer como programa');
});

test('PTZ: porta PoE não é RJ45 de programa', () => {
  const blocked = canConnect(
    CATALOG,
    bench([['sw', 'switch-rede-poe-8'], ['net', 'local-internet']]),
    { uid: 'sw', port: 'out-poe-1' },
    { uid: 'net', port: 'in-rj45-1' },
  );
  assert.equal(blocked.ok, false, 'PoE não encaixa na porta de rede de programa');
  assert.equal(blocked.reason, 'type');

  // Fixture só para provar que, mesmo se um destino aceitasse PoE, o motor não trata o cabo
  // como programa. O catálogo real não tem equipamento de internet com entrada PoE.
  const CAT = {
    ...CATALOG,
    'net-poe-teste': {
      id: 'net-poe-teste', name: 'Destino PoE de teste', price: 0, roles: ['internet'],
      ports: [{ id: 'in-poe-1', dir: 'in', type: 'poe', req: false, label: 'PoE' }],
    },
  };
  const state = bench([['tomada', 'local-tomada'], ['sw', 'switch-rede-poe-8'], ['net', 'net-poe-teste']]);
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'sw', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'sw', port: 'out-poe-1' }, { uid: 'net', port: 'in-poe-1' });
  const air = onAir(CAT, state);
  assert.equal(air.has('net'), true, 'o destino fixo de internet está no ar');
  assert.equal(air.has('sw'), false, 'PoE não colocou o switch no ar');
});
