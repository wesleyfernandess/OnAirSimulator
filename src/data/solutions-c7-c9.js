// Soluções de referência da campanha C7–C9, extraídas de
// eddy/homologacao-expansao:src/data/solutions.js (referenceC7–C9).
// Módulo isolado: não altera solutions.js — o orquestrador registra REFERENCES centralmente.
// Mesmo formato das referências já presentes na main: devices com posição zero e cabos com id
// estável. Todos os equipamentos e portas abaixo existem no catálogo da main (sem spec novo).

// Construtor local com o mesmo contrato do makeReference da fonte.
function makeReference() {
  const devices = [], cables = [];
  let n = 0, c = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${c++}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// C7: telejornal. Switcher híbrido (broadcast em SDI + câmera fixa, playback e GC em HDMI),
// teleprompter recebendo o corte, áudio da mesa e encoder separado. Câmeras no palco;
// 2 réguas + 1 tomada direta na house mix.
export function referenceC7() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camBcast = add('cam-broadcast'); add('tripe');
  link(palco, 'out-ac-1', camBcast, 'in-ac-1', 'ac');
  const camFixa = add('cam-fixa'); add('tripe');
  link(palco, 'out-ac-2', camFixa, 'in-ac-1', 'ac');
  const playback = add('servidor-playback'); power(playback);
  const gc = add('gerador-caracteres'); power(gc);
  const prompter = add('teleprompter'); power(prompter);
  const mon = add('monitor-sdi'); power(mon);
  const mesa = add('mesa-som'); power(mesa);

  link(camBcast, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(playback, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', prompter, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const lapel = add('mic-lapela'), mf = add('mic-fio');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(mf, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('operador-gc');
  return { devices, cables };
}

// C8: festival. Painel de LED com o programa, câmera cinema em SDI, PA (2 caixas + sub)
// e 2 monitores de palco saindo da mesa digital por distribuidores de áudio.
export function referenceC8() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(palco, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-1', r2, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r3, 'in-ac-1', 'ac');
  const slots = [...[2, 3, 4].map(i => [palco, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]),
    [tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r3, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camCine = add('cam-cinema'), lente = add('lente'); add('tripe'); power(camCine);
  link(lente, 'out-lente-1', camCine, 'in-lente-1', 'lente');
  const camFixa = add('cam-fixa'); add('tripe'); power(camFixa);
  const led = add('painel-led'); power(led);
  const pa1 = add('caixa-ativa'), pa2 = add('caixa-ativa'), sub = add('subwoofer');
  const ret1 = add('monitor-palco'), ret2 = add('monitor-palco');
  const mesa = add('mesa-digital-16'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const amb = add('mic-amb');
  const distPa = add('dist-audio'); power(distPa);
  const distRet = add('dist-audio'); power(distRet);
  const mon = add('monitor-sdi'); power(mon);
  [pa1, pa2, sub, ret1, ret2].forEach(power);

  link(camCine, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', led, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha'); link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf'); link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distPa, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-1', pa1, 'in-xlr-1', 'xlr'); link(distPa, 'out-xlr-2', pa2, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-3', distRet, 'in-xlr-1', 'xlr');
  link(distRet, 'out-xlr-1', ret1, 'in-xlr-1', 'xlr'); link(distRet, 'out-xlr-2', ret2, 'in-xlr-1', 'xlr');
  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// C9: unidade móvel. Switcher híbrido com 3 câmeras SDI, replay alimentado pela segunda
// saída SDI das câmeras broadcast/cinema, GC de placar, narração sem fio e torcida no ambiente.
export function referenceC9() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac'); link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [[tomada, 'out-ac-3'], ...[1, 2, 3, 4].map(i => [r1, `out-ac-${i}`]), ...[1, 2, 3, 4].map(i => [r2, `out-ac-${i}`])];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camBcast = add('cam-broadcast'); add('tripe'); link(palco, 'out-ac-1', camBcast, 'in-ac-1', 'ac');
  const camCine = add('cam-cinema'), lente = add('lente'); add('tripe'); link(palco, 'out-ac-2', camCine, 'in-ac-1', 'ac');
  link(lente, 'out-lente-1', camCine, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); add('tripe'); link(palco, 'out-ac-3', camPtz, 'in-ac-1', 'ac');
  const replay = add('servidor-replay'); power(replay);
  const gc = add('gerador-caracteres'); power(gc);
  const mon = add('monitor-multiview'); power(mon);
  const mesa = add('mesa-som'); power(mesa);
  const rx = add('rx-4ch'); power(rx);

  link(camBcast, 'out-sdi-1', sw, 'in-sdi-1', 'sdi'); link(camBcast, 'out-sdi-2', replay, 'in-sdi-1', 'sdi');
  link(camCine, 'out-sdi-1', sw, 'in-sdi-2', 'sdi'); link(camCine, 'out-sdi-2', replay, 'in-sdi-2', 'sdi');
  link(camPtz, 'out-sdi-1', sw, 'in-sdi-3', 'sdi');
  link(replay, 'out-sdi-1', sw, 'in-sdi-4', 'sdi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi'); link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const tx = add('mic-sf'), pil = add('pilhas'), amb = add('mic-amb');
  link(pil, 'out-pilha-1', tx, 'in-pilha-1', 'pilha'); link(tx, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr'); link(amb, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  add('operador'); add('operador-replay'); add('operador-gc'); add('cinegrafista'); add('cinegrafista');
  return { devices, cables };
}

export const REFERENCES_C7_C9 = {
  'c7-telejornal-gc': referenceC7,
  'c8-festival-led': referenceC8,
  'c9-movel-esportiva': referenceC9
};
