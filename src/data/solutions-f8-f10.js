// Soluções de referência F8-F10 extraídas da homologação, com o helper equivalente da main.
function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

export function referenceF8() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const outs = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = outs.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 2; i++) { const c = add(i === 1 ? 'cam-fixa' : 'cam-ptz'); power(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe'); }
  const ptzCtrl = add('controlador-ptz'); power(ptzCtrl);
  link(ptzCtrl, 'out-rj45-ctrl', devices.find((d) => d.type === 'cam-ptz').uid, 'in-rj45-ctrl', 'rj45');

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
  for (let i = 1; i <= 5; i++) { const m = add('mic-fio'); link(m, 'out-xlr-1', mesa, `in-xlr-${i}`, 'xlr'); }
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

export const SOLUTIONS_F8_F10 = {
  'f8-camara': referenceF8, 'f9-telejornal': referenceF9, 'f10-debate': referenceF10,
};
