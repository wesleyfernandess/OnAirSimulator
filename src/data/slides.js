// Slides curtos de formação: 3 a 5 quadros por equipamento, desenhados em SVG simples.
// Dados puros (sem DOM): a UI em ui/slides.js só renderiza o que está aqui.
// Decisão do Wesley (2026-12-05): quadros HTML/SVG no lugar de vídeo. `video: null`
// reserva o espaço do motion (Remotion) para depois; a UI mostra "vídeo em breve".

// Tipos de desenho aceitos. Cada um vira um SVG pequeno e determinístico em ui/slides.js.
export const DRAW_TYPES = [
  'camera', 'tripod', 'monitor', 'switcher', 'capture', 'mic', 'interface',
  'mixer', 'converter', 'encoder', 'switch', 'cable', 'flow', 'power',
  'internet', 'ports', 'lens'
];

const frame = (title, text, draw) => ({ title, text, draw });

export const SLIDES = {
  camera: {
    id: 'camera',
    name: 'Câmera',
    video: null,
    frames: [
      frame('O que é', 'A câmera transforma a imagem da lente em um sinal de vídeo. É a fonte: sem ela não há imagem para cortar.', 'camera'),
      frame('O que entra', 'Energia na entrada AC (ou pilha). Lente acoplada quando o corpo não vem com lente fixa.', 'power'),
      frame('O que sai', 'HDMI em câmeras compactas; SDI em câmeras de ombro, estúdio e cinema. Saída é sempre para uma entrada do mesmo tipo.', 'ports'),
      frame('Exemplo na house mix', 'Câmera → HDMI → captura USB → computador → rede. Se a câmera ficar longe, use SDI ou um conversor ao lado dela.', 'flow')
    ]
  },
  tripod: {
    id: 'tripod',
    name: 'Tripé',
    video: null,
    frames: [
      frame('O que é', 'O tripé apoia a câmera e a mantém parada. Não transporta sinal: é equipamento de apoio.', 'tripod'),
      frame('Como usa', 'A câmera descança sobre a cabeça do tripé. Ajuste a altura e nivele antes de começar.', 'tripod'),
      frame('Sem cabo', 'Não há entrada nem saída de vídeo. O jogo só pede um tripé por câmera na bancada.', 'ports'),
      frame('Na prática', 'Câmera no tripé, cabo HDMI ou SDI saindo dela. Pedestal, monope e gimbal contam como apoio.', 'flow')
    ]
  },
  monitor: {
    id: 'monitor',
    name: 'Monitor de retorno',
    video: null,
    frames: [
      frame('O que é', 'O monitor mostra o que o operador está vendo: programa, preview ou as fontes. É a referência visual da house mix.', 'monitor'),
      frame('O que entra', 'HDMI ou SDI, conforme o modelo. Precisa de energia para acender.', 'ports'),
      frame('O que sai', 'Geralmente nada. Alguns monitores têm saída de loop para repetir a imagem em outro ponto.', 'monitor'),
      frame('Exemplo', 'Saída HDMI do computador ou da mesa de corte → entrada HDMI do monitor. O checklist confirma o que a tela mostra.', 'flow')
    ]
  },
  switcher: {
    id: 'switcher',
    name: 'Mesa de corte / switcher',
    video: null,
    frames: [
      frame('O que é', 'O switcher junta várias fontes e escolhe qual vai ao ar. Pode ser hardware ou um computador com software de corte.', 'switcher'),
      frame('O que entra', 'Várias entradas HDMI ou SDI (uma por câmera) e, se houver áudio, entradas XLR ou USB.', 'ports'),
      frame('O que sai', 'Programa em HDMI/SDI para monitor e retornos, e saída de rede para o encoder ou a internet.', 'flow'),
      frame('Atenção', 'O switcher com encoder integrado não conta como encoder separado no jogo: a transmissão dedicada protege a live se o corte reiniciar.', 'encoder')
    ]
  },
  'capture-usb': {
    id: 'capture-usb',
    name: 'Captura USB',
    video: null,
    frames: [
      frame('O que é', 'Um adaptador pequeno que transforma HDMI em USB para o computador enxergar uma câmera como se fosse webcam.', 'capture'),
      frame('O que entra', 'HDMI da câmera ou do switcher na entrada do adaptador.', 'ports'),
      frame('O que sai', 'USB para uma porta USB do computador. HDMI não encaixa direto em USB.', 'cable'),
      frame('Quando usar', 'Uma fonte, curta distância e orçamento apertado. Para várias câmeras, use uma placa PCIe.', 'flow')
    ]
  },
  'capture-pcie': {
    id: 'capture-pcie',
    name: 'Captura PCIe',
    video: null,
    frames: [
      frame('O que é', 'Placa instalada dentro do computador, com várias entradas de vídeo de uma vez.', 'capture'),
      frame('O que entra', 'Quatro, oito ou mais entradas HDMI ou SDI, dependendo do modelo.', 'ports'),
      frame('O que sai', 'O sinal entra direto no barramento do computador; na bancada, a placa repassa o sinal para o programa.', 'flow'),
      frame('Quando usar', 'Produções com várias câmeras. Com câmeras longe, prefira entradas SDI ou conversores na origem.', 'cable')
    ]
  },
  microphone: {
    id: 'microphone',
    name: 'Microfone',
    video: null,
    frames: [
      frame('O que é', 'O microfone transforma som em sinal elétrico. Com fio sai em XLR; sem fio precisa de transmissor e receptor.', 'mic'),
      frame('O que entra', 'O som da voz ou do ambiente. Microfone sem fio usa pilhas; o com fio, não.', 'power'),
      frame('O que sai', 'XLR para a mesa de som ou interface. A mesa precisa receber esse sinal para misturar.', 'ports'),
      frame('Exemplo', 'Microfone → XLR → mesa de som → USB → computador de corte → internet.', 'flow')
    ]
  },
  'audio-interface': {
    id: 'audio-interface',
    name: 'Interface de áudio',
    video: null,
    frames: [
      frame('O que é', 'A interface converte o analógico dos microfones em áudio digital para o computador.', 'interface'),
      frame('O que entra', 'Entradas XLR para microfones e energia. Modelos maiores têm mais canais.', 'ports'),
      frame('O que sai', 'USB para o computador. Ela digitaliza, mas não faz a mixagem: isso é trabalho da mesa.', 'cable'),
      frame('Diferença', 'Mesa de som mistura e tem auxiliares de retorno; interface só converte canais.', 'mixer')
    ]
  },
  'audio-mixer': {
    id: 'audio-mixer',
    name: 'Mesa de som',
    video: null,
    frames: [
      frame('O que é', 'A mesa recebe vários microfones, ajusta volume e equalização e monta a mixagem do evento.', 'mixer'),
      frame('O que entra', 'Várias entradas XLR, uma por microfone, mais energia.', 'ports'),
      frame('O que sai', 'Master XLR para o corte ou o PA, e auxiliar para retorno de fone ou in-ear.', 'flow'),
      frame('Na house mix', 'Microfone → entrada XLR da mesa → saída Master → computador. Retorno não é programa: sai pelo auxiliar.', 'cable')
    ]
  },
  converter: {
    id: 'converter',
    name: 'Conversor HDMI/SDI',
    video: null,
    frames: [
      frame('O que é', 'O conversor traduz HDMI para SDI ou SDI para HDMI. Os dois padrões não encaixam diretamente.', 'converter'),
      frame('Direção', 'Respeite a seta do aparelho: entrada SDI e saída HDMI, ou entrada HDMI e saída SDI.', 'ports'),
      frame('Energia', 'A maioria dos conversores ativos precisa de energia na bancada.', 'power'),
      frame('Por que usar', 'HDMI é comum em compactas e monitores; SDI aguenta cabos longos. O conversor faz a ponte perto da câmera.', 'flow')
    ]
  },
  encoder: {
    id: 'encoder',
    name: 'Encoder de transmissão',
    video: null,
    frames: [
      frame('O que é', 'O encoder transforma o programa em stream e publica na internet. Pode ser um computador ou um aparelho dedicado.', 'encoder'),
      frame('O que entra', 'Vídeo por HDMI ou SDI (via captura, se for computador) e rede RJ45.', 'ports'),
      frame('O que sai', 'RJ45 para o switch ou o ponto de internet do local.', 'internet'),
      frame('Encoder separado', 'Na carreira, corte e transmissão em equipamentos diferentes evitam que um reinício derrube a live.', 'flow')
    ]
  },
  'network-switch': {
    id: 'network-switch',
    name: 'Switch de rede',
    video: null,
    frames: [
      frame('O que é', 'O switch multiplica portas de rede e liga computadores, encoders, câmeras IP e controles na mesma rede.', 'switch'),
      frame('O que entra', 'Várias portas RJ45, incluindo o uplink que traz a internet do local.', 'ports'),
      frame('O que sai', 'Cada porta liga um equipamento por cabo de rede. Um cabo não atende dois destinos ao mesmo tempo.', 'cable'),
      frame('Na prática', 'Internet do local → switch → encoder. Cabo de rede é mais estável que Wi-Fi na transmissão.', 'internet')
    ]
  }
};

export const SLIDE_KEYS = Object.keys(SLIDES);

// Regras de correspondência do catálogo para o slide de cada equipamento.
// Primeira regra que casa vence; ids específicos vêm antes das genéricas.
const RULES = [
  ['capture-usb', (id) => id === 'cap-usb' || id === 'captura-sdi-usb'],
  ['capture-pcie', (id) => (id.startsWith('cap-') && id !== 'cap-usb') || id === 'cap-sdi-2' || id === 'cap-hdmi-2'],
  ['converter', (id, e) => id.startsWith('conv-') || (e.roles || []).includes('converter')],
  ['switcher', (id, e) => (id.startsWith('switcher') && !id.includes('encoder')) || (e.cat === 'Vídeo' && (e.roles || []).includes('mixer'))],
  ['encoder', (id, e) => id.includes('encoder') || (e.roles || []).includes('encoder')],
  ['network-switch', (id) => id.startsWith('switch-rede')],
  ['audio-mixer', (id, e) => (e.roles || []).includes('audio-mixer')],
  ['audio-interface', (id) => /^(interface|iface|stagebox|amp-fone)/.test(id)],
  ['microphone', (id, e) => (e.roles || []).some((r) => r === 'mic' || r.startsWith('mic-')) || id.startsWith('mic-') || id.startsWith('tx-') || id.startsWith('rx-')],
  ['camera', (id, e) => (e.roles || []).some((r) => r === 'camera' || r.startsWith('camera-')) || id.startsWith('cam-')],
  ['tripod', (id, e) => (e.roles || []).includes('tripod') || ['tripe', 'pedestal', 'monope', 'gimbal', 'slider', 'grua'].includes(id)],
  ['monitor', (id, e) => (e.roles || []).includes('monitor') || id.startsWith('monitor')],
];

// Resolve o slide a partir de um item do catálogo ({ id, roles, cat } ou só o id).
// Retorna null quando o equipamento não tem slide próprio (cabos, réguas, equipe...).
export function slideKeyFor(type, catalog = null) {
  if (typeof type !== 'string' || !type) return null;
  if (SLIDES[type]) return type;
  const e = (catalog && catalog[type]) || null;
  for (const [key, match] of RULES) if (match(type, e || {})) return key;
  return null;
}

export const slidesForType = slideKeyFor;
