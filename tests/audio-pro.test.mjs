// Issue #28: contratos de áudio profissional (P10/DI, amplificação, phantom, intercom/tally).
// Rode com: node --test tests/audio-pro.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { PORTS, UTILITY, CONTROL, carriesProgram, carriesSignal } from '../src/data/ports.js';
import { canConnect, computeActive, fedFromMics, fedFromRoles, missing, onAir, liveCables } from '../src/engine/graph.js';

const bench = (pairs) => ({ devices: pairs.map(([uid, type]) => ({ uid, type })), cables: [] });
const wire = (cat, state, from, to) => {
  const port = cat[state.devices.find((d) => d.uid === from.uid).type].ports.find((p) => p.id === from.port);
  state.cables.push({ id: `c${state.cables.length + 1}`, from, to, type: port.type });
  return state;
};

// Fonte de teste que representa a saída P10 de um instrumento. O catálogo não tem um
// equipamento "instrumento" porque o catálogo é fechado em 420 itens; a DI, a mesa e o
// contrato de caminho usados no teste são os reais do catálogo.
const INSTRUMENT = {
  id: 'instrumento-teste', name: 'Instrumento de teste (P10)', price: 0, roles: ['instrument'],
  ports: [{ id: 'out-p10-1', dir: 'out', type: 'p10', req: false, label: 'P10' }],
};
const CAT = { ...CATALOG, [INSTRUMENT.id]: INSTRUMENT };

test('áudio pro: catálogo cobre DI, splitter, stagebox, amp, caixa passiva, monitor, IFB, intercom e tally', () => {
  for (const id of [
    'di-box', 'di-ativo-2', 'splitter-mic', 'stagebox-analogico', 'amp-palco-4',
    'caixa-passiva', 'monitor-palco', 'ifb-tx', 'ifb-rx', 'intercom-central',
    'fone-broadcast', 'tally-controller', 'tally-lamp',
  ]) assert.ok(CATALOG[id], `equipamento ausente: ${id}`);

  const diPassive = CATALOG['di-box'];
  assert.ok(diPassive.ports.some((p) => p.dir === 'in' && p.type === 'p10'), 'DI passiva aceita P10');
  assert.ok(diPassive.ports.some((p) => p.dir === 'out' && p.type === 'xlr'), 'DI passiva entrega XLR');
  assert.equal(diPassive.ports.some((p) => p.type === 'ac' && p.req), false, 'DI passiva não pede energia');

  const diActive = CATALOG['di-ativo-2'];
  assert.ok(diActive.ports.some((p) => p.type === 'ac' && p.req), 'DI ativa pede energia');

  const amp = CATALOG['amp-palco-4'];
  const passive = CATALOG['caixa-passiva'];
  assert.ok(amp.ports.some((p) => p.dir === 'out' && p.type === 'speakon'), 'amp de potência entrega Speakon');
  assert.ok(passive.ports.some((p) => p.dir === 'in' && p.type === 'speakon'), 'caixa passiva recebe Speakon');
  assert.equal(passive.ports.some((p) => p.type === 'xlr'), false, 'caixa passiva não tem entrada de linha XLR');
  assert.ok(CATALOG['ifb-rx'].ports.some((p) => p.dir === 'in' && p.type === 'intercom'), 'o beltpack de cinto aceita intercom');
  assert.ok(CATALOG['fone-broadcast'].ports.some((p) => p.dir === 'in' && p.type === 'intercom'), 'o headset aceita intercom');

  assert.ok(PORTS.phantom, 'tipo de porta phantom precisa existir');
  assert.ok(UTILITY.has('phantom'), 'phantom é alimentação, não programa');
  assert.ok(PORTS.ctrl && CONTROL.has('ctrl'), 'controle PTZ é controle, não programa');
  assert.equal(carriesProgram('p10'), true, 'P10 é áudio de programa');
  assert.equal(carriesProgram('speakon'), true, 'Speakon leva áudio amplificado');
  assert.equal(carriesProgram('phantom'), false, 'phantom não é programa');
  assert.equal(carriesProgram('intercom'), false, 'intercom não é programa');
  assert.equal(carriesProgram('tally'), false, 'tally não é programa');
  assert.equal(carriesSignal('phantom'), false, 'phantom não pode virar caminho de programa');
});

test('P10: instrumento entra na DI passiva e chega à mesa', () => {
  const state = bench([['tomada', 'local-tomada'], ['inst', INSTRUMENT.id], ['di', 'di-box'], ['mesa', 'mesa-som']]);
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mesa', port: 'in-ac-1' });
  assert.equal(canConnect(CAT, state, { uid: 'inst', port: 'out-p10-1' }, { uid: 'di', port: 'in-p10-1' }).ok, true);
  wire(CAT, state, { uid: 'inst', port: 'out-p10-1' }, { uid: 'di', port: 'in-p10-1' });
  wire(CAT, state, { uid: 'di', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });

  const active = computeActive(CAT, state);
  for (const uid of ['inst', 'di', 'mesa']) assert.equal(active.get(uid), true, `${uid} deveria estar ativo`);
  const fed = fedFromRoles(CAT, state, ['instrument'], active);
  assert.ok(fed.has('di'), 'o sinal P10 deveria chegar na DI');
  assert.ok(fed.has('mesa'), 'o sinal da DI deveria chegar na mesa');
});

test('P10 sem DI não chega na mesa', () => {
  const state = bench([['tomada', 'local-tomada'], ['inst', INSTRUMENT.id], ['mesa', 'mesa-som']]);
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mesa', port: 'in-ac-1' });
  assert.equal(canConnect(CAT, state, { uid: 'inst', port: 'out-p10-1' }, { uid: 'mesa', port: 'in-xlr-1' }).ok, false);
  assert.equal(fedFromRoles(CAT, state, ['instrument']).has('mesa'), false, 'sem DI o P10 não vira XLR');
});

test('DI ativa exige energia; a passiva funciona sem tomada', () => {
  const state = bench([['tomada', 'local-tomada'], ['inst', INSTRUMENT.id], ['di', 'di-ativo-2'], ['mesa', 'mesa-som']]);
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'inst', port: 'out-p10-1' }, { uid: 'di', port: 'in-p10-1' });
  wire(CAT, state, { uid: 'di', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });

  let active = computeActive(CAT, state);
  assert.equal(active.get('di'), false, 'DI ativa sem AC não funciona');
  assert.deepEqual(missing(CAT, state, 'di', active), ['Sem energia']);
  assert.equal(fedFromRoles(CAT, state, ['instrument'], active).has('mesa'), false, 'sem a DI ativa o áudio não passa');

  wire(CAT, state, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'di', port: 'in-ac-1' });
  active = computeActive(CAT, state);
  assert.equal(active.get('di'), true, 'com AC a DI ativa funciona');
  assert.ok(fedFromRoles(CAT, state, ['instrument'], active).has('mesa'), 'com a DI ativa o áudio chega na mesa');
});

test('caixa passiva só recebe áudio através do amplificador', () => {
  const state = bench([
    ['tomada', 'local-tomada'], ['mic', 'mic-fio'], ['mesa', 'mesa-som'],
    ['amp', 'amp-palco-4'], ['pa', 'caixa-passiva'],
  ]);
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'amp', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'mic', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });
  wire(CAT, state, { uid: 'mesa', port: 'out-xlr-1' }, { uid: 'amp', port: 'in-xlr-1' });
  wire(CAT, state, { uid: 'amp', port: 'out-speakon-1' }, { uid: 'pa', port: 'in-speakon-1' });

  const active = computeActive(CAT, state);
  for (const uid of ['mesa', 'amp', 'pa']) assert.equal(active.get(uid), true, `${uid} deveria estar ativo`);
  const fed = fedFromMics(CAT, state, active);
  assert.ok(fed.has('amp'), 'o áudio da mesa deveria chegar no amplificador');
  assert.ok(fed.has('pa'), 'o áudio amplificado deveria chegar na caixa passiva');
  assert.equal(canConnect(CAT, state, { uid: 'mesa', port: 'out-xlr-2' }, { uid: 'pa', port: 'in-speakon-1' }).ok, false,
    'XLR de linha não encaixa em Speakon de caixa passiva');

  state.cables = state.cables.filter((c) => !(c.to.uid === 'amp' && c.type === 'ac'));
  const semAmp = computeActive(CAT, state);
  assert.equal(semAmp.get('amp'), false, 'sem AC o amplificador não funciona');
  assert.equal(fedFromMics(CAT, state, semAmp).has('pa'), false, 'sem amplificador a caixa passiva não recebe áudio');
});

test('condensador sem phantom não ativa; com phantom da mesa ativa', () => {
  const state = bench([['tomada', 'local-tomada'], ['mesa', 'mesa-som'], ['mic', 'mic-condensador-palco']]);
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'mic', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });

  let active = computeActive(CAT, state);
  assert.equal(active.get('mic'), false, 'condensador sem phantom não ativa');
  assert.deepEqual(missing(CAT, state, 'mic', active), ['Sem phantom power']);
  assert.equal(fedFromMics(CAT, state, active).has('mesa'), false, 'sem phantom o sinal do condensador não conta');

  assert.equal(canConnect(CAT, state, { uid: 'mesa', port: 'out-phantom-1' }, { uid: 'mic', port: 'in-phantom-1' }).ok, true);
  wire(CAT, state, { uid: 'mesa', port: 'out-phantom-1' }, { uid: 'mic', port: 'in-phantom-1' });
  active = computeActive(CAT, state);
  assert.equal(active.get('mic'), true, 'com phantom o condensador ativa');
  assert.ok(fedFromMics(CAT, state, active).has('mesa'), 'o áudio do condensador chega na mesa');
});

test('intercom e tally ficam fora do programa', () => {
  const state = bench([
    ['tomada', 'local-tomada'], ['central', 'intercom-central'], ['headset', 'fone-broadcast'],
    ['belt', 'ifb-rx'], ['pilhas', 'pilhas'], ['tally', 'tally-controller'], ['lamp', 'tally-lamp'],
    ['net', 'local-internet'],
  ]);
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'central', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'tally', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'central', port: 'out-intercom-1' }, { uid: 'headset', port: 'in-intercom-1' });
  wire(CAT, state, { uid: 'central', port: 'out-intercom-2' }, { uid: 'belt', port: 'in-intercom-1' });
  wire(CAT, state, { uid: 'pilhas', port: 'out-pilha-1' }, { uid: 'belt', port: 'in-pilha-1' });
  wire(CAT, state, { uid: 'tally', port: 'out-tally-1' }, { uid: 'lamp', port: 'in-tally-1' });

  const active = computeActive(CAT, state);
  for (const uid of ['central', 'headset', 'belt', 'tally', 'lamp']) assert.equal(active.get(uid), true, `${uid} deveria estar ativo`);
  const air = onAir(CAT, state, active);
  assert.deepEqual([...air], ['net'], 'só a internet fixa está no ar; controle não é programa');
  assert.deepEqual(liveCables(state, air), [], 'nenhum cabo de intercom/tally pode virar programa');
});

test('stagebox: o motor não preserva o mapa de canais (limitação registrada)', () => {
  // LIMITAÇÃO REAL: o motor de sinal é agregado. Ele sabe que o áudio de um microfone
  // atravessa o stagebox e chega na mesa, mas NÃO guarda "entrada 3 → saída 2". Qualquer
  // entrada do stagebox pode alimentar qualquer saída no modelo. O teste abaixo valida só
  // o caminho agregado; não declaramos roteamento por canal.
  const state = bench([
    ['tomada', 'local-tomada'], ['mic1', 'mic-fio'], ['mic2', 'mic-lapela'],
    ['box', 'stagebox-analogico'], ['mesa', 'mesa-som'],
  ]);
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-1' }, { uid: 'box', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'tomada', port: 'out-ac-2' }, { uid: 'mesa', port: 'in-ac-1' });
  wire(CAT, state, { uid: 'mic1', port: 'out-xlr-1' }, { uid: 'box', port: 'in-xlr-1' });
  wire(CAT, state, { uid: 'mic2', port: 'out-xlr-1' }, { uid: 'box', port: 'in-xlr-2' });
  wire(CAT, state, { uid: 'box', port: 'out-xlr-1' }, { uid: 'mesa', port: 'in-xlr-1' });
  wire(CAT, state, { uid: 'box', port: 'out-xlr-2' }, { uid: 'mesa', port: 'in-xlr-2' });

  const active = computeActive(CAT, state);
  assert.ok(fedFromMics(CAT, state, active).has('mesa'), 'o áudio dos microfones atravessa o stagebox');
});
