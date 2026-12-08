// Academia: exercícios curtos e guiados sobre a mesma bancada e o mesmo motor de sinal.
// Cada exercício monta uma bancada pequena (com a energia já ligada quando o foco é o sinal),
// tem uma instrução objetiva, itens de sucesso e uma solução de referência usada pelos testes.
// Nada aqui duplica equipamentos: os ids vêm de equipment.js e a validação usa graph.js.
import { CATALOG } from './equipment.js';
import { canConnect, computeActive, onAir, fedFromMics, reachedVia, showing } from '../engine/graph.js';

const at = (uid, type, col, row) => ({ uid, type, x: 24 + col * 290, y: 24 + row * 230 });
const cable = (uidA, portA, uidB, portB) => {
  // Exercícios de catálogo expandido são filtrados abaixo; não quebrar a avaliação do módulo.
  if (!CATALOG[uidA.type] || !CATALOG[uidB.type]) return null;
  const a = CATALOG[uidA.type].ports.find((p) => p.id === portA);
  const b = CATALOG[uidB.type].ports.find((p) => p.id === portB);
  return { id: `acad-${uidA.uid}-${portA}-${uidB.uid}-${portB}`, from: { uid: uidA.uid, port: portA }, to: { uid: uidB.uid, port: portB }, type: a.type };
};

// Atalho para a solução de referência: só as portas; o tipo do cabo sai do catálogo.
const wire = (uidA, portA, uidB, portB) => ({ from: { uid: uidA, port: portA }, to: { uid: uidB, port: portB } });

const ACADEMY_ALL = [
  {
    id: 'energia-camera',
    title: 'Energia antes do sinal',
    goal: 'Ligue a câmera na tomada para ela acordar.',
    minutes: 1,
    steps: ['Arraste da porta AC da tomada até a entrada AC da câmera.'],
    hint: 'Equipamento com entrada obrigatória fica apagado até receber energia. A tomada do local é uma fonte fixa.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-fixa', 1, 0)
    ],
    cables: [],
    success: [
      { id: 'cam-on', label: 'Câmera ligada', hint: 'A entrada AC da câmera precisa receber um cabo vindo da tomada.', test: ({ active }) => active.get('cam#1') }
    ],
    solution: [wire('tomada#1', 'out-ac-1', 'cam#1', 'in-ac-1')]
  },
  {
    id: 'sinal-hdmi',
    title: 'Da câmera ao corte, do corte à internet',
    goal: 'Faça a imagem da câmera chegar na internet passando pela mesa de corte.',
    minutes: 2,
    steps: ['Ligue a saída HDMI da câmera numa entrada HDMI do corte.', 'Ligue a saída de rede (RJ45) do corte na internet do local.'],
    hint: 'A energia já está ligada. Siga o caminho do sinal: câmera → corte → internet. Cada saída vai para uma entrada do mesmo tipo.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-fixa', 1, 0),
      at('switcher#1', 'switcher', 2, 0),
      at('internet#1', 'local-internet', 3, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('cam#1', 'cam-fixa', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('switcher#1', 'switcher', 2, 0), 'in-ac-1')
    ],
    success: [
      { id: 'cam-air', label: 'Câmera no ar', hint: 'A câmera precisa estar ligada e com o HDMI chegando no corte.', test: ({ air }) => air.has('cam#1') },
      { id: 'switcher-air', label: 'Corte na internet', hint: 'A mesa de corte só transmite se a saída RJ45 chegar na internet do local.', test: ({ air }) => air.has('switcher#1') }
    ],
    solution: [
      wire('cam#1', 'out-hdmi-1', 'switcher#1', 'in-hdmi-1'),
      wire('switcher#1', 'out-rj45-1', 'internet#1', 'in-rj45-1')
    ]
  },
  {
    id: 'captura-usb',
    title: 'Câmera no computador por captura',
    goal: 'Leve a câmera para o computador usando a captura HDMI → USB e coloque o computador na internet.',
    minutes: 3,
    steps: ['Câmera HDMI → entrada HDMI da captura.', 'Captura USB → entrada USB do computador.', 'Saída RJ45 do computador → internet do local.'],
    hint: 'O computador não tem entrada HDMI: quem recebe o HDMI é a captura, que entrega o sinal em USB.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-pov', 1, 0),
      at('cap#1', 'cap-usb', 2, 0),
      at('pc#1', 'pc', 3, 0),
      at('internet#1', 'local-internet', 0, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('cam#1', 'cam-pov', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('pc#1', 'pc', 3, 0), 'in-ac-1')
    ],
    success: [
      { id: 'cam-air', label: 'Câmera no ar', hint: 'O caminho é câmera → captura → computador → internet.', test: ({ air }) => air.has('cam#1') },
      { id: 'pc-air', label: 'Computador transmitindo', hint: 'O computador precisa estar ligado e com a saída RJ45 na internet.', test: ({ air }) => air.has('pc#1') }
    ],
    solution: [
      wire('cam#1', 'out-hdmi-1', 'cap#1', 'in-hdmi-1'),
      wire('cap#1', 'out-usb-1', 'pc#1', 'in-usb-1'),
      wire('pc#1', 'out-rj45-1', 'internet#1', 'in-rj45-1')
    ]
  },
  {
    id: 'camera-longe-sdi',
    title: 'Câmera longe pede SDI',
    goal: 'Leve a câmera até o corte por SDI, usando o conversor HDMI → SDI.',
    minutes: 3,
    steps: ['Câmera HDMI → entrada HDMI do conversor.', 'Conversor SDI → entrada SDI do corte.'],
    hint: 'HDMI não corre longe. Converta para SDI antes de mandar o sinal para a house mix; o corte já está ligado à internet.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-pov', 1, 0),
      at('conv#1', 'conv-hdmi-sdi', 2, 0),
      at('switcher#1', 'switcher-sdi', 3, 0),
      at('internet#1', 'local-internet', 0, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('cam#1', 'cam-pov', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('conv#1', 'conv-hdmi-sdi', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-3', at('switcher#1', 'switcher-sdi', 3, 0), 'in-ac-1'),
      cable(at('switcher#1', 'switcher-sdi', 3, 0), 'out-rj45-1', at('internet#1', 'local-internet', 0, 1), 'in-rj45-1')
    ],
    success: [
      { id: 'cam-air', label: 'Câmera no ar', hint: 'A câmera precisa passar pelo conversor e pelo corte até a internet.', test: ({ air }) => air.has('cam#1') },
      { id: 'cam-sdi', label: 'Imagem passando por SDI', hint: 'O caminho da câmera até a internet precisa usar pelo menos um cabo SDI.', test: ({ viaSdi }) => viaSdi.size >= 1 }
    ],
    solution: [
      wire('cam#1', 'out-hdmi-1', 'conv#1', 'in-hdmi-1'),
      wire('conv#1', 'out-sdi-1', 'switcher#1', 'in-sdi-1')
    ]
  },
  {
    id: 'retorno-fone',
    title: 'Retorno de fone',
    goal: 'Mande o áudio da mesa para o amplificador de fones e o retorno para o fone.',
    minutes: 2,
    steps: ['Use a saída Aux (retorno) da mesa, não a master.', 'Ligue o amplificador de fones na entrada do fone.'],
    hint: 'O microfone já chega na mesa. O retorno sai por um cabo XLR da mesa para o amplificador; o fone só liga na saída de fone.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('mic#1', 'mic-fio', 1, 0),
      at('mesa#1', 'mesa-som', 2, 0),
      at('amp#1', 'amp-fone', 3, 0),
      at('fone#1', 'fone', 0, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('mesa#1', 'mesa-som', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('amp#1', 'amp-fone', 3, 0), 'in-ac-1'),
      cable(at('mic#1', 'mic-fio', 1, 0), 'out-xlr-1', at('mesa#1', 'mesa-som', 2, 0), 'in-xlr-1')
    ],
    success: [
      { id: 'fone-fed', label: 'Fone recebendo o retorno', hint: 'O som do microfone precisa atravessar a mesa e o amplificador até o fone.', test: ({ fed }) => fed.has('fone#1') }
    ],
    solution: [
      wire('mesa#1', 'out-xlr-2', 'amp#1', 'in-xlr-1'),
      wire('amp#1', 'out-fone-1', 'fone#1', 'in-fone-1')
    ]
  },
  {
    id: 'regua-energia',
    title: 'Uma tomada, vários equipamentos',
    goal: 'Use a régua de energia para ligar a câmera e o monitor na mesma tomada.',
    minutes: 2,
    steps: ['Ligue a régua na tomada do local.', 'Ligue a câmera e o monitor nas saídas da régua.'],
    hint: 'A régua multiplica uma tomada em quatro. Ela também precisa de energia para funcionar.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('regua#1', 'regua', 1, 0),
      at('cam#1', 'cam-fixa', 2, 0),
      at('monitor#1', 'monitor', 3, 0)
    ],
    cables: [],
    success: [
      { id: 'regua-on', label: 'Régua ligada', hint: 'A régua precisa receber energia da tomada.', test: ({ active }) => active.get('regua#1') },
      { id: 'cam-on', label: 'Câmera ligada', hint: 'Ligue a câmera numa saída de energia da régua.', test: ({ active }) => active.get('cam#1') },
      { id: 'monitor-on', label: 'Monitor ligado', hint: 'Ligue o monitor em outra saída de energia da régua.', test: ({ active }) => active.get('monitor#1') }
    ],
    solution: [
      wire('tomada#1', 'out-ac-1', 'regua#1', 'in-ac-1'),
      wire('regua#1', 'out-ac-1', 'cam#1', 'in-ac-1'),
      wire('regua#1', 'out-ac-2', 'monitor#1', 'in-ac-1')
    ]
  },
  {
    id: 'mic-sem-fio',
    title: 'Microfone sem fio: pilha, par e XLR',
    goal: 'Faça a voz do microfone sem fio chegar na mesa de som.',
    minutes: 3,
    steps: ['Coloque as pilhas no microfone.', 'Pareie o microfone com o receptor (RF).', 'Leve o XLR do receptor até uma entrada da mesa.'],
    hint: 'Sem fio não dispensa cabo: o microfone vai por rádio até o receptor, e o receptor entrega o áudio em XLR na mesa. O microfone precisa de pilha; o receptor, de tomada.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('pilhas#1', 'pilhas', 0, 1),
      at('mic#1', 'mic-sf', 1, 0),
      at('rx#1', 'mic-rx', 2, 0),
      at('mesa#1', 'mesa-som', 3, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('rx#1', 'mic-rx', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('mesa#1', 'mesa-som', 3, 0), 'in-ac-1')
    ],
    success: [
      { id: 'mic-on', label: 'Microfone ligado', hint: 'Coloque as pilhas no microfone.', test: ({ active }) => active.get('mic#1') },
      { id: 'mesa-fed', label: 'Mesa recebendo a voz', hint: 'O caminho é microfone → RF → receptor → XLR → mesa.', test: ({ fed }) => fed.has('mesa#1') }
    ],
    solution: [
      wire('pilhas#1', 'out-pilha-1', 'mic#1', 'in-pilha-1'),
      wire('mic#1', 'out-rf-1', 'rx#1', 'in-rf-1'),
      wire('rx#1', 'out-xlr-1', 'mesa#1', 'in-xlr-1')
    ]
  },
  {
    id: 'lente-camera',
    title: 'Câmera sem lente não vê',
    goal: 'Coloque a lente, ligue a câmera e mande a imagem para o monitor.',
    minutes: 2,
    steps: ['Encaixe a lente na câmera.', 'Ligue a câmera na tomada.', 'Leve o HDMI da câmera ao monitor.'],
    hint: 'Lente é entrada obrigatória: sem ela a câmera não fica ativa e não gera imagem. O monitor também precisa de energia.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-mirrorless', 1, 0),
      at('lente#1', 'lente', 1, 1),
      at('monitor#1', 'monitor', 2, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('monitor#1', 'monitor', 2, 0), 'in-ac-1')
    ],
    success: [
      { id: 'cam-on', label: 'Câmera ligada', hint: 'A câmera precisa de lente e de tomada para funcionar.', test: ({ active }) => active.get('cam#1') },
      { id: 'monitor-on', label: 'Monitor ligado', hint: 'Ligue o monitor na tomada.', test: ({ active }) => active.get('monitor#1') },
      { id: 'monitor-image', label: 'Monitor mostrando a câmera', hint: 'Ligue o HDMI da câmera na entrada do monitor.', test: ({ cat, state, active }) => showing(cat, state, 'monitor', 'camera', active).size >= 1 }
    ],
    solution: [
      wire('lente#1', 'out-lente-1', 'cam#1', 'in-lente-1'),
      wire('tomada#1', 'out-ac-2', 'cam#1', 'in-ac-1'),
      wire('cam#1', 'out-hdmi-1', 'monitor#1', 'in-hdmi-1')
    ]
  },
  {
    id: 'monitor-multiview',
    title: 'Multiview: veja o programa',
    goal: 'Ligue o monitor numa saída da mesa de corte para acompanhar o que está no ar.',
    minutes: 1,
    steps: ['Use uma saída HDMI livre do corte.', 'Ligue o monitor na tomada.', 'Leve o HDMI do corte ao monitor.'],
    hint: 'O monitor não gera imagem: ele mostra o que entra nele. Ligue-o numa saída do corte, não numa câmera solta.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-fixa', 1, 0),
      at('switcher#1', 'switcher', 2, 0),
      at('monitor#1', 'monitor', 3, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('cam#1', 'cam-fixa', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('switcher#1', 'switcher', 2, 0), 'in-ac-1'),
      cable(at('cam#1', 'cam-fixa', 1, 0), 'out-hdmi-1', at('switcher#1', 'switcher', 2, 0), 'in-hdmi-1')
    ],
    success: [
      { id: 'monitor-on', label: 'Monitor ligado', hint: 'Ligue o monitor numa tomada.', test: ({ active }) => active.get('monitor#1') },
      { id: 'monitor-pgm', label: 'Monitor mostrando o corte', hint: 'O monitor precisa receber uma saída HDMI do corte.', test: ({ cat, state, active }) => showing(cat, state, 'monitor', 'mixer', active).size >= 1 }
    ],
    solution: [
      wire('tomada#1', 'out-ac-3', 'monitor#1', 'in-ac-1'),
      wire('switcher#1', 'out-hdmi-1', 'monitor#1', 'in-hdmi-1')
    ]
  },
  {
    id: 'distribuir-hdmi',
    title: 'Uma câmera, dois destinos',
    goal: 'Distribua a imagem da câmera para o corte e para o monitor sem tirar o cabo de ninguém.',
    minutes: 3,
    steps: ['Câmera HDMI → entrada do distribuidor.', 'Uma saída do distribuidor → corte.', 'Outra saída → monitor.'],
    hint: 'Uma saída HDMI só liga num destino. O distribuidor copia o mesmo sinal para até quatro saídas.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('regua#1', 'regua', 0, 1),
      at('cam#1', 'cam-fixa', 1, 0),
      at('dist#1', 'dist-hdmi', 2, 0),
      at('switcher#1', 'switcher', 3, 0),
      at('monitor#1', 'monitor', 4, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('regua#1', 'regua', 0, 1), 'in-ac-1'),
      cable(at('regua#1', 'regua', 0, 1), 'out-ac-1', at('cam#1', 'cam-fixa', 1, 0), 'in-ac-1'),
      cable(at('regua#1', 'regua', 0, 1), 'out-ac-2', at('dist#1', 'dist-hdmi', 2, 0), 'in-ac-1'),
      cable(at('regua#1', 'regua', 0, 1), 'out-ac-3', at('switcher#1', 'switcher', 3, 0), 'in-ac-1'),
      cable(at('regua#1', 'regua', 0, 1), 'out-ac-4', at('monitor#1', 'monitor', 4, 0), 'in-ac-1'),
      cable(at('cam#1', 'cam-fixa', 1, 0), 'out-hdmi-1', at('dist#1', 'dist-hdmi', 2, 0), 'in-hdmi-1')
    ],
    success: [
      { id: 'camera-no-corte', label: 'Câmera chegando no corte', hint: 'Ligue uma saída HDMI do distribuidor numa entrada do corte.', test: ({ cat, state, active }) => showing(cat, state, 'mixer', 'camera', active).size >= 1 },
      { id: 'camera-no-monitor', label: 'Câmera chegando no monitor', hint: 'Use outra saída HDMI do mesmo distribuidor para o monitor.', test: ({ cat, state, active }) => showing(cat, state, 'monitor', 'camera', active).size >= 1 }
    ],
    solution: [
      wire('dist#1', 'out-hdmi-1', 'switcher#1', 'in-hdmi-1'),
      wire('dist#1', 'out-hdmi-2', 'monitor#1', 'in-hdmi-1')
    ]
  },
  {
    id: 'audio-pa',
    title: 'Do microfone ao PA',
    goal: 'Mixe o microfone na mesa e mande o programa para a caixa do PA.',
    minutes: 2,
    steps: ['Microfone XLR → entrada da mesa.', 'Saída Master PGM da mesa → caixa ativa.'],
    hint: 'A mesa junta os canais e entrega a mixagem na saída master. A auxiliar é para retorno; a master é o programa que o público ouve.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('mic#1', 'mic-fio', 1, 0),
      at('mesa#1', 'mesa-som', 2, 0),
      at('caixa#1', 'caixa-ativa', 3, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('mesa#1', 'mesa-som', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('caixa#1', 'caixa-ativa', 3, 0), 'in-ac-1')
    ],
    success: [
      { id: 'mesa-fed', label: 'Mesa recebendo o microfone', hint: 'Leve o XLR do microfone a uma entrada da mesa.', test: ({ fed }) => fed.has('mesa#1') },
      { id: 'pa-fed', label: 'PA recebendo o programa', hint: 'A saída master da mesa precisa chegar na caixa ativa.', test: ({ fed }) => fed.has('caixa#1') }
    ],
    solution: [
      wire('mic#1', 'out-xlr-1', 'mesa#1', 'in-xlr-1'),
      wire('mesa#1', 'out-xlr-1', 'caixa#1', 'in-xlr-1')
    ]
  },
  {
    id: 'splitter-mic',
    title: 'Um microfone, dois caminhos',
    goal: 'Mande o mesmo microfone para a mesa do PA e para o gravador, sem uma mesa depender da outra.',
    minutes: 3,
    steps: ['Microfone XLR → entrada do splitter.', 'Uma saída → mesa de som.', 'Outra saída → gravador de áudio.'],
    hint: 'O splitter passivo divide o microfone em dois caminhos iguais e não precisa de energia. Assim a gravação continua mesmo se a mesa falhar.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('mic#1', 'mic-fio', 1, 0),
      at('split#1', 'splitter-mic', 2, 0),
      at('mesa#1', 'mesa-som', 3, 0),
      at('gravador#1', 'gravador-audio', 4, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('mesa#1', 'mesa-som', 3, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('gravador#1', 'gravador-audio', 4, 0), 'in-ac-1')
    ],
    success: [
      { id: 'mesa-fed', label: 'Mesa recebendo o microfone', hint: 'Uma saída do splitter vai para a mesa.', test: ({ fed }) => fed.has('mesa#1') },
      { id: 'gravacao-fed', label: 'Gravador recebendo o microfone', hint: 'A outra saída do splitter vai para o gravador.', test: ({ fed }) => fed.has('gravador#1') }
    ],
    solution: [
      wire('mic#1', 'out-xlr-1', 'split#1', 'in-xlr-1'),
      wire('split#1', 'out-xlr-1', 'mesa#1', 'in-xlr-1'),
      wire('split#1', 'out-xlr-2', 'gravador#1', 'in-xlr-1')
    ]
  },
  {
    id: 'retorno-in-ear',
    title: 'Retorno sem fio no ouvido',
    goal: 'Leve o retorno da mesa até o receptor in-ear do artista.',
    minutes: 3,
    steps: ['Saída Aux da mesa → transmissor in-ear.', 'Transmissor RF → receptor in-ear.', 'Coloque pilha no receptor.'],
    hint: 'O retorno sai da auxiliar, não da master. O transmissor precisa de tomada; o receptor, de pilha. Os dois precisam estar pareados por RF.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('mic#1', 'mic-fio', 1, 0),
      at('mesa#1', 'mesa-som', 2, 0),
      at('iem#1', 'sistema-in-ear', 3, 0),
      at('receptor#1', 'receptor-iem', 3, 1),
      at('pilhas#1', 'pilhas', 2, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('mesa#1', 'mesa-som', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('iem#1', 'sistema-in-ear', 3, 0), 'in-ac-1'),
      cable(at('mic#1', 'mic-fio', 1, 0), 'out-xlr-1', at('mesa#1', 'mesa-som', 2, 0), 'in-xlr-1')
    ],
    success: [
      { id: 'receptor-on', label: 'Receptor in-ear ligado', hint: 'Coloque pilha no receptor.', test: ({ active }) => active.get('receptor#1') },
      { id: 'retorno-fed', label: 'Retorno chegando no ouvido', hint: 'O caminho é mesa (aux) → transmissor → RF → receptor.', test: ({ fed }) => fed.has('receptor#1') }
    ],
    solution: [
      wire('mesa#1', 'out-xlr-2', 'iem#1', 'in-xlr-1'),
      wire('iem#1', 'out-rf-1', 'receptor#1', 'in-rf-1'),
      wire('pilhas#1', 'out-pilha-1', 'receptor#1', 'in-pilha-1')
    ]
  },
  {
    id: 'gravador-sdi',
    title: 'Grave a câmera sem tirar do ar',
    goal: 'Distribua o SDI da câmera para o corte e para o gravador.',
    minutes: 3,
    steps: ['Câmera SDI → entrada do distribuidor SDI.', 'Uma saída → mesa de corte.', 'Outra saída → gravador.'],
    hint: 'O distribuidor SDI copia o sinal para até quatro destinos. O gravador fica fora do caminho da live: se a transmissão cair, a gravação continua.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('palco#1', 'local-tomada-palco', 0, 1),
      at('cam#1', 'cam-fixa', 1, 0),
      at('da#1', 'da-sdi', 2, 0),
      at('switcher#1', 'switcher-sdi', 3, 0),
      at('gravador#1', 'gravador-sdi', 4, 0),
      at('internet#1', 'local-internet', 0, 2)
    ],
    cables: [
      cable(at('palco#1', 'local-tomada-palco', 0, 1), 'out-ac-1', at('cam#1', 'cam-fixa', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('da#1', 'da-sdi', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('switcher#1', 'switcher-sdi', 3, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-3', at('gravador#1', 'gravador-sdi', 4, 0), 'in-ac-1'),
      cable(at('switcher#1', 'switcher-sdi', 3, 0), 'out-rj45-1', at('internet#1', 'local-internet', 0, 2), 'in-rj45-1')
    ],
    success: [
      { id: 'camera-air', label: 'Câmera no ar', hint: 'A câmera precisa passar pelo distribuidor e pelo corte até a internet.', test: ({ air }) => air.has('cam#1') },
      { id: 'camera-no-corte', label: 'Câmera chegando no corte', hint: 'Uma saída SDI do distribuidor vai para a mesa de corte.', test: ({ cat, state, active }) => showing(cat, state, 'mixer', 'camera', active).size >= 1 },
      { id: 'camera-no-gravador', label: 'Gravador recebendo a câmera', hint: 'Outra saída SDI do distribuidor vai para o gravador.', test: ({ cat, state, active }) => showing(cat, state, 'recorder', 'camera', active).size >= 1 }
    ],
    solution: [
      wire('cam#1', 'out-sdi-1', 'da#1', 'in-sdi-1'),
      wire('da#1', 'out-sdi-1', 'switcher#1', 'in-sdi-1'),
      wire('da#1', 'out-sdi-2', 'gravador#1', 'in-sdi-1')
    ]
  },
  {
    id: 'roteador-rede',
    title: 'Dois computadores, uma internet',
    goal: 'Faça o computador de corte e o notebook dividirem a internet do local pelo roteador.',
    minutes: 2,
    steps: ['Saída de rede de cada computador → entrada LAN do roteador.', 'Saída do roteador → internet do local.'],
    hint: 'O roteador distribui a internet para vários equipamentos. Cada computador precisa do próprio cabo de rede; Wi-Fi não é simulado.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('pc#1', 'pc', 1, 0),
      at('nb#1', 'notebook', 2, 0),
      at('router#1', 'roteador', 3, 0),
      at('internet#1', 'local-internet', 0, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('pc#1', 'pc', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('nb#1', 'notebook', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-3', at('router#1', 'roteador', 3, 0), 'in-ac-1')
    ],
    success: [
      { id: 'pc-online', label: 'Computador de corte online', hint: 'PC → roteador → internet do local.', test: ({ air }) => air.has('pc#1') },
      { id: 'nb-online', label: 'Notebook online', hint: 'Notebook → roteador → internet do local.', test: ({ air }) => air.has('nb#1') }
    ],
    solution: [
      wire('pc#1', 'out-rj45-1', 'router#1', 'in-rj45-1'),
      wire('nb#1', 'out-rj45-1', 'router#1', 'in-rj45-2'),
      wire('router#1', 'out-rj45-1', 'internet#1', 'in-rj45-1')
    ]
  },
  {
    id: 'conversor-sdi-hdmi',
    title: 'SDI para HDMI no monitor',
    goal: 'Leve a câmera SDI até um monitor que só tem entrada HDMI.',
    minutes: 2,
    steps: ['Câmera SDI → entrada SDI do conversor.', 'Saída HDMI do conversor → monitor.'],
    hint: 'O monitor só entende HDMI. O conversor SDI → HDMI faz a ponte sem mudar a imagem.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-fixa', 1, 0),
      at('conv#1', 'conv-sdi-hdmi', 2, 0),
      at('monitor#1', 'monitor', 3, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('cam#1', 'cam-fixa', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('conv#1', 'conv-sdi-hdmi', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-3', at('monitor#1', 'monitor', 3, 0), 'in-ac-1')
    ],
    success: [
      { id: 'monitor-on', label: 'Monitor ligado', hint: 'Ligue o monitor na tomada.', test: ({ active }) => active.get('monitor#1') },
      { id: 'monitor-cam', label: 'Monitor mostrando a câmera', hint: 'O caminho é câmera SDI → conversor → HDMI → monitor.', test: ({ cat, state, active }) => showing(cat, state, 'monitor', 'camera', active).size >= 1 }
    ],
    solution: [
      wire('cam#1', 'out-sdi-1', 'conv#1', 'in-sdi-1'),
      wire('conv#1', 'out-hdmi-1', 'monitor#1', 'in-hdmi-1')
    ]
  },
  {
    id: 'captura-sdi-usb',
    title: 'Câmera SDI no notebook',
    goal: 'Leve a câmera SDI para o notebook com a captura SDI → USB e coloque o notebook na internet.',
    minutes: 3,
    steps: ['Câmera SDI → entrada SDI da captura.', 'Captura USB → entrada USB do notebook.', 'Saída RJ45 do notebook → internet.'],
    hint: 'Quando o notebook não tem slot PCIe, a captura externa SDI → USB resolve. O sinal segue câmera → captura → notebook → internet.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-fixa', 1, 0),
      at('cap#1', 'captura-sdi-usb', 2, 0),
      at('nb#1', 'notebook', 3, 0),
      at('internet#1', 'local-internet', 0, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('cam#1', 'cam-fixa', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('nb#1', 'notebook', 3, 0), 'in-ac-1')
    ],
    success: [
      { id: 'camera-air', label: 'Câmera no ar', hint: 'O caminho é câmera → captura → notebook → internet.', test: ({ air }) => air.has('cam#1') },
      { id: 'nb-air', label: 'Notebook transmitindo', hint: 'O notebook precisa estar ligado e com a saída RJ45 na internet.', test: ({ air }) => air.has('nb#1') }
    ],
    solution: [
      wire('cam#1', 'out-sdi-1', 'cap#1', 'in-sdi-1'),
      wire('cap#1', 'out-usb-1', 'nb#1', 'in-usb-1'),
      wire('nb#1', 'out-rj45-1', 'internet#1', 'in-rj45-1')
    ]
  },
  {
    id: 'interface-audio',
    title: 'Microfone no computador pela interface',
    goal: 'Digitalize o microfone na interface e leve o áudio ao computador, que transmite pela internet.',
    minutes: 3,
    steps: ['Microfone XLR → entrada da interface.', 'Interface USB → computador.', 'Saída RJ45 do computador → internet.'],
    hint: 'A interface só digitaliza: quem mixa é o software. O caminho é microfone → interface → USB → computador → internet.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('mic#1', 'mic-fio', 1, 0),
      at('iface#1', 'interface', 2, 0),
      at('pc#1', 'pc', 3, 0),
      at('internet#1', 'local-internet', 0, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('iface#1', 'interface', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('pc#1', 'pc', 3, 0), 'in-ac-1')
    ],
    success: [
      { id: 'audio-no-pc', label: 'Áudio do microfone no computador', hint: 'Microfone → interface → USB → computador.', test: ({ fed }) => fed.has('pc#1') },
      { id: 'pc-air', label: 'Computador transmitindo', hint: 'O computador precisa estar ligado e com a saída RJ45 na internet.', test: ({ air }) => air.has('pc#1') }
    ],
    solution: [
      wire('mic#1', 'out-xlr-1', 'iface#1', 'in-xlr-1'),
      wire('iface#1', 'out-usb-1', 'pc#1', 'in-usb-1'),
      wire('pc#1', 'out-rj45-1', 'internet#1', 'in-rj45-1')
    ]
  },
  {
    id: 'teleprompter',
    title: 'Teleprompter com o programa',
    goal: 'Mande a saída do corte para o teleprompter.',
    minutes: 2,
    steps: ['Use uma saída HDMI do corte.', 'Ligue o teleprompter na tomada.', 'Leve o HDMI do corte ao teleprompter.'],
    hint: 'O teleprompter mostra o que entra nele. Para o apresentador ler o texto, ele precisa receber a imagem do corte (ou do computador de texto).',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-fixa', 1, 0),
      at('switcher#1', 'switcher', 2, 0),
      at('prompter#1', 'teleprompter', 3, 0)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('cam#1', 'cam-fixa', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('switcher#1', 'switcher', 2, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-3', at('prompter#1', 'teleprompter', 3, 0), 'in-ac-1'),
      cable(at('cam#1', 'cam-fixa', 1, 0), 'out-hdmi-1', at('switcher#1', 'switcher', 2, 0), 'in-hdmi-1')
    ],
    success: [
      { id: 'prompter-on', label: 'Teleprompter ligado', hint: 'Ligue o teleprompter na tomada.', test: ({ active }) => active.get('prompter#1') },
      { id: 'prompter-pgm', label: 'Teleprompter mostrando o corte', hint: 'Leve uma saída HDMI do corte ao teleprompter.', test: ({ cat, state, active }) => showing(cat, state, 'prompter', 'mixer', active).size >= 1 }
    ],
    solution: [
      wire('switcher#1', 'out-hdmi-1', 'prompter#1', 'in-hdmi-1')
    ]
  },
  {
    id: 'monitor-campo',
    title: 'Monitor de campo na câmera',
    goal: 'Ligue o monitor de campo na câmera para o operador ver o enquadramento.',
    minutes: 2,
    steps: ['Coloque pilha no monitor de campo.', 'Leve o HDMI da câmera ao monitor.'],
    hint: 'O monitor de campo trabalha a pilha para não precisar de tomada no meio do salão. Ele mostra a saída HDMI da câmera.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('cam#1', 'cam-fixa', 1, 0),
      at('monitor#1', 'monitor-campo', 2, 0),
      at('pilhas#1', 'pilhas', 2, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('cam#1', 'cam-fixa', 1, 0), 'in-ac-1')
    ],
    success: [
      { id: 'monitor-on', label: 'Monitor de campo ligado', hint: 'Coloque pilha no monitor.', test: ({ active }) => active.get('monitor#1') },
      { id: 'monitor-cam', label: 'Monitor mostrando a câmera', hint: 'Ligue o HDMI da câmera na entrada do monitor.', test: ({ cat, state, active }) => showing(cat, state, 'monitor', 'camera', active).size >= 1 }
    ],
    solution: [
      wire('pilhas#1', 'out-pilha-1', 'monitor#1', 'in-pilha-1'),
      wire('cam#1', 'out-hdmi-1', 'monitor#1', 'in-hdmi-1')
    ]
  },
  {
    id: 'ptz-poe-ndi',
    title: 'PTZ por PoE e NDI',
    goal: 'Alimente a câmera PTZ pelo switch PoE e leve o NDI até a internet.',
    minutes: 4,
    steps: [
      'Ligue o switch PoE na tomada.',
      'Leve uma saída PoE do switch à entrada PoE da câmera.',
      'Leve o NDI da câmera ao conversor NDI → HDMI.',
      'Leve o HDMI do conversor ao encoder e o RJ45 do encoder à internet.'
    ],
    hint: 'PoE alimenta a câmera, mas não é vídeo. O NDI é o transporte; o controle PTZ fica numa porta separada e não entra no programa.',
    devices: [
      at('tomada#1', 'local-tomada', 0, 0),
      at('switch#1', 'switch-rede-poe-8', 1, 0),
      at('ptz#1', 'cam-ptz-ndi', 2, 0),
      at('conv#1', 'conv-ndi-hdmi', 1, 1),
      at('enc#1', 'encoder-hdmi', 2, 1),
      at('internet#1', 'local-internet', 3, 1)
    ],
    cables: [
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-1', at('switch#1', 'switch-rede-poe-8', 1, 0), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-2', at('conv#1', 'conv-ndi-hdmi', 1, 1), 'in-ac-1'),
      cable(at('tomada#1', 'local-tomada', 0, 0), 'out-ac-3', at('enc#1', 'encoder-hdmi', 2, 1), 'in-ac-1')
    ],
    success: [
      { id: 'ptz-power', label: 'Câmera PTZ alimentada por PoE', hint: 'A entrada PoE da câmera precisa receber uma saída PoE do switch.', test: ({ state }) => (state.cables || []).some(c => c.to.uid === 'ptz#1' && c.to.port === 'in-poe-1') },
      { id: 'ndi-air', label: 'NDI da PTZ chegando à internet', hint: 'O caminho é câmera → conversor NDI → encoder → internet.', test: ({ state }) => (state.cables || []).some(c => c.from.uid === 'ptz#1') }
    ],
    solution: [
      wire('switch#1', 'out-poe-1', 'ptz#1', 'in-poe-1'),
      wire('ptz#1', 'out-ndi-1', 'conv#1', 'in-ndi-1'),
      wire('conv#1', 'out-hdmi-1', 'enc#1', 'in-hdmi-1'),
      wire('enc#1', 'out-rj45-1', 'internet#1', 'in-rj45-1')
    ]
  }
];

// Exercícios que dependem de equipamentos do catálogo expandido ficam para o PR de catálogo.
// Nada é duplicado: o filtro usa somente o catálogo oficial da main.
export const ACADEMY = ACADEMY_ALL.filter((e) => e.devices.every((d) => CATALOG[d.type]));

export const exerciseById = (id) => ACADEMY.find((e) => e.id === id) || null;
export const exerciseIndex = (id) => ACADEMY.findIndex((e) => e.id === id);
export const nextExercise = (id) => {
  const i = exerciseIndex(id);
  return i >= 0 ? ACADEMY[i + 1] || null : null;
};

// Cópia limpa para praticar de novo. Nunca muta a definição do exercício.
export function freshAcademyState(exercise) {
  if (!exercise) throw new Error('Exercício inexistente');
  return {
    seq: exercise.devices.length,
    mistakes: 0,
    mistakeLog: [],
    devices: exercise.devices.map((d) => ({ ...d })),
    cables: (exercise.cables || []).map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } }))
  };
}

// Avalia os itens de sucesso com as mesmas funções puras do motor.
// Devolve o formato de `evaluate` (reqs/allOk/active/air) para a bancada reaproveitar o checklist.
export function evaluateAcademy(cat, state, exercise) {
  const active = computeActive(cat, state);
  const air = onAir(cat, state, active);
  const fed = fedFromMics(cat, state, active);
  const viaSdi = reachedVia(cat, state, 'camera', 'sdi', active);
  const ctx = { cat, state, active, air, fed, viaSdi };
  const reqs = exercise.success.map((item) => ({
    id: item.id,
    label: item.label,
    hint: item.hint || '',
    detail: '',
    ok: !!item.test(ctx)
  }));
  return { reqs, allOk: reqs.every((r) => r.ok), active, air, fed, viaSdi };
}

// Aplica a solução de referência usando o mesmo validador de conexão da bancada.
// Serve aos testes: se a solução não passar por canConnect, o exercício está inconsistente.
export function applyAcademySolution(cat, state, exercise) {
  const next = { ...state, devices: state.devices.map((d) => ({ ...d })), cables: state.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } })) };
  for (const pair of exercise.solution || []) {
    const res = canConnect(cat, next, pair.from, pair.to);
    if (!res.ok) throw new Error(`${exercise.id}: solução inválida (${pair.from.uid}:${pair.from.port} → ${pair.to.uid}:${pair.to.port}): ${res.msg}`);
    next.cables.push(res.cable);
  }
  return next;
}
