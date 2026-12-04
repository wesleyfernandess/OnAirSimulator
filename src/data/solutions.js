// Solução de referência da Fase 1. Usada nos testes e como "setup enxuto" de comparação.
export function referenceF1() {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });

  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac'); link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const outs = [r1, r2, r3].flatMap(r => [1, 2, 3, 4].map(i => [r, `out-ac-${i}`]));
  const power = (uid) => { const [r, p] = outs.shift(); link(r, p, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-sdi'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  for (let i = 1; i <= 3; i++) { const c = add('cam-fixa'); power(c); link(c, 'out-sdi-1', cap, `in-sdi-${i}`, 'sdi'); add('tripe'); }
  const nb = add('notebook'); power(nb);
  const conv = add('conv-hdmi-sdi'); power(conv);
  link(nb, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi'); link(conv, 'out-sdi-1', cap, 'in-sdi-4', 'sdi');
  const iface = add('interface'); power(iface); link(iface, 'out-usb-1', pc, 'in-usb-1', 'usb');
  const tx = add('mic-sf'), pil = add('pilhas'), rx = add('mic-rx'); power(rx);
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(rx, 'out-xlr-1', iface, 'in-xlr-1', 'xlr');
  const mf = add('mic-fio'); link(mf, 'out-xlr-1', iface, 'in-xlr-2', 'xlr');
  const ma = add('mic-amb'); link(ma, 'out-xlr-1', iface, 'in-xlr-3', 'xlr');
  const mon = add('monitor'); power(mon); link(pc, 'out-hdmi-1', mon, 'in-hdmi-1', 'hdmi');
  link(pc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  add('operador');
  return { devices, cables };
}
