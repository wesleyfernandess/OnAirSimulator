import { REFERENCES_C4, ALTERNATIVES_C4 } from './solutions-campaign4.js';
import { REFERENCES_C5, ALTERNATIVES_C5 } from './solutions-campaign5.js';
import { REFERENCES_C6, ALTERNATIVES_C6 } from './solutions-campaign6.js';
import { REFERENCES_C7, ALTERNATIVES_C7 } from './solutions-campaign7.js';

// Solução de referência da Fase 1. Usada nos testes e como "setup enxuto" de comparação.
export function referenceF1() {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });

  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac'); link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const outs = [r1, r2, r3].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]));
  const power = (uid) => { const [r, p] = outs.shift(); link(r, p, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); power(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe'); }
  const nb = add('notebook'); power(nb);
  const conv = add('conv-hdmi-sdi'); power(conv);
  link(nb, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi'); link(conv, 'out-sdi-1', cap, 'in-sdi-4', 'sdi');
  const iface = add('interface'); power(iface); link(iface, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(rx, 'out-xlr-1', iface, 'in-xlr-1', 'xlr');
  const mf = add('mic-fio'); link(mf, 'out-xlr-1', iface, 'in-xlr-2', 'xlr');
  const ma = add('mic-amb'); link(ma, 'out-xlr-1', iface, 'in-xlr-3', 'xlr');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador');
  return { devices, cables };
}

// Solução de referência da Fase 2 (podcast). Caminho mais barato que cumpre tudo:
// mesa de corte de hardware (4× HDMI) + notebook para a vinheta, em vez de computador + captura.
// Áudio: 3 microfones com fio -> mesa de som; saída 1 da mesa -> corte, saída 2 -> amplificador -> 3 fones.
// Energia: 7 equipamentos na tomada e só 3 tomadas no local -> 2 réguas + 1 ligação direta.
export function referenceF2() {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });

  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const outs = [[tomada, 'out-ac-3'], ...[r1, r2].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]))];
  const power = (uid) => { const [r, p] = outs.shift(); link(r, p, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher'); power(sw);
  for (let i = 1; i <= 2; i++) { const c = add('cam-fixa'); power(c); link(c, 'out-hdmi-1', sw, `in-hdmi-${i}`, 'hdmi'); add('tripe'); }
  const nb = add('notebook'); power(nb); link(nb, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  const mesa = add('mesa-som'); power(mesa);
  for (let i = 1; i <= 3; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const amp = add('amp-fone'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 3; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }

  add('operador');
  return { devices, cables };
}

// Solução de referência da Fase 3 (culto). Computador + placa de captura SDI, porque:
// - o computador tem 2 saídas HDMI (multiview + telão); a mesa de corte de hardware só tem 1;
// - o computador também roda letras e avisos (role playback), sem notebook extra;
// - câmeras do palco e do púlpito ficam longe: câmera com saída SDI direto na placa SDI, sem conversor.
// Áudio: saída auxiliar da mesa do PA + microfone ambiente -> interface de áudio -> USB do computador.
// Energia: 6 equipamentos na tomada (pc, 3 câmeras, interface, monitor) -> 1 régua + 2 tomadas diretas.
export function referenceF3() {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });

  const tomada = add('local-tomada'), net = add('local-internet'), pa = add('local-mesa-pa'), telao = add('local-telao');
  const r1 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const outs = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [r, p] = outs.shift(); link(r, p, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); power(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe'); }

  const iface = add('interface'); power(iface); link(iface, 'out-usb-1', pc, 'in-usb-1', 'usb');
  link(pa, 'out-xlr-1', iface, 'in-xlr-1', 'xlr');
  const ma = add('mic-amb'); link(ma, 'out-xlr-1', iface, 'in-xlr-2', 'xlr');

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-hdmi-2', telao, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  add('operador');
  return { devices, cables };
}

// Solução de referência da Fase 4 (culto com estrutura completa).
// Vídeo: 4 câmeras longe (SDI) -> placa 4x SDI no corte. Programa -> distribuidor -> TV de programa + captura USB do encoder -> internet.
// Projeção: saída 1 -> telão; saída 2 -> distribuidor -> TV de letras + captura USB no corte. Multiview no monitor.
// Áudio: mic sem fio (pilhas + receptor), 2 mics com fio em pedestal e mic ambiente -> mesa de som -> USB do corte.
// Energia: house mix (corte, monitor, encoder, projeção, 2 distribuidores, mesa, receptor = 8) em 2 réguas nas tomadas da house mix;
// palco (4 câmeras + 2 TVs de retorno = 6) em 3 tomadas do palco + 1 régua. Nenhuma régua puxada de outra régua.
export function referenceF4() {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });

  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet'), telao = add('local-telao');
  // House mix: 2 réguas nas tomadas da house mix (a 3a tomada fica livre).
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const outs = [r1, r2].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]));
  const power = (uid) => { const [r, p] = outs.shift(); link(r, p, uid, 'in-ac-1', 'ac'); };
  // Palco: 3 tomadas direto para câmeras + 1 régua para a 4a câmera e as 2 TVs de retorno.
  const r3 = add('regua'); link(palco, 'out-ac-4', r3, 'in-ac-1', 'ac');
  const stage = [[palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])];
  const powerStage = (uid) => { const [r, p] = stage.shift(); link(r, p, uid, 'in-ac-1', 'ac'); };

  // Corte + câmeras
  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 4; i++) { const c = add('cam-fixa'); powerStage(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe'); }
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');

  // Programa -> distribuidor -> TV de programa + encoder -> internet
  const dPgm = add('dist-hdmi'); power(dPgm); link(pc, 'out-hdmi-2', dPgm, 'in-hdmi-1', 'hdmi');
  const tvPgm = add('tv-retorno'); powerStage(tvPgm); link(dPgm, 'out-hdmi-1', tvPgm, 'in-hdmi-1', 'hdmi');
  const enc = add('pc-encoder'); power(enc);
  const capEnc = add('cap-usb'); link(dPgm, 'out-hdmi-2', capEnc, 'in-hdmi-1', 'hdmi'); link(capEnc, 'out-usb-1', enc, 'in-usb-1', 'usb');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  // Projeção -> telão + distribuidor -> TV de letras + corte
  const proj = add('pc-projecao'); power(proj); link(proj, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  const dProj = add('dist-hdmi'); power(dProj); link(proj, 'out-hdmi-2', dProj, 'in-hdmi-1', 'hdmi');
  const tvLet = add('tv-retorno'); powerStage(tvLet); link(dProj, 'out-hdmi-1', tvLet, 'in-hdmi-1', 'hdmi');
  const capProj = add('cap-usb'); link(dProj, 'out-hdmi-2', capProj, 'in-hdmi-1', 'hdmi'); link(capProj, 'out-usb-1', pc, 'in-usb-1', 'usb');

  // Áudio
  const mesa = add('mesa-som'); power(mesa); link(mesa, 'out-usb-1', pc, 'in-usb-2', 'usb');
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  for (let i = 2; i <= 3; i++) { const m = add('mic-fio'); add('tripe-mic'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
  const ma = add('mic-amb'); link(ma, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');

  add('operador');
  return { devices, cables };
}

// Construtor das referências novas (F5–F10). Mesmo formato das anteriores:
// devices com posição zero (a bancada posiciona) e cabos com id estável.
function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// Fase 5: show com 4 câmeras, 3 longe por SDI, áudio do PA + ambiente, retorno em fone e 2 TVs de programa.
// Energia: house mix (PC, monitor, distribuidor, mesa, amp = 5) em 1 régua + 1 tomada direta;
// palco (4 câmeras + 2 TVs = 6) em 3 tomadas diretas + 1 régua.
export function referenceF5() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet'), pa = add('local-mesa-pa');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = house.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };
  const r2 = add('regua'); link(palco, 'out-ac-4', r2, 'in-ac-1', 'ac');
  const stage = [[palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const powerStage = (uid) => { const [src, port] = stage.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 4; i++) {
    const c = add(i === 4 ? 'cam-cinema' : 'cam-fixa'); powerStage(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe');
    if (i === 4) { const l = add('lente'); link(l, 'out-lente-1', c, 'in-lente-1', 'lente'); }
  }

  const mesa = add('mesa-som'); power(mesa);
  link(pa, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const amp = add('amp-fone'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 2; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const dist = add('dist-hdmi'); power(dist); link(pc, 'out-hdmi-2', dist, 'in-hdmi-1', 'hdmi');
  for (let i = 1; i <= 2; i++) { const tv = add('tv-retorno'); powerStage(tv); link(dist, `out-hdmi-${i}`, tv, 'in-hdmi-1', 'hdmi'); }
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('coordenador');
  return { devices, cables };
}

// Fase 6: futsal. Replay recebe a câmera 1 e devolve para o corte; câmeras 2 e 3 entram direto na placa SDI.
// Áudio: narração sem fio + ambiente na mesa; energia da house mix em 1 régua + 2 tomadas, câmeras no palco.
export function referenceF6() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = house.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };
  const cams = [];
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); cams.push(c); add('tripe'); }

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const replay = add('servidor-replay'); power(replay);
  link(cams[0], 'out-sdi-1', replay, 'in-sdi-1', 'sdi');
  link(replay, 'out-sdi-1', cap, 'in-sdi-1', 'sdi');
  link(cams[1], 'out-sdi-1', cap, 'in-sdi-2', 'sdi');
  link(cams[2], 'out-sdi-1', cap, 'in-sdi-3', 'sdi');

  const mesa = add('mesa-som'); power(mesa);
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
  link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('operador-replay'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// Fase 7: webinar. Mesa de corte HDMI + notebook + headset, sem computador de corte.
export function referenceF7() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const outs = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = outs.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher'); power(sw);
  const cam = add('cam-fixa'); power(cam); link(cam, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi'); add('tripe');
  const nb = add('notebook'); power(nb); link(nb, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  const mic = add('mic-headset'); link(mic, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador');
  return { devices, cables };
}

// Fase 8: Câmara Municipal. 2 câmeras SDI, 4 microfones (3 de mesa + 1 de púlpito) e gravação do programa.
export function referenceF8() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const outs = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = outs.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 2; i++) { const c = add(i === 1 ? 'cam-fixa' : 'cam-ptz'); power(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe'); }

  const mesa = add('mesa-som'); power(mesa);
  for (let i = 1; i <= 3; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
  const podium = add('mic-pulpito'); link(podium, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const rec = add('gravador-sdi'); power(rec); link(pc, 'out-hdmi-2', rec, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador');
  return { devices, cables };
}

// Fase 9: telejornal. 3 câmeras SDI, 2 microfones, playback + GC em capturas USB, teleprompter e encoder separado.
// Energia: 11 equipamentos em 2 réguas + 3 tomadas diretas (sem régua em régua).
export function referenceF9() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const outs = [[tomada, 'out-ac-3'], ...[r1, r2].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]))];
  const power = (uid) => { const [src, port] = outs.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };
  const stageOut = [1, 2, 3, 4];
  const powerStage = (uid) => { const i = stageOut.shift(); link(palco, `out-ac-${i}`, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 3; i++) { const c = add(i === 3 ? 'cam-broadcast' : 'cam-fixa'); powerStage(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe'); }

  const mesa = add('mesa-som'); power(mesa);
  for (let i = 1; i <= 2; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const play = add('servidor-playback'); power(play);
  const cap1 = add('cap-usb'); link(play, 'out-hdmi-1', cap1, 'in-hdmi-1', 'hdmi'); link(cap1, 'out-usb-1', pc, 'in-usb-2', 'usb');
  const gc = add('gerador-caracteres'); power(gc);
  const cap2 = add('cap-usb'); link(gc, 'out-hdmi-1', cap2, 'in-hdmi-1', 'hdmi'); link(cap2, 'out-usb-1', pc, 'in-usb-3', 'usb');

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const enc = add('encoder-hdmi'); power(enc);
  const tp = add('teleprompter'); powerStage(tp);
  const dist = add('dist-hdmi'); power(dist); link(pc, 'out-hdmi-2', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', tp, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('operador-gc'); add('tecnico-video'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// Fase 10: debate. 4 microfones + 4 fones, GC, TV de retorno com o programa e encoder separado.
export function referenceF10() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const outs = [[tomada, 'out-ac-3'], ...[r1, r2].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]))];
  const power = (uid) => { const [src, port] = outs.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };
  const stageOut = [1, 2, 3, 4];
  const powerStage = (uid) => { const i = stageOut.shift(); link(palco, `out-ac-${i}`, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); powerStage(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe'); }

  const mesa = add('mesa-som'); power(mesa);
  for (let i = 1; i <= 4; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const amp = add('amp-fone'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 4; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }

  const gc = add('gerador-caracteres'); power(gc);
  const capGc = add('cap-usb'); link(gc, 'out-hdmi-1', capGc, 'in-hdmi-1', 'hdmi'); link(capGc, 'out-usb-1', pc, 'in-usb-2', 'usb');

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const tv = add('tv-retorno'); power(tv);
  const dist = add('dist-hdmi'); power(dist); link(pc, 'out-hdmi-2', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', tv, 'in-hdmi-1', 'hdmi');
  const enc = add('encoder-hdmi'); power(enc); link(dist, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('operador-gc'); add('tecnico-audio'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// Fase 11: formatura no teatro. O cerimonial do teatro já opera o PA: a produção só pega a saída auxiliar.
// Vídeo: 3 câmeras SDI (fundo do teatro, palco e plateia) -> placa de captura no computador de corte.
// Áudio: mesa do PA + microfone ambiente -> mesa de som -> USB do corte.
// A mesma mesa entrega o master em XLR para o gravador de áudio (backup da leitura dos nomes) e o auxiliar
// para um amplificador de fones da mestre de cerimônias: as duas saídas XLR da mesa vão para lugares diferentes.
// Energia: house mix (PC, monitor, mesa, gravador e amplificador = 5) em 1 régua + 2 tomadas; câmeras no palco.
export function referenceF11() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet'), pa = add('local-mesa-pa');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = house.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 3; i++) {
    const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); add('tripe');
    link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi');
  }

  const mesa = add('mesa-som'); power(mesa);
  link(pa, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const rec = add('gravador-audio'); power(rec); link(mesa, 'out-xlr-1', rec, 'in-xlr-1', 'xlr');
  const amp = add('amp-fone'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  const fone = add('fone'); link(amp, 'out-fone-1', fone, 'in-fone-1', 'fone');

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa da Fase 11: mesma cerimônia montada com mesa de corte SDI de hardware no lugar do computador.
// As câmeras entram direto na mesa; o multiview usa um monitor SDI (a mesa não tem saída HDMI).
// O master da mesa de som passa por um distribuidor de áudio: uma cópia vai para o corte e outra para o
// gravador, porque a mesa tem só duas saídas XLR e o auxiliar já alimenta o amplificador de fones.
export function alternativeF11() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet'), pa = add('local-mesa-pa');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = house.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi'); power(sw);
  for (let i = 1; i <= 3; i++) {
    const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); add('tripe');
    link(c, 'out-sdi-1', sw, `in-sdi-${i}`, 'sdi');
  }
  const mon = add('monitor-sdi'); power(mon); link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const mesa = add('mesa-som'); power(mesa);
  link(pa, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  const dist = add('dist-audio'); power(dist); link(mesa, 'out-xlr-1', dist, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const rec = add('gravador-audio'); power(rec); link(dist, 'out-xlr-2', rec, 'in-xlr-1', 'xlr');
  const amp = add('amp-fone'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  const fone = add('fone'); link(amp, 'out-fone-1', fone, 'in-fone-1', 'fone');

  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Fase 12: leilão ao vivo num salão pequeno. Conceito próprio: 2 sem fio (leiloeiro + mesa de apoio),
// ambiente para os lances da plateia, PA para o salão ouvir e GC com lote/lance.
// Vídeo: 2 câmeras HDMI perto da house mix -> placa de captura; GC entra por captura USB. Programa -> internet.
// Áudio: receptor de 4 canais -> mesa -> USB do corte; a outra saída da mesa alimenta a caixa ativa do PA.
// Energia: 8 equipamentos + 2 réguas nas 3 tomadas do salão.
export function referenceF12() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 2; i++) { const c = add('cam-fixa'); power(c); link(c, 'out-hdmi-1', cap, `in-hdmi-${i}`, 'hdmi'); add('tripe'); }

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  for (let i = 1; i <= 2; i++) {
    const tx = add('mic-sf'), pil = add('pilhas');
    link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
    link(tx, 'out-rf-1', rx, `in-rf-${i}`, 'rf');
    link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const caixa = add('caixa-ativa'); power(caixa); link(mesa, 'out-xlr-1', caixa, 'in-xlr-1', 'xlr');

  const gc = add('gerador-caracteres'); power(gc);
  const capGc = add('cap-usb'); link(gc, 'out-hdmi-1', capGc, 'in-hdmi-1', 'hdmi'); link(capGc, 'out-usb-1', pc, 'in-usb-2', 'usb');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('operador-gc'); add('tecnico-audio'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// Alternativa da Fase 12: mesa de corte HDMI de hardware no lugar do computador + placa de captura.
// As câmeras e o GC entram direto na mesa; o monitor usa a saída HDMI dela e a mesa transmite pela rede.
// Áudio: dois receptores de 1 canal (em vez de um de 4); a mesa manda o master para o PA e o auxiliar para o corte.
export function alternativeF12() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  for (let i = 1; i <= 2; i++) { const c = add('cam-fixa'); power(c); link(c, 'out-hdmi-1', sw, `in-hdmi-${i}`, 'hdmi'); add('tripe'); }

  const mesa = add('mesa-som'); power(mesa);
  for (let i = 1; i <= 2; i++) {
    const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
    link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
    link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
    link(rx, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr');
  }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  const caixa = add('caixa-ativa'); power(caixa); link(mesa, 'out-xlr-1', caixa, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', sw, 'in-xlr-1', 'xlr');

  const gc = add('gerador-caracteres'); power(gc); link(gc, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('operador-gc'); add('tecnico-audio'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// Fase 13: casamento no jardim. Conceito próprio: lapela -> bodypack -> receptor de 4 canais,
// mão do celebrante no mesmo receptor, ambiente para a plateia e gravador de áudio fora da live.
// Vídeo: 2 câmeras HDMI perto da house mix (uma mirrorless com lente) -> placa de captura; programa -> internet.
// Energia: 7 equipamentos + 2 réguas nas 3 tomadas do local.
export function referenceF13() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const camA = add('cam-fixa'); power(camA); link(camA, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi'); add('tripe');
  const camB = add('cam-mirrorless'); power(camB); link(camB, 'out-hdmi-1', cap, 'in-hdmi-2', 'hdmi'); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camB, 'in-lente-1', 'lente');

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const txH = add('mic-sf'), pilH = add('pilhas');
  link(pilH, 'out-pilha-1', txH, 'in-pilha-1', 'pilha');
  link(txH, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const lapel = add('mic-lapela'), bp = add('tx-bodypack'), pilB = add('pilhas');
  link(lapel, 'out-xlr-1', bp, 'in-xlr-1', 'xlr');
  link(pilB, 'out-pilha-1', bp, 'in-pilha-1', 'pilha');
  link(bp, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const rec = add('gravador-audio'); power(rec); link(mesa, 'out-xlr-1', rec, 'in-xlr-1', 'xlr');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa da Fase 13: mesa de corte HDMI de hardware no lugar do computador + captura.
// As câmeras entram direto na mesa e o monitor usa a saída HDMI dela; a mesa transmite pela rede.
// Áudio: a mesa manda o master para o gravador e o auxiliar para o corte, sem precisar de distribuidor.
export function alternativeF13() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const camA = add('cam-fixa'); power(camA); link(camA, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi'); add('tripe');
  const camB = add('cam-mirrorless'); power(camB); link(camB, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi'); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camB, 'in-lente-1', 'lente');

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const txH = add('mic-sf'), pilH = add('pilhas');
  link(pilH, 'out-pilha-1', txH, 'in-pilha-1', 'pilha');
  link(txH, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const lapel = add('mic-lapela'), bp = add('tx-bodypack'), pilB = add('pilhas');
  link(lapel, 'out-xlr-1', bp, 'in-xlr-1', 'xlr');
  link(pilB, 'out-pilha-1', bp, 'in-pilha-1', 'pilha');
  link(bp, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');

  const rec = add('gravador-audio'); power(rec); link(mesa, 'out-xlr-1', rec, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', sw, 'in-xlr-1', 'xlr');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Fase 14: entrevista de estúdio. Duas câmeras HDMI -> placa de captura no computador.
// Áudio: 2 lapelas -> 2 bodypacks (pilha) -> receptor de 4 canais -> mesa; o programa vai por USB ao corte.
// O apresentador ouve o programa pelo IFB: a saída auxiliar da mesa alimenta a estação transmissora e o
// receptor de cinto (pilha) leva o som ao fone. Energia: 7 equipamentos em 2 réguas nas 3 tomadas do estúdio.
export function referenceF14() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const camA = add('cam-fixa'); power(camA); link(camA, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi'); add('tripe');
  const camB = add('cam-fixa'); power(camB); link(camB, 'out-hdmi-1', cap, 'in-hdmi-2', 'hdmi'); add('tripe');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  for (let i = 1; i <= 2; i++) {
    const lap = add('mic-lapela'), bp = add('tx-bodypack'), pil = add('pilhas');
    link(lap, 'out-xlr-1', bp, 'in-xlr-1', 'xlr');
    link(pil, 'out-pilha-1', bp, 'in-pilha-1', 'pilha');
    link(bp, 'out-rf-1', rx, `in-rf-${i}`, 'rf');
    link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const ifb = add('ifb-tx'); power(ifb); link(mesa, 'out-xlr-2', ifb, 'in-xlr-1', 'xlr');
  const ifbRx = add('ifb-rx'), pilIfb = add('pilhas');
  link(pilIfb, 'out-pilha-1', ifbRx, 'in-pilha-1', 'pilha');
  link(ifb, 'out-rf-1', ifbRx, 'in-rf-1', 'rf');
  const fone = add('fone'); link(ifbRx, 'out-fone-1', fone, 'in-fone-1', 'fone');

  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa da Fase 14: mesa de corte HDMI de hardware no lugar do computador + placa de captura.
// As câmeras e o áudio da mesa entram direto na mesa de corte, que também transmite pela rede.
export function alternativeF14() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher'); power(sw);
  const camA = add('cam-fixa'); power(camA); link(camA, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi'); add('tripe');
  const camB = add('cam-fixa'); power(camB); link(camB, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi'); add('tripe');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  for (let i = 1; i <= 2; i++) {
    const lap = add('mic-lapela'), bp = add('tx-bodypack'), pil = add('pilhas');
    link(lap, 'out-xlr-1', bp, 'in-xlr-1', 'xlr');
    link(pil, 'out-pilha-1', bp, 'in-pilha-1', 'pilha');
    link(bp, 'out-rf-1', rx, `in-rf-${i}`, 'rf');
    link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  const ifb = add('ifb-tx'); power(ifb); link(mesa, 'out-xlr-2', ifb, 'in-xlr-1', 'xlr');
  const ifbRx = add('ifb-rx'), pilIfb = add('pilhas');
  link(pilIfb, 'out-pilha-1', ifbRx, 'in-pilha-1', 'pilha');
  link(ifb, 'out-rf-1', ifbRx, 'in-rf-1', 'rf');
  const fone = add('fone'); link(ifbRx, 'out-fone-1', fone, 'in-fone-1', 'fone');

  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Fase 15: podcast com quatro participantes. Quatro microfones com pedestal -> mesa; master por USB ao
// computador de corte, master em XLR para o gravador e auxiliar para o amplificador de fones de rack,
// que alimenta os quatro fones. Vídeo: 2 câmeras HDMI -> placa de captura.
// Energia: 7 equipamentos em 2 réguas nas 3 tomadas do estúdio.
export function referenceF15() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 2; i++) { const c = add('cam-fixa'); power(c); link(c, 'out-hdmi-1', cap, `in-hdmi-${i}`, 'hdmi'); add('tripe'); }
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-som'); power(mesa);
  for (let i = 1; i <= 4; i++) { const m = add('mic-fio'); add('tripe-mic'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const rec = add('gravador-audio'); power(rec); link(mesa, 'out-xlr-1', rec, 'in-xlr-1', 'xlr');
  const amp = add('amp-fone-rack'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 4; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }

  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa da Fase 15: mesa de corte HDMI de hardware no lugar do computador + captura.
// O master da mesa de som passa por um distribuidor de áudio: uma cópia vai para o corte e outra para
// o gravador. O auxiliar alimenta o amplificador de fones de rack.
export function alternativeF15() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  for (let i = 1; i <= 2; i++) { const c = add('cam-fixa'); power(c); link(c, 'out-hdmi-1', sw, `in-hdmi-${i}`, 'hdmi'); add('tripe'); }
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-som'); power(mesa);
  for (let i = 1; i <= 4; i++) { const m = add('mic-fio'); add('tripe-mic'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }

  const dist = add('dist-audio'); power(dist); link(mesa, 'out-xlr-1', dist, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const rec = add('gravador-audio'); power(rec); link(dist, 'out-xlr-2', rec, 'in-xlr-1', 'xlr');
  const amp = add('amp-fone-rack'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 4; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }

  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Fase 16: congresso com múltiplos retornos. A câmera do fundo vai de SDI até a mesa híbrida e a do
// palco por HDMI. O stagebox recolhe 3 microfones do palco + ambiente e sobe dois grupos de snake até a
// mesa digital. A mesa entrega o programa ao corte (XLR 1), o auxiliar ao distribuidor (XLR 2), que
// alimenta duas caixas de retorno e o transmissor in-ear, e uma terceira saída ao PA do auditório (XLR 3).
// Energia: house mix (switcher, monitor, mesa, distribuidor e PA) em 1 régua + 2 tomadas; palco (stagebox,
// 2 câmeras, 2 caixas de retorno e transmissor in-ear) em 1 régua + 3 tomadas.
export function referenceF16() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = house.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };
  const r2 = add('regua'); link(palco, 'out-ac-1', r2, 'in-ac-1', 'ac');
  const stage = [[palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'], ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const powerStage = (uid) => { const [src, port] = stage.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const camFundo = add('cam-fixa'); powerStage(camFundo); link(camFundo, 'out-sdi-1', sw, 'in-sdi-1', 'sdi'); add('tripe');
  const camPalco = add('cam-fixa'); powerStage(camPalco); link(camPalco, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi'); add('tripe');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');

  const box = add('stagebox-analogico'); powerStage(box);
  const pulpito = add('mic-pulpito'); link(pulpito, 'out-xlr-1', box, 'in-xlr-1', 'xlr');
  for (let i = 2; i <= 3; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', box, `in-xlr-${i}`, 'xlr'); }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', box, 'in-xlr-4', 'xlr');

  const mesa = add('mesa-digital-16'); power(mesa);
  link(box, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(box, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  const dist = add('dist-audio'); power(dist); link(mesa, 'out-xlr-2', dist, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 2; i++) { const caixa = add('monitor-palco'); powerStage(caixa); link(dist, `out-xlr-${i}`, caixa, 'in-xlr-1', 'xlr'); }
  const iem = add('sistema-in-ear'); powerStage(iem); link(dist, 'out-xlr-3', iem, 'in-xlr-1', 'xlr');
  const iemRx = add('receptor-iem'), pilha = add('pilhas');
  link(iem, 'out-rf-1', iemRx, 'in-rf-1', 'rf');
  link(pilha, 'out-pilha-1', iemRx, 'in-pilha-1', 'pilha');

  const pa = add('caixa-ativa'); power(pa); link(mesa, 'out-xlr-3', pa, 'in-xlr-1', 'xlr');

  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa da Fase 16: computador de corte com placa SDI + placa HDMI no lugar da mesa híbrida.
// O áudio da mesa digital entra por USB; o auxiliar continua no distribuidor e a terceira saída no PA.
export function alternativeF16() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = house.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };
  const r2 = add('regua'); link(palco, 'out-ac-1', r2, 'in-ac-1', 'ac');
  const stage = [[palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'], ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const powerStage = (uid) => { const [src, port] = stage.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const capSdi = add('cap-sdi'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');
  const camFundo = add('cam-fixa'); powerStage(camFundo); link(camFundo, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi'); add('tripe');
  const camPalco = add('cam-fixa'); powerStage(camPalco); link(camPalco, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi'); add('tripe');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  const box = add('stagebox-analogico'); powerStage(box);
  const pulpito = add('mic-pulpito'); link(pulpito, 'out-xlr-1', box, 'in-xlr-1', 'xlr');
  for (let i = 2; i <= 3; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', box, `in-xlr-${i}`, 'xlr'); }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', box, 'in-xlr-4', 'xlr');

  const mesa = add('mesa-digital-16'); power(mesa);
  link(box, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(box, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const dist = add('dist-audio'); power(dist); link(mesa, 'out-xlr-1', dist, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 2; i++) { const caixa = add('monitor-palco'); powerStage(caixa); link(dist, `out-xlr-${i}`, caixa, 'in-xlr-1', 'xlr'); }
  const iem = add('sistema-in-ear'); powerStage(iem); link(dist, 'out-xlr-3', iem, 'in-xlr-1', 'xlr');
  const iemRx = add('receptor-iem'), pilha = add('pilhas');
  link(iem, 'out-rf-1', iemRx, 'in-rf-1', 'rf');
  link(pilha, 'out-pilha-1', iemRx, 'in-pilha-1', 'pilha');

  const pa = add('caixa-ativa'); power(pa); link(mesa, 'out-xlr-2', pa, 'in-xlr-1', 'xlr');

  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// A1: câmera, tripé e monitor ligados. Sem cabo de vídeo e sem internet.
export function referenceA1() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  return { devices, cables };
}

// Alternativa A1: câmera mirrorless com lente, em vez da câmera de lente fixa.
export function alternativeA1() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const cam = add('cam-mirrorless'); const lente = add('lente'); link(lente, 'out-lente-1', cam, 'in-lente-1', 'lente');
  link(tomada, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  return { devices, cables };
}

// A2: só a câmera ligada e no tripé.
export function referenceA2() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  return { devices, cables };
}

export function alternativeA2() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const cam = add('cam-mirrorless'); const lente = add('lente'); link(lente, 'out-lente-1', cam, 'in-lente-1', 'lente');
  link(tomada, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  return { devices, cables };
}

// A3: primeira imagem local, câmera → HDMI → monitor.
export function referenceA3() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  const mon = add('monitor'); link(tomada, 'out-ac-2', mon, 'in-ac-1', 'ac'); link(cam, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  return { devices, cables };
}

export function alternativeA3() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const cam = add('cam-mirrorless'); const lente = add('lente'); link(lente, 'out-lente-1', cam, 'in-lente-1', 'lente');
  link(tomada, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  const mon = add('monitor'); link(tomada, 'out-ac-2', mon, 'in-ac-1', 'ac'); link(cam, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  return { devices, cables };
}

// A4: microfone com fio → XLR → mesa de som.
export function referenceA4() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const mesa = add('mesa-som'); link(tomada, 'out-ac-1', mesa, 'in-ac-1', 'ac');
  const mic = add('mic-fio'); link(mic, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  return { devices, cables };
}

// Alternativa A4: microfone sem fio com receptor, ainda entrando na mesa por XLR.
export function alternativeA4() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const mesa = add('mesa-som'); link(tomada, 'out-ac-1', mesa, 'in-ac-1', 'ac');
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx');
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
  link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(tomada, 'out-ac-2', rx, 'in-ac-1', 'ac');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  return { devices, cables };
}

// A5: câmera SDI → conversor SDI/HDMI → monitor HDMI.
export function referenceA5() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  const conv = add('conv-sdi-hdmi'); link(tomada, 'out-ac-2', conv, 'in-ac-1', 'ac');
  const mon = add('monitor'); link(tomada, 'out-ac-3', mon, 'in-ac-1', 'ac');
  link(cam, 'out-sdi-1', conv, 'in-sdi-1', 'sdi');
  link(conv, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  return { devices, cables };
}

// Alternativa A5: mesma conversão, mas a energia passa por uma régua.
export function alternativeA5() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const regua = add('regua'); link(tomada, 'out-ac-1', regua, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(regua, 'out-ac-1', cam, 'in-ac-1', 'ac'); add('tripe');
  const conv = add('conv-sdi-hdmi'); link(regua, 'out-ac-2', conv, 'in-ac-1', 'ac');
  const mon = add('monitor'); link(regua, 'out-ac-3', mon, 'in-ac-1', 'ac');
  link(cam, 'out-sdi-1', conv, 'in-sdi-1', 'sdi');
  link(conv, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  return { devices, cables };
}

// A6: câmera HDMI → captura USB → computador → monitor.
export function referenceA6() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const pc = add('pc'); link(tomada, 'out-ac-1', pc, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-2', cam, 'in-ac-1', 'ac'); add('tripe');
  const cap = add('cap-usb'); link(cam, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi'); link(cap, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const mon = add('monitor'); link(tomada, 'out-ac-3', mon, 'in-ac-1', 'ac'); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  return { devices, cables };
}

// Alternativa A6: placa de captura PCIe no lugar da captura USB, com régua.
export function alternativeA6() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const regua = add('regua'); link(tomada, 'out-ac-1', regua, 'in-ac-1', 'ac');
  const pc = add('pc'); link(regua, 'out-ac-1', pc, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(regua, 'out-ac-2', cam, 'in-ac-1', 'ac'); add('tripe');
  const cap = add('cap-hdmi'); link(cam, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const mon = add('monitor'); link(regua, 'out-ac-3', mon, 'in-ac-1', 'ac'); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  return { devices, cables };
}

// A7: câmera e computador chegando na internet; monitor mostra o programa.
export function referenceA7() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const pc = add('pc'); link(tomada, 'out-ac-1', pc, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-2', cam, 'in-ac-1', 'ac'); add('tripe');
  const cap = add('cap-usb'); link(cam, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi'); link(cap, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const mon = add('monitor'); link(tomada, 'out-ac-3', mon, 'in-ac-1', 'ac'); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  return { devices, cables };
}

// Alternativa A7: mesa de corte de hardware com encoder integrado, sem computador.
export function alternativeA7() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const sw = add('switcher'); link(tomada, 'out-ac-1', sw, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-2', cam, 'in-ac-1', 'ac'); link(cam, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi'); add('tripe');
  const mon = add('monitor'); link(tomada, 'out-ac-3', mon, 'in-ac-1', 'ac'); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  return { devices, cables };
}

// A8: avaliação completa. Vídeo, áudio, energia e internet numa bancada só.
export function referenceA8() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const regua = add('regua'); link(tomada, 'out-ac-1', regua, 'in-ac-1', 'ac');
  const pc = add('pc'); link(regua, 'out-ac-1', pc, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(regua, 'out-ac-2', cam, 'in-ac-1', 'ac'); add('tripe');
  const cap = add('cap-usb'); link(cam, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi'); link(cap, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const mon = add('monitor'); link(regua, 'out-ac-3', mon, 'in-ac-1', 'ac'); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const mesa = add('mesa-som'); link(regua, 'out-ac-4', mesa, 'in-ac-1', 'ac');
  const mic = add('mic-fio'); link(mic, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-2', 'usb');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  return { devices, cables };
}

// Alternativa A8: switcher de hardware no lugar de PC + captura.
export function alternativeA8() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const regua = add('regua'); link(tomada, 'out-ac-1', regua, 'in-ac-1', 'ac');
  const sw = add('switcher'); link(regua, 'out-ac-1', sw, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(regua, 'out-ac-2', cam, 'in-ac-1', 'ac'); add('tripe');
  link(cam, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  const mesa = add('mesa-som'); link(regua, 'out-ac-3', mesa, 'in-ac-1', 'ac');
  const mic = add('mic-fio'); link(mic, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const mon = add('monitor'); link(regua, 'out-ac-4', mon, 'in-ac-1', 'ac'); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  return { devices, cables };
}

// B1: gravação local. Câmera distribuída para monitor e gravador de vídeo; áudio em gravador separado.
export function referenceB1() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-3', cam, 'in-ac-1', 'ac'); add('tripe');
  const dist = add('dist-hdmi'); link(r1, 'out-ac-1', dist, 'in-ac-1', 'ac');
  const vrec = add('gravador-sdi'); link(r1, 'out-ac-2', vrec, 'in-ac-1', 'ac');
  const mon = add('monitor'); link(r1, 'out-ac-3', mon, 'in-ac-1', 'ac');
  const mesa = add('mesa-som'); link(r1, 'out-ac-4', mesa, 'in-ac-1', 'ac');
  const arec = add('gravador-audio'); link(r2, 'out-ac-1', arec, 'in-ac-1', 'ac');
  link(cam, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', vrec, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');
  const mic = add('mic-fio'); link(mic, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-1', arec, 'in-xlr-1', 'xlr');
  return { devices, cables };
}

// Alternativa B1: distribuidor SDI + conversor para o monitor.
export function alternativeB1() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-3', cam, 'in-ac-1', 'ac'); add('tripe');
  const dist = add('da-sdi'); link(r1, 'out-ac-1', dist, 'in-ac-1', 'ac');
  const conv = add('conv-sdi-hdmi'); link(r1, 'out-ac-2', conv, 'in-ac-1', 'ac');
  const vrec = add('gravador-sdi'); link(r1, 'out-ac-3', vrec, 'in-ac-1', 'ac');
  const mon = add('monitor'); link(r1, 'out-ac-4', mon, 'in-ac-1', 'ac');
  const mesa = add('mesa-som'); link(r2, 'out-ac-1', mesa, 'in-ac-1', 'ac');
  const arec = add('gravador-audio'); link(r2, 'out-ac-2', arec, 'in-ac-1', 'ac');
  link(cam, 'out-sdi-1', dist, 'in-sdi-1', 'sdi');
  link(dist, 'out-sdi-1', vrec, 'in-sdi-1', 'sdi');
  link(dist, 'out-sdi-2', conv, 'in-sdi-1', 'sdi');
  link(conv, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const mic = add('mic-fio'); link(mic, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-1', arec, 'in-xlr-1', 'xlr');
  return { devices, cables };
}

// B2: reunião híbrida. Câmera e mic no computador; programa na TV da sala, no monitor e na internet.
export function referenceB2() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet'); add('local-telao');
  const regua = add('regua'); link(tomada, 'out-ac-1', regua, 'in-ac-1', 'ac');
  const pc = add('pc'); link(regua, 'out-ac-1', pc, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-2', cam, 'in-ac-1', 'ac'); add('tripe');
  const cap = add('cap-usb'); link(cam, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi'); link(cap, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const iface = add('interface'); link(regua, 'out-ac-2', iface, 'in-ac-1', 'ac');
  const mic = add('mic-fio'); link(mic, 'out-xlr-1', iface, 'in-xlr-1', 'xlr'); link(iface, 'out-usb-1', pc, 'in-usb-2', 'usb');
  const mon = add('monitor'); link(regua, 'out-ac-3', mon, 'in-ac-1', 'ac');
  link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-hdmi-2', devices.find((d) => d.type === 'local-telao').uid, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', devices.find((d) => d.type === 'local-internet').uid, 'in-rj45-1', 'rj45');
  return { devices, cables };
}

// Alternativa B2: mesa de corte de hardware + distribuidor para TV e monitor.
export function alternativeB2() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'); add('local-internet'); const telao = add('local-telao');
  const regua = add('regua'); link(tomada, 'out-ac-1', regua, 'in-ac-1', 'ac');
  const sw = add('switcher'); link(regua, 'out-ac-1', sw, 'in-ac-1', 'ac');
  const dist = add('dist-hdmi'); link(regua, 'out-ac-2', dist, 'in-ac-1', 'ac');
  const mon = add('monitor'); link(regua, 'out-ac-3', mon, 'in-ac-1', 'ac');
  const cam = add('cam-fixa'); link(tomada, 'out-ac-2', cam, 'in-ac-1', 'ac'); add('tripe');
  link(cam, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  const mic = add('mic-fio'); link(mic, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(sw, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', devices.find((d) => d.type === 'local-internet').uid, 'in-rj45-1', 'rj45');
  return { devices, cables };
}

// Fase 17: vôlei. 3 câmeras, replay, narração, ambiente e TV da arbitragem.
export function referenceF17() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [s, p] = house.shift(); link(s, p, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const replay = add('servidor-replay'); power(replay);
  const cams = [];
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); cams.push(c); add('tripe'); }
  link(cams[0], 'out-sdi-1', replay, 'in-sdi-1', 'sdi');
  link(replay, 'out-sdi-1', cap, 'in-sdi-1', 'sdi');
  link(cams[1], 'out-sdi-1', cap, 'in-sdi-2', 'sdi');
  link(cams[2], 'out-sdi-1', cap, 'in-sdi-3', 'sdi');

  const mesa = add('mesa-som'); power(mesa);
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
  link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const dist = add('dist-hdmi'); power(dist); link(pc, 'out-hdmi-2', dist, 'in-hdmi-1', 'hdmi');
  const tv = add('tv-retorno'); link(palco, 'out-ac-4', tv, 'in-ac-1', 'ac'); link(dist, 'out-hdmi-1', tv, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador');
  return { devices, cables };
}

// Alternativa F17: mesa híbrida, sem computador/captura.
export function alternativeF17() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [s, p] = house.shift(); link(s, p, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const replay = add('servidor-replay'); power(replay);
  const cams = [];
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); cams.push(c); add('tripe'); link(c, 'out-sdi-1', sw, `in-sdi-${i}`, 'sdi'); }
  link(replay, 'out-sdi-1', sw, 'in-sdi-4', 'sdi');

  const mesa = add('mesa-som'); power(mesa);
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const tv = add('tv-retorno'); link(palco, 'out-ac-4', tv, 'in-ac-1', 'ac'); link(sw, 'out-hdmi-2', tv, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador');
  return { devices, cables };
}

// Fase 18: basquete. 4 câmeras, 2 narradores, replay, GC e encoder separado.
export function referenceF18() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-3'], ...[r1, r2].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]))];
  const power = (uid) => { const [s, p] = house.shift(); link(s, p, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const replay = add('servidor-replay'); power(replay);
  const cams = [];
  for (let i = 1; i <= 4; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); cams.push(c); add('tripe'); }
  link(cams[0], 'out-sdi-1', replay, 'in-sdi-1', 'sdi');
  link(replay, 'out-sdi-1', cap, 'in-sdi-1', 'sdi');
  for (let i = 2; i <= 4; i++) link(cams[i - 1], 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi');

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  for (let i = 1; i <= 2; i++) {
    const tx = add('mic-sf'), pil = add('pilhas');
    link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, `in-rf-${i}`, 'rf'); link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const gc = add('gerador-caracteres'); power(gc);
  const capGc = add('cap-usb'); link(gc, 'out-hdmi-1', capGc, 'in-hdmi-1', 'hdmi'); link(capGc, 'out-usb-1', pc, 'in-usb-2', 'usb');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const enc = add('encoder-hdmi'); power(enc); link(pc, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// Alternativa F18: mesa híbrida + encoder SDI.
export function alternativeF18() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-3'], ...[r1, r2].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]))];
  const power = (uid) => { const [s, p] = house.shift(); link(s, p, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const replay = add('servidor-replay'); power(replay);
  for (let i = 1; i <= 4; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); add('tripe'); link(c, 'out-sdi-1', sw, `in-sdi-${i}`, 'sdi'); }
  link(replay, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  for (let i = 1; i <= 2; i++) {
    const tx = add('mic-sf'), pil = add('pilhas');
    link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, `in-rf-${i}`, 'rf'); link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const gc = add('gerador-caracteres'); power(gc); link(gc, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const enc = add('encoder-sdi'); power(enc); link(sw, 'out-sdi-1', enc, 'in-sdi-1', 'sdi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// Fase 19: futebol regional. 4 câmeras, 3 longe, GC, encoder e modem reserva.
export function referenceF19() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-3'], ...[r1, r2].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]))];
  const power = (uid) => { const [s, p] = house.shift(); link(s, p, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const replay = add('servidor-replay'); power(replay);
  const cams = [];
  for (let i = 1; i <= 4; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); cams.push(c); add('tripe'); }
  link(cams[0], 'out-sdi-1', replay, 'in-sdi-1', 'sdi');
  link(replay, 'out-sdi-1', cap, 'in-sdi-1', 'sdi');
  for (let i = 2; i <= 4; i++) link(cams[i - 1], 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi');

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  for (let i = 1; i <= 2; i++) {
    const tx = add('mic-sf'), pil = add('pilhas');
    link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, `in-rf-${i}`, 'rf'); link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const gc = add('gerador-caracteres'); power(gc);
  const capGc = add('cap-usb'); link(gc, 'out-hdmi-1', capGc, 'in-hdmi-1', 'hdmi'); link(capGc, 'out-usb-1', pc, 'in-usb-2', 'usb');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const enc = add('encoder-hdmi'); power(enc); link(pc, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  const modem = add('modem-4g'); power(modem);
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa F19: mesa híbrida + encoder SDI + modem.
export function alternativeF19() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-3'], ...[r1, r2].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]))];
  const power = (uid) => { const [s, p] = house.shift(); link(s, p, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const replay = add('servidor-replay'); power(replay);
  for (let i = 1; i <= 4; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); add('tripe'); link(c, 'out-sdi-1', sw, `in-sdi-${i}`, 'sdi'); }
  link(replay, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  for (let i = 1; i <= 2; i++) {
    const tx = add('mic-sf'), pil = add('pilhas');
    link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, `in-rf-${i}`, 'rf'); link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const gc = add('gerador-caracteres'); power(gc); link(gc, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  const enc = add('encoder-sdi'); power(enc); link(sw, 'out-sdi-1', enc, 'in-sdi-1', 'sdi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  const modem = add('modem-4g'); power(modem);
  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-video');
  return { devices, cables };
}

// Fase 20: kart. 2 câmeras, repórter, ambiente e modem reserva.
export function referenceF20() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [s, p] = house.shift(); link(s, p, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 2; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); add('tripe'); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); }

  const mesa = add('mesa-som'); power(mesa);
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  const modem = add('modem-4g'); power(modem);
  add('operador'); add('cinegrafista');
  return { devices, cables };
}

// Alternativa F20: mesa híbrida, sem computador.
export function alternativeF20() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'); link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const house = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`])];
  const power = (uid) => { const [s, p] = house.shift(); link(s, p, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  for (let i = 1; i <= 2; i++) { const c = add('cam-fixa'); link(palco, `out-ac-${i}`, c, 'in-ac-1', 'ac'); add('tripe'); link(c, 'out-sdi-1', sw, `in-sdi-${i}`, 'sdi'); }
  const mesa = add('mesa-som'); power(mesa);
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  const modem = add('modem-4g'); power(modem);
  add('operador'); add('cinegrafista');
  return { devices, cables };
}

export const REFERENCES = {
  'f0-tutorial': referenceA1, 'f0-02-energia': referenceA2, 'f0-03-imagem': referenceA3, 'f0-04-audio': referenceA4,
  'f0-05-conversor': referenceA5, 'f0-06-captura': referenceA6, 'f0-07-transmissao': referenceA7, 'f0-08-avaliacao': referenceA8,
  'b1-gravacao': referenceB1, 'b2-reuniao': referenceB2,
  'f1-forum': referenceF1, 'f2-podcast': referenceF2, 'f3-culto': referenceF3, 'f4-culto-completo': referenceF4,
  'f5-show': referenceF5, 'f6-futsal': referenceF6, 'f7-webinar': referenceF7, 'f8-camara': referenceF8,
  'f9-telejornal': referenceF9, 'f10-debate': referenceF10, 'f11-formatura': referenceF11,
  'f12-leilao': referenceF12, 'f13-casamento': referenceF13,
  'f14-entrevista': referenceF14, 'f15-podcast-4': referenceF15, 'f16-congresso': referenceF16,
  'f17-volei': referenceF17, 'f18-basquete': referenceF18, 'f19-futebol': referenceF19, 'f20-kart': referenceF20,
};

// Montagem alternativa por fase: outro caminho que também cumpre todos os requisitos e cabe na verba.
// Serve para provar que a fase não está presa a um único equipamento (testado em tests/catalog.test.mjs).
export const ALTERNATIVES = {
  'f0-tutorial': alternativeA1, 'f0-02-energia': alternativeA2, 'f0-03-imagem': alternativeA3, 'f0-04-audio': alternativeA4,
  'f0-05-conversor': alternativeA5, 'f0-06-captura': alternativeA6, 'f0-07-transmissao': alternativeA7, 'f0-08-avaliacao': alternativeA8,
  'b1-gravacao': alternativeB1, 'b2-reuniao': alternativeB2,
  'f11-formatura': alternativeF11, 'f12-leilao': alternativeF12, 'f13-casamento': alternativeF13,
  'f14-entrevista': alternativeF14, 'f15-podcast-4': alternativeF15, 'f16-congresso': alternativeF16,
  'f17-volei': alternativeF17, 'f18-basquete': alternativeF18, 'f19-futebol': alternativeF19, 'f20-kart': alternativeF20,
};

// --- Campanha C1–C6: referências e alternativas ---
// Todas usam makeReference() acima e só equipamentos/portas do catálogo.
// C1: e-sports. Game feed HDMI + câmera POV; corte em mesa HDMI de hardware, retorno nos
// fones dos casters e TV com o game feed. Energia: 2 réguas + 1 tomada direta.
export function referenceC1() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const nb = add('notebook'); power(nb);
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const camWide = add('cam-fixa'); power(camWide); add('tripe');
  const sw = add('switcher-hdmi-8'); power(sw);
  const mesa = add('mesa-som'); power(mesa);
  const micA = add('mic-headset'), micB = add('mic-headset');
  link(micA, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(micB, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const amp = add('amp-fone'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 2; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }

  const dist = add('dist-hdmi'); power(dist); link(nb, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  const tv = add('tv-retorno'); power(tv); link(dist, 'out-hdmi-1', tv, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(camWide, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador');
  return { devices, cables };
}

// Alternativa C1: computador de corte + placa HDMI no lugar da mesa de hardware.
export function alternativeC1() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const camWide = add('cam-fixa'); power(camWide); add('tripe');
  const nb = add('notebook'); power(nb);
  const dist = add('dist-hdmi'); power(dist); link(nb, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  const tv = add('tv-retorno'); power(tv); link(dist, 'out-hdmi-1', tv, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', cap, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', cap, 'in-hdmi-2', 'hdmi');
  link(camWide, 'out-hdmi-1', cap, 'in-hdmi-3', 'hdmi');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-som'); power(mesa);
  const micA = add('mic-headset'), micB = add('mic-headset');
  link(micA, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(micB, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const amp = add('amp-fone'); power(amp); link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 2; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }

  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador');
  return { devices, cables };
}

// C2: aula magna. Slides no telão por distribuidor e também no corte; PTZ na plateia;
// headset + ambiente na mesa; PA para a plateia. Energia: 2 réguas + 1 tomada direta.
export function referenceC2() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet'), telao = add('local-telao');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const nb = add('notebook'); power(nb);
  const dist = add('dist-hdmi'); power(dist); link(nb, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  const sw = add('switcher-hdmi-8'); power(sw); link(dist, 'out-hdmi-2', sw, 'in-hdmi-1', 'hdmi');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe'); link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  const camWide = add('cam-fixa'); power(camWide); add('tripe'); link(camWide, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  const mon = add('monitor'); power(mon); link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  const mesa = add('mesa-som'); power(mesa);
  const micH = add('mic-headset'), micA = add('mic-amb');
  link(micH, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(micA, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  const caixa = add('caixa-ativa'); power(caixa); link(mesa, 'out-xlr-2', caixa, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C2: computador de corte + placa HDMI no lugar da mesa de hardware.
export function alternativeC2() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet'), telao = add('local-telao');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const nb = add('notebook'); power(nb);
  const dist = add('dist-hdmi'); power(dist); link(nb, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', cap, 'in-hdmi-1', 'hdmi');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe'); link(camPtz, 'out-hdmi-1', cap, 'in-hdmi-2', 'hdmi');
  const camWide = add('cam-fixa'); power(camWide); add('tripe'); link(camWide, 'out-hdmi-1', cap, 'in-hdmi-3', 'hdmi');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  const mesa = add('mesa-som'); power(mesa);
  const micH = add('mic-headset'), micA = add('mic-amb');
  link(micH, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(micA, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const caixa = add('caixa-ativa'); power(caixa); link(mesa, 'out-xlr-2', caixa, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// C3: feira de negócios. 2 sem fio + ambiente, PA com caixa e subwoofer, playback no telão.
// Vídeo em mesa HDMI de hardware; áudio distribuído para corte e PA. Palco com 2 câmeras.
export function referenceC3() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet'), telao = add('local-telao');
  const camPtz = add('cam-ptz'); link(palco, 'out-ac-1', camPtz, 'in-ac-1', 'ac'); add('tripe');
  const camPov = add('cam-pov'); link(palco, 'out-ac-2', camPov, 'in-ac-1', 'ac'); add('tripe');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const play = add('servidor-playback'); power(play);
  const sw = add('switcher'); power(sw);
  const rx = add('rx-4ch'); power(rx);
  const mesa = add('mesa-som'); power(mesa);
  const distA = add('dist-audio'); power(distA);
  const caixa = add('caixa-ativa'); power(caixa);
  const sub = add('subwoofer'); power(sub);
  const distV = add('dist-hdmi'); power(distV);
  const mon = add('monitor'); power(mon);

  for (let i = 1; i <= 2; i++) {
    const tx = add('mic-sf'), pil = add('pilhas');
    link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
    link(tx, 'out-rf-1', rx, `in-rf-${i}`, 'rf');
    link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', distA, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-2', caixa, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');

  link(play, 'out-hdmi-1', distV, 'in-hdmi-1', 'hdmi');
  link(distV, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(distV, 'out-hdmi-2', sw, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C3: mesa HDMI de hardware e duas caixas ativas no lugar da mesa + caixa/subwoofer.
// O telão continua recebendo o playback.
export function alternativeC3() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet'), telao = add('local-telao');
  const camPtz = add('cam-ptz'); link(palco, 'out-ac-1', camPtz, 'in-ac-1', 'ac'); add('monope');
  const camPov = add('cam-pov'); link(palco, 'out-ac-2', camPov, 'in-ac-1', 'ac'); add('monope');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const play = add('servidor-playback'); power(play);
  const rx = add('rx-4ch'); power(rx);
  const mesa = add('mesa-som'); power(mesa);
  const distA = add('dist-audio'); power(distA);
  const caixa1 = add('caixa-ativa'); power(caixa1);
  const caixa2 = add('caixa-ativa'); power(caixa2);
  const distV = add('dist-hdmi'); power(distV);
  const mon = add('monitor'); power(mon);

  for (let i = 1; i <= 2; i++) {
    const tx = add('mic-sf'), pil = add('pilhas');
    link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
    link(tx, 'out-rf-1', rx, `in-rf-${i}`, 'rf');
    link(rx, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  }
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distA, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-1', caixa1, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-2', caixa2, 'in-xlr-1', 'xlr');

  link(play, 'out-hdmi-1', distV, 'in-hdmi-1', 'hdmi');
  link(distV, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(distV, 'out-hdmi-2', sw, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// C4: show acústico. Mesa digital com 4 saídas: master no distribuidor (corte + PA + sub),
// auxiliares nos 2 monitores de palco e no gravador. Vídeo em mesa HDMI de hardware.
export function referenceC4() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const camPro = add('cam-mirrorless-pro'); link(palco, 'out-ac-1', camPro, 'in-ac-1', 'ac'); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camPro, 'in-lente-1', 'lente');
  const camPov = add('cam-pov'); link(palco, 'out-ac-2', camPov, 'in-ac-1', 'ac'); add('tripe');
  const monPalco1 = add('monitor-palco'); link(palco, 'out-ac-3', monPalco1, 'in-ac-1', 'ac');
  const monPalco2 = add('monitor-palco'); link(palco, 'out-ac-4', monPalco2, 'in-ac-1', 'ac');

  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher'); power(sw);
  const mesa = add('mesa-digital-16'); power(mesa);
  const distA = add('dist-audio'); power(distA);
  const caixa = add('caixa-ativa'); power(caixa);
  const sub = add('subwoofer'); power(sub);
  const gravador = add('gravador-audio'); power(gravador);
  const mon = add('monitor'); power(mon);

  const mic1 = add('mic-fio'), mic2 = add('mic-fio'), shot = add('mic-shotgun'), amb = add('mic-amb');
  link(mic1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(mic2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', distA, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-2', caixa, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', monPalco1, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-3', monPalco2, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-4', gravador, 'in-xlr-1', 'xlr');

  link(camPro, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C4: mesa HDMI de hardware, apoios mais leves e duas caixas ativas no PA.
// A mesa digital mantém o distribuidor, os monitores de palco e a gravação.
export function alternativeC4() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const camPro = add('cam-mirrorless-pro'); link(palco, 'out-ac-1', camPro, 'in-ac-1', 'ac'); add('monope');
  const lente = add('lente'); link(lente, 'out-lente-1', camPro, 'in-lente-1', 'lente');
  const camPov = add('cam-pov'); link(palco, 'out-ac-2', camPov, 'in-ac-1', 'ac'); add('monope');
  const monPalco1 = add('monitor-palco'); link(palco, 'out-ac-3', monPalco1, 'in-ac-1', 'ac');
  const monPalco2 = add('monitor-palco'); link(palco, 'out-ac-4', monPalco2, 'in-ac-1', 'ac');

  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const mesa = add('mesa-digital-16'); power(mesa);
  const distA = add('dist-audio'); power(distA);
  const caixa1 = add('caixa-ativa'); power(caixa1);
  const caixa2 = add('caixa-ativa'); power(caixa2);
  const gravador = add('gravador-audio'); power(gravador);
  const mon = add('monitor'); power(mon);

  const mic1 = add('mic-fio'), mic2 = add('mic-fio'), shot = add('mic-shotgun'), amb = add('mic-amb');
  link(mic1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(mic2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', distA, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-2', caixa1, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-3', caixa2, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', monPalco1, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-3', monPalco2, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-4', gravador, 'in-xlr-1', 'xlr');

  link(camPro, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// C5: podcast ao vivo com plateia. Mesa digital: master no distribuidor (corte + PA),
// auxiliar no amplificador de fones de rack (4 fones) e outra auxiliar no gravador.
// Vídeo em mesa com encoder integrado; 2 câmeras PTZ/POV.
export function referenceC5() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const sw = add('switcher-encoder'); power(sw);
  const mesa = add('mesa-digital-16'); power(mesa);
  const amp = add('amp-fone-rack'); power(amp);
  const caixa = add('caixa-ativa'); power(caixa);
  const distA = add('dist-audio'); power(distA);
  const gravador = add('gravador-audio'); power(gravador);
  const mon = add('monitor'); power(mon);

  for (let i = 1; i <= 3; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
  const lapel = add('mic-lapela'); link(lapel, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-5', 'xlr');

  link(mesa, 'out-xlr-1', distA, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(distA, 'out-xlr-2', caixa, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 4; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }
  link(mesa, 'out-xlr-3', gravador, 'in-xlr-1', 'xlr');

  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C5: mesa HDMI de hardware + encoder HDMI separado no lugar da mesa com encoder integrado.
export function alternativeC5() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac'); link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), [1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]), [1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])].flat();
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const sw = add('switcher-hdmi-8'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const mesa = add('mesa-som'); power(mesa);
  const amp = add('amp-fone'); power(amp);
  const caixa = add('caixa-ativa'); power(caixa);
  const dist1 = add('dist-audio'); power(dist1);
  const dist2 = add('dist-audio'); power(dist2);
  const gravador = add('gravador-audio'); power(gravador);
  const mon = add('monitor'); power(mon);

  for (let i = 1; i <= 3; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
  const lapel = add('mic-lapela'); link(lapel, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  const amb = add('mic-amb'); link(amb, 'out-xlr-1', mesa, 'in-xlr-5', 'xlr');

  link(mesa, 'out-xlr-1', dist1, 'in-xlr-1', 'xlr');
  link(dist1, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(dist1, 'out-xlr-2', caixa, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', dist2, 'in-xlr-1', 'xlr');
  link(dist2, 'out-xlr-1', amp, 'in-xlr-1', 'xlr');
  link(dist2, 'out-xlr-2', gravador, 'in-xlr-1', 'xlr');
  for (let i = 1; i <= 4; i++) { const f = add('fone'); link(amp, `out-fone-${i}`, f, 'in-fone-1', 'fone'); }

  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// C6: treinamento corporativo. Switcher SDI + encoder SDI separado; câmeras por SDI,
// notebook da apresentação por conversor HDMI → SDI; headset + 2 lapelas na mesa.
export function referenceC6() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi'); power(sw);
  const enc = add('encoder-sdi'); power(enc);
  const camBcast = add('cam-broadcast'); power(camBcast); add('tripe');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const nb = add('notebook'); power(nb);
  const conv = add('conv-hdmi-sdi'); power(conv);
  const mesa = add('mesa-som'); power(mesa);
  const gravador = add('gravador-audio'); power(gravador);
  const mon = add('monitor-multiview'); power(mon);

  link(camBcast, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camPtz, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(nb, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi');
  link(conv, 'out-sdi-1', sw, 'in-sdi-3', 'sdi');
  link(sw, 'out-sdi-1', enc, 'in-sdi-1', 'sdi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-2', mon, 'in-sdi-1', 'sdi');

  const headset = add('mic-headset'), lap1 = add('mic-lapela'), lap2 = add('mic-lapela');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(lap1, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(lap2, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', gravador, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-video'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C6: computador + placa SDI + encoder HDMI. O PC não vai direto na internet:
// só o encoder transmite, e a apresentação entra por conversor.
export function alternativeC6() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const enc = add('encoder-hdmi'); power(enc);
  const camBcast = add('cam-broadcast'); power(camBcast); add('tripe');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const nb = add('notebook'); power(nb);
  const conv = add('conv-hdmi-sdi'); power(conv);
  const mesa = add('mesa-som'); power(mesa);
  const gravador = add('gravador-audio'); power(gravador);
  const mon = add('monitor'); power(mon);

  link(camBcast, 'out-sdi-1', cap, 'in-sdi-1', 'sdi');
  link(camPtz, 'out-sdi-1', cap, 'in-sdi-2', 'sdi');
  link(nb, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi');
  link(conv, 'out-sdi-1', cap, 'in-sdi-3', 'sdi');
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const headset = add('mic-headset'), lap1 = add('mic-lapela'), lap2 = add('mic-lapela');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(lap1, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(lap2, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  link(mesa, 'out-xlr-2', gravador, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-video'); add('tecnico-audio');
  return { devices, cables };
}

// --- Campanha C7–C12: referências e alternativas ---

// C7: telejornal. Switcher híbrido (câmera broadcast em SDI + câmera fixa, playback e GC em HDMI),
// teleprompter recebendo o corte, áudio da mesa e encoder separado. Energia: câmeras no palco,
// 2 réguas + 1 tomada direta na house mix.
export function referenceC7() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camBcast = add('cam-broadcast'); add('tripe');
  link(palco, 'out-ac-1', camBcast, 'in-ac-1', 'ac');
  const camFixa = add('cam-fixa'); add('tripe');
  link(palco, 'out-ac-2', camFixa, 'in-ac-1', 'ac');
  const playback = add('servidor-playback'); power(playback);
  const gc = add('gerador-caracteres'); power(gc);
  const prompter = add('teleprompter'); power(prompter);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-som'); power(mesa);

  link(camBcast, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(playback, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', prompter, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const lapel = add('mic-lapela'), mf = add('mic-fio');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(mf, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('operador-gc');
  return { devices, cables };
}

// Alternativa C7: computador de corte com placa SDI + placa HDMI no lugar do switcher híbrido.
// O programa sai do PC para um distribuidor: uma cópia vai ao encoder e a outra ao teleprompter.
export function alternativeC7() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const capSdi = add('cap-sdi'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');
  const camBcast = add('cam-broadcast'); add('tripe'); link(palco, 'out-ac-1', camBcast, 'in-ac-1', 'ac');
  const conv = add('conv-hdmi-sdi'); power(conv);
  link(camBcast, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi');
  link(conv, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  const camFixa = add('cam-fixa'); add('tripe'); link(palco, 'out-ac-2', camFixa, 'in-ac-1', 'ac');
  link(camFixa, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  const playback = add('servidor-playback'); power(playback); link(playback, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');
  const gc = add('gerador-caracteres'); power(gc); link(gc, 'out-hdmi-1', capHdmi, 'in-hdmi-3', 'hdmi');

  const dist = add('dist-hdmi'); power(dist); link(pc, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  const enc = add('encoder-hdmi'); power(enc); link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  const prompter = add('teleprompter'); power(prompter); link(dist, 'out-hdmi-2', prompter, 'in-hdmi-1', 'hdmi');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-som'); power(mesa);
  const lapel = add('mic-lapela'), mf = add('mic-fio');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(mf, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  add('operador'); add('operador-gc');
  return { devices, cables };
}

// C8: festival. Painel de LED com o programa, câmera cinema em SDI, PA (2 caixas + sub) e
// 2 monitores de palco saindo da mesa digital por distribuidores de áudio.
export function referenceC8() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(palco, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-1', r2, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r3, 'in-ac-1', 'ac');
  const slots = [...[2, 3, 4].map(i => [palco, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]),
    [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camCine = add('cam-cinema'), lente = add('lente'); add('tripe'); power(camCine);
  link(lente, 'out-lente-1', camCine, 'in-lente-1', 'lente');
  const camFixa = add('cam-fixa'); add('tripe'); power(camFixa);
  const led = add('painel-led'); power(led);
  const pa1 = add('caixa-ativa'), pa2 = add('caixa-ativa'), sub = add('subwoofer');
  const ret1 = add('monitor-palco'), ret2 = add('monitor-palco');
  const mesa = add('mesa-digital-16'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const amb = add('mic-amb');
  const distPa = add('dist-audio'); power(distPa);
  const distRet = add('dist-audio'); power(distRet);
  const mon = add('monitor-sdi'); power(mon);
  [pa1, pa2, sub, ret1, ret2].forEach(power);

  link(camCine, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', led, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha'); link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distPa, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr'); link(distPa, 'out-xlr-2', pa2, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-3', distRet, 'in-xlr-1', 'xlr');
  link(distRet, 'out-xlr-1', ret1, 'in-xlr-1', 'xlr'); link(distRet, 'out-xlr-2', ret2, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C8: mesa SDI com distribuidor SDI (encoder + monitor) e conversor para o LED.
// O áudio mantém os dois sem fio do briefing, mas com caixas e retornos em distribuidores de áudio.
export function alternativeC8() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua'), r4 = add('regua');
  link(palco, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-1', r2, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r3, 'in-ac-1', 'ac');
  link(r1, 'out-ac-4', r4, 'in-ac-1', 'ac');
  const slots = [...[2, 3, 4].map(i => [palco, `out-ac-${i}`]), ...[1, 2, 3].map(i => [r1, `out-ac-${i}`]),
    [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r4, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi'); power(sw);
  const enc = add('encoder-sdi'); power(enc);
  const da = add('da-sdi'); power(da);
  const conv = add('conv-sdi-hdmi'); power(conv);
  const camCine = add('cam-cinema'), lente = add('lente'); add('tripe'); power(camCine);
  link(lente, 'out-lente-1', camCine, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const led = add('painel-led'); power(led);
  const mon = add('monitor-sdi'); power(mon);
  const pa1 = add('caixa-ativa'), pa2 = add('caixa-ativa'), sub = add('subwoofer');
  const ret1 = add('monitor-palco'), ret2 = add('monitor-palco');
  const mesa = add('mesa-digital-16'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const amb = add('mic-amb');
  const distPa = add('dist-audio'); power(distPa);
  const distRet = add('dist-audio'); power(distRet);
  [pa1, pa2, sub, ret1, ret2].forEach(power);

  link(camCine, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camPtz, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(sw, 'out-sdi-1', da, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-1', enc, 'in-sdi-1', 'sdi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(da, 'out-sdi-2', conv, 'in-sdi-1', 'sdi'); link(conv, 'out-hdmi-1', led, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-sdi-2', mon, 'in-sdi-1', 'sdi');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha'); link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distPa, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr'); link(distPa, 'out-xlr-2', pa2, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-3', distRet, 'in-xlr-1', 'xlr');
  link(distRet, 'out-xlr-1', ret1, 'in-xlr-1', 'xlr'); link(distRet, 'out-xlr-2', ret2, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// C9: unidade móvel. Switcher híbrido com 3 câmeras SDI, replay alimentado pela segunda saída
// SDI das câmeras broadcast/cinema, GC de placar, narração sem fio e torcida no ambiente.
export function referenceC9() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camBcast = add('cam-broadcast'); add('tripe'); link(palco, 'out-ac-1', camBcast, 'in-ac-1', 'ac');
  const camCine = add('cam-cinema'), lente = add('lente'); add('tripe'); link(palco, 'out-ac-2', camCine, 'in-ac-1', 'ac');
  link(lente, 'out-lente-1', camCine, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); add('tripe'); link(palco, 'out-ac-3', camPtz, 'in-ac-1', 'ac');
  const replay = add('servidor-replay'); power(replay);
  const gc = add('gerador-caracteres'); power(gc);
  const mon = add('monitor-multiview'); power(mon);
  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);

  link(camBcast, 'out-sdi-1', sw, 'in-sdi-1', 'sdi'); link(camBcast, 'out-sdi-2', replay, 'in-sdi-1', 'sdi');
  link(camCine, 'out-sdi-1', sw, 'in-sdi-2', 'sdi'); link(camCine, 'out-sdi-2', replay, 'in-sdi-2', 'sdi');
  link(camPtz, 'out-sdi-1', sw, 'in-sdi-3', 'sdi');
  link(replay, 'out-sdi-1', sw, 'in-sdi-4', 'sdi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const tx = add('mic-sf'), pil = add('pilhas'), amb = add('mic-amb');
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('operador-replay'); add('operador-gc'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// Alternativa C9: workstation com duas placas (SDI + HDMI). As segundas saídas SDI das câmeras
// alimentam o replay; o resto entra nas placas. O PC entrega o programa ao encoder HDMI.
export function alternativeC9() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('workstation'); power(pc);
  const capSdi = add('cap-sdi-8'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');
  const camBcast = add('cam-broadcast'); add('tripe'); link(palco, 'out-ac-1', camBcast, 'in-ac-1', 'ac');
  const camCine = add('cam-cinema'), lente = add('lente'); link(lente, 'out-lente-1', camCine, 'in-lente-1', 'lente'); add('tripe'); link(palco, 'out-ac-2', camCine, 'in-ac-1', 'ac');
  const camPtz = add('cam-ptz'); add('tripe'); link(palco, 'out-ac-3', camPtz, 'in-ac-1', 'ac');
  const replay = add('servidor-replay'); power(replay);
  const gc = add('gerador-caracteres'); power(gc);
  const mon = add('monitor'); power(mon);
  const enc = add('encoder-hdmi'); power(enc);
  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);

  link(camBcast, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi'); link(camBcast, 'out-sdi-2', replay, 'in-sdi-1', 'sdi');
  link(camCine, 'out-sdi-1', capSdi, 'in-sdi-2', 'sdi'); link(camCine, 'out-sdi-2', replay, 'in-sdi-2', 'sdi');
  link(camPtz, 'out-sdi-1', capSdi, 'in-sdi-3', 'sdi');
  link(replay, 'out-sdi-1', capSdi, 'in-sdi-4', 'sdi');
  link(gc, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const tx = add('mic-sf'), pil = add('pilhas'), amb = add('mic-amb');
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  add('operador'); add('operador-replay'); add('operador-gc'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

// C10: externa sem rede do local. Gerador para a energia e modem 4G como único caminho para a internet.
// Switcher HDMI -> encoder HDMI -> modem 4G; notebook com a cartela, PTZ e POV, lapela + ambiente.
export function referenceC10() {
  const { devices, cables, add, link } = makeReference();
  const gerador = add('gerador'), net = add('modem-4g');
  const r1 = add('regua'), r2 = add('regua');
  link(gerador, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(gerador, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[gerador, 'out-ac-3'], [gerador, 'out-ac-4'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const nb = add('notebook'); power(nb);
  const mon = add('monitor'); power(mon);
  const mesa = add('mesa-som'); power(mesa);
  power(net);

  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(nb, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const lapel = add('mic-lapela'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('operador-streaming');
  return { devices, cables };
}

// Alternativa C10: computador de corte com placa HDMI e captura USB para o notebook.
// Mesmo gerador e mesmo modem 4G: o PC entrega o programa ao encoder HDMI.
export function alternativeC10() {
  const { devices, cables, add, link } = makeReference();
  const gerador = add('gerador'), net = add('modem-4g');
  const r1 = add('regua'), r2 = add('regua');
  link(gerador, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(gerador, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[gerador, 'out-ac-3'], [gerador, 'out-ac-4'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const capHdmi = add('cap-hdmi'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capUsb = add('cap-usb');
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const nb = add('notebook'); power(nb);
  const mon = add('monitor'); power(mon);
  const mesa = add('mesa-som'); power(mesa);
  const enc = add('encoder-hdmi'); power(enc);
  power(net);

  link(camPtz, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');
  link(nb, 'out-hdmi-1', capUsb, 'in-hdmi-1', 'hdmi');
  link(capUsb, 'out-usb-1', pc, 'in-usb-1', 'usb');
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const lapel = add('mic-lapela'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-2', 'usb');
  add('operador'); add('operador-streaming');
  return { devices, cables };
}

// C11: formatura. Switcher híbrido com a câmera do fundo por SDI, câmera fixa e POV em HDMI,
// projetor mostrando o programa, áudio do PA do teatro + ambiente e gravação separada.
export function referenceC11() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const paTeatro = add('local-mesa-pa');
  const r1 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [palco, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camMirror = add('cam-mirrorless-pro'), lente = add('lente'); add('tripe'); power(camMirror);
  link(lente, 'out-lente-1', camMirror, 'in-lente-1', 'lente');
  const camFixa = add('cam-fixa'); add('tripe'); power(camFixa);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const mon = add('monitor-sdi'); power(mon);
  const projetor = add('projetor'); power(projetor);
  const mesa = add('mesa-som'); power(mesa);
  const gravador = add('gravador-audio'); power(gravador);
  const amb = add('mic-amb');

  link(camMirror, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', projetor, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  link(paTeatro, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', gravador, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C11: computador de corte com placas SDI + HDMI, distribuidor no programa
// (encoder + projetor) e monitor ligado direto no PC.
export function alternativeC11() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const paTeatro = add('local-mesa-pa');
  const r1 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [palco, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const capSdi = add('cap-sdi'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');
  const camMirror = add('cam-mirrorless-pro'), lente = add('lente'); add('tripe'); power(camMirror);
  link(lente, 'out-lente-1', camMirror, 'in-lente-1', 'lente');
  const camFixa = add('cam-fixa'); add('tripe'); power(camFixa);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const dist = add('dist-hdmi'); power(dist);
  const enc = add('encoder-hdmi'); power(enc);
  const mon = add('monitor'); power(mon);
  const projetor = add('projetor'); power(projetor);
  const mesa = add('mesa-som'); power(mesa);
  const gravador = add('gravador-audio'); power(gravador);
  const amb = add('mic-amb');

  link(camMirror, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  link(camFixa, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');
  link(pc, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(dist, 'out-hdmi-2', projetor, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  link(paTeatro, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  link(mesa, 'out-xlr-2', gravador, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// C12: podcast. Switcher com encoder integrado, mesa digital com 4 saídas: programa, IFB do
// apresentador, amplificador dos fones e gravador de áudio.
export function referenceC12() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-encoder'); power(sw);
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const mon = add('monitor'); power(mon);
  const mesa = add('mesa-digital-16'); power(mesa);
  const ifbTx = add('ifb-tx'); power(ifbTx);
  const ifbRx = add('ifb-rx'), pil = add('pilhas'), foneIfb = add('fone');
  const amp = add('amp-fone-rack'); power(amp);
  const fone1 = add('fone'), fone2 = add('fone');
  const gravador = add('gravador-audio'); power(gravador);

  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  const lapel1 = add('mic-lapela'), lapel2 = add('mic-lapela'), headset = add('mic-headset');
  link(lapel1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(lapel2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', ifbTx, 'in-xlr-1', 'xlr');
  link(ifbTx, 'out-rf-1', ifbRx, 'in-rf-1', 'rf');
  link(pil, 'out-pilha-1', ifbRx, 'in-pilha-1', 'pilha');
  link(ifbRx, 'out-fone-1', foneIfb, 'in-fone-1', 'fone');
  link(mesa, 'out-xlr-3', amp, 'in-xlr-1', 'xlr');
  link(amp, 'out-fone-1', fone1, 'in-fone-1', 'fone'); link(amp, 'out-fone-2', fone2, 'in-fone-1', 'fone');
  link(mesa, 'out-xlr-4', gravador, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C12: PC com placa HDMI no corte, mesa analógica + distribuidor de áudio:
// programa por USB no PC e uma cópia da master para IFB, amplificador e gravador.
export function alternativeC12() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const capHdmi = add('cap-hdmi'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const mon = add('monitor'); power(mon);
  const mesa = add('mesa-som'); power(mesa);
  const dist = add('dist-audio'); power(dist);
  const ifbTx = add('ifb-tx'); power(ifbTx);
  const ifbRx = add('ifb-rx'), pil = add('pilhas'), foneIfb = add('fone');
  const amp = add('amp-fone-rack'); power(amp);
  const fone1 = add('fone'), fone2 = add('fone');
  const gravador = add('gravador-audio'); power(gravador);

  link(camPtz, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  const lapel1 = add('mic-lapela'), lapel2 = add('mic-lapela'), headset = add('mic-headset');
  link(lapel1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(lapel2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  link(mesa, 'out-xlr-1', dist, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-1', ifbTx, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-3', gravador, 'in-xlr-1', 'xlr');
  link(ifbTx, 'out-rf-1', ifbRx, 'in-rf-1', 'rf');
  link(pil, 'out-pilha-1', ifbRx, 'in-pilha-1', 'pilha');
  link(ifbRx, 'out-fone-1', foneIfb, 'in-fone-1', 'fone');
  link(amp, 'out-fone-1', fone1, 'in-fone-1', 'fone'); link(amp, 'out-fone-2', fone2, 'in-fone-1', 'fone');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

Object.assign(REFERENCES, {
  'c1-esports': referenceC1,
  'c2-aula-magna': referenceC2,
  'c3-feira-negocios': referenceC3,
  'c4-show-acustico': referenceC4,
  'c5-podcast-plateia': referenceC5,
  'c6-treinamento-encoder': referenceC6,
  ...REFERENCES_C4, ...REFERENCES_C5, ...REFERENCES_C6, ...REFERENCES_C7,
  'c7-telejornal-gc': referenceC7,
  'c8-festival-led': referenceC8,
  'c9-movel-esportiva': referenceC9,
  'c10-externa-4g': referenceC10,
  'c11-formatura-telao': referenceC11,
  'c12-podcast-ifb': referenceC12,
});

Object.assign(ALTERNATIVES, {
  'c1-esports': alternativeC1,
  'c2-aula-magna': alternativeC2,
  'c3-feira-negocios': alternativeC3,
  'c4-show-acustico': alternativeC4,
  'c5-podcast-plateia': alternativeC5,
  'c6-treinamento-encoder': alternativeC6,
  ...ALTERNATIVES_C4, ...ALTERNATIVES_C5, ...ALTERNATIVES_C6, ...ALTERNATIVES_C7,
  'c7-telejornal-gc': alternativeC7,
  'c8-festival-led': alternativeC8,
  'c9-movel-esportiva': alternativeC9,
  'c10-externa-4g': alternativeC10,
  'c11-formatura-telao': alternativeC11,
  'c12-podcast-ifb': alternativeC12,
});
