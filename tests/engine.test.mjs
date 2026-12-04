// Rode com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { canConnect, computeActive, onAir, evaluate, bill, stars, levelFor, applyResult } from '../src/engine/graph.js';
import { referenceF1 } from '../src/data/solutions.js';

const F1 = BRIEFINGS[0];
const clone = (s) => JSON.parse(JSON.stringify(s));

test('solução de referência passa em todos os requisitos', () => {
  const r = evaluate(CATALOG, referenceF1(), F1);
  for (const q of r.reqs) assert.ok(q.ok, `falhou: ${q.label} (${q.detail})`);
  assert.ok(r.allOk);
});

test('custo da referência é calculado', () => {
  const b = bill(CATALOG, referenceF1());
  assert.ok(b.total > 0);
  assert.equal(b.cables.sdi, 4);
});

test('HDMI não liga em SDI e sugere conversor', () => {
  const s = { devices: [{ uid: 'a', type: 'notebook' }, { uid: 'b', type: 'cap-sdi' }], cables: [] };
  const r = canConnect(CATALOG, s, { uid: 'a', port: 'out-hdmi-1' }, { uid: 'b', port: 'in-sdi-1' });
  assert.equal(r.ok, false);
  assert.match(r.msg, /conversor HDMI → SDI/);
});

test('entrada com entrada é recusado e ordem das portas não importa', () => {
  const s = { devices: [{ uid: 'a', type: 'cam-fixa' }, { uid: 'b', type: 'cap-sdi' }], cables: [] };
  assert.equal(canConnect(CATALOG, s, { uid: 'b', port: 'in-sdi-1' }, { uid: 'b', port: 'in-sdi-2' }).ok, false);
  const r = canConnect(CATALOG, s, { uid: 'b', port: 'in-sdi-1' }, { uid: 'a', port: 'out-sdi-1' });
  assert.ok(r.ok);
  assert.equal(r.cable.from.uid, 'a');
});

test('porta ocupada é recusada', () => {
  const s = referenceF1();
  const cam = s.devices.find(d => d.type === 'cam-fixa').uid;
  const cap = s.devices.find(d => d.type === 'cap-sdi').uid;
  assert.equal(canConnect(CATALOG, s, { uid: cam, port: 'out-sdi-1' }, { uid: cap, port: 'in-sdi-1' }).ok, false);
});

test('microfone sem fio sem pilhas não chega no ar', () => {
  const s = clone(referenceF1());
  s.cables = s.cables.filter(c => c.type !== 'pilha');
  const r = evaluate(CATALOG, s, F1);
  assert.equal(r.reqs.find(q => q.id === 'mic-sf').ok, false);
  assert.equal(r.reqs.find(q => q.id === 'power').ok, false);
});

test('tirar a tomada do computador derruba tudo', () => {
  const s = clone(referenceF1());
  const pc = s.devices.find(d => d.type === 'pc').uid;
  s.cables = s.cables.filter(c => !(c.to.uid === pc && c.type === 'ac'));
  const air = onAir(CATALOG, s);
  assert.equal([...air].filter(u => !u.startsWith('local')).length, 0);
});

test('mirrorless sem lente não funciona', () => {
  const s = { devices: [{ uid: 't', type: 'local-tomada' }, { uid: 'm', type: 'cam-mirrorless' }], cables: [{ id: 1, from: { uid: 't', port: 'out-ac-1' }, to: { uid: 'm', port: 'in-ac-1' }, type: 'ac' }] };
  assert.equal(computeActive(CATALOG, s).get('m'), false);
  s.devices.push({ uid: 'l', type: 'lente' });
  s.cables.push({ id: 2, from: { uid: 'l', port: 'out-lente-1' }, to: { uid: 'm', port: 'in-lente-1' }, type: 'lente' });
  assert.equal(computeActive(CATALOG, s).get('m'), true);
});

test('mesa de corte de hardware também resolve a fase', () => {
  const s = { devices: [], cables: [] }; let n = 0;
  const add = (t) => { const u = t + ++n; s.devices.push({ uid: u, type: t }); return u; };
  const L = (a, ap, b, bp, t) => s.cables.push({ id: s.cables.length, from: { uid: a, port: ap }, to: { uid: b, port: bp }, type: t });
  const tom = add('local-tomada'), net = add('local-internet'), r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  [r1, r2, r3].forEach((r, i) => L(tom, `out-ac-${i + 1}`, r, 'in-ac-1', 'ac'));
  const outs = [r1, r2, r3].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]));
  const pw = (u) => { const [r, p] = outs.shift(); L(r, p, u, 'in-ac-1', 'ac'); };
  const sw = add('switcher'); pw(sw);
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); pw(c); L(c, 'out-hdmi-1', sw, `in-hdmi-${i}`, 'hdmi'); add('tripe'); }
  const nb = add('notebook'); pw(nb); L(nb, 'out-hdmi-1', sw, 'in-hdmi-4', 'hdmi');
  const mx = add('mesa-som'); pw(mx); L(mx, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); pw(rx);
  L(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); L(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); L(rx, 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  L(add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-2', 'xlr'); L(add('mic-amb'), 'out-xlr-1', mx, 'in-xlr-3', 'xlr');
  const mon = add('monitor'); pw(mon); L(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  L(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45'); add('operador');
  const r = evaluate(CATALOG, s, F1);
  for (const q of r.reqs) assert.ok(q.ok, `falhou: ${q.label}`);
});

// ---- v0.3: verba, estrelas e carreira (issue #3) ----
// Briefing de teste montado aqui para não depender dos dados da Fase 1.
const FB = { ...F1, budget: 4000, stars: { efficiency: 1.05 }, requirements: [...F1.requirements, { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' } }] };
const REF_COST = bill(CATALOG, referenceF1()).total;
const withExtra = (types) => { const s = clone(referenceF1()); types.forEach((t, i) => s.devices.push({ uid: `extra${i}`, type: t, x: 0, y: 0 })); return s; };
// Operador extra (600) não tem portas: encarece sem quebrar nada.
const caro = () => withExtra(['operador']);              // ref + 600, dentro da verba
const estourado = () => withExtra(['operador', 'operador']); // ref + 1200, acima da verba

test('verba: dentro passa, estourada falha, sem budget passa', () => {
  const ok = evaluate(CATALOG, referenceF1(), FB).reqs.find(q => q.id === 'budget');
  assert.equal(ok.ok, true);
  assert.equal(ok.detail, `${REF_COST}/4000`);
  const over = evaluate(CATALOG, estourado(), FB).reqs.find(q => q.id === 'budget');
  assert.equal(over.ok, false);
  assert.equal(over.detail, `${REF_COST + 1200}/4000`);
  const semVerba = { ...FB, budget: undefined };
  assert.equal(evaluate(CATALOG, estourado(), semVerba).reqs.find(q => q.id === 'budget').ok, true);
});

test('referência sem erros dá 3 estrelas', () => {
  const r = stars(CATALOG, referenceF1(), FB, { refCost: REF_COST });
  assert.deepEqual(r, { stars: 3, onAir: true, withinBudget: true, efficient: true, cost: REF_COST, budget: 4000, profit: 4000 - REF_COST });
});

test('1 erro de conexão tira a 3ª estrela', () => {
  const r = stars(CATALOG, referenceF1(), FB, { refCost: REF_COST, mistakes: 1 });
  assert.equal(r.stars, 2);
  assert.equal(r.efficient, false);
});

test('setup caro acima da eficiência mas dentro da verba dá 2', () => {
  const r = stars(CATALOG, caro(), FB, { refCost: REF_COST });
  assert.ok(r.cost > REF_COST * 1.05 && r.cost <= 4000);
  assert.equal(r.stars, 2);
});

test('estourar a verba dá 1 estrela e lucro negativo', () => {
  const r = stars(CATALOG, estourado(), FB, { refCost: REF_COST });
  assert.equal(r.onAir, true);
  assert.equal(r.withinBudget, false);
  assert.equal(r.stars, 1);
  assert.ok(r.profit < 0);
});

test('sem sinal no ar dá 0 estrelas mesmo barato', () => {
  // Sem o cabo de rede até a internet: mais barato que a referência, mas nada vai ao ar.
  const s = clone(referenceF1());
  s.cables = s.cables.filter(c => c.type !== 'rj45');
  const r = stars(CATALOG, s, FB, { refCost: REF_COST });
  assert.ok(r.cost < REF_COST);
  assert.equal(r.onAir, false);
  assert.equal(r.stars, 0);
});

test('levelFor: 300 XP por nível', () => {
  assert.deepEqual(levelFor(0), { level: 1, xpInLevel: 0, xpForNext: 300 });
  assert.deepEqual(levelFor(299), { level: 1, xpInLevel: 299, xpForNext: 300 });
  assert.deepEqual(levelFor(300), { level: 2, xpInLevel: 0, xpForNext: 300 });
  assert.deepEqual(levelFor(650), { level: 3, xpInLevel: 50, xpForNext: 300 });
});

test('applyResult: primeira vez, repetição, melhora de estrelas e de lucro', () => {
  const first = applyResult(undefined, 'f1', { stars: 2, onAir: true, profit: 500 });
  assert.deepEqual(first.gained, { xp: 200, money: 500 });
  assert.deepEqual(first.career, { version: 1, xp: 200, money: 500, phases: { f1: { bestStars: 2, bestProfit: 500, plays: 1 } } });

  const same = applyResult(first.career, 'f1', { stars: 2, onAir: true, profit: 500 });
  assert.deepEqual(same.gained, { xp: 0, money: 0 });
  assert.equal(same.career.phases.f1.plays, 2);

  const better = applyResult(same.career, 'f1', { stars: 3, onAir: true, profit: 500 });
  assert.deepEqual(better.gained, { xp: 100, money: 0 });
  assert.equal(better.career.phases.f1.bestStars, 3);

  const richer = applyResult(better.career, 'f1', { stars: 3, onAir: true, profit: 900 });
  assert.deepEqual(richer.gained, { xp: 0, money: 400 });
  assert.deepEqual(richer.career, { version: 1, xp: 300, money: 900, phases: { f1: { bestStars: 3, bestProfit: 900, plays: 4 } } });

  const offAir = applyResult(richer.career, 'f1', { stars: 0, onAir: false, profit: 3000 });
  assert.deepEqual(offAir.gained, { xp: 0, money: 0 });
});

test('applyResult não muta a carreira original', () => {
  const career = { version: 1, xp: 100, money: 200, phases: { f1: { bestStars: 1, bestProfit: 200, plays: 1 } } };
  const snap = clone(career);
  const r = applyResult(career, 'f1', { stars: 3, onAir: true, profit: 800 });
  assert.deepEqual(career, snap);
  assert.notEqual(r.career, career);
  assert.notEqual(r.career.phases, career.phases);
});

test('canConnect diz o motivo da recusa', () => {
  const s = { devices: [{ uid: 'a', type: 'notebook' }, { uid: 'b', type: 'cap-sdi' }, { uid: 'c', type: 'cap-hdmi' }], cables: [] };
  assert.equal(canConnect(CATALOG, s, { uid: 'a', port: 'out-hdmi-1' }, { uid: 'b', port: 'in-sdi-1' }).reason, 'type');
  assert.equal(canConnect(CATALOG, s, { uid: 'b', port: 'in-sdi-1' }, { uid: 'c', port: 'in-hdmi-1' }).reason, 'dir');
  assert.equal(canConnect(CATALOG, s, { uid: 'b', port: 'in-sdi-1' }, { uid: 'b', port: 'in-sdi-2' }).reason, 'self');
  const ok = canConnect(CATALOG, s, { uid: 'a', port: 'out-hdmi-1' }, { uid: 'c', port: 'in-hdmi-1' });
  s.cables.push(ok.cable);
  assert.equal(canConnect(CATALOG, s, { uid: 'a', port: 'out-hdmi-1' }, { uid: 'c', port: 'in-hdmi-2' }).reason, 'busy');
});

test('verba não conta como cumprida com a bancada vazia e contadores não passam do pedido', () => {
  const F = { ...F1, budget: 4000, requirements: [{ id: 'budget', label: 'x', check: { type: 'budget' } }, { id: 'pb', label: 'p', check: { type: 'reach', role: 'playback', min: 1 } }] };
  const vazio = { devices: [{ uid: 't', type: 'local-tomada' }, { uid: 'n', type: 'local-internet' }], cables: [] };
  assert.equal(evaluate(CATALOG, vazio, F).reqs[0].ok, false);
  const r = evaluate(CATALOG, referenceF1(), F);
  assert.equal(r.reqs[0].ok, true);
  assert.equal(r.reqs[1].detail, '1/1');
});
