// Referências e alternativas do lote C25–C30.
// Cada montagem usa apenas equipamentos, portas e cabos que já existem no catálogo.
// As duas montagens de cada fase passam em todos os requisitos, cabem na verba e fazem 3 estrelas
// contra o custo da referência. O coordenador integra estes mapas em solutions.js.

function makeReference() {
  const devices = [], cables = [];
  let n = 0;
  const add = (type) => { const uid = `${type}#${++n}`; devices.push({ uid, type, x: 0, y: 0 }); return uid; };
  const link = (fu, fp, tu, tp, type) => cables.push({ id: `r${cables.length}`, from: { uid: fu, port: fp }, to: { uid: tu, port: tp }, type });
  return { devices, cables, add, link };
}

// C25: final de futsal. Switcher SDI de 16 entradas, quatro câmeras (POV por conversor), replay de
// quatro canais, GC de dois canais, distribuidor SDI para encoder e gravador, áudio com dois sem fio,
// ambiente, shotgun e retorno in-ear. Energia: 3 réguas na house mix e as 4 tomadas do palco.
export function referenceC25() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r3, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi-16'); power(sw);
  const enc = add('encoder-sdi'); power(enc);
  const camB = add('cam-broadcast'); power(camB); add('tripe');
  const camC = add('cam-cinema'); power(camC); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camC, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const conv = add('conv-hdmi-sdi'); power(conv);
  const replay = add('servidor-replay-4'); power(replay);
  const gc = add('gerador-caracteres-2'); power(gc);
  const mon = add('monitor-multiview'); power(mon);
  const grav = add('gravador-sdi'); power(grav);
  const mesa = add('mesa-digital-24'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const inear = add('sistema-in-ear'); power(inear);
  const da = add('da-sdi'); power(da);

  link(camB, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camC, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(camPtz, 'out-sdi-1', sw, 'in-sdi-3', 'sdi');
  link(camPov, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi');
  link(conv, 'out-sdi-1', sw, 'in-sdi-4', 'sdi');
  link(camB, 'out-sdi-2', replay, 'in-sdi-1', 'sdi');
  link(camC, 'out-sdi-2', replay, 'in-sdi-2', 'sdi');
  link(replay, 'out-sdi-1', sw, 'in-sdi-5', 'sdi');
  link(gc, 'out-sdi-1', sw, 'in-sdi-6', 'sdi');
  link(sw, 'out-sdi-1', da, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-1', enc, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-2', grav, 'in-sdi-1', 'sdi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-2', mon, 'in-sdi-1', 'sdi');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha');
  link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  const amb = add('mic-amb'), shot = add('mic-shotgun');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', inear, 'in-xlr-1', 'xlr');
  const receptor = add('receptor-iem'), pilR = add('pilhas');
  link(inear, 'out-rf-1', receptor, 'in-rf-1', 'rf');
  link(pilR, 'out-pilha-1', receptor, 'in-pilha-1', 'pilha');

  add('operador'); add('operador-replay'); add('operador-gc');
  add('cinegrafista'); add('cinegrafista'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C25: workstation com captura SDI de 8 canais e captura HDMI de 2 canais.
// O replay continua nas segundas saídas SDI; o programa sai por um distribuidor HDMI para
// encoder e gravador. Áudio entra por USB, sem switcher de hardware.
export function alternativeC25() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r3, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const ws = add('workstation'); power(ws);
  const capSdi = add('cap-sdi-8'); link(capSdi, 'out-pcie-1', ws, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi-2'); link(capHdmi, 'out-pcie-1', ws, 'in-pcie-2', 'pcie');
  const enc = add('encoder-hdmi'); power(enc);
  const camB = add('cam-broadcast'); power(camB); add('tripe');
  const camC = add('cam-cinema'); power(camC); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camC, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const replay = add('servidor-replay-4'); power(replay);
  const gc = add('gerador-caracteres-2'); power(gc);
  const mon = add('monitor-4k'); power(mon);
  const grav = add('gravador-sdi'); power(grav);
  const dist = add('dist-hdmi-2'); power(dist);
  const mesa = add('mesa-digital-24'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const inear = add('sistema-in-ear'); power(inear);

  link(camB, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  link(camC, 'out-sdi-1', capSdi, 'in-sdi-2', 'sdi');
  link(camPtz, 'out-sdi-1', capSdi, 'in-sdi-3', 'sdi');
  link(camPov, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(camB, 'out-sdi-2', replay, 'in-sdi-1', 'sdi');
  link(camC, 'out-sdi-2', replay, 'in-sdi-2', 'sdi');
  link(replay, 'out-sdi-1', capSdi, 'in-sdi-4', 'sdi');
  link(gc, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');
  link(ws, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', grav, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(ws, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');
  link(mesa, 'out-usb-1', ws, 'in-usb-1', 'usb');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha');
  link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  const amb = add('mic-amb'), shot = add('mic-shotgun');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-2', inear, 'in-xlr-1', 'xlr');
  const receptor = add('receptor-iem'), pilR = add('pilhas');
  link(inear, 'out-rf-1', receptor, 'in-rf-1', 'rf');
  link(pilR, 'out-pilha-1', receptor, 'in-pilha-1', 'pilha');

  add('operador'); add('operador-replay'); add('operador-gc');
  add('cinegrafista'); add('cinegrafista'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// C26: festival de inverno. Switcher HDMI de 12 entradas, LED por distribuidor, PA em link
// (caixa ativa de 12" -> segunda caixa), subwoofer e retorno in-ear de dois canais.
export function referenceC26() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r3, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-12'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi-2'); power(dist);
  const led = add('painel-led'); power(led);
  const mon = add('monitor-4k'); power(mon);
  const camMirror = add('cam-mirrorless-pro'); power(camMirror); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camMirror, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const mesa = add('mesa-digital-32'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const caixa1 = add('caixa-ativa-12'); power(caixa1);
  const caixa2 = add('caixa-ativa-12'); power(caixa2);
  const sub = add('subwoofer'); power(sub);
  const inear = add('sistema-in-ear-2'); power(inear);

  link(camMirror, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', led, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha');
  link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  const amb = add('mic-amb'), shot = add('mic-shotgun');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', inear, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-3', caixa1, 'in-xlr-1', 'xlr');
  link(caixa1, 'out-xlr-1', caixa2, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-4', sub, 'in-xlr-1', 'xlr');
  const rec1 = add('receptor-iem'), rec2 = add('receptor-iem'), pr1 = add('pilhas'), pr2 = add('pilhas');
  link(inear, 'out-rf-1', rec1, 'in-rf-1', 'rf');
  link(inear, 'out-rf-2', rec2, 'in-rf-1', 'rf');
  link(pr1, 'out-pilha-1', rec1, 'in-pilha-1', 'pilha');
  link(pr2, 'out-pilha-1', rec2, 'in-pilha-1', 'pilha');

  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// Alternativa C26: switcher HDMI de 8 entradas, projetor no lugar do painel de LED,
// caixas ativas comuns (sem link) em distribuidor? Não: mesa de 24 canais com quatro auxiliares.
// A segunda caixa recebe uma auxiliar própria da mesa; o retorno in-ear continua em dois mixes.
export function alternativeC26() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r3, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi-2'); power(dist);
  const projetor = add('projetor'); power(projetor);
  const mon = add('monitor-4k'); power(mon);
  const camB = add('cam-broadcast'); power(camB); add('tripe');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const mesa = add('mesa-digital-24'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const caixa1 = add('caixa-ativa'); power(caixa1);
  const caixa2 = add('caixa-ativa'); power(caixa2);
  const sub = add('subwoofer'); power(sub);
  const inear = add('sistema-in-ear-2'); power(inear);
  const distPa = add('dist-audio'); power(distPa);

  link(camB, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(sw, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', projetor, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha');
  link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  const amb = add('mic-amb'), shot = add('mic-shotgun');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distPa, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-1', caixa1, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-2', caixa2, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-3', sub, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-3', inear, 'in-xlr-1', 'xlr');
  const rec1 = add('receptor-iem'), rec2 = add('receptor-iem'), pr1 = add('pilhas'), pr2 = add('pilhas');
  link(inear, 'out-rf-1', rec1, 'in-rf-1', 'rf');
  link(inear, 'out-rf-2', rec2, 'in-rf-1', 'rf');
  link(pr1, 'out-pilha-1', rec1, 'in-pilha-1', 'pilha');
  link(pr2, 'out-pilha-1', rec2, 'in-pilha-1', 'pilha');

  add('operador'); add('tecnico-audio'); add('tecnico-video');
  return { devices, cables };
}

// C27: ópera com legendas. Notebook gera o texto e um distribuidor HDMI alimenta o telão
// e a TV de palco. Áudio do PA do teatro, shotgun no solista, ambiente e gravação separada.
export function referenceC27() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const paTeatro = add('local-mesa-pa'), telao = add('local-telao');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    [tomada, 'out-ac-3'],
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi-2'); power(dist);
  const notebook = add('notebook'); power(notebook);
  const tv = add('tv-retorno'); power(tv);
  const mon = add('monitor'); power(mon);
  const camMirror = add('cam-mirrorless-pro'); power(camMirror); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camMirror, 'in-lente-1', 'lente');
  const camFixa = add('cam-fixa'); power(camFixa); add('tripe');
  const mesa = add('mesa-digital-12'); power(mesa);
  const grav = add('gravador-audio'); power(grav);

  link(camMirror, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');
  link(notebook, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', tv, 'in-hdmi-1', 'hdmi');

  const shot = add('mic-shotgun'), amb = add('mic-amb');
  link(paTeatro, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', grav, 'in-xlr-1', 'xlr');

  add('operador'); add('tecnico-audio'); add('operador-vt');
  return { devices, cables };
}

// Alternativa C27: PC de corte com placa HDMI de 2 entradas e PC de projeção gerando as legendas.
// O programa sai do PC para o encoder e para o monitor; o gravador recebe a auxiliar da mesa.
export function alternativeC27() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const paTeatro = add('local-mesa-pa'), telao = add('local-telao');
  const r1 = add('regua'), r2 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    [tomada, 'out-ac-3'],
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const pc = add('pc'); power(pc);
  const cap = add('cap-hdmi-2'); link(cap, 'out-pcie-1', pc, 'in-pcie-1', 'pcie');
  const enc = add('encoder-hdmi'); power(enc);
  const pcProj = add('pc-projecao'); power(pcProj);
  const dist = add('dist-hdmi-2'); power(dist);
  const tv = add('tv-retorno'); power(tv);
  const mon = add('monitor'); power(mon);
  const camMirror = add('cam-mirrorless-pro'); power(camMirror); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camMirror, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const mesa = add('mesa-digital-12'); power(mesa);
  const grav = add('gravador-audio'); power(grav);

  link(camMirror, 'out-hdmi-1', cap, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-hdmi-1', cap, 'in-hdmi-2', 'hdmi');
  link(pc, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(pc, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');
  link(pcProj, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', telao, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', tv, 'in-hdmi-1', 'hdmi');

  const shot = add('mic-shotgun'), amb = add('mic-amb');
  link(paTeatro, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-usb-1', pc, 'in-usb-1', 'usb');
  link(mesa, 'out-xlr-1', grav, 'in-xlr-1', 'xlr');

  add('operador'); add('tecnico-audio'); add('operador-vt');
  return { devices, cables };
}

// C28: apuração eleitoral. Switcher HDMI de 12 entradas, GC de dados, playback, notebook de
// apuração, dois monitores, tally, intercom, genlock e gravador de backup.
export function referenceC28() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r3, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-12'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi'); power(dist);
  const camFixa = add('cam-fixa'); power(camFixa); add('tripe');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const mon4k = add('monitor-4k'); power(mon4k);
  const monEst = add('monitor-estudio'); power(monEst);
  const gc = add('gerador-caracteres-2'); power(gc);
  const playback = add('servidor-playback-4'); power(playback);
  const notebook = add('notebook'); power(notebook);
  const grav = add('gravador-2ch'); power(grav);
  const mesa = add('mesa-digital-12'); power(mesa);
  const tally = add('tally-controller'); power(tally);
  const intercom = add('intercom-central'); power(intercom);
  const genlock = add('genlock'); power(genlock);

  link(camFixa, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-4', 'hdmi');
  link(playback, 'out-hdmi-1', sw, 'in-hdmi-5', 'hdmi');
  link(notebook, 'out-hdmi-1', sw, 'in-hdmi-6', 'hdmi');
  link(sw, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', monEst, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-3', grav, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon4k, 'in-hdmi-1', 'hdmi');

  const head1 = add('mic-headset'), head2 = add('mic-headset'), lapel = add('mic-lapela'), amb = add('mic-amb');
  link(head1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(head2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  add('operador'); add('operador-gc'); add('tecnico-audio'); add('tecnico-video'); add('tecnico-rede');
  return { devices, cables };
}

// Alternativa C28: switcher HDMI de 8 entradas, câmera broadcast no lugar da fixa, um monitor
// principal e monitor de estúdio, mesa de 24 canais e o mesmo pacote de controle.
export function alternativeC28() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua'), r2 = add('regua'), r3 = add('regua');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-3', r3, 'in-ac-1', 'ac');
  const slots = [
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r2, `out-ac-${i}`]),
    ...[1, 2, 3, 4].map((i) => [r3, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hdmi-8'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi'); power(dist);
  const camB = add('cam-broadcast'); power(camB); add('tripe');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const mon = add('monitor'); power(mon);
  const monEst = add('monitor-estudio'); power(monEst);
  const gc = add('gerador-caracteres-2'); power(gc);
  const playback = add('servidor-playback-4'); power(playback);
  const notebook = add('notebook'); power(notebook);
  const grav = add('gravador-2ch'); power(grav);
  const mesa = add('mesa-digital-24'); power(mesa);
  const tally = add('tally-controller'); power(tally);
  const intercom = add('intercom-central'); power(intercom);
  const genlock = add('genlock'); power(genlock);

  link(camB, 'out-hdmi-1', sw, 'in-hdmi-1', 'hdmi');
  link(camPtz, 'out-hdmi-1', sw, 'in-hdmi-2', 'hdmi');
  link(camPov, 'out-hdmi-1', sw, 'in-hdmi-3', 'hdmi');
  link(gc, 'out-hdmi-1', sw, 'in-hdmi-4', 'hdmi');
  link(playback, 'out-hdmi-1', sw, 'in-hdmi-5', 'hdmi');
  link(notebook, 'out-hdmi-1', sw, 'in-hdmi-6', 'hdmi');
  link(sw, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', monEst, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-3', grav, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const head1 = add('mic-headset'), head2 = add('mic-headset'), lapel = add('mic-lapela'), amb = add('mic-amb');
  link(head1, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(head2, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(lapel, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');

  add('operador'); add('operador-gc'); add('tecnico-audio'); add('tecnico-video'); add('tecnico-rede');
  return { devices, cables };
}

// C29: formatura militar ao ar livre. Gerador de 8 tomadas, switcher SDI, duas câmeras SDI,
// projetor por conversor, áudio de púlpito/shotgun/ambiente, duas caixas ativas e gravação.
export function referenceC29() {
  const { devices, cables, add, link } = makeReference();
  const gerador = add('gerador-8'), net = add('local-internet');
  const r1 = add('regua-8'), r2 = add('regua-8');
  link(gerador, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(gerador, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [
    [gerador, 'out-ac-3'], [gerador, 'out-ac-4'], [gerador, 'out-ac-5'],
    [gerador, 'out-ac-6'], [gerador, 'out-ac-7'], [gerador, 'out-ac-8'],
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => [r2, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi'); power(sw);
  const enc = add('encoder-sdi'); power(enc);
  const da = add('da-sdi'); power(da);
  const conv = add('conv-sdi-hdmi'); power(conv);
  const camB = add('cam-broadcast'); power(camB); add('tripe');
  const camMirror = add('cam-mirrorless-pro'); power(camMirror); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camMirror, 'in-lente-1', 'lente');
  const projetor = add('projetor'); power(projetor);
  const mon = add('monitor-sdi'); power(mon);
  const grav = add('gravador-2ch'); power(grav);
  const mesa = add('mesa-digital-16'); power(mesa);
  const caixa1 = add('caixa-ativa'); power(caixa1);
  const caixa2 = add('caixa-ativa'); power(caixa2);
  // mesa digital tem quatro saídas: PGM, aux 1, aux 2 e aux 3.

  const distPa = add('dist-audio'); power(distPa);

  link(camB, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camB, 'out-sdi-2', grav, 'in-sdi-1', 'sdi');
  link(camMirror, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(sw, 'out-sdi-1', da, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-1', enc, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-2', grav, 'in-sdi-2', 'sdi');
  link(da, 'out-sdi-3', conv, 'in-sdi-1', 'sdi');
  link(conv, 'out-hdmi-1', projetor, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-2', mon, 'in-sdi-1', 'sdi');

  const podium = add('mic-pulpito'), shot = add('mic-shotgun'), amb = add('mic-amb');
  link(podium, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distPa, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-1', caixa1, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-2', caixa2, 'in-xlr-1', 'xlr');

  add('operador'); add('tecnico-audio'); add('tecnico-video'); add('cinegrafista');
  return { devices, cables };
}

// Alternativa C29: switcher híbrido, encoder HDMI, gravador SDI alimentado pela segunda saída
// da broadcast e projetor direto na segunda saída HDMI. Mesa analógica de 8 canais para o PA.
export function alternativeC29() {
  const { devices, cables, add, link } = makeReference();
  const gerador = add('gerador-8'), net = add('local-internet');
  const r1 = add('regua-8'), r2 = add('regua-8');
  link(gerador, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(gerador, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [
    [gerador, 'out-ac-3'], [gerador, 'out-ac-4'], [gerador, 'out-ac-5'],
    [gerador, 'out-ac-6'], [gerador, 'out-ac-7'], [gerador, 'out-ac-8'],
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => [r2, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-hibrido'); power(sw);
  const enc = add('encoder-hdmi'); power(enc);
  const camB = add('cam-broadcast'); power(camB); add('tripe');
  const camMirror = add('cam-mirrorless-pro'); power(camMirror); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camMirror, 'in-lente-1', 'lente');
  const projetor = add('projetor'); power(projetor);
  const mon = add('monitor-sdi'); power(mon);
  const grav = add('gravador-sdi'); power(grav);
  const mesa = add('mesa-som'); power(mesa);
  const distPa = add('dist-audio'); power(distPa);
  const caixa1 = add('caixa-ativa'); power(caixa1);
  const caixa2 = add('caixa-ativa'); power(caixa2);

  link(camB, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camB, 'out-sdi-2', grav, 'in-sdi-1', 'sdi');
  link(camMirror, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(sw, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(sw, 'out-hdmi-2', projetor, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', net, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-1', mon, 'in-sdi-1', 'sdi');

  const podium = add('mic-pulpito'), shot = add('mic-shotgun'), amb = add('mic-amb');
  link(podium, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-2', 'xlr');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', distPa, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-1', caixa1, 'in-xlr-1', 'xlr');
  link(distPa, 'out-xlr-2', caixa2, 'in-xlr-1', 'xlr');

  add('operador'); add('tecnico-audio'); add('tecnico-video'); add('cinegrafista');
  return { devices, cables };
}

// C30: grande final. Switcher SDI de 24 entradas, replay de quatro canais, GC de dois canais,
// distribuidores SDI, gravação, link redundante com bonding, IFB e pacote de controle.
export function referenceC30() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua-8'), r2 = add('regua-8');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [
    [tomada, 'out-ac-3'],
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => [r2, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const sw = add('switcher-sdi-24'); power(sw);
  const enc = add('encoder-sdi'); power(enc);
  const da = add('da-sdi'); power(da);
  const dist = add('dist-sdi-8'); power(dist);
  const camB = add('cam-broadcast'); power(camB); add('tripe');
  const camC = add('cam-cinema'); power(camC); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camC, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const conv = add('conv-hdmi-sdi'); power(conv);
  const replay = add('servidor-replay-4'); power(replay);
  const gc = add('gerador-caracteres-2'); power(gc);
  const monMv = add('monitor-multiview'); power(monMv);
  const monEst = add('monitor-estudio'); power(monEst);
  const grav = add('gravador-2ch'); power(grav);
  const mesa = add('mesa-digital-32'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const inear = add('sistema-in-ear'); power(inear);
  const modem = add('modem-bonding'); power(modem);
  const tally = add('tally-controller'); power(tally);
  const intercom = add('intercom-central'); power(intercom);
  const genlock = add('genlock'); power(genlock);

  link(camB, 'out-sdi-1', sw, 'in-sdi-1', 'sdi');
  link(camC, 'out-sdi-1', sw, 'in-sdi-2', 'sdi');
  link(camPtz, 'out-sdi-1', sw, 'in-sdi-3', 'sdi');
  link(camPov, 'out-hdmi-1', conv, 'in-hdmi-1', 'hdmi');
  link(conv, 'out-sdi-1', sw, 'in-sdi-4', 'sdi');
  link(camB, 'out-sdi-2', replay, 'in-sdi-1', 'sdi');
  link(camC, 'out-sdi-2', replay, 'in-sdi-2', 'sdi');
  link(replay, 'out-sdi-1', sw, 'in-sdi-5', 'sdi');
  link(gc, 'out-sdi-1', sw, 'in-sdi-6', 'sdi');
  link(sw, 'out-sdi-1', da, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-1', enc, 'in-sdi-1', 'sdi');
  link(da, 'out-sdi-2', dist, 'in-sdi-1', 'sdi');
  link(dist, 'out-sdi-1', monEst, 'in-sdi-1', 'sdi');
  link(dist, 'out-sdi-2', grav, 'in-sdi-2', 'sdi');
  link(enc, 'out-rj45-1', modem, 'in-rj45-1', 'rj45');
  link(sw, 'out-sdi-2', monMv, 'in-sdi-1', 'sdi');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha');
  link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  const amb = add('mic-amb'), shot = add('mic-shotgun');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-xlr-1', sw, 'in-xlr-1', 'xlr');
  link(mesa, 'out-xlr-2', inear, 'in-xlr-1', 'xlr');
  const receptor = add('receptor-iem'), pilR = add('pilhas');
  link(inear, 'out-rf-1', receptor, 'in-rf-1', 'rf');
  link(pilR, 'out-pilha-1', receptor, 'in-pilha-1', 'pilha');

  add('operador'); add('operador-replay'); add('operador-gc');
  add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  add('tecnico-video'); add('tecnico-rede'); add('coordenador');
  return { devices, cables };
}

// Alternativa C30: workstation com captura SDI de 8 canais e HDMI de 2 canais, encoder HDMI,
// link redundante no mesmo modem, IFB para o comentarista e gravação HDMI do programa.
export function alternativeC30() {
  const { devices, cables, add, link } = makeReference();
  const tomada = add('local-tomada'), palco = add('local-tomada-palco'), net = add('local-internet');
  const r1 = add('regua-8'), r2 = add('regua-8');
  link(tomada, 'out-ac-1', r1, 'in-ac-1', 'ac');
  link(tomada, 'out-ac-2', r2, 'in-ac-1', 'ac');
  const slots = [
    [tomada, 'out-ac-3'],
    [palco, 'out-ac-1'], [palco, 'out-ac-2'], [palco, 'out-ac-3'], [palco, 'out-ac-4'],
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => [r1, `out-ac-${i}`]),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => [r2, `out-ac-${i}`])
  ];
  const power = (uid) => { const [src, port] = slots.shift(); link(src, port, uid, 'in-ac-1', 'ac'); };

  const ws = add('workstation'); power(ws);
  const capSdi = add('cap-sdi-8'); link(capSdi, 'out-pcie-1', ws, 'in-pcie-1', 'pcie');
  const capHdmi = add('cap-hdmi-2'); link(capHdmi, 'out-pcie-1', ws, 'in-pcie-2', 'pcie');
  const enc = add('encoder-hdmi'); power(enc);
  const dist = add('dist-hdmi-2'); power(dist);
  const camB = add('cam-broadcast'); power(camB); add('tripe');
  const camC = add('cam-cinema'); power(camC); add('tripe');
  const lente = add('lente'); link(lente, 'out-lente-1', camC, 'in-lente-1', 'lente');
  const camPtz = add('cam-ptz'); power(camPtz); add('tripe');
  const camPov = add('cam-pov'); power(camPov); add('tripe');
  const replay = add('servidor-replay-4'); power(replay);
  const gc = add('gerador-caracteres-2'); power(gc);
  const mon = add('monitor-4k'); power(mon);
  const grav = add('gravador-2ch'); power(grav);
  const mesa = add('mesa-digital-24'); power(mesa);
  const rx = add('rx-4ch'); power(rx);
  const ifbTx = add('ifb-tx'); power(ifbTx);
  const modem = add('modem-bonding'); power(modem);
  const tally = add('tally-controller'); power(tally);
  const intercom = add('intercom-central'); power(intercom);
  const genlock = add('genlock'); power(genlock);

  link(camB, 'out-sdi-1', capSdi, 'in-sdi-1', 'sdi');
  link(camC, 'out-sdi-1', capSdi, 'in-sdi-2', 'sdi');
  link(camPtz, 'out-sdi-1', capSdi, 'in-sdi-3', 'sdi');
  link(camPov, 'out-hdmi-1', capHdmi, 'in-hdmi-1', 'hdmi');
  link(camB, 'out-sdi-2', replay, 'in-sdi-1', 'sdi');
  link(camC, 'out-sdi-2', replay, 'in-sdi-2', 'sdi');
  link(replay, 'out-sdi-1', capSdi, 'in-sdi-4', 'sdi');
  link(gc, 'out-hdmi-1', capHdmi, 'in-hdmi-2', 'hdmi');
  link(ws, 'out-hdmi-1', dist, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-1', enc, 'in-hdmi-1', 'hdmi');
  link(dist, 'out-hdmi-2', grav, 'in-hdmi-1', 'hdmi');
  link(enc, 'out-rj45-1', modem, 'in-rj45-1', 'rj45');
  link(ws, 'out-hdmi-2', mon, 'in-hdmi-1', 'hdmi');

  const tx1 = add('mic-sf'), tx2 = add('mic-sf'), pil1 = add('pilhas'), pil2 = add('pilhas');
  link(pil1, 'out-pilha-1', tx1, 'in-pilha-1', 'pilha');
  link(pil2, 'out-pilha-1', tx2, 'in-pilha-1', 'pilha');
  link(tx1, 'out-rf-1', rx, 'in-rf-1', 'rf');
  link(tx2, 'out-rf-1', rx, 'in-rf-2', 'rf');
  link(rx, 'out-xlr-1', mesa, 'in-xlr-1', 'xlr');
  link(rx, 'out-xlr-2', mesa, 'in-xlr-2', 'xlr');
  const amb = add('mic-amb'), shot = add('mic-shotgun');
  link(amb, 'out-xlr-1', mesa, 'in-xlr-3', 'xlr');
  link(shot, 'out-xlr-1', mesa, 'in-xlr-4', 'xlr');
  link(mesa, 'out-usb-1', ws, 'in-usb-1', 'usb');
  link(mesa, 'out-xlr-2', ifbTx, 'in-xlr-1', 'xlr');
  const ifbRx = add('ifb-rx'), pilIfb = add('pilhas'), fone = add('fone');
  link(ifbTx, 'out-rf-1', ifbRx, 'in-rf-1', 'rf');
  link(pilIfb, 'out-pilha-1', ifbRx, 'in-pilha-1', 'pilha');
  link(ifbRx, 'out-fone-1', fone, 'in-fone-1', 'fone');

  add('operador'); add('operador-replay'); add('operador-gc');
  add('cinegrafista'); add('cinegrafista'); add('tecnico-audio');
  add('tecnico-video'); add('tecnico-rede'); add('coordenador');
  return { devices, cables };
}

export const REFERENCES_C6 = {
  'c25-final-campeonato': referenceC25,
  'c26-festival-inverno': referenceC26,
  'c27-opera-legendas': referenceC27,
  'c28-apuracao-eleitoral': referenceC28,
  'c29-formatura-militar': referenceC29,
  'c30-final-esportiva': referenceC30
};

export const ALTERNATIVES_C6 = {
  'c25-final-campeonato': alternativeC25,
  'c26-festival-inverno': alternativeC26,
  'c27-opera-legendas': alternativeC27,
  'c28-apuracao-eleitoral': alternativeC28,
  'c29-formatura-militar': alternativeC29,
  'c30-final-esportiva': alternativeC30
};
