// Referências e alternativas de C22–C24 extraídas de eddy/homologacao-expansao
// (solutions-campaign5.js), módulo isolado. Mesmo formato de solutions.js: cada
// função devolve { devices, cables } com posições zero e ids de cabo estáveis.
// Só usa equipamentos, portas e tipos de cabo existentes no catálogo da main.
// Nenhuma especificação nova foi inventada. briefings.js e solutions.js intactos.

// Referências e alternativas da campanha C19–C24.
// Mesmo formato de solutions.js: cada função devolve { devices, cables } com
// posições zero (a bancada posiciona) e ids de cabo estáveis.
// Só usa equipamentos, portas e tipos de cabo que já existem no catálogo.
function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// C22: desfile. Câmera cinema e PTZ no switcher híbrido, playback dos patrocinadores,
// LED com o programa e PA (2 caixas + sub) alimentado por distribuidor de áudio.
export function referenceC22() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(palco, 'out-ac-4', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-1', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r3, 'in-ac-1', 'ac');
  const slots = [...[1, 2, 3].map(i => [palco, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`]), [tomada, 'out-ac-3']];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camCine = add('cam-cinema'), lente = add('lente'); add('tripe'); power(camCine);
  link(lente, 'out-lente-1', camCine, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const led = add('painel-led'); power(led);
  const playback = add('servidor-playback'); power(playback);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-digital-16'); power(mesa);
  const distAudio = add('dist-audio'); power(distAudio);
  const caixa1 = add('caixa-ativa'), caixa2 = add('caixa-ativa'), sub = add('subwoofer');
  [caixa1, caixa2, sub].forEach(power);

  link(camCine, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(playback, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', led, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const lapel = add('mic-lapela'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distAudio, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-1', caixa1, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-2', caixa2, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C22: mesa SDI com distribuidor; conversores levam a POV, o playback
// e o LED. O PA usa mesa analógica e o mesmo distribuidor de áudio.
export function alternativeC22() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [...[1, 2, 3, 4].map(i => [palco, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi'); power(sw);
  const da = add('da-sdi'); power(da);
  const convOut = add('conv-sdi-hdmi'); power(convOut);
  const convPov = add('conv-hdmi-sdi'); power(convPov);
  const convPlay = add('conv-hdmi-sdi'); power(convPlay);
  const enc = add('encoder-sdi'); power(enc);
  const camCine = add('cam-cinema'), lente = add('lente'); add('tripe'); power(camCine);
  link(lente, 'out-lente-1', camCine, 'in-lente-1', 'lente');
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const led = add('painel-led'); power(led);
  const playback = add('servidor-playback'); power(playback);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-som'); power(mesa);
  const distAudio = add('dist-audio'); power(distAudio);
  const caixa1 = add('caixa-ativa'), caixa2 = add('caixa-ativa'), sub = add('subwoofer');
  [caixa1, caixa2, sub].forEach(power);

  link(camCine, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camPov, 'out-hdmi-1', convPov, 'in-hdmi-1', 'hdmi');
  link(convPov, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(playback, 'out-hdmi-1', convPlay, 'in-hdmi-1', 'hdmi');
  link(convPlay, 'out-sdi-1', sw, 'in-sdi-3', 'sdi');
  link(sw, 'out-sdi-1', da, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-1', convOut, 'in-sdi-1', 'sdi');
  link(convOut, 'out-hdmi-1', led, 'in-hdmi-1', 'hdmi');
  link(da, 'out-sdi-2', enc, 'in-sdi-1', 'sdi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-2', mon, 'in-sdi-1', 'sdi');

  const lapel = add('mic-lapela'), amb = add('mic-amb');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distAudio, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-1', caixa1, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-2', caixa2, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// C23: feira agro externa. Gerador + modem 4G, broadcast longe em SDI, PTZ no palco,
// LED com o programa e PA com duas caixas e subwoofer.
export function referenceC23() {
  const { devices, cables, add, link } = makeReference();
  const gerador = add('gerador'), modem = add('modem-4g');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(gerador, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(gerador, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(gerador, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`]), [gerador, 'out-ac-4']];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camBcast = add('cam-broadcast'); add('tripe'); power(camBcast);
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const led = add('painel-led'); power(led);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-digital-16'); power(mesa);
  const distAudio = add('dist-audio'); power(distAudio);
  const caixa1 = add('caixa-ativa'), caixa2 = add('caixa-ativa'), sub = add('subwoofer');
  [caixa1, caixa2, sub].forEach(power);
  const rx = add('rx-4ch'); power(rx);
  power(modem);

  link(camBcast, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-1', led, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', modem, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const tx = add('mic-sf'), pil = add('pilhas'), amb = add('mic-amb');
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
  link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distAudio, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-1', caixa1, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-2', caixa2, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C23: mesa SDI com distribuidor, POV convertida para SDI, gerador de 8
// tomadas e roteador de bonding como link. O PA usa mesa analógica e distribuidor.
export function alternativeC23() {
  const { devices, cables, add, link } = makeReference();
  const gerador = add('gerador-8'), modem = add('modem-bonding');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(gerador, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(gerador, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(gerador, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`]), ...[4, 5, 6, 7, 8].map(i => [gerador, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi'); power(sw);
  const da = add('da-sdi'); power(da);
  const convOut = add('conv-sdi-hdmi'); power(convOut);
  const convPov = add('conv-hdmi-sdi'); power(convPov);
  const enc = add('encoder-sdi'); power(enc);
  const camBcast = add('cam-broadcast'); add('tripe'); power(camBcast);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const led = add('painel-led'); power(led);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-digital-12'); power(mesa);
  const distAudio = add('dist-audio'); power(distAudio);
  const caixa1 = add('caixa-ativa'), caixa2 = add('caixa-ativa'), sub = add('subwoofer');
  [caixa1, caixa2, sub].forEach(power);
  const rx = add('rx-4ch'); power(rx);
  power(modem);

  link(camBcast, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camPov, 'out-hdmi-1', convPov, 'in-hdmi-1', 'hdmi');
  link(convPov, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(sw, 'out-sdi-1', da, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-1', convOut, 'in-sdi-1', 'sdi');
  link(convOut, 'out-hdmi-1', led, 'in-hdmi-1', 'hdmi');
  link(da, 'out-sdi-2', enc, 'in-sdi-1', 'sdi');
  link(enc, 'out-rj45-1', modem, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-2', mon, 'in-sdi-1', 'sdi');

  const tx = add('mic-sf'), pil = add('pilhas'), amb = add('mic-amb');
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha');
  link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distAudio, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-1', caixa1, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-2', caixa2, 'in-xlr-1', 'xlr');
  link(distAudio, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// C24: culto de Natal. Três câmeras, telão com o programa, feed do PA da paróquia,
// dois shotguns no coral, lapela do solista e ambiente da congregação.
export function referenceC24() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const telao = add('local-telao'), pa = add('local-mesa-pa');
  const slots = [...[1, 2, 3].map(i => [tomada, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [palco, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camFixa = add('cam-fixa'); add('tripe'); power(camFixa);
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-digital-24'); power(mesa);

  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const sg1 = add('mic-shotgun'), sg2 = add('mic-shotgun'), lapel = add('mic-lapela'), amb = add('mic-amb');
  link(pa, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(sg1, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(sg2, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-5', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C24: PC com capturas SDI + HDMI, distribuidor HDMI para telão e encoder,
// mesa digital de 16 canais com o feed do PA, dois shotguns, lapela e ambiente.
export function alternativeC24() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const telao = add('local-telao'), pa = add('local-mesa-pa');
  const r1 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-2'], [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [palco, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const capSdi = add('cap-sdi'); link(capSdi, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi'); link(capHdmi, 'out-pcie-1', pc, 'in-pcie-2', 'pcie');
  const camFixa = add('cam-fixa'); add('tripe'); power(camFixa);
  const camPtz = add('cam-ptz'); add('tripe'); power(camPtz);
  const camPov = add('cam-pov'); add('tripe'); power(camPov);
  const dist = add('dist-hdmi'); power(dist);
  const enc = add('encoder-hdmi'); power(enc);
  const mon = add('monitor'); power(mon);
  const mesa = add('mesa-digital-16'); power(mesa);

  link(camFixa, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(camPov, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');
  link(camPtz, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  link(pc, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const sg1 = add('mic-shotgun'), sg2 = add('mic-shotgun'), lapel = add('mic-lapela'), amb = add('mic-amb');
  link(pa, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(sg1, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(sg2, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-5', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

export const REFERENCES_C22_C24 = {
  'c22-desfile-moda': referenceC22,
  'c23-feira-agro': referenceC23,
  'c24-culto-natal': referenceC24
};

export const ALTERNATIVES_C22_C24 = {
  'c22-desfile-moda': alternativeC22,
  'c23-feira-agro': alternativeC23,
  'c24-culto-natal': alternativeC24
};
