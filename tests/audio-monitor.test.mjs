// Monitoração de áudio: saídas de fone em mesas, computadores, interfaces e equipamentos profissionais.
// Fone é destino de monitoração: nunca fonte, distribuição ou caminho de programa até a internet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, EQUIPMENT } from '../src/data/equipment.js';
import { PORTS } from '../src/data/ports.js';
import { canConnect, computeActive, evaluate, fedFromMics, monitorInfo, monitorState, monitorCables, onAir } from '../src/engine/graph.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { REFERENCES } from '../src/data/solutions.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const phase = (id) => BRIEFINGS.find((b) => b.id === id);
const req = (state, id, reqId) => evaluate(CATALOG, state, phase(id)).reqs.find((r) => r.id === reqId);

// Bancada com tomada + régua e energia para até 7 equipamentos.
function bench() {
  const s = { devices: [], cables: [] }; let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; s.devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => s.cables.push({ id: `c${s.cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  const tom = add('local-tomada'), reg = add('regua');
  link(tom, 'out-ac-1', reg, 'in-ac-1', 'ac');
  const outs = [[tom, 'out-ac-2'], [tom, 'out-ac-3'], ...[1, 2, 3, 4].map((i) => [reg, `out-ac-${i}`])];
  const power = (uid) => { const [fu, fp] = outs.shift(); link(fu, fp, uid, 'in-ac-1', 'ac'); };
  return { s, add, link, power };
}
const mon = (s, uid) => monitorInfo(CATALOG, s, uid);

test('catálogo: saída Phones nos equipamentos certos, sem duplicar porta nem confundir com linha', () => {
  const comFone = ['mesa-som', 'mesa-digital-12', 'mesa-digital-16', 'mesa-digital-24', 'mesa-digital-32', 'mesa-digital-48', 'mesa-digital-64',
    'interface', 'interface-2', 'interface-8', 'interface-16',
    'pc', 'notebook', 'notebook-producao', 'pc-projecao', 'pc-encoder',
    'switcher', 'switcher-sdi', 'switcher-hdmi-8', 'switcher-hibrido', 'switcher-encoder', 'switcher-sdi-16', 'switcher-hdmi-12', 'switcher-sdi-24',
    'monitor', 'monitor-sdi', 'monitor-multiview', 'monitor-campo', 'monitor-4k', 'monitor-estudio',
    'gravador-sdi', 'gravador-2ch', 'gravador-audio'];
  for (const id of comFone) {
    const e = CATALOG[id];
    assert.ok(e, `${id}: equipamento ausente`);
    const fones = e.ports.filter((p) => p.dir === 'out' && p.type === 'fone');
    assert.equal(fones.length, 1, `${id}: precisa de uma saída Phones`);
    assert.equal(fones[0].id, 'out-fone-1', `${id}: id da saída Phones`);
    assert.ok(!e.ports.some((p) => p.type === 'fone' && p.dir === 'in'), `${id}: fone não é entrada`);
    assert.equal(new Set(e.ports.map((p) => p.id)).size, e.ports.length, `${id}: porta repetida`);
  }
  // Câmeras da base não têm entrada de áudio: uma saída de fone nelas ficaria permanentemente muda.
  for (const id of ['cam-fixa', 'cam-mirrorless']) assert.ok(!CATALOG[id].ports.some((p) => p.type === 'fone'), `${id}: fone sem áudio`);
  // Amplificadores continuam sendo a solução para vários fones.
  assert.equal(CATALOG['amp-fone'].ports.filter((p) => p.type === 'fone').length, 4);
  assert.equal(CATALOG['amp-fone-rack'].ports.filter((p) => p.type === 'fone').length, 8);
  assert.deepEqual(CATALOG['fone'].ports.map((p) => `${p.dir}:${p.type}`), ['in:fone']);
  // Master e Aux continuam linha: só a saída Phones é amplificada para fone.
  assert.deepEqual(CATALOG['mesa-som'].ports.filter((p) => p.dir === 'out' && p.type === 'xlr').map((p) => p.id), ['out-xlr-1', 'out-xlr-2']);
});

test('catálogo: rótulos distinguem mix da mesa, programa, áudio do PC, interface e gravação', () => {
  const label = (id) => CATALOG[id].ports.find((p) => p.id === 'out-fone-1').label.pt;
  assert.match(label('mesa-som'), /mix da mesa/i);
  assert.match(label('switcher'), /programa/i);
  assert.match(label('pc'), /PC/i);
  assert.match(label('interface'), /interface/i);
  assert.match(label('gravador-audio'), /grava/i);
  // Master e Aux não viram "fone": são linha e precisam de amplificador.
  const mesa = CATALOG['mesa-som'];
  assert.match(mesa.ports.find((p) => p.id === 'out-xlr-1').label.pt, /Master PGM/i);
  assert.match(mesa.ports.find((p) => p.id === 'out-xlr-2').label.pt, /Aux \(retorno\)/i);
});

test('motor: fone não é programa e um cabo de fone não leva sinal para a internet', () => {
  const b = bench(), mx = b.add('mesa-som');
  b.power(mx);
  b.link(b.add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  const f = b.add('fone');
  b.link(mx, 'out-fone-1', f, 'in-fone-1', 'fone');
  const air = onAir(CATALOG, b.s);
  assert.equal(air.has(mx), false, 'a mesa só chega no fone, não na internet');
  assert.equal(air.has(f), false, 'fone nunca está no ar');
});

test('motor: fone na saída Phones da mesa fica ao vivo, com origem e porta identificadas', () => {
  const b = bench(), mx = b.add('mesa-som');
  b.power(mx);
  b.link(b.add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  const f = b.add('fone');
  b.link(mx, 'out-fone-1', f, 'in-fone-1', 'fone');
  const m = mon(b.s, f);
  assert.equal(m.kind, 'cable');
  assert.equal(m.state, 'live');
  assert.equal(m.source.uid, mx);
  assert.equal(m.source.port.id, 'out-fone-1');
  const foneCable = b.s.cables.find((c) => c.type === 'fone');
  assert.ok(monitorCables(CATALOG, b.s).has(foneCable.id), 'o cabo de fone com áudio entra na animação');
});

test('motor: fone no PC e na interface também fica ao vivo', () => {
  // PC: microfone -> mesa -> USB -> PC -> Phones.
  const a = bench(), mx = a.add('mesa-som'), pc = a.add('pc');
  a.power(mx); a.power(pc);
  a.link(a.add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  a.link(mx, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const fp = a.add('fone'); a.link(pc, 'out-fone-1', fp, 'in-fone-1', 'fone');
  const mp = mon(a.s, fp);
  assert.equal(mp.state, 'live');
  assert.equal(mp.source.uid, pc);
  // Interface: microfone -> interface -> Phones.
  const b = bench(), it = b.add('interface');
  b.power(it);
  b.link(b.add('mic-fio'), 'out-xlr-1', it, 'in-xlr-1', 'xlr');
  const fi = b.add('fone'); b.link(it, 'out-fone-1', fi, 'in-fone-1', 'fone');
  const mi = mon(b.s, fi);
  assert.equal(mi.state, 'live');
  assert.equal(mi.source.uid, it);
});

test('motor: fone no switcher ouve o programa, e o rótulo diz isso', () => {
  const b = bench(), mx = b.add('mesa-som'), sw = b.add('switcher');
  b.power(mx); b.power(sw);
  b.link(b.add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  b.link(mx, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const f = b.add('fone'); b.link(sw, 'out-fone-1', f, 'in-fone-1', 'fone');
  const m = mon(b.s, f);
  assert.equal(m.state, 'live');
  assert.equal(m.source.uid, sw);
  assert.match(m.source.port.label.pt, /programa/i);
});

test('motor: fone desconectado, mesa sem energia, microfone fora e PC sem áudio cortam o som', () => {
  // Fone sem cabo.
  const a = bench(), mx = a.add('mesa-som'); a.power(mx);
  const f = a.add('fone');
  assert.equal(mon(a.s, f).state, 'unplugged');
  assert.equal(monitorCables(CATALOG, a.s).size, 0);
  // Mesa sem energia, com o cabo do fone ligado.
  const c = bench(), mx2 = c.add('mesa-som'); c.power(mx2);
  c.link(c.add('mic-fio'), 'out-xlr-1', mx2, 'in-xlr-1', 'xlr');
  const f2 = c.add('fone'); c.link(mx2, 'out-fone-1', f2, 'in-fone-1', 'fone');
  c.s.cables = c.s.cables.filter((x) => !(x.to.uid === mx2 && x.type === 'ac'));
  assert.equal(mon(c.s, f2).state, 'off');
  // Mesa ligada, mas sem microfone nenhum.
  const d = bench(), mx3 = d.add('mesa-som'); d.power(mx3);
  const f3 = d.add('fone'); d.link(mx3, 'out-fone-1', f3, 'in-fone-1', 'fone');
  assert.equal(mon(d.s, f3).state, 'nosignal');
  // PC ligado, fone ligado, mas sem áudio chegando da mesa.
  const e = bench(), pc = e.add('pc'); e.power(pc);
  const f4 = e.add('fone'); e.link(pc, 'out-fone-1', f4, 'in-fone-1', 'fone');
  assert.equal(mon(e.s, f4).state, 'nosignal');
  const fed = fedFromMics(CATALOG, e.s);
  assert.equal(fed.has(f4), false);
});

test('motor: rota interrompida (USB da mesa para o PC) tira o áudio do fone do PC', () => {
  const b = bench(), mx = b.add('mesa-som'), pc = b.add('pc');
  b.power(mx); b.power(pc);
  b.link(b.add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  b.link(mx, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const f = b.add('fone'); b.link(pc, 'out-fone-1', f, 'in-fone-1', 'fone');
  assert.equal(mon(b.s, f).state, 'live');
  b.s.cables = b.s.cables.filter((x) => !(x.type === 'usb' && x.to.uid === pc));
  assert.equal(mon(b.s, f).state, 'nosignal');
});

test('motor: fone só liga em saída de fone; XLR e P10 de linha não tocam fone direto', () => {
  const s = { devices: [{ uid: 'mx', type: 'mesa-som' }, { uid: 'f', type: 'fone' }, { uid: 'i', type: 'interface' }], cables: [] };
  const linha = canConnect(CATALOG, s, { uid: 'mx', port: 'out-xlr-1' }, { uid: 'f', port: 'in-fone-1' });
  assert.equal(linha.ok, false);
  assert.equal(linha.reason, 'type');
  assert.match(linha.msg, /saída de fones \(Phones\)/);
  const phones = canConnect(CATALOG, s, { uid: 'mx', port: 'out-fone-1' }, { uid: 'f', port: 'in-fone-1' });
  assert.equal(phones.ok, true);
  const phonesNaLinha = canConnect(CATALOG, s, { uid: 'mx', port: 'out-fone-1' }, { uid: 'i', port: 'in-xlr-1' });
  assert.equal(phonesNaLinha.ok, false);
  assert.match(phonesNaLinha.msg, /amplificada/i);
});

test('motor: cabo de fone cobre P10/P2 e o P10 de linha é outro conector', () => {
  for (const lang of ['pt', 'en', 'es']) {
    const cabo = String(PORTS.fone.cable[lang]);
    assert.ok(/P10|1\/4|6,3/.test(cabo) && /P2|3,5|3\.5/.test(cabo), `${lang}: cabo de fone sem P10/P2`);
    assert.match(String(PORTS.fone.desc[lang]), /amplificad|amplified|amplificada/i);
    assert.match(String(PORTS.p10.desc[lang]), /fone|headphone|auriculares/i, `${lang}: P10 sem distinção do fone`);
  }
});

test('fase 5: referência com amplificador passa e a alternativa com fone direto na mesa e no PC também', () => {
  const s = clone(REFERENCES['f5-show']());
  assert.equal(req(s, 'f5-show', 'fones').ok, true);
  // Alternativa válida: sem amplificador, um fone na saída Phones da mesa e outro na do PC (que recebe a mesa por USB).
  const amp = s.devices.find((d) => d.type === 'amp-fone');
  s.cables = s.cables.filter((c) => c.from.uid !== amp.uid && c.to.uid !== amp.uid);
  s.devices = s.devices.filter((d) => d.uid !== amp.uid);
  const mx = s.devices.find((d) => d.type === 'mesa-som'), pc = s.devices.find((d) => d.type === 'pc');
  const fones = s.devices.filter((d) => d.type === 'fone');
  s.cables.push({ id: 'alt1', from: { uid: mx.uid, port: 'out-fone-1' }, to: { uid: fones[0].uid, port: 'in-fone-1' }, type: 'fone' });
  s.cables.push({ id: 'alt2', from: { uid: pc.uid, port: 'out-fone-1' }, to: { uid: fones[1].uid, port: 'in-fone-1' }, type: 'fone' });
  const ev = evaluate(CATALOG, s, phase('f5-show'));
  assert.ok(ev.allOk, `alternativa falhou: ${ev.reqs.filter((r) => !r.ok).map((r) => r.id)}`);
  assert.equal(ev.reqs.find((r) => r.id === 'fones').detail, '2/2');
  assert.deepEqual([...monitorState(CATALOG, s, ev.active).values()].map((m) => m.state), ['live', 'live']);
});

test('múltiplos operadores: amplificador com 2 fones alimenta os dois e a fase 5 fecha', () => {
  const s = clone(REFERENCES['f5-show']());
  const estados = [...monitorState(CATALOG, s).values()].map((m) => m.state);
  assert.deepEqual(estados, ['live', 'live']);
  assert.equal(req(s, 'f5-show', 'fones').ok, true);
});

test('motor: receptor in-ear por rádio também é monitoração, desde que o transmissor receba áudio', () => {
  const b = bench(), mx = b.add('mesa-som'), tx = b.add('sistema-in-ear'), rx = b.add('receptor-iem'), pil = b.add('pilhas');
  b.power(mx); b.power(tx);
  b.link(b.add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  b.link(mx, 'out-xlr-2', tx, 'in-xlr-1', 'xlr');
  b.link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  b.link(pil, 'out-pilha-1', rx, 'in-pilha-1', 'pilha');
  const m = mon(b.s, rx);
  assert.equal(m.kind, 'wireless');
  assert.equal(m.state, 'live');
  assert.equal(m.source.uid, tx);
  // Sem o microfone na mesa, o transmissor não tem o que mandar.
  b.s.cables = b.s.cables.filter((c) => !(c.type === 'xlr' && c.to.uid === mx));
  assert.equal(mon(b.s, rx).state, 'nosignal');
});

test('compatibilidade: save antigo da fase 2 (fones via amplificador) continua válido', () => {
  const s = clone(REFERENCES['f2-podcast']());
  const ev = evaluate(CATALOG, s, phase('f2-podcast'));
  assert.ok(ev.allOk);
  assert.equal(ev.reqs.find((r) => r.id === 'fones').detail, '3/3');
  assert.equal([...monitorState(CATALOG, s, ev.active).values()].filter((m) => m.state === 'live').length, 3);
});

test('monitoração não cria caminho de programa: o fone não substitui a saída de linha da mesa', () => {
  const b = bench(), mx = b.add('mesa-som'), pc = b.add('pc'), net = b.add('local-internet');
  b.power(mx); b.power(pc);
  b.link(b.add('mic-fio'), 'out-xlr-1', mx, 'in-xlr-1', 'xlr');
  const f = b.add('fone'); b.link(mx, 'out-fone-1', f, 'in-fone-1', 'fone');
  b.link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  const air = onAir(CATALOG, b.s);
  assert.equal(air.has(mx), false, 'a mesa não chega na internet por um cabo de fone');
  assert.equal(air.has(f), false, 'o fone nunca entra no ar');
  const ativos = EQUIPMENT.filter((e) => e.ports.some((p) => p.type === 'fone' && p.dir === 'out'));
  assert.ok(ativos.length >= 30, `só ${ativos.length} equipamentos com saída Phones`);
});
