// Soluções de referência F14-F16 extraídas da homologação, com o helper equivalente da main.
function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// Fase 14: entrevista de estúdio. 2 câmeras HDMI → captura; lapelas → bodypacks → receptor 4 canais → mesa.
// O apresentador ouve o programa pelo IFB: saída auxiliar da mesa alimenta o transmissor e o receptor de cinto leva o som ao fone.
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

// Fase 15: podcast com quatro participantes. 4 microfones com pedestal → mesa; master por USB ao corte,
// XLR ao gravador e auxiliar ao amplificador de fones de rack; 2 câmeras HDMI → captura.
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

// Fase 16: congresso com múltiplos retornos. Câmera do fundo por SDI e a do palco por HDMI até a mesa híbrida;
// stagebox recolhe os microfones do palco; distribuidor alimenta retornos e in-ear; terceira saída vai ao PA.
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

export const SOLUTIONS_F14_F16 = {
  'f14-entrevista': referenceF14, 'f15-podcast-4': referenceF15, 'f16-congresso': referenceF16,
};
