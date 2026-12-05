// Contratos avançados do motor, provados sem mexer em catálogo/fases:
//  - #28: roteamento por canal do stagebox (índices reais das portas, cabo a cabo);
//  - #16: equipamento próprio paga desgaste de 10%, locado paga diária cheia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { bill, channelMap, evaluate, findProblem, stars } from '../src/engine/graph.js';

const mkPorts = (dir, type, n, req = false) =>
  Array.from({ length: n }, (_, i) => ({ id: `${dir}-${type}-${i + 1}`, dir, type, req, label: type }));

// Stagebox de teste com 3 entradas e 2 saídas (o catálogo real tem 8×2 e 16×4).
const CAT = {
  ...CATALOG,
  'box-3x2': {
    id: 'box-3x2', cat: 'Áudio', name: 'Stagebox 3×2', desc: 'Stagebox de teste com três entradas e dois grupos de snake.',
    price: 160, roles: ['stagebox'],
    ports: [...mkPorts('in', 'xlr', 3), ...mkPorts('out', 'xlr', 2), ...mkPorts('in', 'ac', 1, true)],
  },
};

const boxBench = () => ({
  devices: [
    { uid: 'ac#1', type: 'local-tomada' },
    { uid: 'mic#1', type: 'mic-fio' },
    { uid: 'box#1', type: 'box-3x2' },
    { uid: 'mesa#1', type: 'mesa-som' },
  ],
  cables: [
    { id: 'ac-box', from: { uid: 'ac#1', port: 'out-ac-1' }, to: { uid: 'box#1', port: 'in-ac-1' }, type: 'ac' },
    { id: 'ac-mesa', from: { uid: 'ac#1', port: 'out-ac-2' }, to: { uid: 'mesa#1', port: 'in-ac-1' }, type: 'ac' },
    { id: 'mic-in3', from: { uid: 'mic#1', port: 'out-xlr-1' }, to: { uid: 'box#1', port: 'in-xlr-3' }, type: 'xlr' },
    { id: 'out2-mesa', from: { uid: 'box#1', port: 'out-xlr-2' }, to: { uid: 'mesa#1', port: 'in-xlr-1' }, type: 'xlr' },
  ],
});

const channelBrief = (check) => ({
  id: 'canal', budget: null,
  requirements: [{ id: 'rota', label: 'Roteamento do canal', hint: 'Ligue o canal 3 na saída 2.', check }],
});

test('#28: channelMap preserva in-xlr-3 → out-xlr-2 com os índices reais das portas', () => {
  const state = boxBench();
  const map = channelMap(CAT, state, 'box#1');
  assert.ok(map.some((p) => p.from === 3 && p.to === 2 && p.input === 'in-xlr-3' && p.output === 'out-xlr-2'),
    `par 3→2 ausente: ${JSON.stringify(map)}`);
  assert.equal(map.find((p) => p.from === 3 && p.to === 2).sourceUid, 'mic#1');
  assert.equal(map.find((p) => p.from === 3 && p.to === 2).targetUid, 'mesa#1');
  // Mesmo contrato no equipamento real do catálogo (8 entradas, 2 saídas).
  const real = boxBench();
  real.devices[2] = { uid: 'box#1', type: 'stagebox-analogico' };
  assert.ok(channelMap(CATALOG, real, 'box#1').some((p) => p.from === 3 && p.to === 2));
});

test('#28: trocar o cabo muda o mapping; sem stagebox o mapa é vazio', () => {
  const state = boxBench();
  state.cables.find((c) => c.id === 'mic-in3').to.port = 'in-xlr-1';
  const map = channelMap(CAT, state, 'box#1');
  assert.equal(map.some((p) => p.from === 3 && p.to === 2), false);
  assert.ok(map.some((p) => p.from === 1 && p.to === 2));
  assert.deepEqual(channelMap(CAT, state, 'mic#1'), [], 'microfone não é stagebox');
  assert.deepEqual(channelMap(CAT, { devices: [], cables: [] }, 'box#1'), [], 'bancada sem stagebox');
  assert.deepEqual(channelMap(CAT, state), [], 'sem uid não há mapa');
});

test('#28: check channel funciona em evaluate/findProblem sem mudar catálogo ou fase', () => {
  const state = boxBench();
  const ok = channelBrief({ type: 'channel', role: 'mic', via: 'stagebox', from: 3, to: 2 });
  const ev = evaluate(CAT, state, ok);
  assert.equal(ev.reqs[0].ok, true, JSON.stringify(ev.reqs));
  assert.equal(findProblem(CAT, state, ok), null);

  const wrongIn = channelBrief({ type: 'channel', role: 'mic', via: 'stagebox', from: 1, to: 2 });
  assert.equal(evaluate(CAT, state, wrongIn).reqs[0].ok, false);
  assert.notEqual(findProblem(CAT, state, wrongIn), null);
  const wrongRole = channelBrief({ type: 'channel', role: 'camera', via: 'stagebox', from: 3, to: 2 });
  assert.equal(evaluate(CAT, state, wrongRole).reqs[0].ok, false);
  // Os checks antigos continuam intactos no mesmo briefing.
  const mixed = { ...ok, requirements: [...ok.requirements, { id: 'cam', label: 'Câmera?', check: { type: 'count', role: 'camera', min: 1 } }] };
  assert.equal(evaluate(CAT, state, mixed).allOk, false);
});

// --- #16: próprio vs locado ---
const ownedBench = () => ({
  devices: [
    { uid: 'ac#1', type: 'local-tomada' },
    { uid: 'cam#1', type: 'cam-fixa' },       // $300
    { uid: 'nb#1', type: 'notebook' },        // $150
    { uid: 'mic#1', type: 'mic-fio' },        // $40
  ],
  cables: [
    { id: 'ac-cam', from: { uid: 'ac#1', port: 'out-ac-1' }, to: { uid: 'cam#1', port: 'in-ac-1' }, type: 'ac' },
    { id: 'ac-nb', from: { uid: 'ac#1', port: 'out-ac-2' }, to: { uid: 'nb#1', port: 'in-ac-1' }, type: 'ac' },
  ],
});

const budgetBrief = {
  id: 'verba', budget: 400,
  requirements: [
    { id: 'cam', label: 'Câmera', hint: 'Uma câmera na bancada.', check: { type: 'count', role: 'camera', min: 1 } },
    { id: 'cost', label: 'Verba', hint: 'Custo dentro da verba.', check: { type: 'budget' } },
  ],
  stars: { efficiency: 1.05, mistakes: 0 },
};

test('#16: bill sem owned é idêntico ao contrato antigo', () => {
  assert.deepEqual(bill(CATALOG, ownedBench()), {
    cables: { ac: 2 }, gear: 490, cableCost: 0, total: 490, items: 3,
  });
  assert.deepEqual(bill(CATALOG, ownedBench(), {}), bill(CATALOG, ownedBench()));
});

test('#16: 1 próprio entre 3 reduz o custo em exatamente 90% do preço dele', () => {
  const state = ownedBench();
  const full = bill(CATALOG, state).total;
  const byUid = bill(CATALOG, state, { owned: ['nb#1'] });
  assert.equal(full - byUid.total, 150 * 0.9);
  assert.equal(byUid.total, 355);
  assert.equal(byUid.gear, 340, 'gear só soma o que está locado');
  assert.equal(byUid.wear, 15, 'desgaste é 10% do preço');
  assert.equal(byUid.ownedSavings, 135, 'economia é 90% do preço');
  assert.deepEqual(byUid.owned, ['nb#1']);
  // Por id do catálogo e por Set: mesmo resultado.
  assert.equal(bill(CATALOG, state, { owned: ['notebook'] }).total, byUid.total);
  assert.equal(bill(CATALOG, state, { owned: new Set(['nb#1']) }).total, byUid.total);
  assert.deepEqual(bill(CATALOG, state, { owned: [] }), { ...bill(CATALOG, state), wear: 0, ownedSavings: 0, owned: [] });
});

test('#16: owned chega em evaluate/findProblem/stars (verba e 3 estrelas)', () => {
  const state = ownedBench();
  assert.equal(evaluate(CATALOG, state, budgetBrief).reqs.find((r) => r.check.type === 'budget').ok, false);
  assert.equal(evaluate(CATALOG, state, budgetBrief, { owned: ['nb#1'] }).reqs.find((r) => r.check.type === 'budget').ok, true);

  const rented = stars(CATALOG, state, budgetBrief, { refCost: 490, mistakes: 0 });
  const owned = stars(CATALOG, state, budgetBrief, { refCost: 490, mistakes: 0, owned: ['nb#1'] });
  assert.equal(rented.stars, 1, '100% locado estoura a verba');
  assert.equal(owned.stars, 3, 'notebook próprio cabe na verba e atinge a eficiência');
  assert.equal(owned.cost, 355);
  assert.equal(owned.withinBudget, true);
  assert.equal(owned.profit, 45);

  assert.notEqual(findProblem(CATALOG, state, budgetBrief), null);
  assert.equal(findProblem(CATALOG, state, budgetBrief, { owned: ['nb#1'] }), null);
});
