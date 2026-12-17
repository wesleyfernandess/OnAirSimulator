// Soluções de referência e alternativas da campanha C4–C6, extraídas de
// eddy/homologacao-expansao:src/data/solutions.js (referenceC4–C6 e alternativeC4–C6).
// Mesmo formato das referências já presentes em solutions.js: devices com posição zero
// e cabos com id estável. Todos os equipamentos/portas vêm do catálogo da main.

// Construtor local com o mesmo contrato do makeReference da fonte.
function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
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

export const REFERENCES_C4_C6 = {
  'c4-show-acustico': referenceC4, 'c5-podcast-plateia': referenceC5, 'c6-treinamento-encoder': referenceC6
};

export const ALTERNATIVES_C4_C6 = {
  'c4-show-acustico': alternativeC4, 'c5-podcast-plateia': alternativeC5, 'c6-treinamento-encoder': alternativeC6
};
