// Soluções de referência F11-F13 extraídas da homologação, com o helper equivalente da main.
function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// Fase 11: formatura no teatro. PA do teatro já mixado: a produção pega a saída auxiliar em XLR.
// Vídeo: 3 câmeras SDI (fundo, palco e plateia) → captura no computador de corte.
// Áudio: PA + ambiente → mesa → USB do corte; master em XLR para o gravador e auxiliar para o fone.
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

// Fase 12: leilão ao vivo. 2 microfones sem fio, ambiente para a plateia, PA para o salão e GC com lote/lance.
// Vídeo: 2 câmeras HDMI perto da house mix → captura; GC por captura USB; programa → internet.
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

// Fase 13: casamento no jardim. Lapela → bodypack → receptor 4 canais, mão do celebrante no mesmo receptor,
// ambiente para a plateia e gravador de áudio fora da live. 2 câmeras HDMI → captura.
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

export const SOLUTIONS_F11_F13 = {
  'f11-formatura': referenceF11, 'f12-leilao': referenceF12, 'f13-casamento': referenceF13,
};
