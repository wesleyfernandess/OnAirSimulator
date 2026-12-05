// Plantão SOS: dez chamados de emergência com falha reproduzível.
// Cada chamado entrega uma bancada JÁ MONTADA, mas com uma falha plantada (cabo solto, energia, pilha,
// caminho errado). O jogador lê o sintoma, diagnostica e corrige. Não existe sorteio: o estado inicial e a
// correção de referência são fixos, então o mesmo chamado abre sempre igual (testado em tests/sos.test.mjs).
// Nada aqui duplica equipamentos: os ids vêm de equipment.js e a validação usa o mesmo motor (graph.js).
import { CATALOG } from './equipment.js';
import {
  canConnect, computeActive, onAir, fedFromMics, reachedVia, showing, reachedThrough,
} from '../engine/graph.js';

export const SOS_MODE = {
  id: 'sos',
  title: 'Plantão SOS',
  noCareer: true
};

const at = (uid, type, col, row) => ({ uid, type, x: 24 + col * 290, y: 24 + row * 230 });
// Cabo inicial: id curto e tipo tirado da porta de saída do catálogo.
const link = (id, a, ap, b, bp) => {
  const pa = CATALOG[a.type].ports.find((p) => p.id === ap);
  if (!pa) throw new Error(`sos: porta ${a.type}.${ap} não existe`);
  return { id, from: { uid: a.uid, port: ap }, to: { uid: b.uid, port: bp }, type: pa.type };
};
// Correção de referência: só as pontas; o canConnect decide tipo, direção e porta livre.
const plug = (a, ap, b, bp) => ({ from: { uid: a.uid, port: ap }, to: { uid: b.uid, port: bp } });

/* ---------- chamados ---------- */

function challengeCamPower() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'cam-sem-energia',
    title: 'Câmera apagada',
    client: 'Culto · faltam 6 minutos',
    symptom: 'A câmera está no tripé e o cabo HDMI vai até o corte, mas ela não liga. O corte transmite normalmente.',
    hint: 'Equipamento com entrada obrigatória fica apagado até receber energia. Confira a tomada e o cabo AC do equipamento.',
    minutes: 2,
    devices: [tomada, net, cam, sw],
    cables: [
      link('s1', cam, 'out-hdmi-1', sw, 'in-hdmi-1'),
      link('s2', sw, 'out-rj45-1', net, 'in-rj45-1'),
      link('s3', tomada, 'out-ac-2', sw, 'in-ac-1')
    ],
    checks: [
      { id: 'cam-on', label: 'Câmera ligada', hint: 'A entrada AC da câmera precisa receber cabo da tomada.', test: ({ active }) => active.get('cam#1') },
      { id: 'cam-air', label: 'Imagem da câmera na internet', hint: 'Ligue a câmera e mantenha o HDMI até o corte.', test: ({ air }) => air.has('cam#1') }
    ],
    fix: { wires: [plug(tomada, 'out-ac-1', cam, 'in-ac-1')] }
  };
}

function challengeHdmiLoose() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'hdmi-solto',
    title: 'Sem imagem no corte',
    client: 'Podcast · gravando em 3 minutos',
    symptom: 'A câmera está ligada e o corte está na internet, mas o operador só vê tela preta na entrada 1.',
    hint: 'Saída HDMI só chega numa entrada HDMI. Se o cabo não estiver ligado nos dois lados, nenhuma imagem aparece.',
    minutes: 2,
    devices: [tomada, net, cam, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'cam-air', label: 'Câmera no ar', hint: 'Ligue a saída HDMI da câmera numa entrada HDMI do corte.', test: ({ air }) => air.has('cam#1') },
      { id: 'sw-air', label: 'Corte transmitindo', hint: 'O RJ45 do corte precisa continuar na internet do local.', test: ({ air }) => air.has('sw#1') }
    ],
    fix: { wires: [plug(cam, 'out-hdmi-1', sw, 'in-hdmi-1')] }
  };
}

function challengeInternetDown() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'rede-caiu',
    title: 'Live fora do ar',
    client: 'Webinar · 120 pessoas esperando',
    symptom: 'A imagem aparece no monitor do operador, mas a live caiu. O ponto de internet do local está livre.',
    hint: 'A mesa de corte só transmite quando a saída de rede dela chega no ponto de internet.',
    minutes: 2,
    devices: [tomada, net, cam, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', cam, 'out-hdmi-1', sw, 'in-hdmi-1')
    ],
    checks: [
      { id: 'sw-air', label: 'Corte na internet', hint: 'Ligue a saída RJ45 do corte na entrada RJ45 da internet do local.', test: ({ air }) => air.has('sw#1') },
      { id: 'cam-air', label: 'Câmera no ar', hint: 'A câmera precisa chegar ao corte e o corte precisa chegar na internet.', test: ({ air }) => air.has('cam#1') }
    ],
    fix: { wires: [plug(sw, 'out-rj45-1', net, 'in-rj45-1')] }
  };
}

function challengeMicMuted() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const mic = at('mic#1', 'mic-fio', 0, 2);
  const mesa = at('mesa#1', 'mesa-som', 1, 2);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'mic-mudo',
    title: 'Áudio mudo na live',
    client: 'Debate · começando agora',
    symptom: 'O microfone está na mesa e o corte recebe áudio, mas a plateia online não ouve ninguém.',
    hint: 'Microfone com fio entrega o som em XLR. Ele precisa entrar numa entrada XLR da mesa de som.',
    minutes: 3,
    devices: [tomada, net, mic, mesa, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', mesa, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', mesa, 'out-xlr-1', sw, 'in-xlr-1'),
      link('s4', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'mic-air', label: 'Microfone na internet', hint: 'Ligue o XLR do microfone numa entrada XLR da mesa de som.', test: ({ air }) => air.has('mic#1') },
      { id: 'sw-fed', label: 'Áudio chegando no corte', hint: 'O som precisa atravessar a mesa de som até a entrada XLR do corte.', test: ({ fed }) => fed.has('sw#1') }
    ],
    fix: { wires: [plug(mic, 'out-xlr-1', mesa, 'in-xlr-1')] }
  };
}

function challengeHeadphoneReturn() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const mic = at('mic#1', 'mic-fio', 0, 0);
  const mesa = at('mesa#1', 'mesa-som', 1, 0);
  const amp = at('amp#1', 'amp-fone', 2, 0);
  const fone = at('fone#1', 'fone', 3, 0);
  return {
    id: 'fone-sem-retorno',
    title: 'Convidado sem retorno',
    client: 'Podcast · convidado reclamando',
    symptom: 'O convidado fala, mas diz que não ouve nada no fone. A mesa e o amplificador estão ligados.',
    hint: 'O retorno sai da saída Aux (retorno) da mesa em XLR e entra na entrada XLR do amplificador de fones.',
    minutes: 2,
    devices: [tomada, mic, mesa, amp, fone],
    cables: [
      link('s1', tomada, 'out-ac-1', mesa, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', amp, 'in-ac-1'),
      link('s3', mic, 'out-xlr-1', mesa, 'in-xlr-1'),
      link('s4', amp, 'out-fone-1', fone, 'in-fone-1')
    ],
    checks: [
      { id: 'fone-fed', label: 'Fone recebendo retorno', hint: 'Ligue a saída Aux da mesa na entrada XLR do amplificador de fones.', test: ({ fed }) => fed.has('fone#1') }
    ],
    fix: { wires: [plug(mesa, 'out-xlr-2', amp, 'in-xlr-1')] }
  };
}

function challengeLongSdi() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const conv = at('conv#1', 'conv-hdmi-sdi', 2, 0);
  const sw = at('sw#1', 'switcher-sdi', 3, 0);
  return {
    id: 'camera-longe',
    title: 'Câmera do fundo sem sinal',
    client: 'Futsal · jogo ao vivo',
    symptom: 'A câmera do fundo da quadra está ligada, o conversor também, mas o corte SDI não recebe imagem.',
    hint: 'Câmera só tem HDMI. Perto do corte o sinal já viaja em SDI: falta o HDMI da câmera no conversor.',
    minutes: 3,
    devices: [tomada, net, cam, conv, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', conv, 'in-ac-1'),
      link('s3', tomada, 'out-ac-3', sw, 'in-ac-1'),
      link('s4', conv, 'out-sdi-1', sw, 'in-sdi-1'),
      link('s5', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'cam-air', label: 'Câmera no ar', hint: 'Ligue o HDMI da câmera na entrada HDMI do conversor.', test: ({ air }) => air.has('cam#1') },
      { id: 'cam-sdi', label: 'Caminho passando por SDI', hint: 'O conversor precisa entregar o sinal em SDI para o corte.', test: ({ viaSdi }) => viaSdi.has('cam#1') }
    ],
    fix: { wires: [plug(cam, 'out-hdmi-1', conv, 'in-hdmi-1')] }
  };
}

function challengeUsbCapture() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-pov', 0, 2);
  const cap = at('cap#1', 'cap-usb', 1, 2);
  const pc = at('pc#1', 'pc', 2, 0);
  return {
    id: 'captura-usb',
    title: 'Câmera não aparece no vMix',
    client: 'Telejornal · entrada ao vivo',
    symptom: 'A câmera POV está ligada e com HDMI na captura, mas o computador de corte não lista a fonte.',
    hint: 'A captura entrega o vídeo por USB. Sem o cabo USB no computador, a câmera não aparece no vMix.',
    minutes: 3,
    devices: [tomada, net, cam, cap, pc],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', pc, 'in-ac-1'),
      link('s3', cam, 'out-hdmi-1', cap, 'in-hdmi-1'),
      link('s4', pc, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'cam-air', label: 'Câmera no ar', hint: 'Ligue a saída USB da captura numa entrada USB do computador.', test: ({ air }) => air.has('cam#1') },
      { id: 'cam-usb', label: 'Caminho passando por USB', hint: 'O sinal da câmera precisa atravessar a captura e o cabo USB.', test: ({ viaUsb }) => viaUsb.has('cam#1') }
    ],
    fix: { wires: [plug(cap, 'out-usb-1', pc, 'in-usb-1')] }
  };
}

function challengeWirelessBattery() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const tx = at('tx#1', 'mic-sf', 0, 2);
  const pil = at('pil#1', 'pilhas', 1, 3);
  const rx = at('rx#1', 'mic-rx', 2, 2);
  const mesa = at('mesa#1', 'mesa-som', 0, 4);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'radio-sem-pilha',
    title: 'Microfone sem fio mudo',
    client: 'Formatura · discurso do patrono',
    symptom: 'O receptor está ligado e o microfone já funcionou no ensaio, mas agora ninguém ouve o orador.',
    hint: 'O transmissor de mão precisa de pilhas. Sem pilha, ele nem acende e nada chega no receptor.',
    minutes: 2,
    devices: [tomada, net, tx, pil, rx, mesa, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', rx, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', mesa, 'in-ac-1'),
      link('s3', tomada, 'out-ac-3', sw, 'in-ac-1'),
      link('s4', tx, 'out-rf-1', rx, 'in-rf-1'),
      link('s5', rx, 'out-xlr-1', mesa, 'in-xlr-1'),
      link('s6', mesa, 'out-xlr-1', sw, 'in-xlr-1'),
      link('s7', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'tx-on', label: 'Transmissor ligado', hint: 'A entrada de pilha do microfone precisa receber um par de pilhas.', test: ({ active }) => active.get('tx#1') },
      { id: 'mic-air', label: 'Microfone na internet', hint: 'Pilha no transmissor, RF no receptor, XLR na mesa e na mesa de corte.', test: ({ air }) => air.has('tx#1') }
    ],
    fix: { wires: [plug(pil, 'out-pilha-1', tx, 'in-pilha-1')] }
  };
}

function challengeMonitorDark() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const sw = at('sw#1', 'switcher', 2, 0);
  const mon = at('mon#1', 'monitor', 3, 0);
  return {
    id: 'monitor-preto',
    title: 'Monitor de programa preto',
    client: 'Culto · operador no escuro',
    symptom: 'A transmissão está no ar e o câmera confirma a imagem, mas o monitor do operador ficou preto.',
    hint: 'O monitor não gera imagem: ele mostra o que chega por HDMI. Ligue uma saída HDMI do corte nele.',
    minutes: 2,
    devices: [tomada, net, cam, sw, mon],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', tomada, 'out-ac-3', mon, 'in-ac-1'),
      link('s4', cam, 'out-hdmi-1', sw, 'in-hdmi-1'),
      link('s5', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'mon-mixer', label: 'Monitor mostrando o programa', hint: 'Ligue a saída HDMI do corte numa entrada HDMI do monitor.', test: ({ monitorMixer }) => monitorMixer.has('mon#1') }
    ],
    fix: { wires: [plug(sw, 'out-hdmi-1', mon, 'in-hdmi-1')] }
  };
}

function challengeEncoderBridge() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const sw = at('sw#1', 'switcher', 2, 0);
  const enc = at('enc#1', 'encoder-hdmi', 3, 0);
  return {
    id: 'encoder-sem-programa',
    title: 'Encoder sem programa',
    client: 'Leilão · lances online parados',
    symptom: 'O encoder está ligado e na internet, mas a live mostra a tela de espera. O corte tem imagem normalmente.',
    hint: 'O encoder não busca o sinal sozinho: o programa precisa sair do corte por HDMI e entrar no encoder.',
    minutes: 3,
    devices: [tomada, net, cam, sw, enc],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', tomada, 'out-ac-3', enc, 'in-ac-1'),
      link('s4', cam, 'out-hdmi-1', sw, 'in-hdmi-1'),
      link('s5', enc, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'cam-air', label: 'Câmera no ar', hint: 'O caminho completo é câmera → corte → encoder → internet.', test: ({ air }) => air.has('cam#1') },
      { id: 'through-enc', label: 'Programa passando pelo encoder', hint: 'Ligue a saída HDMI do corte na entrada HDMI do encoder.', test: ({ throughEncoder }) => throughEncoder.has('sw#1') }
    ],
    fix: { wires: [plug(sw, 'out-hdmi-1', enc, 'in-hdmi-1')] }
  };
}

// Ordem fixa: o chamado 1 é o mais simples e a lista cresce em variedade de diagnóstico.
export const SOS = [
  challengeCamPower(),
  challengeHdmiLoose(),
  challengeInternetDown(),
  challengeMicMuted(),
  challengeHeadphoneReturn(),
  challengeLongSdi(),
  challengeUsbCapture(),
  challengeWirelessBattery(),
  challengeMonitorDark(),
  challengeEncoderBridge()
];

export const sosById = (id) => SOS.find((c) => c.id === id) || null;
export const sosIndex = (id) => SOS.findIndex((c) => c.id === id);
export const sosCount = () => SOS.length;
export const nextSos = (id) => {
  const i = sosIndex(id);
  return i >= 0 ? SOS[i + 1] || null : null;
};

// Cópia limpa do chamado. Nunca muta a definição: cada entrada no modo começa do mesmo ponto.
export function freshSosState(challenge) {
  if (!challenge) throw new Error('Chamado inexistente');
  return {
    seq: challenge.devices.length,
    mistakes: 0,
    mistakeLog: [],
    devices: challenge.devices.map((d) => ({ ...d })),
    cables: challenge.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } }))
  };
}

// Avalia os itens do chamado com as mesmas funções puras do motor.
// Devolve o formato de `evaluate` (reqs/allOk/active/air) para a bancada reaproveitar checklist e animação.
export function evaluateSos(cat, state, challenge) {
  const active = computeActive(cat, state);
  const air = onAir(cat, state, active);
  const fed = fedFromMics(cat, state, active);
  const ctx = {
    cat, state, active, air, fed,
    viaSdi: reachedVia(cat, state, 'camera', 'sdi', active),
    viaUsb: reachedVia(cat, state, 'camera', 'usb', active),
    monitorMixer: showing(cat, state, 'monitor', 'mixer', active),
    throughEncoder: reachedThrough(cat, state, 'mixer', 'encoder', active, air)
  };
  const reqs = challenge.checks.map((item) => ({
    id: item.id,
    label: item.label,
    hint: item.hint || '',
    detail: '',
    ok: !!item.test(ctx)
  }));
  return { reqs, allOk: reqs.every((r) => r.ok), active, air, fed };
}

// Aplica a correção de referência (tirar cabos ocupando lugar errado + ligar os que faltam) usando o mesmo
// validador de conexão da bancada. Serve aos testes: se a correção não passar em canConnect, o chamado está
// inconsistente e o jogador não teria como resolver daquele jeito.
export function applySosFix(cat, state, challenge) {
  const next = {
    ...state,
    devices: state.devices.map((d) => ({ ...d })),
    cables: state.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } }))
  };
  for (const id of challenge.fix?.remove || []) next.cables = next.cables.filter((c) => c.id !== id);
  for (const pair of challenge.fix?.wires || []) {
    const res = canConnect(cat, next, pair.from, pair.to);
    if (!res.ok) throw new Error(`${challenge.id}: correção inválida (${pair.from.uid}:${pair.from.port} → ${pair.to.uid}:${pair.to.port}): ${res.msg}`);
    next.cables.push(res.cable);
  }
  return next;
}
