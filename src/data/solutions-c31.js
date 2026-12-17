// Referência e alternativa da fase C31 (estúdio remoto com PTZ, NDI e PoE), extraídas
// de eddy/homologacao-expansao:src/data/solutions-campaign7.js (referenceC31 e
// alternativeC31). Módulo isolado: solutions.js e os módulos das outras campanhas
// permanecem intactos. Mesmo formato das referências da main: devices com posição zero
// e cabos com id estável, usando apenas ids de equipamento, portas e cabos da fonte.
//
// NOTA DE INTEGRAÇÃO: a montagem usa os itens de catálogo da expansão homologada
// (cam-ptz-ndi, conv-ndi-hdmi, conv-ndi-hdmi-4, switch-rede-poe-8, switch-rede-12 e
// a porta out-ctrl da mesa SDI), ainda não presentes no catálogo da main. O teste do
// módulo valida com uma fixture verbatim da fonte; a integração jogável depende do PR
// que leva esses itens ao catálogo. Nenhum id/porta/requisito foi inventado aqui.

function makeReference() {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// Réguas comuns às duas montagens: a sala tem três tomadas e nove aparelhos pedem AC.
function benchPower(add, link) {
  const tomada = add('local-tomada'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r3, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };
  return { tomada, net, power };
}

// Referência: câmera alimentada por PoE no switch PoE de 8 portas e decoder NDI de uma saída.
export function referenceC31() {
  const { devices, cables, add, link } = makeReference();
  const { net, power } = benchPower(add, link);

  const swPoe = add('switch-rede-poe-8'); power(swPoe);
  const cam = add('cam-ptz-ndi');
  // PoE só alimenta: não é cabo de programa.
  link(swPoe, 'out-poe-1', cam, 'in-poe-1', 'poe');

  const sw = add('switcher-sdi'); power(sw);
  // Controle PTZ sai da mesa, mas não carrega vídeo nem áudio de programa.
  link(sw, 'out-ctrl-1', cam, 'in-ctrl-1', 'ctrl');

  const dec = add('conv-ndi-hdmi'); power(dec);
  const conv = add('conv-hdmi-sdi'); power(conv);
  const enc = add('encoder-sdi'); power(enc);
  const mon = add('monitor-sdi'); power(mon);
  const rede = add('switch-rede-12'); power(rede);
  const backup = add('modem-4g'); power(backup);
  const tally = add('tally-controller'); power(tally);
  const lamp = add('tally-lamp');

  link(cam, 'out-ndi-1', dec, 'in-ndi-1', 'ndi');
  link(dec, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi');
  link(conv, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(sw, 'out-sdi-2', enc, 'in-sdi-1', 'sdi');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');
  link(enc, 'out-rj45-1', rede, 'in-rj45-1', 'rj45');
  link(rede, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(rede, 'out-rj45-2', backup, 'in-rj45-1', 'rj45');
  link(tally, 'out-tally-1', lamp, 'in-tally-1', 'tally');

  add('operador');
  add('operador-ptz');
  return { devices, cables };
}

// Alternativa: a mesma PTZ alimentada direto por AC (sem switch PoE) e um decoder NDI 4× HDMI.
// O controle PTZ e o tally continuam presentes, fora do caminho da imagem.
export function alternativeC31() {
  const { devices, cables, add, link } = makeReference();
  const { net, power } = benchPower(add, link);

  const cam = add('cam-ptz-ndi'); power(cam);
  const sw = add('switcher-sdi'); power(sw);
  link(sw, 'out-ctrl-1', cam, 'in-ctrl-1', 'ctrl');

  const dec = add('conv-ndi-hdmi-4'); power(dec);
  const conv = add('conv-hdmi-sdi'); power(conv);
  const enc = add('encoder-sdi'); power(enc);
  const mon = add('monitor-sdi'); power(mon);
  const rede = add('switch-rede-12'); power(rede);
  const backup = add('modem-4g'); power(backup);
  const tally = add('tally-controller'); power(tally);
  const lamp = add('tally-lamp');

  link(cam, 'out-ndi-1', dec, 'in-ndi-1', 'ndi');
  link(dec, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi');
  link(conv, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(sw, 'out-sdi-2', enc, 'in-sdi-1', 'sdi');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');
  link(enc, 'out-rj45-1', rede, 'in-rj45-1', 'rj45');
  link(rede, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(rede, 'out-rj45-2', backup, 'in-rj45-1', 'rj45');
  link(tally, 'out-tally-1', lamp, 'in-tally-1', 'tally');

  add('operador');
  add('operador-ptz');
  return { devices, cables };
}

export const REFERENCES_C31 = {
  'c31-estudio-ptz-remoto': referenceC31
};

export const ALTERNATIVES_C31 = {
  'c31-estudio-ptz-remoto': alternativeC31
};
