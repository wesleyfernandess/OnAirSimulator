// Rode com: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { BRIEFINGS, DIFFICULTIES, DEFAULT_DIFFICULTY } from '../src/data/briefings.js';
import { canConnect, computeActive, onAir, evaluate, bill, stars, levelFor, applyResult, XP_PER_LEVEL, showing, reachedThrough, reachedBypass, sourcesOf, MAX_CARDS, cardsOf, useCard, findProblem, TRANSPARENT_ROLES, liveCables, applyDifficulty, savedDifficulty, controlledPtz } from '../src/engine/graph.js';
import { referenceF1, REFERENCES } from '../src/data/solutions.js';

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
  add('cinegrafista'); // câmera móvel da Fase 1: aqui operada por cinegrafista, sem PTZ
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

test('levelFor: 250 XP por nível', () => {
  assert.equal(XP_PER_LEVEL, 250);
  assert.deepEqual(levelFor(0), { level: 1, xpInLevel: 0, xpForNext: 250 });
  assert.deepEqual(levelFor(249), { level: 1, xpInLevel: 249, xpForNext: 250 });
  assert.deepEqual(levelFor(250), { level: 2, xpInLevel: 0, xpForNext: 250 });
  assert.deepEqual(levelFor(650), { level: 3, xpInLevel: 150, xpForNext: 250 });
  // Progressão da Fase 4: F2 com 3 estrelas (300 XP) = nível 2, 5 estrelas = nível 3, 8 estrelas = nível 4.
  assert.equal(levelFor(300).level, 2);
  assert.equal(levelFor(500).level, 3);
  assert.equal(levelFor(800).level, 4);
});

test('applyResult: primeira vez, repetição, melhora de estrelas e de lucro', () => {
  const first = applyResult(undefined, 'f1', { stars: 2, onAir: true, profit: 500 });
  assert.deepEqual(first.gained, { xp: 200, money: 500, cards: 0 });
  assert.deepEqual(first.career, { version: 1, xp: 200, money: 500, cards: 1, phases: { f1: { bestStars: 2, bestProfit: 500, plays: 1 } } });

  const same = applyResult(first.career, 'f1', { stars: 2, onAir: true, profit: 500 });
  assert.deepEqual(same.gained, { xp: 0, money: 0, cards: 0 });
  assert.equal(same.career.phases.f1.plays, 2);

  const better = applyResult(same.career, 'f1', { stars: 3, onAir: true, profit: 500 });
  assert.deepEqual(better.gained, { xp: 100, money: 0, cards: 1 });
  assert.equal(better.career.phases.f1.bestStars, 3);

  const richer = applyResult(better.career, 'f1', { stars: 3, onAir: true, profit: 900 });
  assert.deepEqual(richer.gained, { xp: 0, money: 400, cards: 0 });
  assert.deepEqual(richer.career, { version: 1, xp: 300, money: 900, cards: 2, phases: { f1: { bestStars: 3, bestProfit: 900, plays: 4 } } });

  const offAir = applyResult(richer.career, 'f1', { stars: 0, onAir: false, profit: 3000 });
  assert.deepEqual(offAir.gained, { xp: 0, money: 0, cards: 0 });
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

// ---- v0.2: check 'fed' (retorno de fone, Fase 2) ----
// Cenário montado aqui, sem depender da Fase 2: mesa de som com 3 microfones → XLR → amp-fone → fones.
const FED = { id: 'fed-test', requirements: [{ id: 'fones', label: 'Retorno nos 3 fones', check: { type: 'fed', role: 'headphone', min: 3 } }] };
function retorno({ fones = 3, energiaAmp = true } = {}) {
  const s = { devices: [], cables: [] }; let n = 0;
  const add = (t) => { const u = `${t}#${++n}`; s.devices.push({ uid: u, type: t, x: 0, y: 0 }); return u; };
  const L = (a, ap, b, bp, t) => s.cables.push({ id: `f${s.cables.length}`, from: { uid: a, port: ap }, to: { uid: b, port: bp }, type: t });
  const tom = add('local-tomada'), r = add('regua'); L(tom, 'out-ac-1', r, 'in-ac-1', 'ac');
  const mx = add('mesa-som'); L(r, 'out-ac-1', mx, 'in-ac-1', 'ac');
  for (let i = 1; i <= 3; i++) L(add('mic-fio'), 'out-xlr-1', mx, `in-xlr-${i}`, 'xlr');
  const amp = add('amp-fone'); if (energiaAmp) L(r, 'out-ac-2', amp, 'in-ac-1', 'ac');
  L(mx, 'out-xlr-1', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= fones; i++) L(amp, `out-fone-${i}`, add('fone'), 'in-fone-1', 'fone');
  return { s, mx, amp };
}
const fedReq = (s) => evaluate(CATALOG, s, FED).reqs[0];

test('fed: mesa de som → amplificador → 3 fones dá retorno', () => {
  const q = fedReq(retorno().s);
  assert.equal(q.ok, true);
  assert.equal(q.detail, '3/3');
});

test('fed: detail não passa do pedido', () => {
  const q = fedReq(retorno({ fones: 4 }).s);
  assert.equal(q.ok, true);
  assert.equal(q.detail, '3/3');
  const p = fedReq(retorno({ fones: 2 }).s);
  assert.equal(p.ok, false);
  assert.equal(p.detail, '2/3');
});

test('fed: amplificador sem energia derruba o retorno', () => {
  const q = fedReq(retorno({ energiaAmp: false }).s);
  assert.equal(q.ok, false);
  assert.equal(q.detail, '0/3');
});

test('fed: fone sem caminho até um microfone não conta', () => {
  const { s, mx, amp } = retorno();
  s.cables = s.cables.filter(c => !(c.from.uid === mx && c.to.uid === amp));
  assert.equal(fedReq(s).detail, '0/3');
  // Microfones ligados mas desligados da mesa: só a mesa sem entradas também não alimenta.
  const b = retorno();
  b.s.cables = b.s.cables.filter(c => !(c.type === 'xlr' && c.to.uid === b.mx));
  assert.equal(fedReq(b.s).ok, false);
});

test('fed: interface tem saída Phones própria; USB não vira linha nem fone', () => {
  const s = { devices: [{ uid: 'i', type: 'interface' }, { uid: 'a', type: 'amp-fone' }, { uid: 'f', type: 'fone' }], cables: [] };
  // USB é dado: não entra em amplificador XLR nem em fone.
  assert.equal(canConnect(CATALOG, s, { uid: 'i', port: 'out-usb-1' }, { uid: 'a', port: 'in-xlr-1' }).ok, false);
  assert.equal(canConnect(CATALOG, s, { uid: 'i', port: 'out-usb-1' }, { uid: 'f', port: 'in-fone-1' }).ok, false);
  // A interface tem Phones: o fone entra direto nela; a saída amplificada não entra em linha.
  assert.equal(canConnect(CATALOG, s, { uid: 'i', port: 'out-fone-1' }, { uid: 'f', port: 'in-fone-1' }).ok, true);
  assert.equal(canConnect(CATALOG, s, { uid: 'i', port: 'out-fone-1' }, { uid: 'a', port: 'in-xlr-1' }).ok, false);
});

test('cada fase passa todos os requisitos com a sua referência', async () => {
  const { REFERENCES } = await import('../src/data/solutions.js');
  assert.ok(REFERENCES, 'solutions.js precisa exportar REFERENCES');
  for (const b of BRIEFINGS) {
    assert.equal(typeof REFERENCES[b.id], 'function', `fase ${b.id} sem solução de referência`);
    const r = evaluate(CATALOG, REFERENCES[b.id](), b);
    for (const q of r.reqs) assert.ok(q.ok, `${b.id}: falhou ${q.label} (${q.detail})`);
  }
});

// ---- Fase 3: check 'monitor' com role opcional (programa no telão) ----
const TELAO_REQ = { id: 'telao', label: 'Programa no telão', check: { type: 'monitor', role: 'screen' } };
const MON_REQ = { id: 'mon', label: 'Multiview', check: { type: 'monitor' } };
const evalReqs = (s, reqs) => Object.fromEntries(evaluate(CATALOG, s, { requirements: reqs }).reqs.map(r => [r.id, r.ok]));
// Câmera (SDI) → conversor SDI → HDMI → mesa de corte → internet. A câmera fica no ar e sobra a saída HDMI dela.
function telaoScene(telaoFrom) {
  const s = { devices: [], cables: [] }; let n = 0;
  const add = (t) => { const u = t + ++n; s.devices.push({ uid: u, type: t }); return u; };
  const L = (a, ap, b, bp, t) => s.cables.push({ id: s.cables.length, from: { uid: a, port: ap }, to: { uid: b, port: bp }, type: t });
  const tom = add('local-tomada'), net = add('local-internet'), tel = add('local-telao');
  const cam = add('cam-fixa'), conv = add('conv-sdi-hdmi'), sw = add('switcher');
  [cam, conv, sw].forEach((u, i) => L(tom, `out-ac-${i + 1}`, u, 'in-ac-1', 'ac'));
  L(cam, 'out-sdi-1', conv, 'in-sdi-1', 'sdi'); L(conv, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  L(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  if (telaoFrom === 'mixer') L(sw, 'out-hdmi-1', tel, 'in-hdmi-1', 'hdmi');
  if (telaoFrom === 'camera') L(cam, 'out-hdmi-1', tel, 'in-hdmi-1', 'hdmi');
  return { s, tel, cam };
}

test('telão fixo do local (sem entrada obrigatória) já conta como ativo', () => {
  const { s, tel } = telaoScene(null);
  assert.equal(computeActive(CATALOG, s).get(tel), true);
});

test('monitor role screen: telão na saída da mesa de corte no ar passa', () => {
  const { s } = telaoScene('mixer');
  const ok = evalReqs(s, [TELAO_REQ, MON_REQ]);
  assert.equal(ok.telao, true);
  assert.equal(ok.mon, false, 'telão não conta como monitor de multiview');
});

test('monitor role screen: telão ligado direto na câmera não passa', () => {
  const { s, cam } = telaoScene('camera');
  assert.ok(onAir(CATALOG, s).has(cam), 'a câmera está no ar');
  assert.equal(evalReqs(s, [TELAO_REQ]).telao, false);
});

test('monitor sem role continua sendo o monitor padrão (Fase 1)', () => {
  const ok = evalReqs(referenceF1(), [MON_REQ, TELAO_REQ]);
  assert.equal(ok.mon, true);
  assert.equal(ok.telao, false);
});

test('fone: ligar linha na entrada de fone ensina a usar a saída Phones', () => {
  const s = { devices: [{ uid: 'm', type: 'mic-fio' }, { uid: 'f', type: 'fone' }], cables: [] };
  const r = canConnect(CATALOG, s, { uid: 'm', port: 'out-xlr-1' }, { uid: 'f', port: 'in-fone-1' });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'type');
  assert.ok(r.msg.endsWith(' Fone não liga em saída de linha. Use a saída de fones (Phones) da mesa, da interface, do PC, do switcher ou de um amplificador de fones.'), r.msg);
});

test('fone: saída de fone em outra entrada explica que vai direto no fone', () => {
  const s = { devices: [{ uid: 'a', type: 'amp-fone' }, { uid: 'i', type: 'interface' }], cables: [] };
  const r = canConnect(CATALOG, s, { uid: 'a', port: 'out-fone-1' }, { uid: 'i', port: 'in-xlr-1' });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'type');
  assert.match(r.msg, /Saída de fone é amplificada e vai direto num fone de ouvido; não entra em linha XLR\/P10\.$/);
});

// Câmera(s) -> captura -> PC -> internet, tudo na tomada. path(cam) liga a câmera na captura.
function viaSetup(capType, path) {
  const devices = [], cables = [];
  const add = (uid, type) => { devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `v${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  add('tom', 'local-tomada'); add('net', 'local-internet'); add('r', 'regua');
  link('tom', 'out-ac-1', 'r', 'in-ac-1', 'ac');
  let outs = [['tom', 'out-ac-2'], ['tom', 'out-ac-3'], ['r', 'out-ac-1'], ['r', 'out-ac-2'], ['r', 'out-ac-3'], ['r', 'out-ac-4']];
  const power = (u) => { const [d, p] = outs.shift(); link(d, p, u, 'in-ac-1', 'ac'); };
  add('pc', 'pc'); power('pc'); add('cap', capType); link('cap', 'out-pcie-1', 'pc', 'in-pcie-1', 'pcie');
  link('pc', 'out-rj45-1', 'net', 'in-rj45-1', 'rj45');
  add('cam', 'cam-fixa'); power('cam');
  path({ add, link, power });
  return { devices, cables };
}

test('via: câmera SDI direto na captura SDI conta', () => {
  const s = viaSetup('cap-sdi', ({ link }) => link('cam', 'out-sdi-1', 'cap', 'in-sdi-1', 'sdi'));
  const b = { requirements: [{ id: 'v', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 } }] };
  const q = evaluate(CATALOG, s, b).reqs[0];
  assert.ok(q.ok); assert.equal(q.detail, '1/1');
});

test('via: câmera HDMI -> conversor -> cabo SDI conta', () => {
  const s = viaSetup('cap-sdi', ({ add, link, power }) => {
    add('conv', 'conv-hdmi-sdi'); power('conv');
    link('cam', 'out-hdmi-1', 'conv', 'in-hdmi-1', 'hdmi'); link('conv', 'out-sdi-1', 'cap', 'in-sdi-1', 'sdi');
  });
  const b = { requirements: [{ id: 'v', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 } }] };
  assert.ok(evaluate(CATALOG, s, b).reqs[0].ok);
  // conversor sem energia: não chega no ar, não conta
  s.cables = s.cables.filter(c => !(c.to.uid === 'conv' && c.type === 'ac'));
  const q = evaluate(CATALOG, s, b).reqs[0];
  assert.equal(q.ok, false); assert.equal(q.detail, '0/1');
});

test('via: câmera HDMI direto na captura HDMI está no ar mas não conta', () => {
  const s = viaSetup('cap-hdmi', ({ link }) => link('cam', 'out-hdmi-1', 'cap', 'in-hdmi-1', 'hdmi'));
  const b = { requirements: [
    { id: 'v', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 } },
    { id: 'r', check: { type: 'reach', role: 'camera', min: 1 } }] };
  const [v, r] = evaluate(CATALOG, s, b).reqs;
  assert.ok(r.ok);
  assert.equal(v.ok, false); assert.equal(v.detail, '0/1');
});

test('via: referência da Fase 3 tem 3/3 câmeras chegando por SDI', async () => {
  const { REFERENCES } = await import('../src/data/solutions.js');
  const b = { requirements: [{ id: 'v', check: { type: 'via', role: 'camera', cable: 'sdi', min: 3 } }] };
  const q = evaluate(CATALOG, REFERENCES['f3-culto'](), b).reqs[0];
  assert.ok(q.ok); assert.equal(q.detail, '3/3');
});

// ---- shows / through (Fase 4) com catálogo de teste próprio, independente do catálogo real ----
const P = (id, dir, type, req = false) => ({ id, dir, type, req });
const FX = {
  tomada:  { fixed: true, price: 0, roles: [], ports: [P('out-ac-1', 'out', 'ac'), P('out-ac-2', 'out', 'ac'), P('out-ac-3', 'out', 'ac'), P('out-ac-4', 'out', 'ac'), P('out-ac-5', 'out', 'ac')] },
  net:     { fixed: true, price: 0, roles: ['internet'], ports: [P('in-rj45-1', 'in', 'rj45'), P('in-rj45-2', 'in', 'rj45')] },
  telao:   { fixed: true, price: 0, roles: ['screen'], ports: [P('in-hdmi-1', 'in', 'hdmi')] },
  corte:   { price: 100, roles: ['mixer'], ports: [P('in-ac', 'in', 'ac', true), P('in-hdmi-1', 'in', 'hdmi'), P('out-hdmi-1', 'out', 'hdmi'), P('out-hdmi-2', 'out', 'hdmi'), P('out-rj45', 'out', 'rj45')] },
  encoder: { price: 80, roles: ['encoder'], ports: [P('in-ac', 'in', 'ac', true), P('in-hdmi-1', 'in', 'hdmi'), P('out-rj45', 'out', 'rj45')] },
  proj:    { price: 60, roles: ['projection', 'slides'], ports: [P('in-ac', 'in', 'ac', true), P('out-hdmi-1', 'out', 'hdmi'), P('out-hdmi-2', 'out', 'hdmi')] },
  dist:    { price: 20, roles: [], ports: [P('in-ac', 'in', 'ac', true), P('in-hdmi-1', 'in', 'hdmi'), P('out-hdmi-1', 'out', 'hdmi'), P('out-hdmi-2', 'out', 'hdmi')] },
  tv:      { price: 30, roles: ['return-tv'], ports: [P('in-ac', 'in', 'ac', true), P('in-hdmi-1', 'in', 'hdmi')] },
  distR:   { price: 20, roles: ['distributor'], ports: [P('in-ac', 'in', 'ac', true), P('in-hdmi-1', 'in', 'hdmi'), P('out-hdmi-1', 'out', 'hdmi'), P('out-hdmi-2', 'out', 'hdmi')] },
  conv:    { price: 15, roles: ['converter'], ports: [P('in-ac', 'in', 'ac', true), P('in-hdmi-1', 'in', 'hdmi'), P('out-hdmi-1', 'out', 'hdmi')] },
  cam:     { price: 50, roles: ['camera'], ports: [P('in-ac', 'in', 'ac', true), P('out-tally', 'out', 'tally'), P('out-dmx', 'out', 'dmx'), P('out-hdmi-1', 'out', 'hdmi')] },
  ctl:     { price: 40, roles: ['mixer'], ports: [P('in-ac', 'in', 'ac', true), P('in-tally', 'in', 'tally'), P('in-dmx', 'in', 'dmx'), P('in-hdmi-1', 'in', 'hdmi'), P('out-rj45', 'out', 'rj45')] },
};
function fxScene(types) {
  const s = { devices: [], cables: [] };
  const add = (type) => { const uid = `${type}${s.devices.length}`; s.devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const ids = { tomada: add('tomada'), net: add('net') };
  let ac = 1;
  for (const t of types) { ids[t] = add(t); if (FX[t].ports.some(p => p.type === 'ac' && p.req)) L(t, null, 'ac'); }
  function L(a, b, type, ap, bp) {
    if (type === 'ac') { s.cables.push({ id: `ac${ac}`, from: { uid: ids.tomada, port: `out-ac-${ac++}` }, to: { uid: ids[a], port: 'in-ac' }, type }); return; }
    s.cables.push({ id: `c${s.cables.length}`, from: { uid: ids[a], port: ap }, to: { uid: ids[b], port: bp }, type });
  }
  const link = (a, ap, b, bp, type = 'hdmi') => L(a, b, type, ap, bp);
  const unplug = (t) => { s.cables = s.cables.filter(c => !(c.type === 'ac' && c.to.uid === ids[t])); };
  return { s, ids, link, unplug };
}
const SHOWS = { id: 'tv', check: { type: 'shows', role: 'return-tv', source: 'projection', min: 1 } };
const THROUGH = { id: 'enc', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 } };
const fxEval = (s, reqs) => Object.fromEntries(evaluate(FX, s, { requirements: reqs }).reqs.map(r => [r.id, r]));

test('shows: TV ← PC de projeção direto mostra a projeção', () => {
  const { s, link } = fxScene(['proj', 'tv']);
  link('proj', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  const r = fxEval(s, [SHOWS]).tv;
  assert.equal(r.ok, true); assert.equal(r.detail, '1/1');
});

test('shows: TV ← distribuidor ← PC de projeção atravessa o distribuidor', () => {
  const { s, ids, link } = fxScene(['proj', 'dist', 'tv']);
  link('proj', 'out-hdmi-1', 'dist', 'in-hdmi-1');
  link('dist', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  assert.deepEqual([...sourcesOf(FX, s, ids.tv)], [ids.proj]);
  assert.equal(fxEval(s, [SHOWS]).tv.ok, true);
});

test('shows: TV ligada direto no corte mostra o mixer, não a projeção', () => {
  const { s, ids, link } = fxScene(['proj', 'corte', 'tv']);
  link('proj', 'out-hdmi-1', 'corte', 'in-hdmi-1');
  link('corte', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  assert.equal(fxEval(s, [SHOWS]).tv.ok, false, 'a projeção passa pelo corte, mas a TV mostra o programa');
  assert.equal(showing(FX, s, 'return-tv', 'mixer').has(ids.tv), true);
});

test('shows: distribuidor sem energia não repassa a projeção', () => {
  const { s, link, unplug } = fxScene(['proj', 'dist', 'tv']);
  link('proj', 'out-hdmi-1', 'dist', 'in-hdmi-1');
  link('dist', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  unplug('dist');
  assert.equal(fxEval(s, [SHOWS]).tv.ok, false);
});

test('shows: TV sem energia ou PC de projeção desligado não conta', () => {
  const a = fxScene(['proj', 'tv']);
  a.link('proj', 'out-hdmi-1', 'tv', 'in-hdmi-1'); a.unplug('tv');
  assert.equal(fxEval(a.s, [SHOWS]).tv.ok, false);
  const b = fxScene(['proj', 'tv']);
  b.link('proj', 'out-hdmi-1', 'tv', 'in-hdmi-1'); b.unplug('proj');
  assert.equal(fxEval(b.s, [SHOWS]).tv.ok, false);
});

test('shows: telão fixo sem entrada de energia conta como ativo e detail não passa do pedido', () => {
  const { s, link } = fxScene(['proj', 'dist', 'tv', 'telao']);
  link('proj', 'out-hdmi-1', 'dist', 'in-hdmi-1');
  link('dist', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  link('dist', 'out-hdmi-2', 'telao', 'in-hdmi-1');
  const r = fxEval(s, [{ id: 'tel', check: { type: 'shows', role: 'screen', source: 'projection', min: 1 } }]).tel;
  assert.equal(r.ok, true); assert.equal(r.detail, '1/1');
  const two = fxScene(['proj', 'dist', 'tv']);
  assert.equal(fxEval(two.s, [{ id: 'x', check: { type: 'shows', role: 'return-tv', source: 'projection', min: 2 } }]).x.detail, '0/2');
});

test('through: corte → encoder → internet conta', () => {
  const { s, ids, link } = fxScene(['corte', 'encoder']);
  link('corte', 'out-hdmi-1', 'encoder', 'in-hdmi-1');
  link('encoder', 'out-rj45', 'net', 'in-rj45-1', 'rj45');
  const r = fxEval(s, [THROUGH]).enc;
  assert.equal(r.ok, true); assert.equal(r.detail, '1/1');
  assert.ok(reachedThrough(FX, s, 'mixer', 'encoder').has(ids.corte));
});

test('through: corte ligado direto na internet falha mesmo com encoder na bancada', () => {
  const { s, ids, link } = fxScene(['corte', 'encoder']);
  link('corte', 'out-rj45', 'net', 'in-rj45-1', 'rj45');
  assert.ok(onAir(FX, s).has(ids.corte), 'o corte está no ar');
  assert.equal(fxEval(s, [THROUGH]).enc.ok, false);
});

test('through: caminho duplo (direto e pelo encoder) não conta', () => {
  const { s, link } = fxScene(['corte', 'encoder']);
  link('corte', 'out-hdmi-1', 'encoder', 'in-hdmi-1');
  link('encoder', 'out-rj45', 'net', 'in-rj45-1', 'rj45');
  link('corte', 'out-rj45', 'net', 'in-rj45-2', 'rj45');
  assert.equal(fxEval(s, [THROUGH]).enc.ok, false);
});

test('through: encoder sem energia derruba o requisito', () => {
  const { s, link, unplug } = fxScene(['corte', 'encoder']);
  link('corte', 'out-hdmi-1', 'encoder', 'in-hdmi-1');
  link('encoder', 'out-rj45', 'net', 'in-rj45-1', 'rj45');
  unplug('encoder');
  const r = fxEval(s, [THROUGH]).enc;
  assert.equal(r.ok, false); assert.equal(r.detail, '0/1');
});

// ---- bypass (Fase 6, replay) com catálogo de teste próprio ----
const BX = {
  tomada: FX.tomada, net: FX.net,
  corte:  { name: 'Mesa de corte', price: 100, roles: ['mixer'], ports: [P('in-ac', 'in', 'ac', true), P('in-sdi-1', 'in', 'sdi'), P('in-sdi-2', 'in', 'sdi'), P('out-rj45', 'out', 'rj45')] },
  replay: { name: 'Servidor de replay', price: 500, roles: ['replay'], ports: [P('in-ac', 'in', 'ac', true), P('in-sdi-1', 'in', 'sdi'), P('out-sdi-1', 'out', 'sdi')] },
  cam:    { name: 'Câmera SDI', price: 50, roles: ['camera'], ports: [P('in-ac', 'in', 'ac', true), P('out-sdi-1', 'out', 'sdi'), P('out-sdi-2', 'out', 'sdi')] },
};
function bxScene(types) {
  const s = { devices: [], cables: [] }, ids = {};
  const add = (t) => { ids[t] = t; s.devices.push({ uid: t, type: t, x: 0, y: 0 }); };
  ['tomada', 'net', ...types].forEach(add);
  types.forEach((t, i) => s.cables.push({ id: `ac${i}`, from: { uid: 'tomada', port: `out-ac-${i + 1}` }, to: { uid: t, port: 'in-ac' }, type: 'ac' }));
  const link = (a, ap, b, bp, type = 'sdi') => s.cables.push({ id: `c${s.cables.length}`, from: { uid: a, port: ap }, to: { uid: b, port: bp }, type });
  link('corte', 'out-rj45', 'net', 'in-rj45-1', 'rj45');
  return { s, ids, link };
}
const BYPASS = { id: 'direta', label: 'Câmera direta no corte', check: { type: 'bypass', role: 'camera', skip: 'replay', min: 1 } };
const bxEval = (s, reqs = [BYPASS]) => Object.fromEntries(evaluate(BX, s, { requirements: reqs }).reqs.map(r => [r.id, r]));

test('bypass: câmera direto no corte conta', () => {
  const { s, link } = bxScene(['corte', 'replay', 'cam']);
  link('cam', 'out-sdi-1', 'corte', 'in-sdi-1');
  link('replay', 'out-sdi-1', 'corte', 'in-sdi-2');
  const r = bxEval(s).direta;
  assert.equal(r.ok, true); assert.equal(r.detail, '1/1');
  assert.ok(reachedBypass(BX, s, 'camera', 'replay').has('cam'));
});

test('bypass: câmera que só chega no corte pelo replay não conta, mesmo no ar', () => {
  const { s, link } = bxScene(['corte', 'replay', 'cam']);
  link('cam', 'out-sdi-1', 'replay', 'in-sdi-1');
  link('replay', 'out-sdi-1', 'corte', 'in-sdi-1');
  assert.ok(onAir(BX, s).has('cam'), 'a câmera está no ar pelo replay');
  const r = bxEval(s).direta;
  assert.equal(r.ok, false); assert.equal(r.detail, '0/1');
});

test('bypass: câmera com saída direta e cópia para o replay conta', () => {
  const { s, link } = bxScene(['corte', 'replay', 'cam']);
  link('cam', 'out-sdi-1', 'corte', 'in-sdi-1');
  link('cam', 'out-sdi-2', 'replay', 'in-sdi-1');
  link('replay', 'out-sdi-1', 'corte', 'in-sdi-2');
  assert.equal(bxEval(s).direta.ok, true);
});

test('bypass: detail limitado a min e sem replay na bancada vale como reach', () => {
  const { s, link } = bxScene(['corte', 'cam']);
  link('cam', 'out-sdi-1', 'corte', 'in-sdi-1');
  const two = { id: 'x', check: { type: 'bypass', role: 'camera', skip: 'replay', min: 2 } };
  const one = { id: 'y', check: { type: 'bypass', role: 'camera', skip: 'replay', min: 1 } };
  const r = bxEval(s, [two, one]);
  assert.equal(r.x.detail, '1/2'); assert.equal(r.x.ok, false);
  assert.equal(r.y.detail, '1/1'); assert.equal(r.y.ok, true);
});

test('findProblem signal bypass: aponta a câmera que só chega pelo replay e a saída livre dela', () => {
  const { s, link } = bxScene(['corte', 'replay', 'cam']);
  link('cam', 'out-sdi-1', 'replay', 'in-sdi-1');
  link('replay', 'out-sdi-1', 'corte', 'in-sdi-1');
  const p = findProblem(BX, s, { requirements: [BYPASS] });
  assert.deepEqual(p, { kind: 'signal', uid: 'cam', port: 'out-sdi-2',
    msg: 'Câmera direta no corte: Câmera SDI só chega no ar passando por Servidor de replay. Ligue também um caminho direto.' });
});

test('findProblem bypass: câmera fora do ar cai no "não chega" e sem câmera pede a role', () => {
  const a = bxScene(['corte', 'replay', 'cam']);
  a.link('cam', 'out-sdi-1', 'replay', 'in-sdi-1');
  const p = findProblem(BX, a.s, { requirements: [BYPASS] });
  assert.equal(p.kind, 'signal'); assert.equal(p.uid, 'replay'); assert.match(p.msg, /não segue para a internet/);
  const b = bxScene(['corte']);
  const q = findProblem(BX, b.s, { requirements: [BYPASS] });
  assert.equal(q.kind, 'missing'); assert.equal(q.role, 'camera');
});

// ---- Fase 4: culto com estrutura completa (catálogo real) ----
test('Fase 4: referência passa tudo com 3 estrelas e verba ≈ referência × 1,15', async () => {
  const { REFERENCES } = await import('../src/data/solutions.js');
  const b = BRIEFINGS.find(x => x.id === 'f4-culto-completo');
  assert.ok(b, 'fase f4-culto-completo existe');
  assert.equal(b.minLevel, 4);
  const s = REFERENCES[b.id]();
  const refCost = bill(CATALOG, s).total;
  const r = stars(CATALOG, s, b, { refCost });
  assert.equal(r.stars, 3);
  assert.ok(b.budget >= refCost * 1.1 && b.budget <= refCost * 1.2, `verba ${b.budget} longe de ${refCost} × 1,15`);
});

test('Fase 4: erros didáticos (corte direto na internet, TV de letras no corte) falham o requisito certo', async () => {
  const { REFERENCES } = await import('../src/data/solutions.js');
  const b = BRIEFINGS.find(x => x.id === 'f4-culto-completo');
  const byId = (s) => Object.fromEntries(evaluate(CATALOG, s, b).reqs.map(q => [q.id, q.ok]));
  const find = (s, type, k = 0) => s.devices.filter(d => d.type === type)[k].uid;

  // Corte ligado também direto na internet: o encoder deixa de ser obrigatório no caminho.
  const a = clone(REFERENCES[b.id]());
  a.devices.push({ uid: 'roteador#x', type: 'roteador', x: 0, y: 0 });
  a.cables = a.cables.filter(c => c.type !== 'rj45');
  const pc = find(a, 'pc'), enc = find(a, 'pc-encoder'), net = find(a, 'local-internet');
  const L = (fu, fp, tu, tp, type) => a.cables.push({ id: `x${a.cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  L(enc, 'out-rj45-1', 'roteador#x', 'in-rj45-1', 'rj45'); L(pc, 'out-rj45-1', 'roteador#x', 'in-rj45-2', 'rj45');
  L('roteador#x', 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  const tom = find(a, 'local-tomada');
  // A 3a tomada da house mix alimenta o controle de PTZ na referência: aqui ela passa para o roteador
  // (este teste só olha o encoder; o controle desligado não importa).
  a.cables = a.cables.filter(c => !(c.from.uid === tom && c.from.port === 'out-ac-3'));
  L(tom, 'out-ac-3', 'roteador#x', 'in-ac-1', 'ac');
  assert.ok(onAir(CATALOG, a).has(pc), 'o corte continua no ar');
  assert.equal(byId(a).encoder, false);

  // TV de letras ligada na saída do corte (no lugar do multiview): mostra o programa, não a letra.
  const t = clone(REFERENCES[b.id]());
  const tvLet = find(t, 'tv-retorno', 1), mon = find(t, 'monitor'), pc2 = find(t, 'pc');
  t.cables = t.cables.filter(c => !(c.to.uid === tvLet && c.type === 'hdmi') && !(c.to.uid === mon && c.type === 'hdmi'));
  t.cables.push({ id: 'y', from: { uid: pc2, port: 'out-hdmi-1' }, to: { uid: tvLet, port: 'in-hdmi-1' }, type: 'hdmi' });
  const ok = byId(t);
  assert.equal(ok['tv-letras'], false);
  assert.equal(ok['tv-pgm'], true);
});

test('Fase 4: interface de áudio no lugar da mesa falha o requisito da mesa', async () => {
  const { REFERENCES } = await import('../src/data/solutions.js');
  const b = BRIEFINGS.find(x => x.id === 'f4-culto-completo');
  const s = clone(REFERENCES[b.id]());
  const mesa = s.devices.find(d => d.type === 'mesa-som');
  mesa.type = 'interface'; // mesmas portas usadas (in-xlr-1..4, out-usb-1, in-ac-1)
  const ok = Object.fromEntries(evaluate(CATALOG, s, b).reqs.map(q => [q.id, q.ok]));
  assert.equal(ok.mesa, false);
  assert.equal(ok['mic-sf'], true); assert.equal(ok['mic-fio'], true); assert.equal(ok.amb, true);
  assert.equal(ok.power, true);
});

test('Fase 4: referência sem régua puxada de régua e com câmeras na tomada do palco', async () => {
  const { REFERENCES } = await import('../src/data/solutions.js');
  const s = REFERENCES['f4-culto-completo']();
  const type = Object.fromEntries(s.devices.map(d => [d.uid, d.type]));
  const ac = s.cables.filter(c => c.type === 'ac');
  assert.ok(!ac.some(c => type[c.from.uid] === 'regua' && type[c.to.uid] === 'regua'), 'nenhuma régua ligada em régua');
  const palco = s.devices.find(d => d.type === 'local-tomada-palco').uid;
  const feeder = (uid) => ac.find(c => c.to.uid === uid).from.uid;
  const root = (uid) => { let u = feeder(uid); while (type[u] === 'regua') u = feeder(u); return u; };
  for (const d of s.devices.filter(d => d.type === 'cam-fixa' || d.type === 'tv-retorno')) assert.equal(root(d.uid), palco, `${d.uid} na tomada do palco`);
});

// ---- v0.2: cartas de ajuda (docs/contratos/v0.2-cartas-de-ajuda.md) ----
test('stars: tolerância de erros de conexão por fase (stars.mistakes)', () => {
  const tol = { ...FB, stars: { efficiency: 1.05, mistakes: 2 } };
  assert.equal(stars(CATALOG, referenceF1(), tol, { refCost: REF_COST, mistakes: 2 }).stars, 3);
  const over = stars(CATALOG, referenceF1(), tol, { refCost: REF_COST, mistakes: 3 });
  assert.equal(over.stars, 2); assert.equal(over.efficient, false);
  // Sem o campo, a tolerância é 0.
  assert.equal(stars(CATALOG, referenceF1(), FB, { refCost: REF_COST, mistakes: 0 }).stars, 3);
  assert.equal(stars(CATALOG, referenceF1(), FB, { refCost: REF_COST, mistakes: 1 }).stars, 2);
});

test('cardsOf: padrão 1 sem o campo, limitado entre 0 e MAX_CARDS', () => {
  assert.equal(MAX_CARDS, 3);
  assert.equal(cardsOf(undefined), 1);
  assert.equal(cardsOf({ version: 1, xp: 300 }), 1);
  assert.equal(cardsOf({ cards: 0 }), 0);
  assert.equal(cardsOf({ cards: 2 }), 2);
  assert.equal(cardsOf({ cards: 9 }), 3);
  assert.equal(cardsOf({ cards: -1 }), 0);
});

test('applyResult: +1 carta só na primeira vez com 3 estrelas, até o máximo', () => {
  const a = applyResult(undefined, 'f1', { stars: 3, onAir: true, profit: 100 });
  assert.equal(a.gained.cards, 1); assert.equal(a.career.cards, 2);
  const again = applyResult(a.career, 'f1', { stars: 3, onAir: true, profit: 100 });
  assert.equal(again.gained.cards, 0); assert.equal(again.career.cards, 2);
  const two = applyResult(again.career, 'f2', { stars: 2, onAir: true, profit: 100 });
  assert.equal(two.gained.cards, 0);
  const b = applyResult(two.career, 'f2', { stars: 3, onAir: true, profit: 100 });
  assert.equal(b.gained.cards, 1); assert.equal(b.career.cards, 3);
  const full = applyResult(b.career, 'f3', { stars: 3, onAir: true, profit: 100 });
  assert.equal(full.gained.cards, 0); assert.equal(full.career.cards, MAX_CARDS);
  // Carreira antiga sem o campo: começa em 1.
  const old = { version: 1, xp: 100, money: 0, phases: { f1: { bestStars: 1, bestProfit: 0, plays: 1 } } };
  const up = applyResult(old, 'f1', { stars: 3, onAir: true, profit: 0 });
  assert.equal(up.career.cards, 2); assert.equal(up.gained.cards, 1);
  assert.equal(applyResult(old, 'f1', { stars: 2, onAir: true, profit: 0 }).career.cards, 1);
});

test('useCard: gasta 1 carta sem mutar; sem cartas devolve ok false', () => {
  const c = { version: 1, xp: 0, cards: 1 };
  const r = useCard(c);
  assert.deepEqual(r, { career: { version: 1, xp: 0, cards: 0 }, ok: true });
  assert.equal(c.cards, 1);
  const none = useCard(r.career);
  assert.equal(none.ok, false); assert.equal(none.career.cards, 0);
  const fresh = useCard(undefined);
  assert.equal(fresh.ok, true); assert.equal(fresh.career.cards, 0);
});

test('findProblem: null com a referência de cada fase', () => {
  for (const b of BRIEFINGS) assert.equal(findProblem(CATALOG, REFERENCES[b.id](), b), null, b.id);
});

test('findProblem inactive: computador sem energia aponta a porta de energia', () => {
  const s = clone(referenceF1());
  const pc = s.devices.find(d => d.type === 'pc').uid;
  s.cables = s.cables.filter(c => !(c.to.uid === pc && c.type === 'ac'));
  assert.deepEqual(findProblem(CATALOG, s, F1), { kind: 'inactive', uid: pc, port: 'in-ac-1', msg: 'Sem energia' });
});

test('findProblem inactive: microfone sem fio sem pilhas', () => {
  const s = clone(referenceF1());
  s.cables = s.cables.filter(c => c.type !== 'pilha');
  const p = findProblem(CATALOG, s, F1);
  assert.equal(p.kind, 'inactive');
  assert.equal(s.devices.find(d => d.uid === p.uid).type, 'mic-sf');
  assert.equal(p.port, 'in-pilha-1'); assert.equal(p.msg, 'Sem pilhas');
});

test('findProblem signal reach (cenário do QA): PC sem cabo para a internet aponta o PC e a saída RJ45, não a câmera', () => {
  const s = clone(referenceF1());
  const pc = s.devices.find(d => d.type === 'pc').uid, net = s.devices.find(d => d.type === 'local-internet').uid;
  s.cables = s.cables.filter(c => !(c.from.uid === pc && c.from.port === 'out-rj45-1' && c.to.uid === net));
  const p = findProblem(CATALOG, s, F1);
  assert.deepEqual(p, { kind: 'signal', uid: pc, port: 'out-rj45-1',
    msg: '3 câmeras chegando no ar: o sinal chega até aqui (Computador de produção (vMix)), mas não segue para a internet.' });
});

test('findProblem signal reach: nunca sugere saída de um tipo que o equipamento já usa; sem porta adequada, sem port', () => {
  // projeção -> distribuidor -> TV: o distribuidor é o mais adiante que repassa sinal (a TV não tem saída);
  // a out-hdmi-2 dele está livre, mas ele já manda HDMI, e não tem RJ45: carta sem port.
  const { s, ids, link } = fxScene(['proj', 'dist', 'tv']);
  link('proj', 'out-hdmi-1', 'dist', 'in-hdmi-1');
  link('dist', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  const p = findProblem(FX, s, { requirements: [{ id: 'r', label: 'Slides no ar', check: { type: 'reach', role: 'slides', min: 1 } }] });
  assert.deepEqual(p, { kind: 'signal', uid: ids.dist, msg: 'Slides no ar: o sinal chega até aqui (dist), mas não segue para a internet.' });
});

test('findProblem signal reach: câmera sem nenhum cabo de sinal aponta a própria câmera', () => {
  const s = clone(referenceF1());
  const cam = s.devices.find(d => d.type === 'cam-fixa').uid;
  s.cables = s.cables.filter(c => !(c.from.uid === cam && c.type === 'sdi'));
  const p = findProblem(CATALOG, s, F1);
  assert.deepEqual(p, { kind: 'signal', uid: cam, port: 'out-sdi-1', msg: '3 câmeras chegando no ar: o sinal deste equipamento não chega na internet.' });
});

test('findProblem signal monitor: monitor ligado na tomada mas sem cabo do corte', () => {
  const s = clone(referenceF1());
  const mon = s.devices.find(d => d.type === 'monitor').uid;
  s.cables = s.cables.filter(c => !(c.to.uid === mon && c.type === 'hdmi'));
  assert.deepEqual(findProblem(CATALOG, s, F1), { kind: 'signal', uid: mon, port: 'in-hdmi-1', msg: 'Multiview para o operador: esta tela não recebe a saída do corte no ar.' });
});

test('findProblem signal via: câmera chegando só por HDMI aponta a saída SDI livre', () => {
  const s = { devices: [], cables: [] }; let n = 0;
  const add = (t) => { const u = t + ++n; s.devices.push({ uid: u, type: t }); return u; };
  const L = (a, ap, b, bp, t) => s.cables.push({ id: s.cables.length, from: { uid: a, port: ap }, to: { uid: b, port: bp }, type: t });
  const tom = add('local-tomada'), net = add('local-internet'), cam = add('cam-fixa'), sw = add('switcher');
  L(tom, 'out-ac-1', cam, 'in-ac-1', 'ac'); L(tom, 'out-ac-2', sw, 'in-ac-1', 'ac');
  L(cam, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi'); L(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  const b = { requirements: [{ id: 'sdi', label: 'Câmeras longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 } }] };
  const p = findProblem(CATALOG, s, b);
  assert.equal(p.kind, 'signal'); assert.equal(p.uid, cam); assert.equal(p.port, 'out-sdi-1');
  assert.match(p.msg, /SDI/);
});

test('findProblem signal shows: aponta a TV que mostra o corte (sem porta livre) e o telão com entrada livre', () => {
  const a = fxScene(['proj', 'corte', 'tv']);
  a.link('proj', 'out-hdmi-1', 'corte', 'in-hdmi-1');
  a.link('corte', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  const p = findProblem(FX, a.s, { requirements: [{ ...SHOWS, label: 'TV com as letras' }] });
  assert.deepEqual(p, { kind: 'signal', uid: a.ids.tv, msg: 'TV com as letras: esta tela não mostra a fonte certa.' });
  const b = fxScene(['proj', 'telao']);
  const q = findProblem(FX, b.s, { requirements: [{ id: 't', label: 'Letras no telão', check: { type: 'shows', role: 'screen', source: 'projection', min: 1 } }] });
  assert.equal(q.kind, 'signal'); assert.equal(q.uid, b.ids.telao); assert.equal(q.port, 'in-hdmi-1');
});

test('findProblem signal through: corte direto na internet aponta o corte', () => {
  const { s, ids, link } = fxScene(['corte', 'encoder']);
  link('corte', 'out-rj45', 'net', 'in-rj45-1', 'rj45');
  const p = findProblem(FX, s, { requirements: [{ ...THROUGH, label: 'Programa pelo encoder' }] });
  assert.equal(p.kind, 'signal'); assert.equal(p.uid, ids.corte); assert.equal(p.port, 'out-hdmi-1');
  assert.match(p.msg, /^Programa pelo encoder:/);
});

test('findProblem missing: through sem encoder e shows sem projeção apontam a role que falta', () => {
  const a = fxScene(['corte']);
  a.link('corte', 'out-rj45', 'net', 'in-rj45-1', 'rj45');
  assert.equal(findProblem(FX, a.s, { requirements: [THROUGH] }).role, 'encoder');
  const b = fxScene(['tv']);
  const p = findProblem(FX, b.s, { requirements: [SHOWS] });
  assert.equal(p.kind, 'missing'); assert.equal(p.role, 'projection'); assert.equal(p.uid, undefined);
});

test('findProblem missing: operador, tripés e câmeras', () => {
  const noOp = clone(referenceF1());
  noOp.devices = noOp.devices.filter(d => d.type !== 'operador');
  const p = findProblem(CATALOG, noOp, F1);
  assert.deepEqual(p, { kind: 'missing', role: 'operator', msg: 'Operador contratado: falta equipamento. Adicione do catálogo.' });
  const noTripe = clone(referenceF1());
  noTripe.devices = noTripe.devices.filter(d => d.type !== 'tripe');
  assert.equal(findProblem(CATALOG, noTripe, F1).role, 'tripod');
  const noCam = clone(referenceF1());
  const cams = new Set(noCam.devices.filter(d => d.type === 'cam-fixa').map(d => d.uid));
  noCam.devices = noCam.devices.filter(d => !cams.has(d.uid));
  noCam.cables = noCam.cables.filter(c => !cams.has(c.from.uid) && !cams.has(c.to.uid));
  assert.deepEqual(findProblem(CATALOG, noCam, F1), { kind: 'missing', role: 'camera', msg: '3 câmeras chegando no ar: falta equipamento. Adicione do catálogo.' });
});

test('findProblem ordem: inactive antes de signal, signal antes de missing', () => {
  const s = clone(referenceF1());
  const pc = s.devices.find(d => d.type === 'pc').uid;
  s.devices = s.devices.filter(d => d.type !== 'operador');
  s.cables = s.cables.filter(c => c.type !== 'rj45');
  assert.equal(findProblem(CATALOG, s, F1).kind, 'signal');
  s.cables = s.cables.filter(c => !(c.to.uid === pc && c.type === 'ac'));
  assert.equal(findProblem(CATALOG, s, F1).kind, 'inactive');
});

test('findProblem budget: só a verba falhando', () => {
  const b = { ...FB, budget: REF_COST - 1 };
  const p = findProblem(CATALOG, referenceF1(), b);
  assert.deepEqual(p, { kind: 'budget', msg: `Custo dentro da verba: custo $ ${REF_COST.toLocaleString('pt-BR')} acima da verba de $ ${(REF_COST - 1).toLocaleString('pt-BR')}. Procure um caminho mais barato.` });
  assert.equal(findProblem(CATALOG, referenceF1(), FB), null);
});

// ---- cabos de controle (CONTROL) e roles transparentes no check shows ----
test('controle: tally e DMX ligados não levam a câmera ao ar', () => {
  const { s, ids, link } = fxScene(['cam', 'ctl']);
  link('cam', 'out-tally', 'ctl', 'in-tally', 'tally');
  link('cam', 'out-dmx', 'ctl', 'in-dmx', 'dmx');
  link('ctl', 'out-rj45', 'net', 'in-rj45-1', 'rj45');
  const air = onAir(FX, s);
  assert.equal(air.has(ids.ctl), true, 'o corte vai ao ar pela rede');
  assert.equal(air.has(ids.cam), false, 'tally/DMX não carregam programa');
  assert.equal(liveCables(s, air).some(c => c.type === 'tally' || c.type === 'dmx'), false);
  const r = fxEval(s, [{ id: 'cam', check: { type: 'reach', role: 'camera', min: 1 } }]).cam;
  assert.equal(r.ok, false);
  link('cam', 'out-hdmi-1', 'ctl', 'in-hdmi-1');
  assert.equal(onAir(FX, s).has(ids.cam), true, 'com HDMI a câmera vai ao ar');
});

test('shows: TRANSPARENT_ROLES exporta converter, capture e distributor', () => {
  assert.deepEqual([...TRANSPARENT_ROLES].sort(), ['capture', 'converter', 'distributor']);
});

test('shows: TV ← distribuidor (role distributor) ← PC de projeção continua mostrando a projeção', () => {
  const { s, ids, link } = fxScene(['proj', 'distR', 'tv']);
  link('proj', 'out-hdmi-1', 'distR', 'in-hdmi-1');
  link('distR', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  assert.deepEqual([...sourcesOf(FX, s, ids.tv)], [ids.proj]);
  assert.equal(fxEval(s, [SHOWS]).tv.ok, true);
});

test('shows: TV ← conversor ← distribuidor ← PC de projeção atravessa os dois', () => {
  const { s, ids, link, unplug } = fxScene(['proj', 'distR', 'conv', 'tv']);
  link('proj', 'out-hdmi-1', 'distR', 'in-hdmi-1');
  link('distR', 'out-hdmi-1', 'conv', 'in-hdmi-1');
  link('conv', 'out-hdmi-1', 'tv', 'in-hdmi-1');
  assert.deepEqual([...sourcesOf(FX, s, ids.tv)], [ids.proj]);
  unplug('conv');
  assert.equal(fxEval(s, [SHOWS]).tv.ok, false, 'conversor sem energia não repassa');
});

// ---- dificuldades reutilizáveis (motor do Eddy, PR 2) ----
// Perfis reais de src/data/briefings.js (DIFFICULTIES, DEFAULT_DIFFICULTY).
const DIFF = Object.fromEntries(DIFFICULTIES.map(d => [d.id, d]));
const diff = id => DIFF[id];

test('dificuldades: três perfis fixos, ids únicos e resumo didático', () => {
  assert.deepEqual(DIFFICULTIES.map(d => d.id), ['facil', 'normal', 'profissional']);
  assert.deepEqual(DIFFICULTIES.map(d => d.name.pt), ['Fácil', 'Normal', 'Profissional']);
  assert.equal(DEFAULT_DIFFICULTY, 'normal');
  const ids = new Set(DIFFICULTIES.map(d => d.id));
  assert.equal(ids.size, DIFFICULTIES.length);
  for (const d of DIFFICULTIES) {
    assert.ok(d.summary?.pt && d.summary.pt.length > 10, `${d.id} sem resumo`);
    assert.equal(typeof d.hints, 'boolean', `${d.id} sem a flag de dicas`);
  }
  // Normal é neutra: não muda nada da fase.
  assert.equal(diff('normal').budgetFactor, 1);
  assert.equal(diff('normal').efficiencyDelta, 0);
  assert.equal(diff('normal').mistakesDelta, 0);
});

test('applyDifficulty: verba arredondada, estrelas e erros ajustados, sem mutar o briefing', () => {
  const b = BRIEFINGS.find(x => x.id === 'f1-forum');
  assert.equal(b.budget, 3850);
  assert.deepEqual(b.stars, { efficiency: 1.06, mistakes: 3 }, 'F1 com 6% de folga: câmeras comuns + cinegrafista também levam a 3ª estrela');
  const snap = clone(b);
  const easy = applyDifficulty(b, DIFF.facil);
  assert.equal(easy.budget, 4040, '3850 × 1,05 arredondado a $ 10');
  assert.ok(Math.abs(easy.stars.efficiency - 1.16) < 1e-9);
  assert.equal(easy.stars.mistakes, 5);
  assert.deepEqual(easy.difficulty, { id: 'facil', name: DIFF.facil.name, summary: DIFF.facil.summary, hints: true });
  assert.equal(easy.difficulty.name.pt, 'Fácil');
  assert.deepEqual(b, snap, 'o briefing original não muda');

  const pro = applyDifficulty(b, DIFF.profissional);
  assert.equal(pro.budget, 3730, '3850 × 0,97 arredondado a $ 10');
  assert.ok(Math.abs(pro.stars.efficiency - 1.01) < 1e-9, 'profissional: 5 pontos a menos de folga que a Normal');
  assert.equal(pro.stars.mistakes, 0, 'profissional não tolera encaixe recusado');
  assert.equal(pro.difficulty.hints, false);
});

test('applyDifficulty: sem perfil devolve o briefing; normal mantém os números; sem verba continua sem verba', () => {
  assert.equal(applyDifficulty(F1, undefined), F1);
  assert.equal(applyDifficulty(F1, null), F1);
  const n = applyDifficulty(F1, DIFF.normal);
  assert.equal(n.budget, F1.budget);
  assert.deepEqual(n.stars, F1.stars);
  assert.equal(n.difficulty.hints, true);
  const semVerba = { ...F1, budget: null, stars: { efficiency: 1.05, mistakes: 1 } };
  const r = applyDifficulty(semVerba, DIFF.facil);
  assert.equal(r.budget, null);
  assert.equal(r.stars.mistakes, 3);
});

test('applyDifficulty: limites (efficiency >= 0,5, mistakes >= 0, verba >= 0) e defaults de stars()', () => {
  const b = { ...F1, budget: 100, stars: undefined };
  const r = applyDifficulty(b, { id: 'x', name: 'X', summary: 's', budgetFactor: -1, efficiencyDelta: -5, mistakesDelta: -3 });
  assert.equal(r.budget, 0);
  assert.equal(r.stars.efficiency, 0.5);
  assert.equal(r.stars.mistakes, 0);
  const d = applyDifficulty(b, { id: 'y', name: 'Y', summary: 's' });
  assert.deepEqual(d.stars, { efficiency: 1.05, mistakes: 0 }, 'mesmos padrões de stars()');
  assert.equal(d.budget, 100);
  assert.equal(d.difficulty.hints, true, 'dicas ligadas se o perfil não disser nada');
});

test('savedDifficulty: save antigo ou desconhecido cai no padrão; id salvo é mantido', () => {
  const ids = Object.keys(DIFF);
  assert.equal(savedDifficulty(undefined, ids), 'normal');
  assert.equal(savedDifficulty(null, ids), 'normal');
  assert.equal(savedDifficulty('profissional', ids), 'normal', 'só lê objeto de bancada');
  // Formato antigo da bancada: { state, seen }, sem dificuldade.
  assert.equal(savedDifficulty({ state: { devices: [], cables: [] }, seen: true }, ids), 'normal');
  assert.equal(savedDifficulty({ state: {}, seen: true, difficulty: 'profissional' }, ids), 'profissional');
  assert.equal(savedDifficulty({ difficulty: 'impossivel' }, ids), 'normal');
  assert.equal(savedDifficulty({ difficulty: 'impossivel' }, ids, 'facil'), 'facil');
});

test('cada dificuldade mantém a referência de toda fase no ar, dentro da verba e com 3 estrelas', () => {
  for (const b of BRIEFINGS) {
    for (const d of Object.values(DIFF)) {
      const briefing = applyDifficulty(b, d);
      const s = REFERENCES[b.id]();
      const r = stars(CATALOG, s, briefing, { refCost: bill(CATALOG, s).total });
      assert.equal(r.stars, 3, `${b.id} na dificuldade ${d.id}`);
      assert.ok(r.withinBudget, `${b.id}: verba ${r.budget} não cabe a referência ${r.cost} (${d.id})`);
      assert.equal(findProblem(CATALOG, s, briefing), null, `${b.id} (${d.id}): referência sem problema`);
    }
  }
});

// ---- operated: câmeras operadas por cinegrafista ou PTZ com controle (catálogo de teste próprio) ----
// Contrato: docs/contratos/cameras-operadas.md (seção Motor).
const OX = {
  tomada: { fixed: true, price: 0, roles: [], ports: [1, 2, 3, 4, 5, 6, 7, 8].map(i => P(`out-ac-${i}`, 'out', 'ac')) },
  cine:   { name: 'Cinegrafista', price: 450, roles: ['camera-operator'], ports: [] },
  ptz:    { name: 'Câmera PTZ', price: 450, roles: ['camera', 'camera-ptz'], ports: [P('in-ac', 'in', 'ac', true), P('out-sdi-1', 'out', 'sdi'), P('in-ctrl', 'in', 'rj45')] },
  ctrl:   { name: 'Controle de PTZ', price: 120, roles: ['ptz-controller'], ports: [P('in-ac', 'in', 'ac', true), P('out-rj45', 'out', 'rj45')] },
  sw:     { name: 'Switch de rede', price: 120, roles: [], ports: [P('in-ac', 'in', 'ac', true), P('in-rj45-1', 'in', 'rj45'), P('in-rj45-2', 'in', 'rj45'), P('out-rj45', 'out', 'rj45')] },
};
function oxScene(list) {
  const s = { devices: [{ uid: 'tomada', type: 'tomada' }], cables: [] };
  let n = 0;
  for (const [uid, type] of list) {
    s.devices.push({ uid, type });
    if (OX[type].ports.some(p => p.type === 'ac')) s.cables.push({ id: `ac-${uid}`, from: { uid: 'tomada', port: `out-ac-${++n}` }, to: { uid, port: 'in-ac' }, type: 'ac' });
  }
  const link = (a, ap, b, bp) => s.cables.push({ id: `c${s.cables.length}`, from: { uid: a, port: ap }, to: { uid: b, port: bp }, type: 'rj45' });
  return { s, link };
}
const OPER = (min, noPtz) => ({ id: 'op', label: 'Câmera móvel com alguém operando', check: noPtz ? { type: 'operated', min, noPtz } : { type: 'operated', min } });
const oxReq = (s, req) => evaluate(OX, s, { requirements: [req] }).reqs[0];

test('operated: só cinegrafista conta 1 por pessoa; detail limitado ao pedido', () => {
  const { s } = oxScene([['c1', 'cine']]);
  assert.deepEqual([oxReq(s, OPER(1)).ok, oxReq(s, OPER(1)).detail], [true, '1/1']);
  assert.deepEqual([oxReq(s, OPER(2)).ok, oxReq(s, OPER(2)).detail], [false, '1/2']);
  const two = oxScene([['c1', 'cine'], ['c2', 'cine']]).s;
  assert.equal(oxReq(two, OPER(1)).detail, '1/1');
  // Sem cinegrafista e sem PTZ: falta alguém operando.
  const p = findProblem(OX, { devices: [{ uid: 'tomada', type: 'tomada' }], cables: [] }, { requirements: [OPER(1)] });
  assert.deepEqual(p, { kind: 'missing', role: 'camera-operator', msg: 'Câmera móvel com alguém operando: falta alguém operando as câmeras. Adicione um cinegrafista ou use câmeras PTZ com controle.' });
});

test('operated: 3 PTZ + controle direto vale 3; PTZ sem controle não conta', () => {
  // O controle de teste tem 1 saída rj45: cada PTZ direta precisa do seu controle; aqui 3 controles.
  const { s, link } = oxScene([['p1', 'ptz'], ['p2', 'ptz'], ['p3', 'ptz'], ['k1', 'ctrl'], ['k2', 'ctrl'], ['k3', 'ctrl']]);
  link('k1', 'out-rj45', 'p1', 'in-ctrl'); link('k2', 'out-rj45', 'p2', 'in-ctrl'); link('k3', 'out-rj45', 'p3', 'in-ctrl');
  assert.deepEqual([oxReq(s, OPER(3)).ok, oxReq(s, OPER(3)).detail], [true, '3/3']);
  // Tira o cabo da terceira: 2/3 e a carta aponta a PTZ solta e a entrada de controle dela.
  s.cables = s.cables.filter(c => c.to.uid !== 'p3' || c.type !== 'rj45');
  assert.deepEqual([oxReq(s, OPER(3)).ok, oxReq(s, OPER(3)).detail], [false, '2/3']);
  assert.deepEqual(findProblem(OX, s, { requirements: [OPER(3)] }),
    { kind: 'signal', uid: 'p3', port: 'in-ctrl', msg: 'Câmera móvel com alguém operando: esta câmera PTZ não recebe o cabo de rede do controle de PTZ.' });
});

test('operated: PTZ sem nenhum controle na bancada não conta e pede o controle', () => {
  const { s } = oxScene([['p1', 'ptz']]);
  assert.deepEqual([oxReq(s, OPER(1)).ok, oxReq(s, OPER(1)).detail], [false, '0/1']);
  assert.deepEqual(findProblem(OX, s, { requirements: [OPER(1)] }),
    { kind: 'missing', role: 'ptz-controller', msg: 'Câmera móvel com alguém operando: as câmeras PTZ precisam de um controle de PTZ. Adicione do catálogo.' });
});

test('operated: PTZ controlada via switch de rede (cabo em qualquer sentido); switch sem energia não repassa', () => {
  // controle → switch A; switch B → switch A (cabo no sentido contrário); A → PTZ 1; B → PTZ 2.
  const { s, link } = oxScene([['p1', 'ptz'], ['p2', 'ptz'], ['k', 'ctrl'], ['a', 'sw'], ['b', 'sw']]);
  link('k', 'out-rj45', 'a', 'in-rj45-1');
  link('a', 'out-rj45', 'p1', 'in-ctrl');
  link('b', 'out-rj45', 'a', 'in-rj45-2');
  assert.deepEqual([...controlledPtz(OX, s)], ['p1']);
  assert.equal(oxReq(s, OPER(2)).detail, '1/2');
  // PTZ 2 pendurada no switch B: o controle chega por k → A ← B → p2.
  s.cables = s.cables.filter(c => !(c.from.uid === 'b'));
  link('b', 'out-rj45', 'p2', 'in-ctrl');
  link('a', 'out-rj45', 'b', 'in-rj45-1');  // A tem uma saída só: cabo extra só para montar a árvore no teste
  assert.deepEqual([oxReq(s, OPER(2)).ok, oxReq(s, OPER(2)).detail], [true, '2/2']);
  // Switch B sem energia: a PTZ 2 perde o controle.
  s.cables = s.cables.filter(c => !(c.to.uid === 'b' && c.type === 'ac'));
  assert.equal(oxReq(s, OPER(2)).detail, '1/2');
});

test('operated: noPtz ignora PTZ controlada e pede cinegrafista; cinegrafista + PTZ somam sem noPtz', () => {
  const { s, link } = oxScene([['p1', 'ptz'], ['k', 'ctrl']]);
  link('k', 'out-rj45', 'p1', 'in-ctrl');
  assert.equal(oxReq(s, OPER(1)).ok, true);
  assert.deepEqual([oxReq(s, OPER(1, true)).ok, oxReq(s, OPER(1, true)).detail], [false, '0/1']);
  assert.deepEqual(findProblem(OX, s, { requirements: [OPER(1, true)] }),
    { kind: 'missing', role: 'camera-operator', msg: 'Câmera móvel com alguém operando: o cliente não quer PTZ. Adicione um cinegrafista do catálogo.' });
  // noPtz e min lidos de briefing.cameras quando o check não traz.
  const fromBriefing = { cameras: { moving: 1, noPtz: true }, requirements: [{ id: 'op', label: 'x', check: { type: 'operated' } }] };
  assert.equal(evaluate(OX, s, fromBriefing).reqs[0].ok, false);
  s.devices.push({ uid: 'c1', type: 'cine' });
  assert.equal(evaluate(OX, s, fromBriefing).reqs[0].ok, true);
  assert.equal(oxReq(s, OPER(2)).detail, '2/2');
});

test('operated: controle sem energia não conta (e a carta aponta o controle desligado)', () => {
  const { s, link } = oxScene([['p1', 'ptz'], ['k', 'ctrl']]);
  link('k', 'out-rj45', 'p1', 'in-ctrl');
  s.cables = s.cables.filter(c => c.to.uid !== 'k');
  assert.deepEqual([oxReq(s, OPER(1)).ok, oxReq(s, OPER(1)).detail], [false, '0/1']);
  assert.deepEqual(findProblem(OX, s, { requirements: [OPER(1)] }), { kind: 'inactive', uid: 'k', port: 'in-ac', msg: 'Sem energia' });
});
