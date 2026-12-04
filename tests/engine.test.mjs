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

test('fed: interface de áudio não tem saída para o amplificador de fones', () => {
  const s = { devices: [{ uid: 'i', type: 'interface' }, { uid: 'a', type: 'amp-fone' }, { uid: 'f', type: 'fone' }], cables: [] };
  assert.equal(canConnect(CATALOG, s, { uid: 'i', port: 'out-usb-1' }, { uid: 'a', port: 'in-xlr-1' }).ok, false);
  assert.equal(canConnect(CATALOG, s, { uid: 'i', port: 'out-usb-1' }, { uid: 'f', port: 'in-fone-1' }).ok, false);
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

test('fone: ligar outro tipo na entrada de fone ensina a usar o amplificador', () => {
  const s = { devices: [{ uid: 'm', type: 'mic-fio' }, { uid: 'f', type: 'fone' }], cables: [] };
  const r = canConnect(CATALOG, s, { uid: 'm', port: 'out-xlr-1' }, { uid: 'f', port: 'in-fone-1' });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'type');
  assert.ok(r.msg.endsWith(' Fone só liga na saída de um amplificador de fones. Mande uma saída XLR da mesa de som para o amplificador.'), r.msg);
});

test('fone: saída de fone em outra entrada explica que vai direto no fone', () => {
  const s = { devices: [{ uid: 'a', type: 'amp-fone' }, { uid: 'i', type: 'interface' }], cables: [] };
  const r = canConnect(CATALOG, s, { uid: 'a', port: 'out-fone-1' }, { uid: 'i', port: 'in-xlr-1' });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'type');
  assert.match(r.msg, /A saída de fone vai direto num fone de ouvido\.$/);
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
