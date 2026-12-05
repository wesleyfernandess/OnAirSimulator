// Plantão SOS: vinte chamados de emergência com falha reproduzível.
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
    category: 'energia',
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
    category: 'vídeo',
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
    category: 'rede',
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
    category: 'áudio',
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
    category: 'comunicação',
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
    category: 'vídeo',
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
    category: 'captura',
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
    category: 'áudio',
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
    category: 'vídeo',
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
    category: 'configuração',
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

/* ---------- chamados do lote 2 (11 a 20) ---------- */

// Vídeo: corpo sem lente. A câmera só fica ativa quando a entrada obrigatória de lente recebe a lente.
function challengeMissingLens() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-mirrorless', 1, 0);
  const lente = at('lente#1', 'lente', 1, 2);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'camera-sem-lente',
    category: 'vídeo',
    title: 'Câmera sem imagem nenhuma',
    client: 'Entrevista · lente trocada no último minuto',
    symptom: 'A câmera mirrorless está ligada e o HDMI chega no corte, mas a entrada aparece preta. A lente ficou na mesa.',
    hint: 'Câmera de lente cambiável tem entrada obrigatória de lente. Sem a lente encaixada no corpo, ela não gera imagem.',
    minutes: 2,
    devices: [tomada, net, cam, lente, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', cam, 'out-hdmi-1', sw, 'in-hdmi-1'),
      link('s4', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'cam-on', label: 'Câmera funcionando', hint: 'Encaixe a lente no corpo da câmera.', test: ({ active }) => active.get('cam#1') },
      { id: 'cam-air', label: 'Imagem da câmera na internet', hint: 'Com a lente no lugar, o HDMI da câmera leva a imagem até o corte.', test: ({ air }) => air.has('cam#1') }
    ],
    fix: { wires: [plug(lente, 'out-lente-1', cam, 'in-lente-1')] }
  };
}

// Energia: a régua alimenta o corte, mas ela mesma está fora da tomada.
function challengePowerStripUnplugged() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const regua = at('regua#1', 'regua', 1, 1);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'regua-fora-da-tomada',
    category: 'energia',
    title: 'Régua apagada',
    client: 'Culto · som e corte no mesmo ponto',
    symptom: 'A câmera liga direto na tomada, mas a mesa de corte está numa régua e não acende. A tomada do local ainda tem saída livre.',
    hint: 'A régua multiplica tomadas, mas também precisa de energia. Ligue a entrada AC da régua numa saída da tomada.',
    minutes: 2,
    devices: [tomada, regua, net, cam, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', regua, 'out-ac-1', sw, 'in-ac-1'),
      link('s3', cam, 'out-hdmi-1', sw, 'in-hdmi-1'),
      link('s4', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'regua-on', label: 'Régua energizada', hint: 'A entrada AC da régua precisa receber cabo da tomada.', test: ({ active }) => active.get('regua#1') },
      { id: 'sw-on', label: 'Corte ligado', hint: 'Com a régua energizada, o corte volta a ligar.', test: ({ active }) => active.get('sw#1') },
      { id: 'cam-air', label: 'Câmera na internet', hint: 'Câmera no corte e corte na internet.', test: ({ air }) => air.has('cam#1') }
    ],
    fix: { wires: [plug(tomada, 'out-ac-2', regua, 'in-ac-1')] }
  };
}

// Áudio: mesa alimenta a live, mas o PA do salão ficou sem a saída auxiliar.
function challengePaSilent() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const mic = at('mic#1', 'mic-fio', 0, 2);
  const mesa = at('mesa#1', 'mesa-som', 1, 2);
  const caixa = at('caixa#1', 'caixa-ativa', 2, 3);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'pa-sem-som',
    category: 'áudio',
    title: 'Plateia sem som',
    client: 'Palestra · sala cheia',
    symptom: 'Quem assiste em casa ouve o palestrante, mas a plateia no salão não ouve nada. A caixa ativa está ligada.',
    hint: 'A mesa manda o programa para o corte pela saída master. Para o PA, use a outra saída XLR da mesa na entrada da caixa ativa.',
    minutes: 3,
    devices: [tomada, net, mic, mesa, caixa, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', mesa, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', tomada, 'out-ac-3', caixa, 'in-ac-1'),
      link('s4', mic, 'out-xlr-1', mesa, 'in-xlr-1'),
      link('s5', mesa, 'out-xlr-1', sw, 'in-xlr-1'),
      link('s6', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'mic-air', label: 'Microfone na internet', hint: 'O caminho mic → mesa → corte → internet precisa continuar inteiro.', test: ({ air }) => air.has('mic#1') },
      { id: 'pa-fed', label: 'PA recebendo o áudio', hint: 'Ligue a saída auxiliar XLR da mesa na entrada XLR da caixa ativa.', test: ({ fed }) => fed.has('caixa#1') }
    ],
    fix: { wires: [plug(mesa, 'out-xlr-2', caixa, 'in-xlr-1')] }
  };
}

// Captura: interface digitaliza o microfone, mas o USB não chega no computador.
function challengeInterfaceUsb() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const mic = at('mic#1', 'mic-shotgun', 0, 2);
  const iface = at('iface#1', 'interface-8', 1, 2);
  const pc = at('pc#1', 'pc', 2, 0);
  return {
    id: 'interface-sem-usb',
    category: 'áudio',
    title: 'Microfone não chega no vMix',
    client: 'Webinar · convidado já falando',
    symptom: 'O microfone está na interface e a interface acende, mas o vMix não mostra nenhum canal de áudio entrando.',
    hint: 'A interface entrega os canais digitalizados por USB. Sem o cabo USB no computador, o software não vê a interface.',
    minutes: 3,
    devices: [tomada, net, mic, iface, pc],
    cables: [
      link('s1', tomada, 'out-ac-1', iface, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', pc, 'in-ac-1'),
      link('s3', mic, 'out-xlr-1', iface, 'in-xlr-1'),
      link('s4', pc, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'mic-air', label: 'Microfone na internet', hint: 'Ligue a saída USB da interface numa entrada USB do computador.', test: ({ air }) => air.has('mic#1') },
      { id: 'pc-fed', label: 'Áudio chegando no computador', hint: 'O som precisa atravessar a interface e o cabo USB até o vMix.', test: ({ fed }) => fed.has('pc#1') }
    ],
    fix: { wires: [plug(iface, 'out-usb-1', pc, 'in-usb-1')] }
  };
}

// Captura: placa PCIe fora do slot. O motor representa o encaixe como cabo PCIe.
function challengeCaptureCardUnseated() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const cap = at('cap#1', 'cap-sdi', 2, 1);
  const pc = at('pc#1', 'pc', 3, 0);
  return {
    id: 'placa-captura-solta',
    category: 'captura',
    title: 'Placa de captura não aparece',
    client: 'Telejornal · link entrando',
    symptom: 'A câmera tem SDI até a placa e o computador está ligado, mas o vMix não lista a placa de captura.',
    hint: 'A placa PCIe precisa estar encaixada num slot do computador. Sem o encaixe PCIe, a imagem não entra no software.',
    minutes: 3,
    devices: [tomada, net, cam, cap, pc],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', pc, 'in-ac-1'),
      link('s3', cam, 'out-sdi-1', cap, 'in-sdi-1'),
      link('s4', pc, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'cam-air', label: 'Câmera no ar', hint: 'Encaixe a placa de captura num slot PCIe do computador.', test: ({ air }) => air.has('cam#1') },
      { id: 'cam-sdi', label: 'Caminho passando por SDI', hint: 'A câmera precisa seguir por SDI até a placa e pela placa até o computador.', test: ({ viaSdi }) => viaSdi.has('cam#1') }
    ],
    fix: { wires: [plug(cap, 'out-pcie-1', pc, 'in-pcie-1')] }
  };
}

// Distribuição: uma saída HDMI do corte para dois destinos. Falta a segunda saída do distribuidor.
function challengeDistributionSecondOutput() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const regua = at('regua#1', 'regua', 0, 2);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const sw = at('sw#1', 'switcher', 2, 0);
  const dist = at('dist#1', 'dist-hdmi', 3, 0);
  const mon = at('mon#1', 'monitor', 4, 0);
  const telao = at('telao#1', 'local-telao', 4, 1);
  return {
    id: 'telao-sem-programa',
    category: 'distribuição',
    title: 'Telão parado no logo',
    client: 'Congresso · abertura atrasada',
    symptom: 'O operador vê o programa no monitor, mas o telão do salão continua no logo do evento. O distribuidor está ligado.',
    hint: 'Uma saída HDMI só alimenta um destino. O distribuidor copia o programa para vários: ligue outra saída HDMI dele no telão.',
    minutes: 3,
    devices: [tomada, regua, net, cam, sw, dist, mon, telao],
    cables: [
      link('s1', tomada, 'out-ac-1', regua, 'in-ac-1'),
      link('s2', regua, 'out-ac-1', cam, 'in-ac-1'),
      link('s3', regua, 'out-ac-2', sw, 'in-ac-1'),
      link('s4', regua, 'out-ac-3', dist, 'in-ac-1'),
      link('s5', regua, 'out-ac-4', mon, 'in-ac-1'),
      link('s6', cam, 'out-hdmi-1', sw, 'in-hdmi-1'),
      link('s7', sw, 'out-hdmi-1', dist, 'in-hdmi-1'),
      link('s8', dist, 'out-hdmi-1', mon, 'in-hdmi-1'),
      link('s9', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'mon-program', label: 'Monitor mostrando o programa', hint: 'A primeira saída do distribuidor precisa continuar no monitor.', test: ({ monitorMixer }) => monitorMixer.has('mon#1') },
      { id: 'telao-program', label: 'Telão mostrando o programa', hint: 'Ligue uma saída HDMI livre do distribuidor na entrada do telão.', test: ({ screenMixer }) => screenMixer.has('telao#1') },
      { id: 'cam-air', label: 'Câmera na internet', hint: 'O caminho câmera → corte → internet precisa continuar inteiro.', test: ({ air }) => air.has('cam#1') }
    ],
    fix: { wires: [plug(dist, 'out-hdmi-2', telao, 'in-hdmi-1')] }
  };
}

// Rede: switch concentra os equipamentos, mas o uplink para o ponto do local está solto.
function challengeSwitchNoUplink() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const cam = at('cam#1', 'cam-fixa', 1, 0);
  const sw = at('sw#1', 'switcher', 2, 0);
  const switchRede = at('switch#1', 'switch-rede', 3, 1);
  return {
    id: 'switch-sem-uplink',
    category: 'rede',
    title: 'Switch sem saída',
    client: 'Workshop · transmissão para 300 inscritos',
    symptom: 'A mesa de corte está ligada no switch de rede e o switch acende, mas a live não sobe. O ponto de internet do local está livre.',
    hint: 'O switch distribui a rede para os equipamentos, mas precisa de um uplink até o ponto do local para levar o sinal embora.',
    minutes: 2,
    devices: [tomada, net, cam, sw, switchRede],
    cables: [
      link('s1', tomada, 'out-ac-1', cam, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', tomada, 'out-ac-3', switchRede, 'in-ac-1'),
      link('s4', cam, 'out-hdmi-1', sw, 'in-hdmi-1'),
      link('s5', sw, 'out-rj45-1', switchRede, 'in-rj45-1')
    ],
    checks: [
      { id: 'sw-air', label: 'Corte na internet', hint: 'Ligue a saída RJ45 do switch na entrada da internet do local.', test: ({ air }) => air.has('sw#1') },
      { id: 'cam-air', label: 'Câmera no ar', hint: 'Câmera no corte e corte na internet, passando pelo switch.', test: ({ air }) => air.has('cam#1') }
    ],
    fix: { wires: [plug(switchRede, 'out-rj45-1', net, 'in-rj45-1')] }
  };
}

// Distribuição de áudio: o distribuidor já alimenta o corte e o PA, mas o gravador de segurança ficou sem a terceira saída.
function challengeAudioDistribution() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const regua = at('regua#1', 'regua', 1, 1);
  const palco = at('palco#1', 'local-tomada-palco', 0, 3);
  const net = at('net#1', 'local-internet', 0, 1);
  const mic = at('mic#1', 'mic-fio', 0, 2);
  const mesa = at('mesa#1', 'mesa-som', 1, 2);
  const dist = at('dist#1', 'dist-audio', 2, 2);
  const caixa = at('caixa#1', 'caixa-ativa', 2, 3);
  const gravador = at('gravador#1', 'gravador-audio', 3, 2);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'audio-sem-gravacao',
    category: 'distribuição',
    title: 'PA e live, mas sem gravação',
    client: 'Show · cliente pediu o áudio do evento',
    symptom: 'A live e o PA estão com som, mas o gravador de áudio não recebe nada. O distribuidor de áudio está ligado.',
    hint: 'O distribuidor copia uma saída XLR para vários destinos. Ligue outra saída dele no gravador de áudio.',
    minutes: 3,
    devices: [tomada, regua, palco, net, mic, mesa, dist, caixa, gravador, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', regua, 'in-ac-1'),
      link('s2', regua, 'out-ac-1', mesa, 'in-ac-1'),
      link('s3', regua, 'out-ac-2', sw, 'in-ac-1'),
      link('s4', regua, 'out-ac-3', dist, 'in-ac-1'),
      link('s5', regua, 'out-ac-4', gravador, 'in-ac-1'),
      link('s6', palco, 'out-ac-1', caixa, 'in-ac-1'),
      link('s7', mic, 'out-xlr-1', mesa, 'in-xlr-1'),
      link('s8', mesa, 'out-xlr-1', dist, 'in-xlr-1'),
      link('s9', dist, 'out-xlr-1', sw, 'in-xlr-1'),
      link('s10', dist, 'out-xlr-2', caixa, 'in-xlr-1'),
      link('s11', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'mic-air', label: 'Microfone na internet', hint: 'O caminho mic → mesa → distribuidor → corte → internet precisa continuar inteiro.', test: ({ air }) => air.has('mic#1') },
      { id: 'pa-fed', label: 'PA recebendo o áudio', hint: 'Mantenha a caixa ativa ligada numa saída XLR do distribuidor.', test: ({ fed }) => fed.has('caixa#1') },
      { id: 'gravador-fed', label: 'Gravador recebendo o áudio', hint: 'Ligue outra saída XLR do distribuidor na entrada do gravador de áudio.', test: ({ fed }) => fed.has('gravador#1') }
    ],
    fix: { wires: [plug(dist, 'out-xlr-3', gravador, 'in-xlr-1')] }
  };
}

// Comunicação: o retorno IFB pareia e chega no fone, mas o receptor está sem pilha.
function challengeIfbBattery() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const net = at('net#1', 'local-internet', 0, 1);
  const mic = at('mic#1', 'mic-fio', 0, 2);
  const mesa = at('mesa#1', 'mesa-som', 1, 2);
  const tx = at('ifb#1', 'ifb-tx', 2, 2);
  const pil = at('pil#1', 'pilhas', 3, 3);
  const rx = at('rx#1', 'ifb-rx', 3, 2);
  const fone = at('fone#1', 'fone', 4, 2);
  const sw = at('sw#1', 'switcher', 2, 0);
  return {
    id: 'intercom-sem-pilha',
    category: 'comunicação',
    title: 'Apresentador não ouve o retorno',
    client: 'Conferência · bloco de perguntas',
    symptom: 'O programa está no ar e a estação IFB transmite, mas o apresentador diz que o ponto de ouvido está mudo.',
    hint: 'O receptor IFB de cinto trabalha a pilha. Sem pilha, ele não liga e o fone não recebe o retorno.',
    minutes: 2,
    devices: [tomada, net, mic, mesa, tx, pil, rx, fone, sw],
    cables: [
      link('s1', tomada, 'out-ac-1', mesa, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', sw, 'in-ac-1'),
      link('s3', tomada, 'out-ac-3', tx, 'in-ac-1'),
      link('s4', mic, 'out-xlr-1', mesa, 'in-xlr-1'),
      link('s5', mesa, 'out-xlr-1', sw, 'in-xlr-1'),
      link('s6', sw, 'out-rj45-1', net, 'in-rj45-1'),
      link('s7', mesa, 'out-xlr-2', tx, 'in-xlr-1'),
      link('s8', tx, 'out-rf-1', rx, 'in-rf-1'),
      link('s9', rx, 'out-fone-1', fone, 'in-fone-1')
    ],
    checks: [
      { id: 'rx-on', label: 'Receptor IFB ligado', hint: 'A entrada de pilha do receptor de cinto precisa receber um par de pilhas.', test: ({ active }) => active.get('rx#1') },
      { id: 'retorno-fed', label: 'Retorno chegando no fone', hint: 'Pilha no receptor, RF pareado e fone ligado na saída de fone.', test: ({ fed }) => fed.has('fone#1') }
    ],
    fix: { wires: [plug(pil, 'out-pilha-1', rx, 'in-pilha-1')] }
  };
}

// Energia: as três tomadas da house mix estão ocupadas; a câmera do palco precisa da tomada do palco.
function challengeStageOutlet() {
  const tomada = at('tomada#1', 'local-tomada', 0, 0);
  const palco = at('palco#1', 'local-tomada-palco', 0, 3);
  const net = at('net#1', 'local-internet', 0, 1);
  const ptz = at('ptz#1', 'cam-ptz', 1, 2);
  const sw = at('sw#1', 'switcher-sdi', 2, 0);
  const mon = at('mon#1', 'monitor-sdi', 4, 0);
  const mesa = at('mesa#1', 'mesa-som', 2, 3);
  const mic = at('mic#1', 'mic-fio', 3, 3);
  return {
    id: 'tomada-do-palco',
    category: 'energia',
    title: 'Câmera do palco sem energia',
    client: 'Futsal · câmera atrás da grade',
    symptom: 'A câmera PTZ está no lugar e o SDI chega no corte, mas ela não liga. As três tomadas da house mix já estão ocupadas.',
    hint: 'O local tem tomadas na frente do palco. Puxe energia da tomada do palco em vez de sobrecarregar a house mix.',
    minutes: 3,
    devices: [tomada, palco, net, ptz, sw, mon, mesa, mic],
    cables: [
      link('s1', tomada, 'out-ac-1', sw, 'in-ac-1'),
      link('s2', tomada, 'out-ac-2', mon, 'in-ac-1'),
      link('s3', tomada, 'out-ac-3', mesa, 'in-ac-1'),
      link('s4', mic, 'out-xlr-1', mesa, 'in-xlr-1'),
      link('s5', mesa, 'out-xlr-1', sw, 'in-xlr-1'),
      link('s6', ptz, 'out-sdi-1', sw, 'in-sdi-1'),
      link('s7', sw, 'out-sdi-1', mon, 'in-sdi-1'),
      link('s8', sw, 'out-rj45-1', net, 'in-rj45-1')
    ],
    checks: [
      { id: 'ptz-on', label: 'Câmera do palco ligada', hint: 'A entrada AC da câmera precisa receber cabo da tomada do palco.', test: ({ active }) => active.get('ptz#1') },
      { id: 'ptz-air', label: 'Imagem do palco na internet', hint: 'Com energia, o SDI da câmera leva a imagem até o corte e a internet.', test: ({ air }) => air.has('ptz#1') }
    ],
    fix: { wires: [plug(palco, 'out-ac-1', ptz, 'in-ac-1')] }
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
  challengeEncoderBridge(),
  challengeMissingLens(),
  challengePowerStripUnplugged(),
  challengePaSilent(),
  challengeInterfaceUsb(),
  challengeCaptureCardUnseated(),
  challengeDistributionSecondOutput(),
  challengeSwitchNoUplink(),
  challengeAudioDistribution(),
  challengeIfbBattery(),
  challengeStageOutlet()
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
    screenMixer: showing(cat, state, 'screen', 'mixer', active),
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
