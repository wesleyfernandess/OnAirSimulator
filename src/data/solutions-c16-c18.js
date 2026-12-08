// Referências e alternativas da campanha C16–C18, extraídas de
// eddy/homologacao-expansao:src/data/solutions-campaign4.js (referenceC16–C18 e
// alternativeC16–C18). Módulo isolado: solutions.js e os módulos das outras campanhas
// permanecem intactos. Mesmo formato das referências da main: devices com posição zero
// e cabos com id estável, usando apenas equipamentos, portas e roles do catálogo.

function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// C16: congresso híbrido. Switcher híbrido, decoder do palestrante remoto, stagebox de 16 canais,
// mesa digital de 32, PA em duas caixas ativas com link, projetor e gravação de áudio.
export function referenceC16() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(palco, 'out-ac-1', r3, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const mirror = add('cam-mirrorless-pro'), lente = add('lente'); add('tripe'); power(mirror);
  link(lente, 'out-lente-1', mirror, 'in-lente-1', 'lente');
  const ptz = add('cam-ptz'); add('tripe'); power(ptz);
  const roteador = add('roteador'); power(roteador);
  const decoder = add('decoder-hdmi'); power(decoder);
  const slides = add('notebook'); power(slides);
  const projetor = add('projetor'); power(projetor);
  const mon = add('monitor-sdi'); power(mon);

  link(mirror, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(ptz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(roteador, 'out-rj45-1', decoder, 'in-rj45-1', 'rj45');
  link(decoder, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(slides, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', projetor, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const stage = add('stagebox-16'); power(stage);
  const podium = add('mic-pulpito'), lapel1 = add('mic-lapela'), lapel2 = add('mic-lapela'), wired = add('mic-fio'), amb = add('mic-amb');
  link(podium, 'out-xlr-1', stage, 'in-xlr-1', 'xlr');
  link(lapel1, 'out-xlr-1', stage, 'in-xlr-2', 'xlr');
  link(lapel2, 'out-xlr-1', stage, 'in-xlr-3', 'xlr');
  link(wired, 'out-xlr-1', stage, 'in-xlr-4', 'xlr');

  const mesa = add('mesa-digital-32'); power(mesa);
  for (let i = 1; i <= 4; i++) link(stage, `out-xlr-${i}`, mesa, `in-xlr-${i}`, 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-5', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  const dist = add('dist-audio'); power(dist);
  const pa1 = add('caixa-ativa-12'), pa2 = add('caixa-ativa-12');
  power(pa1); power(pa2);
  const gravador = add('gravador-audio'); power(gravador);
  link(mesa, 'out-xlr-2', dist, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr');
  link(pa1, 'out-xlr-1', pa2, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-2', gravador, 'in-xlr-1', 'xlr');

  add('operador'); add('tecnico-audio'); add('tecnico-video'); add('coordenador');
  return { devices, cables };
}

// Alternativa C16: workstation com placas SDI e HDMI, stagebox de 8 canais, mesa digital de 24,
// PA em caixas ativas simples e programa saindo por distribuidor HDMI (projetor + encoder).
export function alternativeC16() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(palco, 'out-ac-1', r3, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('workstation'); power(pc);
  const capSdi = add('cap-sdi-2'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');
  const mirror = add('cam-mirrorless-pro'), lente = add('lente'); add('tripe'); power(mirror);
  link(lente, 'out-lente-1', mirror, 'in-lente-1', 'lente');
  const ptz = add('cam-ptz'); add('tripe'); power(ptz);
  const roteador = add('roteador'); power(roteador);
  const decoder = add('decoder-hdmi'); power(decoder);
  const slides = add('notebook'); power(slides);
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi-2'); power(dist);
  const projetor = add('projetor'); power(projetor);
  const mon = add('monitor'); power(mon);

  link(mirror, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  link(ptz, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(roteador, 'out-rj45-1', decoder, 'in-rj45-1', 'rj45');
  link(decoder, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');
  link(slides, 'out-hdmi-1', capHdmi, 'in-hdmi-3', 'hdmi');
  link(pc, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', projetor, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const stage = add('stagebox-analogico'); power(stage);
  const podium = add('mic-pulpito'), lapel1 = add('mic-lapela'), lapel2 = add('mic-lapela'), wired = add('mic-fio'), amb = add('mic-amb');
  link(podium, 'out-xlr-1', stage, 'in-xlr-1', 'xlr');
  link(lapel1, 'out-xlr-1', stage, 'in-xlr-2', 'xlr');
  link(lapel2, 'out-xlr-1', stage, 'in-xlr-3', 'xlr');
  link(wired, 'out-xlr-1', stage, 'in-xlr-4', 'xlr');

  const mesa = add('mesa-digital-24'); power(mesa);
  link(stage, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(stage, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const distAudio = add('dist-audio'); power(distAudio);
  const pa1 = add('caixa-ativa'), pa2 = add('caixa-ativa');
  power(pa1); power(pa2);
  const gravador = add('gravador-audio'); power(gravador);
  link(mesa, 'out-xlr-1', distAudio, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-2', pa2, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-3', gravador, 'in-xlr-1', 'xlr');

  add('operador'); add('tecnico-audio'); add('tecnico-video'); add('coordenador');
  return { devices, cables };
}

// C17: casamento ao ar livre. Gerador de 8 tomadas, modem de bonding, switcher híbrido,
// três câmeras (cinema e mirrorless por SDI), PA em duas caixas com link e gravação de áudio.
export function referenceC17() {
  const { devices, cables, add, link } = makeReference();
  const gerador = add('gerador-8'), net = add('modem-bonding');
  const r1 = add('regua-8'), r2 = add('regua-8');
  link(gerador, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(gerador, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[gerador, 'out-ac-3'], [gerador, 'out-ac-4'], [gerador, 'out-ac-5'], [gerador, 'out-ac-6'], [gerador, 'out-ac-7'], [gerador, 'out-ac-8'],
    ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  power(net);
  const cinema = add('cam-cinema'), lente1 = add('lente'); add('tripe'); power(cinema);
  link(lente1, 'out-lente-1', cinema, 'in-lente-1', 'lente');
  const mirror = add('cam-mirrorless-pro'), lente2 = add('lente'); add('tripe'); power(mirror);
  link(lente2, 'out-lente-1', mirror, 'in-lente-1', 'lente');
  const pov = add('cam-pov'); add('monope'); power(pov);
  const mon = add('monitor-sdi'); power(mon);

  link(cinema, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(mirror, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(pov, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const mesa = add('mesa-digital-24'); power(mesa);
  const lapel1 = add('mic-lapela'), lapel2 = add('mic-lapela'), lapel3 = add('mic-lapela');
  const shotgun = add('mic-shotgun'), amb = add('mic-amb');
  link(lapel1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(lapel2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(lapel3, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-5', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  const dist = add('dist-audio'); power(dist);
  const pa1 = add('caixa-ativa-12'), pa2 = add('caixa-ativa-12');
  power(pa1); power(pa2);
  const gravador = add('gravador-audio'); power(gravador);
  link(mesa, 'out-xlr-2', dist, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr');
  link(pa1, 'out-xlr-1', pa2, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-2', gravador, 'in-xlr-1', 'xlr');

  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C17: computador de corte com placas SDI e HDMI, mesa digital de 16 canais e
// PA em caixas ativas comuns; mantém gerador próprio e modem de bonding.
export function alternativeC17() {
  const { devices, cables, add, link } = makeReference();
  const gerador = add('gerador-8'), net = add('modem-bonding');
  const r1 = add('regua-8'), r2 = add('regua-8');
  link(gerador, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(gerador, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[gerador, 'out-ac-3'], [gerador, 'out-ac-4'], [gerador, 'out-ac-5'], [gerador, 'out-ac-6'], [gerador, 'out-ac-7'], [gerador, 'out-ac-8'],
    ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const capSdi = add('cap-sdi-2'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi-2'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');
  const enc = add('encoder-hdmi'); power(enc);
  power(net);
  const cinema = add('cam-cinema'), lente1 = add('lente'); add('tripe'); power(cinema);
  link(lente1, 'out-lente-1', cinema, 'in-lente-1', 'lente');
  const mirror = add('cam-mirrorless-pro'), lente2 = add('lente'); add('tripe'); power(mirror);
  link(lente2, 'out-lente-1', mirror, 'in-lente-1', 'lente');
  const pov = add('cam-pov'); add('tripe'); power(pov);
  const mon = add('monitor'); power(mon);

  link(cinema, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  link(mirror, 'out-sdi-1', capSdi, 'in-sdi-2', 'sdi');
  link(pov, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-digital-16'); power(mesa);
  const lapel1 = add('mic-lapela'), lapel2 = add('mic-lapela'), lapel3 = add('mic-lapela');
  const shotgun = add('mic-shotgun'), amb = add('mic-amb');
  link(lapel1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(lapel2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(lapel3, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-5', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const dist = add('dist-audio'); power(dist);
  const pa1 = add('caixa-ativa'), pa2 = add('caixa-ativa');
  power(pa1); power(pa2);
  const gravador = add('gravador-audio'); power(gravador);
  link(mesa, 'out-xlr-1', dist, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-2', pa2, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-3', gravador, 'in-xlr-1', 'xlr');

  add('operador'); add('cinegrafista'); add('cinegrafista'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// C18: show de comédia. Mesa SDI, conversor para o programa, matriz HDMI (telão + encoder),
// monitor SDI direto do corte, playback/GC convertidos para SDI e áudio com PA e gravação.
export function referenceC18() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet'), telao = add('local-telao');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua'), r4 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(palco, 'out-ac-1', r3, 'in-ac-1', 'ac'); link(palco, 'out-ac-2', r4, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r4, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const convOut = add('conv-sdi-hdmi'); power(convOut);
  const matriz = add('matriz-hdmi'); power(matriz);
  const mon = add('monitor-sdi'); power(mon);

  const castCam = add('cam-broadcast'); add('tripe'); power(castCam);
  const ptz = add('cam-ptz'); add('tripe'); power(ptz);
  const cinema = add('cam-cinema'), lente = add('lente'); add('tripe'); power(cinema);
  link(lente, 'out-lente-1', cinema, 'in-lente-1', 'lente');
  const recorder = add('gravador-2ch'); power(recorder);
  link(castCam, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(castCam, 'out-sdi-2', recorder, 'in-sdi-1', 'sdi');
  link(ptz, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(cinema, 'out-sdi-1', sw, 'in-sdi-3', 'sdi');

  const playback = add('servidor-playback'); power(playback);
  const gc = add('gerador-caracteres'); power(gc);
  const convPlay = add('conv-hdmi-sdi'); power(convPlay);
  const convGc = add('conv-hdmi-sdi'); power(convGc);
  link(playback, 'out-hdmi-1', convPlay, 'in-hdmi-1', 'hdmi');
  link(convPlay, 'out-sdi-1', sw, 'in-sdi-4', 'sdi');
  link(gc, 'out-hdmi-1', convGc, 'in-hdmi-1', 'hdmi');
  link(convGc, 'out-sdi-1', sw, 'in-sdi-5', 'sdi');

  link(sw, 'out-sdi-1', convOut, 'in-sdi-1', 'sdi');
  link(convOut, 'out-hdmi-1', matriz, 'in-hdmi-1', 'hdmi');
  link(matriz, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(matriz, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-2', mon, 'in-sdi-1', 'sdi');

  const mesa = add('mesa-digital-16'); power(mesa);
  const lapel = add('mic-lapela'), tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  const shotgun = add('mic-shotgun'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
  link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  const dist = add('dist-audio'); power(dist);
  const pa1 = add('caixa-ativa'), pa2 = add('caixa-ativa');
  power(pa1); power(pa2);
  const gravador = add('gravador-audio'); power(gravador);
  link(mesa, 'out-xlr-2', dist, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-2', pa2, 'in-xlr-1', 'xlr');
  link(dist, 'out-xlr-3', gravador, 'in-xlr-1', 'xlr');

  add('operador'); add('cinegrafista'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C18: workstation com placa SDI de 8 e placa HDMI de 2; o programa sai por
// distribuidor HDMI para telão e encoder, e o áudio usa mesa digital de 12 canais.
export function alternativeC18() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet'), telao = add('local-telao');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(palco, 'out-ac-1', r3, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('workstation'); power(pc);
  const capSdi = add('cap-sdi-8'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi-2'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi-2'); power(dist);
  const mon = add('monitor'); power(mon);

  const castCam = add('cam-broadcast'); add('tripe'); power(castCam);
  const ptz = add('cam-ptz'); add('tripe'); power(ptz);
  const cinema = add('cam-cinema'), lente = add('lente'); add('tripe'); power(cinema);
  link(lente, 'out-lente-1', cinema, 'in-lente-1', 'lente');
  link(castCam, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  link(ptz, 'out-sdi-1', capSdi, 'in-sdi-2', 'sdi');
  link(cinema, 'out-sdi-1', capSdi, 'in-sdi-3', 'sdi');

  const playback = add('servidor-playback'); power(playback);
  const gc = add('gerador-caracteres'); power(gc);
  link(playback, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(gc, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');

  link(pc, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const mesa = add('mesa-digital-12'); power(mesa);
  const lapel = add('mic-lapela'), tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  const shotgun = add('mic-shotgun'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
  link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(shotgun, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');

  const distAudio = add('dist-audio'); power(distAudio);
  const pa1 = add('caixa-ativa'), pa2 = add('caixa-ativa');
  power(pa1); power(pa2);
  const gravador = add('gravador-audio'); power(gravador);
  link(mesa, 'out-xlr-1', distAudio, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-2', pa2, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-3', gravador, 'in-xlr-1', 'xlr');

  add('operador'); add('cinegrafista'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Registros do módulo. O coordenador integra em solutions.js quando aprovar o lote.
export const REFERENCES_C16_C18 = {
  'c16-congresso-hibrido': referenceC16,
  'c17-casamento-externo': referenceC17,
  'c18-comedia-clube': referenceC18,
};

export const ALTERNATIVES_C16_C18 = {
  'c16-congresso-hibrido': alternativeC16,
  'c17-casamento-externo': alternativeC17,
  'c18-comedia-clube': alternativeC18,
};
