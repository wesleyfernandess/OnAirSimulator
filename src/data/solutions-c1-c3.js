// Soluções de referência C1–C3 portadas de eddy/homologacao-expansao sem alteração de montagem.
// Auditoria de catálogo: cam-pov, cam-ptz, cam-fixa, switcher-hdmi-8, switcher, dist-hdmi,
// tv-retorno, servidor-playback, rx-4ch, mesa-som, dist-audio, caixa-ativa, subwoofer,
// amp-fone, fone, mic-headset, mic-amb, mic-sf, pilhas, notebook, monitor, tripe, regua,
// local-tomada, local-tomada-palco, local-internet e local-telao existem na main com as mesmas
// portas e roles; nenhum equipamento precisou ser inventado ou substituído.

function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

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

export const REFERENCES_C1_C3 = {
  'c1-esports': referenceC1,
  'c2-aula-magna': referenceC2,
  'c3-feira-negocios': referenceC3
};
