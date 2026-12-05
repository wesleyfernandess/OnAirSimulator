// Academia: exercícios curtos e guiados sobre a mesma bancada e o mesmo motor de sinal.
// Cada exercício monta uma bancada pequena (com a energia já ligada quando o foco é o sinal),
// tem uma instrução objetiva, itens de sucesso e uma solução de referência usada pelos testes.
// Nada aqui duplica equipamentos: os ids vêm de equipment.js e a validação usa graph.js.
import { CATALOG } from './equipment.js';
import { canConnect, computeActive, onAir, fedFromMics, reachedVia } from '../engine/graph.js';

const at = (uid, type, col, row) => ({ uid, type, x: 24 + col * 290, y: 24 + row * 230 });
const cable = (uidA, portA, uidB, portB) => {
  const a = CATALOG[uidA.type].ports.find((p) => p.id === portA);
  const b = CATALOG[uidB.type].ports.find((p) => p.id === portB);
  return { id: `acad-${uidA.uid}-${portA}-${uidB.uid}-${portB}`, from: { uid: uidA.uid, port: portA }, to: { uid: uidB.uid, port: portB }, type: a.type };
};

// Atalho para a solução de referência: só as portas; o tipo do cabo sai do catálogo.
const wire = (uidA, portA, uidB, portB) => ({ from: { uid: uidA, port: portA }, to: { uid: uidB, port: portB } });

export const ACADEMY = [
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
    hint: 'HDMI não corre longe. Converta para SDI antes de mandar o sinal para a régie; o corte já está ligado à internet.',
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
  }
];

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
