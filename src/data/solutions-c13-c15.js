// Referências e alternativas C13–C15 isoladas: recorte homologado de
// eddy/homologacao-expansao (solutions-campaign4.js). Módulo autônomo: NÃO registra em solutions.js.
// Mesmo formato: devices com posição zero e cabos com id estável; só equipamentos/portas/roles do catálogo.
// C15 usa equivalentes mais enxutos (mesa-digital-16 e gerador-caracteres) para caber também na verba profissional.

function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// C13: documentário em externa. Notebook de produção com encoder integrado, captura SDI→USB,
// monitor de campo a pilha, gravador de backup da câmera e shotgun na interface de áudio.
export function referenceC13() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const nb = add('notebook-producao'); power(nb);
  const cam = add('cam-mirrorless-pro'), lente = add('lente'); add('gimbal'); power(cam);
  link(lente, 'out-lente-1', cam, 'in-lente-1', 'lente');
  const captura = add('captura-sdi-usb');
  link(cam, 'out-sdi-1', captura, 'in-sdi-1', 'sdi');
  link(captura, 'out-usb-1', nb, 'in-usb-1', 'usb');
  const cam2 = add('cam-pov'); add('tripe'); power(cam2);
  const cap2 = add('cap-usb');
  link(cam2, 'out-hdmi-1', cap2, 'in-hdmi-1', 'hdmi');
  link(cap2, 'out-usb-1', nb, 'in-usb-3', 'usb');
  const gravador = add('gravador-sdi'); power(gravador);
  link(cam, 'out-hdmi-1', gravador, 'in-hdmi-1', 'hdmi');

  const iface = add('interface-2'); power(iface);
  const shotgun = add('mic-shotgun');
  link(shotgun, 'out-xlr-1', iface, 'in-xlr-1', 'xlr');
  link(iface, 'out-usb-1', nb, 'in-usb-2', 'usb');

  const dist = add('dist-hdmi-2'); power(dist);
  const enc = add('encoder-hdmi'); power(enc);
  link(nb, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');

  const mon = add('monitor-campo'), pil = add('pilhas');
  link(dist, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');
  link(pil, 'out-pilha-1', mon, 'in-pilha-1', 'pilha');

  add('operador'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// Alternativa C13: computador de corte com placa SDI de 2 canais e monitor HDMI no lugar do
// notebook + captura SDI→USB + monitor de campo.
export function alternativeC13() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const captura = add('cap-sdi-2');
  link(captura, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const cam = add('cam-mirrorless-pro'), lente = add('lente'); add('gimbal'); power(cam);
  link(lente, 'out-lente-1', cam, 'in-lente-1', 'lente');
  link(cam, 'out-sdi-1', captura, 'in-sdi-1', 'sdi');
  const cam2 = add('cam-pov'); add('tripe'); power(cam2);
  const conv2 = add('conv-hdmi-sdi'); power(conv2);
  link(cam2, 'out-hdmi-1', conv2, 'in-hdmi-1', 'hdmi');
  link(conv2, 'out-sdi-1', captura, 'in-sdi-2', 'sdi');
  const gravador = add('gravador-sdi'); power(gravador);
  link(cam, 'out-hdmi-1', gravador, 'in-hdmi-1', 'hdmi');

  const iface = add('interface-2'); power(iface);
  const shotgun = add('mic-shotgun');
  link(shotgun, 'out-xlr-1', iface, 'in-xlr-1', 'xlr');
  link(iface, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const enc = add('encoder-hdmi'); power(enc);
  const mon = add('monitor'); power(mon);
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  add('operador'); add('cinegrafista'); add('tecnico-audio');
  return { devices, cables };
}

// C14: cozinha ao vivo. Mesa HDMI de 12 entradas, três câmeras (PTZ, mirrorless e POV no slider),
// playback de receitas, GC de dois canais, monitor 4K e encoder separado.
export function referenceC14() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(palco, 'out-ac-1', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-12'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const ptz = add('cam-ptz'); add('tripe'); power(ptz);
  const mirror = add('cam-mirrorless'), lente = add('lente'); add('tripe'); power(mirror);
  link(lente, 'out-lente-1', mirror, 'in-lente-1', 'lente');
  const pov = add('cam-pov'); add('slider'); power(pov);
  const playback = add('servidor-playback-4'); power(playback);
  const gc = add('gerador-caracteres-2'); power(gc);
  const mon = add('monitor-4k'); power(mon);

  link(ptz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(mirror, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(pov, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(playback, 'out-hdmi-1', sw, 'in-hdmi-4', 'hdmi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-5', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-digital-12'); power(mesa);
  const lapel = add('mic-lapela'), headset = add('mic-headset'), shotgun = add('mic-shotgun'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  add('operador'); add('operador-ptz'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C14: computador de corte com placa HDMI de 8 canais, monitor de estúdio e
// playback/GC mais simples, mantendo as três câmeras e o áudio de quatro canais.
export function alternativeC14() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(palco, 'out-ac-1', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi-8'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const ptz = add('cam-ptz'); add('tripe'); power(ptz);
  const mirror = add('cam-mirrorless'), lente = add('lente'); add('tripe'); power(mirror);
  link(lente, 'out-lente-1', mirror, 'in-lente-1', 'lente');
  const pov = add('cam-pov'); add('slider'); power(pov);
  const playback = add('servidor-playback'); power(playback);
  const gc = add('gerador-caracteres'); power(gc);
  const mon = add('monitor-estudio'); power(mon);
  const enc = add('encoder-hdmi'); power(enc);

  link(ptz, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi');
  link(mirror, 'out-hdmi-1', cap, 'in-hdmi-2', 'hdmi');
  link(pov, 'out-hdmi-1', cap, 'in-hdmi-3', 'hdmi');
  link(playback, 'out-hdmi-1', cap, 'in-hdmi-4', 'hdmi');
  link(gc, 'out-hdmi-1', cap, 'in-hdmi-5', 'hdmi');
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-digital-12'); power(mesa);
  const lapel = add('mic-lapela'), headset = add('mic-headset'), shotgun = add('mic-shotgun'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(headset, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  add('operador'); add('operador-ptz'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// C15: arena de e-sports. Computador de corte com placa HDMI de 8 e placa SDI de 8, quatro game
// feeds, câmeras broadcast/PTZ/POV, replay, GC, LED, in-ear, intercom e tally.
export function referenceC15() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua'), r4 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(palco, 'out-ac-1', r3, 'in-ac-1', 'ac'); link(palco, 'out-ac-2', r4, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r4, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const capHdmi = add('cap-hdmi-8'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capSdi = add('cap-sdi-8'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');

  const games = [add('pc-jogo'), add('pc-jogo'), add('pc-jogo'), add('pc-jogo')];
  games.forEach((g, i) => { power(g); link(g, 'out-hdmi-1', capHdmi, `in-hdmi-${i + 1}`, 'hdmi'); });

  const castCam = add('cam-broadcast'); add('tripe'); power(castCam);
  const ptz = add('cam-ptz'); add('tripe'); power(ptz);
  const pov = add('cam-pov'); add('tripe'); power(pov);
  const replay = add('servidor-replay-4'); power(replay);
  const gc = add('gerador-caracteres'); power(gc);
  const led = add('painel-led'); power(led);
  const dist = add('dist-hdmi'); power(dist);
  const enc = add('encoder-hdmi'); power(enc);
  const mon = add('monitor-multiview'); power(mon);

  link(castCam, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  link(castCam, 'out-sdi-2', replay, 'in-sdi-1', 'sdi');
  link(ptz, 'out-sdi-1', capSdi, 'in-sdi-2', 'sdi');
  link(replay, 'out-sdi-1', capSdi, 'in-sdi-3', 'sdi');
  link(pov, 'out-hdmi-1', capHdmi, 'in-hdmi-5', 'hdmi');
  link(gc, 'out-hdmi-1', capHdmi, 'in-hdmi-6', 'hdmi');

  link(pc, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(dist, 'out-hdmi-2', led, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-digital-16'); power(mesa);
  const head1 = add('mic-headset'), head2 = add('mic-headset'), amb = add('mic-amb'), shotgun = add('mic-shotgun');
  link(head1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(head2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const iem = add('sistema-in-ear-2'); power(iem);
  link(mesa, 'out-xlr-2', iem, 'in-xlr-1', 'xlr');
  const rx1 = add('receptor-iem'), pil1 = add('pilhas');
  const rx2 = add('receptor-iem'), pil2 = add('pilhas');
  link(iem, 'out-rf-1', rx1, 'in-rf-1', 'rf'); link(pil1, 'out-pilha-1', rx1, 'in-pilha-1', 'pilha');
  link(iem, 'out-rf-2', rx2, 'in-rf-1', 'rf'); link(pil2, 'out-pilha-1', rx2, 'in-pilha-1', 'pilha');

  power(add('intercom-central'));
  power(add('tally-controller'));

  add('operador'); add('operador-replay'); add('operador-gc'); add('tecnico-audio'); add('tecnico-video'); add('coordenador');
  return { devices, cables };
}

// Alternativa C15: mesa HDMI de 12 entradas no corte. O game feed entra direto em HDMI; a câmera
// broadcast passa por distribuidor SDI (replay + conversor HDMI) e o programa sai por distribuidor
// HDMI para encoder e LED.
export function alternativeC15() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua'), r4 = add('regua'), r5 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac'); link(tomada, 'out-ac-3', r5, 'in-ac-1', 'ac');
  link(palco, 'out-ac-1', r3, 'in-ac-1', 'ac'); link(palco, 'out-ac-2', r4, 'in-ac-1', 'ac');
  const slots = [[palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r4, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r5, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-12'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi-8'); power(dist);
  const mon = add('monitor'); power(mon);

  const games = [add('pc-jogo'), add('pc-jogo'), add('pc-jogo'), add('pc-jogo')];
  games.forEach((g, i) => { power(g); link(g, 'out-hdmi-1', sw, `in-hdmi-${i + 1}`, 'hdmi'); });

  const castCam = add('cam-broadcast'); add('tripe'); power(castCam);
  const ptz = add('cam-ptz'); add('tripe'); power(ptz);
  const pov = add('cam-pov'); add('tripe'); power(pov);
  const da = add('da-sdi'); power(da);
  const conv = add('conv-sdi-hdmi'); power(conv);
  const replay = add('servidor-replay-4'); power(replay);
  const gc = add('gerador-caracteres'); power(gc);
  const led = add('painel-led'); power(led);

  link(castCam, 'out-sdi-1', da, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-1', replay, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-2', conv, 'in-sdi-1', 'sdi');
  link(conv, 'out-hdmi-1', sw, 'in-hdmi-9', 'hdmi');
  link(ptz, 'out-hdmi-1', sw, 'in-hdmi-5', 'hdmi');
  link(pov, 'out-hdmi-1', sw, 'in-hdmi-6', 'hdmi');
  link(replay, 'out-hdmi-1', sw, 'in-hdmi-7', 'hdmi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-8', 'hdmi');

  link(sw, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(dist, 'out-hdmi-2', led, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-digital-16'); power(mesa);
  const head1 = add('mic-headset'), head2 = add('mic-headset'), amb = add('mic-amb'), shotgun = add('mic-shotgun');
  link(head1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(head2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  const iem = add('sistema-in-ear-2'); power(iem);
  link(mesa, 'out-xlr-2', iem, 'in-xlr-1', 'xlr');
  const rx1 = add('receptor-iem'), pil1 = add('pilhas');
  const rx2 = add('receptor-iem'), pil2 = add('pilhas');
  link(iem, 'out-rf-1', rx1, 'in-rf-1', 'rf'); link(pil1, 'out-pilha-1', rx1, 'in-pilha-1', 'pilha');
  link(iem, 'out-rf-2', rx2, 'in-rf-1', 'rf'); link(pil2, 'out-pilha-1', rx2, 'in-pilha-1', 'pilha');

  power(add('intercom-central'));
  power(add('tally-controller'));

  add('operador'); add('operador-replay'); add('operador-gc'); add('tecnico-audio'); add('tecnico-video'); add('coordenador');
  return { devices, cables };
}
export const REFERENCES_C13_C15 = {
  'c13-documentario-campo': referenceC13,
  'c14-cozinha-ao-vivo': referenceC14,
  'c15-arena-esports-2': referenceC15,
};

export const ALTERNATIVES_C13_C15 = {
  'c13-documentario-campo': alternativeC13,
  'c14-cozinha-ao-vivo': alternativeC14,
  'c15-arena-esports-2': alternativeC15,
};
