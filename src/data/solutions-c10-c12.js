// Soluções de referência e alternativas da campanha C10–C12, extraídas de
// eddy/homologacao-expansao:src/data/solutions.js (referenceC10–C12 e alternativeC10–C12).
// Mesmo formato das referências já presentes em solutions.js: devices com posição zero
// e cabos com id estável. Todos os equipamentos/portas vêm do catálogo da main.
// Módulo isolado: não altera o mapa REFERENCES existente; o integrador decide como registrá-lo.

function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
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

export const REFERENCES_C10_C12 = {
  'c10-externa-4g': referenceC10,
  'c11-formatura-telao': referenceC11,
  'c12-podcast-ifb': referenceC12
};

export const ALTERNATIVES_C10_C12 = {
  'c10-externa-4g': alternativeC10,
  'c11-formatura-telao': alternativeC11,
  'c12-podcast-ifb': alternativeC12
};
