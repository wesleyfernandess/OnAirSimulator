// Referências e alternativas de C19–C21 extraídas de eddy/homologacao-expansao
// (solutions-campaign5.js), módulo isolado. Mesmo formato de solutions.js: cada
// função devolve { devices, cables } com posições zero e ids de cabo estáveis.
// Só usa equipamentos, portas e tipos de cabo existentes no catálogo da main.
// Nenhuma especificação nova foi inventada. briefings.js e solutions.js intactos.

function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// C19: posto de saúde. Notebook com a chamada remota alimenta o switcher e,
// por um distribuidor, a TV da sala; PTZ no paciente e POV no exame.
export function referenceC19() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const notebook = add('notebook'); power(notebook);
  const dist = add('dist-hdmi'); power(dist);
  const tv = add('tv-retorno'); power(tv);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-som'); power(mesa);

  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(notebook, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(dist, 'out-hdmi-2', tv, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-2', mon, 'in-sdi-1', 'sdi');

  const headset = add('mic-headset'), lapel = add('mic-lapela');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C19: computador de corte com captura HDMI e interface de áudio.
// A chamada remota continua indo para a TV pelo distribuidor; o PC entrega o programa ao encoder.
export function alternativeC19() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const notebook = add('notebook'); power(notebook);
  const dist = add('dist-hdmi'); power(dist);
  const tv = add('tv-retorno'); power(tv);
  const mon = add('monitor'); power(mon);
  const iface = add('interface-2'); power(iface);
  const enc = add('encoder-hdmi'); power(enc);

  link(camPtz, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', cap, 'in-hdmi-2', 'hdmi');
  link(notebook, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', cap, 'in-hdmi-3', 'hdmi');
  link(dist, 'out-hdmi-2', tv, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const headset = add('mic-headset'), lapel = add('mic-lapela');
  link(headset, 'out-xlr-1', iface, 'in-xlr-1', 'xlr');
  link(lapel, 'out-xlr-1', iface, 'in-xlr-2', 'xlr');
  link(iface, 'out-usb-1', pc, 'in-usb-1', 'usb');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// C20: aula híbrida. Computador de projeção alimenta telão e corte por distribuidor;
// câmera fixa na sala + POV no experimento; headset do professor e returno no fone.
export function referenceC20() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet'), telao = add('local-telao');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camFixa = add('cam-fixa'); add('tripe'); power(camFixa);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const proj = add('pc-projecao'); power(proj);
  const dist = add('dist-hdmi'); power(dist);
  const mon = add('monitor'); power(mon);
  const mesa = add('mesa-som'); power(mesa);
  const amp = add('amp-fone'); power(amp);
  const fone = add('fone');

  link(proj, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', sw, 'in-hdmi-1', 'hdmi');
  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const headset = add('mic-headset'), amb = add('mic-amb');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  link(amp, 'out-fone-1', fone, 'in-fone-1', 'fone');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C20: PC com captura HDMI e notebook de slides. O telão e o corte
// recebem a saída do notebook por distribuidor; o PC entrega o programa ao encoder.
export function alternativeC20() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet'), telao = add('local-telao');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const camFixa = add('cam-fixa'); add('tripe'); power(camFixa);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const notebook = add('notebook'); power(notebook);
  const dist = add('dist-hdmi'); power(dist);
  const mon = add('monitor'); power(mon);
  const mesa = add('mesa-som'); power(mesa);
  const amp = add('amp-fone'); power(amp);
  const fone = add('fone');
  const enc = add('encoder-hdmi'); power(enc);

  link(notebook, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', cap, 'in-hdmi-1', 'hdmi');
  link(camFixa, 'out-hdmi-1', cap, 'in-hdmi-2', 'hdmi');
  link(camPov, 'out-hdmi-1', cap, 'in-hdmi-3', 'hdmi');
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const headset = add('mic-headset'), amb = add('mic-amb');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  link(mesa, 'out-xlr-2', amp, 'in-xlr-1', 'xlr');
  link(amp, 'out-fone-1', fone, 'in-fone-1', 'fone');
  add('operador'); add('tecnico-audio');
  return { devices, cables };
}

// C21: leilão de arte. Broadcast no fundo em SDI, PTZ no detalhe, playback e GC
// como fontes HDMI; programa no LED e no encoder separado.
export function referenceC21() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [palco, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camBcast = add('cam-broadcast'); add('tripe'); power(camBcast);
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const led = add('painel-led'); power(led);
  const playback = add('servidor-playback'); power(playback);
  const gc = add('gerador-caracteres'); power(gc);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-digital-16'); power(mesa);

  link(camBcast, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(playback, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', led, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const lapel = add('mic-lapela'), shotgun = add('mic-shotgun'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('operador-gc'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C21: mesa HDMI de 8 entradas com conversor SDI → HDMI para a broadcast.
// Um distribuidor HDMI entrega o programa ao LED e ao encoder; o monitor fica direto na mesa.
export function alternativeC21() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [palco, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camBcast = add('cam-broadcast'); add('tripe'); power(camBcast);
  const conv = add('conv-sdi-hdmi'); power(conv);
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const led = add('painel-led'); power(led);
  const playback = add('servidor-playback'); power(playback);
  const gc = add('gerador-caracteres'); power(gc);
  const dist = add('dist-hdmi'); power(dist);
  const mon = add('monitor'); power(mon);
  const mesa = add('mesa-digital-12'); power(mesa);

  link(camBcast, 'out-sdi-1', conv, 'in-sdi-1', 'sdi');
  link(conv, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(playback, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-4', 'hdmi');
  link(sw, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', led, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const lapel = add('mic-lapela'), shotgun = add('mic-shotgun'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('operador-gc'); add('tecnico-audio');
  return { devices, cables };
}

export const REFERENCES_C19_C21 = {
  'c19-telemedicina': referenceC19,
  'c20-aula-remota': referenceC20,
  'c21-leilao-arte': referenceC21
};

export const ALTERNATIVES_C19_C21 = {
  'c19-telemedicina': alternativeC19,
  'c20-aula-remota': alternativeC20,
  'c21-leilao-arte': alternativeC21
};
