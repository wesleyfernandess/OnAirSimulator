// Carreira inicial: o primeiro dia como assistente de montagem.
// Oito etapas curtas, uma competência por etapa. A última avalia e promove para operador.
// IDs novos são independentes das fases antigas; f0-tutorial mantém o ID para saves.
// Orçamento só aparece a partir da captura (A6); antes disso o foco é aprender a ligar e conferir sinal.
// Adaptação para a main: módulo isolado, sem launcher e sem registro em ALL_PHASES. Os IDs
// f0-* não colidem com o tutorial A1-A8 (#57, ids a1-a8) nem com o onboarding (#61).
// Os textos canônicos permanecem em pt; `i18n` traz pt/en/es e `localizeIntroPhase()`
// devolve uma cópia no idioma pedido (en → pt quando falta), como na homologação.
import { INTRO_I18N, ccText, localizeIntroPhase } from './career-i18n.js';

export const INTRO = [
  {
    id: 'f0-tutorial',
    title: 'A1 · Conhecendo a bancada',
    intro: true,
    tutorial: true,
    client: 'Produtora audiovisual · primeiro dia',
    chapter: 'Assistente de montagem',
    minLevel: 1,
    requires: [],
    budget: null,
    stars: { efficiency: 1.2, mistakes: 3 },
    skill: 'Identificar câmera e tripé no catálogo',
    summary: 'Seu primeiro dia. O instrutor pede só o começo: escolher uma câmera e um tripé no catálogo e colocar os dois na bancada. Ainda não há energia, cabo, monitor, transmissão nem internet.',
    rundown: [
      ['09:00', 'Chegada', 'O instrutor apresenta o catálogo e pede para você reconhecer a câmera.'],
      ['09:05', 'Separação', 'Você adiciona uma câmera e um tripé à bancada.'],
      ['09:10', 'Conferência', 'O checklist confirma que os dois itens estão na bancada.'],
      ['09:15', 'Próximo passo', 'Agora sim: ligar a câmera na energia.']
    ],
    notes: [
      'Esta etapa é só de reconhecimento: câmera e tripé. Não ligue nada ainda.',
      'Não precisa de monitor, cabo de vídeo, internet, computador ou operador.',
      'O tripé não tem cabo: é só colocar na bancada junto com a câmera.',
      'O checklist do lado direito é o seu supervisor. Ele mostra o próximo passo.'
    ],
    coach: [
      'Abra o catálogo e adicione uma câmera.',
      'Adicione um tripé para apoiar a câmera.',
      'Confira o checklist: os dois itens precisam ficar verdes.',
      'A energia fica para a próxima etapa.'
    ],
    slides: ['camera', 'tripod'],
    steps: [
      { id: 'cam', action: 'Adicione uma câmera à bancada.', equipamento: 'cam-fixa', porta: null, validação: 'Pelo menos uma câmera (role camera) na bancada.', feedback: 'Abra o catálogo e escolha “Câmera de lente fixa”.' },
      { id: 'tripe', action: 'Adicione um tripé para apoiar a câmera.', equipamento: 'tripe', porta: null, validação: 'Um tripé para cada câmera.', feedback: 'A câmera não fica na mão: adicione um tripé do catálogo.' }
    ],
    requirements: [
      { id: 'cam', label: 'Câmera na bancada', check: { type: 'count', role: 'camera', min: 1 }, hint: 'Abra o catálogo e adicione uma câmera.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera não fica na mão: adicione um tripé.' }
    ]
  },
  {
    id: 'f0-02-energia',
    title: 'A2 · Ligando a câmera',
    intro: true,
    client: 'Produtora audiovisual · primeiro dia',
    chapter: 'Assistente de montagem',
    minLevel: 1,
    requires: ['f0-tutorial'],
    budget: null,
    stars: { efficiency: 1.2, mistakes: 3 },
    skill: 'Ligar um equipamento pela entrada AC',
    summary: 'Agora só a câmera. O instrutor quer ver você encontrar a entrada de energia e deixar o equipamento ativo, sem monitor e sem cabo de vídeo.',
    rundown: [
      ['09:40', 'Nova tarefa', 'O instrutor tira o monitor e pede para deixar só a câmera pronta.'],
      ['09:45', 'Entrada e saída', 'Você identifica a entrada AC da câmera e a saída da tomada.'],
      ['09:50', 'Teste', 'A câmera liga e o checklist confirma o equipamento ativo.'],
      ['10:00', 'Próximo passo', 'Com a câmera ligada, já dá para pensar em imagem.']
    ],
    notes: [
      'Energia é uma entrada obrigatória: sem ela, nenhum sinal sai da câmera.',
      'A tomada do local é uma fonte de energia; a câmera tem uma entrada AC.',
      'Não adicione monitor nem cabo HDMI nesta etapa: o objetivo é só ligar a câmera.',
      'Se a câmera não ficar ativa, confira se o cabo de força saiu da tomada e entrou na câmera.'
    ],
    coach: [
      'Mantenha a câmera e o tripé na bancada.',
      'Ligue a saída de energia da tomada na entrada AC da câmera.',
      'Confira no checklist se a câmera ficou ativa.'
    ],
    slides: ['camera', 'tripod'],
    steps: [
      { id: 'cam', action: 'Mantenha a câmera na bancada.', equipamento: 'cam-fixa', porta: null, validação: 'Câmera presente no catálogo da bancada.', feedback: 'Adicione uma câmera antes de ligar a energia.' },
      { id: 'power', action: 'Ligue a tomada à entrada AC da câmera.', equipamento: 'cam-fixa', porta: 'local-tomada:out-ac-1 → cam-fixa:in-ac-1', validação: 'A câmera fica ativa: evaluate confirma a energia.', feedback: 'Use a saída AC da tomada e a entrada AC da câmera; saída com entrada, sempre do mesmo tipo.' },
      { id: 'tripe', action: 'Apoie a câmera num tripé.', equipamento: 'tripe', porta: null, validação: 'Tripé por câmera confirmado pelo checklist.', feedback: 'A câmera continua no tripé nesta etapa.' }
    ],
    requirements: [
      { id: 'cam', label: 'Câmera na bancada', check: { type: 'count', role: 'camera', min: 1 }, hint: 'Adicione uma câmera ao catálogo.' },
      { id: 'power', label: 'Câmera ligada', check: { type: 'allActive' }, hint: 'Ligue a tomada do local na entrada AC da câmera.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione um tripé para apoiar a câmera.' }
    ]
  },
  {
    id: 'f0-03-imagem',
    title: 'A3 · Minha primeira imagem',
    intro: true,
    client: 'Produtora audiovisual · primeiro dia',
    chapter: 'Assistente de montagem',
    minLevel: 1,
    requires: ['f0-02-energia'],
    budget: null,
    stars: { efficiency: 1.2, mistakes: 3 },
    skill: 'Levar vídeo da câmera ao monitor por HDMI',
    summary: 'A câmera já liga. Agora o instrutor pede a primeira imagem: um cabo HDMI da saída da câmera até a entrada do monitor, com os dois equipamentos energizados.',
    rundown: [
      ['10:00', 'Objetivo', 'Levar a imagem da câmera até o monitor.'],
      ['10:05', 'Cabo', 'Você escolhe um cabo HDMI e liga saída em entrada.'],
      ['10:15', 'Energia', 'Câmera e monitor precisam estar ligados.'],
      ['10:20', 'Conferência', 'O checklist confirma que o monitor mostra a câmera.']
    ],
    notes: [
      'HDMI é o cabo de vídeo mais comum em câmeras e monitores pequenos.',
      'A saída fica na câmera; a entrada fica no monitor. Cabo não entra de saída em saída.',
      'Ainda não use computador, captura ou internet: a imagem é local.',
      'O monitor também precisa de energia para acender.'
    ],
    coach: [
      'Mantenha a câmera e o tripé; adicione um monitor.',
      'Ligue a câmera e o monitor na tomada.',
      'Ligue a saída HDMI da câmera na entrada HDMI do monitor.',
      'O checklist deve confirmar que o monitor está mostrando a câmera.'
    ],
    slides: ['camera', 'monitor'],
    steps: [
      { id: 'image', action: 'Ligue a saída HDMI da câmera na entrada HDMI do monitor.', equipamento: 'monitor', porta: 'cam-fixa:out-hdmi-1 → monitor:in-hdmi-1', validação: 'O monitor mostra a câmera (check shows).', feedback: 'HDMI sai da câmera e entra no monitor; saída com entrada, nunca saída com saída.' },
      { id: 'power', action: 'Ligue a câmera e o monitor na tomada.', equipamento: 'local-tomada', porta: 'out-ac → in-ac', validação: 'Todos os equipamentos ativos.', feedback: 'O monitor também precisa de energia para acender.' },
      { id: 'tripe', action: 'Mantenha a câmera no tripé.', equipamento: 'tripe', porta: null, validação: 'Tripé por câmera confirmado pelo checklist.', feedback: 'Adicione um tripé para a câmera.' }
    ],
    requirements: [
      { id: 'image', label: 'Monitor mostrando a câmera', check: { type: 'shows', role: 'monitor', source: 'camera', min: 1 }, hint: 'Ligue a saída HDMI da câmera na entrada HDMI do monitor.' },
      { id: 'power', label: 'Câmera e monitor ligados', check: { type: 'allActive' }, hint: 'As duas pontas precisam de energia: câmera e monitor.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera continua no tripé.' }
    ]
  },
  {
    id: 'f0-04-audio',
    title: 'A4 · Meu primeiro áudio',
    intro: true,
    client: 'Produtora audiovisual · primeiro dia',
    chapter: 'Assistente de montagem',
    minLevel: 1,
    requires: ['f0-03-imagem'],
    budget: null,
    stars: { efficiency: 1.2, mistakes: 3 },
    skill: 'Levar áudio de microfone à mesa por XLR',
    summary: 'A imagem já aparece. Falta o som: o instrutor entrega um microfone com fio e uma mesa de som e pede para levar o áudio até a mesa.',
    rundown: [
      ['10:30', 'Novo desafio', 'O instrutor apresenta o microfone e a mesa de som.'],
      ['10:35', 'Cabo certo', 'Você identifica a saída XLR do microfone e a entrada XLR da mesa.'],
      ['10:45', 'Energia', 'A mesa precisa estar ligada.'],
      ['10:50', 'Conferência', 'O checklist confirma que o som do microfone chega na mesa.']
    ],
    notes: [
      'Microfone com fio usa cabo XLR: três pinos, com trava.',
      'A mesa de som tem várias entradas XLR; qualquer uma serve para o primeiro teste.',
      'A mesa precisa de energia. O microfone com fio não precisa de pilha.',
      'Ainda não é preciso mandar o áudio para o computador; o objetivo termina na mesa.'
    ],
    coach: [
      'Adicione um microfone com fio e uma mesa de som.',
      'Ligue a saída XLR do microfone numa entrada XLR da mesa.',
      'Ligue a mesa na tomada.',
      'Confira se o checklist acusa áudio chegando na mesa.'
    ],
    slides: ['microphone', 'audio-mixer'],
    steps: [
      { id: 'mic', action: 'Adicione um microfone com fio à bancada.', equipamento: 'mic-fio', porta: null, validação: 'Microfone com role mic presente.', feedback: 'Escolha “Microfone com fio (bastão)” no catálogo.' },
      { id: 'audio', action: 'Ligue o XLR do microfone numa entrada XLR da mesa.', equipamento: 'mesa-som', porta: 'mic-fio:out-xlr-1 → mesa-som:in-xlr-1', validação: 'O som do microfone chega na mesa (check fed).', feedback: 'XLR sai do microfone e entra na mesa; microfone com fio não precisa de pilha.' },
      { id: 'power', action: 'Ligue a mesa de som na tomada.', equipamento: 'local-tomada', porta: 'out-ac → mesa-som:in-ac-1', validação: 'Mesa ativa confirmada por evaluate.', feedback: 'Sem energia a mesa não mistura nem repassa o áudio.' }
    ],
    requirements: [
      { id: 'mic', label: 'Microfone na bancada', check: { type: 'count', role: 'mic', min: 1 }, hint: 'Adicione um microfone com fio.' },
      { id: 'audio', label: 'Som chegando na mesa', check: { type: 'fed', role: 'audio-mixer', min: 1 }, hint: 'Ligue a saída XLR do microfone numa entrada XLR da mesa de som.' },
      { id: 'power', label: 'Mesa ligada', check: { type: 'allActive' }, hint: 'Ligue a mesa de som na tomada do local.' }
    ]
  },
  {
    id: 'f0-05-conversor',
    title: 'A5 · Entradas e conversores',
    intro: true,
    client: 'Produtora audiovisual · primeiro dia',
    chapter: 'Assistente de montagem',
    minLevel: 1,
    requires: ['f0-04-audio'],
    budget: null,
    stars: { efficiency: 1.2, mistakes: 3 },
    skill: 'Converter SDI em HDMI sem perder o sinal',
    summary: 'O monitor só tem HDMI e a câmera está longe, então o instrutor pede o caminho profissional: SDI da câmera até um conversor SDI → HDMI, e HDMI do conversor até o monitor.',
    rundown: [
      ['11:00', 'Problema', 'A câmera vai ficar longe; HDMI não é confiável nessa distância.'],
      ['11:05', 'Conversor', 'Você liga o SDI da câmera na entrada do conversor.'],
      ['11:15', 'Saída', 'O conversor entrega HDMI para o monitor.'],
      ['11:20', 'Conferência', 'A imagem continua aparecendo e o checklist confirma o caminho.']
    ],
    notes: [
      'SDI e HDMI são tipos diferentes: não encaixam diretamente.',
      'O conversor SDI → HDMI tem entrada SDI e saída HDMI. Respeite a direção.',
      'O conversor também precisa de energia.',
      'Esta é a base das câmeras distantes que você vai montar nas próximas fases.'
    ],
    coach: [
      'Mantenha a câmera, o tripé e o monitor.',
      'Adicione um conversor SDI → HDMI.',
      'Ligue a câmera no conversor por SDI e o conversor no monitor por HDMI.',
      'Ligue a câmera, o conversor e o monitor na tomada.'
    ],
    slides: ['converter', 'monitor'],
    steps: [
      { id: 'conv', action: 'Adicione um conversor SDI → HDMI.', equipamento: 'conv-sdi-hdmi', porta: null, validação: 'Conversor com role converter na bancada.', feedback: 'A câmera sai em SDI e o monitor entra em HDMI: o conversor faz a ponte.' },
      { id: 'image', action: 'Ligue SDI da câmera ao conversor e HDMI do conversor ao monitor.', equipamento: 'conv-sdi-hdmi', porta: 'cam-fixa:out-sdi-1 → conv-sdi-hdmi:in-sdi-1 → monitor:in-hdmi-1', validação: 'O monitor mostra a câmera pelo conversor.', feedback: 'Respeite a direção: SDI entra no conversor e HDMI sai dele.' },
      { id: 'power', action: 'Ligue câmera, conversor e monitor na tomada.', equipamento: 'local-tomada', porta: 'out-ac → in-ac', validação: 'Todos os equipamentos ativos.', feedback: 'O conversor ativo também precisa de energia.' },
      { id: 'tripe', action: 'Mantenha a câmera no tripé.', equipamento: 'tripe', porta: null, validação: 'Tripé por câmera confirmado pelo checklist.', feedback: 'A câmera continua no tripé.' }
    ],
    requirements: [
      { id: 'image', label: 'Monitor mostrando a câmera pelo conversor', check: { type: 'shows', role: 'monitor', source: 'camera', min: 1 }, hint: 'Câmera → SDI → conversor SDI/HDMI → HDMI → monitor.' },
      { id: 'conv', label: 'Conversor SDI → HDMI na bancada', check: { type: 'count', role: 'converter', min: 1 }, hint: 'Adicione um conversor SDI → HDMI.' },
      { id: 'power', label: 'Câmera, conversor e monitor ligados', check: { type: 'allActive' }, hint: 'O conversor também precisa de energia.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera continua no tripé.' }
    ]
  },
  {
    id: 'f0-06-captura',
    title: 'A6 · Capturando a câmera',
    intro: true,
    client: 'Produtora audiovisual · primeiro dia',
    chapter: 'Assistente de montagem',
    minLevel: 1,
    requires: ['f0-05-conversor'],
    budget: 1000,
    stars: { efficiency: 1.15, mistakes: 3 },
    skill: 'Capturar HDMI no computador por USB',
    summary: 'Chegou o computador. O instrutor pede para a câmera entrar nele: HDMI da câmera na captura USB e a captura numa entrada USB do computador. O monitor mostra o que o computador recebe.',
    rundown: [
      ['11:30', 'Computador', 'O instrutor apresenta o computador de produção.'],
      ['11:35', 'Captura', 'Você liga o HDMI da câmera na captura USB.'],
      ['11:45', 'USB', 'A captura entra numa porta USB do computador.'],
      ['11:55', 'Monitor', 'O computador manda a imagem para o monitor.']
    ],
    notes: [
      'O computador não tem entrada HDMI: ele precisa de uma captura HDMI → USB.',
      'A captura tem entrada HDMI e saída USB. Não tente ligar HDMI direto no USB.',
      'Ligue o computador, a câmera e o monitor na tomada.',
      'A verba começa a valer aqui: use só o que o checklist pede.'
    ],
    coach: [
      'Adicione um computador e uma captura HDMI → USB.',
      'Câmera → HDMI → captura → USB → computador.',
      'Ligue o HDMI do computador no monitor.',
      'Ligue câmera, computador e monitor na tomada.'
    ],
    slides: ['capture-usb', 'switcher'],
    steps: [
      { id: 'cap', action: 'Adicione uma captura HDMI → USB.', equipamento: 'cap-usb', porta: null, validação: 'Captura com role capture na bancada.', feedback: 'O computador não tem entrada HDMI: use a captura USB.' },
      { id: 'image', action: 'Ligue HDMI da câmera na captura e USB da captura no computador.', equipamento: 'cap-usb', porta: 'cam-fixa:out-hdmi-1 → cap-usb:in-hdmi-1 → pc:in-usb-1', validação: 'O monitor mostra o computador (check shows).', feedback: 'HDMI entra na captura, USB sai dela; HDMI direto no USB não encaixa.' },
      { id: 'power', action: 'Ligue câmera, computador e monitor na tomada.', equipamento: 'local-tomada', porta: 'out-ac → in-ac', validação: 'Todos os equipamentos ativos.', feedback: 'Os três equipamentos precisam de energia.' },
      { id: 'tripe', action: 'Mantenha a câmera no tripé.', equipamento: 'tripe', porta: null, validação: 'Tripé por câmera confirmado pelo checklist.', feedback: 'Adicione um tripé para a câmera.' },
      { id: 'budget', action: 'Confira se o custo ficou dentro da verba.', equipamento: null, porta: null, validação: 'Custo da bancada ≤ verba da etapa.', feedback: 'A verba é de $ 1.000: não adicione equipamento fora do checklist.' }
    ],
    requirements: [
      { id: 'cap', label: 'Captura HDMI → USB na bancada', check: { type: 'count', role: 'capture', min: 1 }, hint: 'Adicione uma captura USB 1× HDMI.' },
      { id: 'image', label: 'Monitor mostrando o computador', check: { type: 'shows', role: 'monitor', source: 'mixer', min: 1 }, hint: 'Ligue uma saída HDMI do computador na entrada do monitor.' },
      { id: 'power', label: 'Câmera, computador e monitor ligados', check: { type: 'allActive' }, hint: 'Os três equipamentos precisam de energia.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera continua no tripé.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A verba é de $ 1.000; não adicione equipamento fora do checklist.' }
    ]
  },
  {
    id: 'f0-07-transmissao',
    title: 'A7 · Primeira transmissão',
    intro: true,
    client: 'Produtora audiovisual · primeiro dia',
    chapter: 'Assistente de montagem',
    minLevel: 1,
    requires: ['f0-06-captura'],
    budget: 1000,
    stars: { efficiency: 1.15, mistakes: 3 },
    skill: 'Levar o programa do computador à internet',
    summary: 'A imagem chega no computador. Agora o instrutor quer ver o programa sair: um cabo de rede do computador até a internet do local, com a câmera chegando no computador e o monitor conferindo.',
    rundown: [
      ['13:30', 'Retorno', 'Depois do almoço, o instrutor pede a primeira transmissão.'],
      ['13:35', 'Rede', 'Você liga o computador à internet do local por cabo.'],
      ['13:45', 'Teste', 'O checklist confirma câmera e computador chegando na internet.'],
      ['13:50', 'Próximo passo', 'Amanhã tem avaliação prática.']
    ],
    notes: [
      'Internet é o destino final do sinal: sem cabo de rede, a transmissão não sai.',
      'O computador já recebe a câmera pela captura USB; agora ele precisa mandar o programa para a internet.',
      'Cabo de rede é mais estável que Wi-Fi para transmissão.',
      'O monitor não é obrigatório para a transmissão, mas ajuda a conferir o programa.'
    ],
    coach: [
      'Mantenha câmera, tripé, captura, computador e monitor.',
      'Ligue o computador na internet do local com cabo de rede.',
      'Confira o checklist: câmera e computador precisam chegar na internet.',
      'Clique em Testar transmissão quando os itens estiverem verdes.'
    ],
    slides: ['network-switch', 'encoder'],
    steps: [
      { id: 'cam', action: 'Confirme que a câmera chega ao computador pela captura.', equipamento: 'cap-usb', porta: 'cam-fixa:out-hdmi-1 → cap-usb → pc', validação: 'Câmera no ar (check reach).', feedback: 'Câmera → captura → computador antes de pensar na internet.' },
      { id: 'mixer', action: 'Ligue a saída RJ45 do computador na internet do local.', equipamento: 'local-internet', porta: 'pc:out-rj45-1 → local-internet:in-rj45-1', validação: 'Computador de corte chega na internet.', feedback: 'Use cabo de rede RJ45; Wi-Fi não é o caminho desta etapa.' },
      { id: 'monitor', action: 'Confira o programa no monitor.', equipamento: 'monitor', porta: 'pc:out-hdmi-1 → monitor:in-hdmi-1', validação: 'Monitor mostra o programa do corte.', feedback: 'Ligue uma saída HDMI do computador no monitor.' },
      { id: 'power', action: 'Confira energia de câmera, computador e monitor.', equipamento: 'local-tomada', porta: 'out-ac → in-ac', validação: 'Todos os equipamentos ativos.', feedback: 'Sem energia o sinal para antes da internet.' },
      { id: 'tripe', action: 'Mantenha a câmera no tripé.', equipamento: 'tripe', porta: null, validação: 'Tripé por câmera confirmado pelo checklist.', feedback: 'A câmera continua no tripé.' },
      { id: 'budget', action: 'Confira a verba de $ 1.000.', equipamento: null, porta: null, validação: 'Custo da bancada ≤ verba da etapa.', feedback: 'Não adicione equipamento que não entra no checklist.' }
    ],
    requirements: [
      { id: 'cam', label: 'Câmera chegando na internet', check: { type: 'reach', role: 'camera', min: 1 }, hint: 'Câmera → captura → computador → internet.' },
      { id: 'mixer', label: 'Computador de corte na internet', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'Ligue a saída de rede do computador na internet do local.' },
      { id: 'monitor', label: 'Monitor mostrando o programa', check: { type: 'monitor' }, hint: 'Ligue uma saída HDMI do computador no monitor.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Câmera, computador e monitor precisam de energia.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera continua no tripé.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A verba é de $ 1.000; não adicione equipamento fora do checklist.' }
    ]
  },
  {
    id: 'f0-08-avaliacao',
    title: 'A8 · Avaliação do assistente',
    intro: true,
    client: 'Produtora audiovisual · avaliação prática',
    chapter: 'Assistente de montagem',
    minLevel: 1,
    requires: ['f0-07-transmissao'],
    budget: 1400,
    stars: { efficiency: 1.15, mistakes: 2 },
    skill: 'Montar uma bancada completa com vídeo, áudio e internet',
    summary: 'Avaliação do primeiro dia: montar sozinho uma bancada completa com câmera, tripé, captura, computador, monitor, microfone, mesa de som, energia e internet. Se o sinal chegar e a verba fechar, você é promovido a operador de montagem.',
    rundown: [
      ['14:00', 'Avaliação', 'O instrutor entrega o checklist e sai da bancada.'],
      ['14:10', 'Vídeo', 'Câmera → captura → computador → monitor.'],
      ['14:20', 'Áudio', 'Microfone → mesa → computador.'],
      ['14:35', 'Transmissão', 'Computador → internet; conferência final e promoção.']
    ],
    notes: [
      'A avaliação junta tudo: vídeo, áudio, energia e rede.',
      'O microfone entra na mesa por XLR; a mesa manda o áudio para o computador por USB.',
      'A câmera entra no computador pela captura HDMI → USB.',
      'A tomada tem três saídas; use uma régua para ligar os quatro equipamentos da house mix.',
      'Fechando a avaliação, a carreira promove você a operador de montagem.'
    ],
    coach: [
      'Monte o vídeo: câmera → captura → computador → monitor.',
      'Monte o áudio: microfone → mesa → computador.',
      'Ligue tudo na energia (use uma régua) e o computador na internet.',
      'Confira o checklist e clique em Testar transmissão.'
    ],
    slides: ['switcher', 'capture-pcie', 'audio-mixer'],
    steps: [
      { id: 'cam', action: 'Monte o vídeo: câmera → captura → computador → internet.', equipamento: 'cap-usb', porta: 'cam-fixa:out-hdmi-1 → cap-usb → pc → local-internet', validação: 'Câmera no ar (check reach).', feedback: 'A câmera precisa chegar no computador pela captura e depois na internet.' },
      { id: 'mixer', action: 'Ligue o computador de corte à internet.', equipamento: 'local-internet', porta: 'pc:out-rj45-1 → local-internet:in-rj45-1', validação: 'Computador de corte no ar.', feedback: 'O programa do computador precisa sair pela porta RJ45.' },
      { id: 'audio', action: 'Monte o áudio: microfone → XLR → mesa → computador.', equipamento: 'mesa-som', porta: 'mic-fio:out-xlr-1 → mesa-som:in-xlr-1 → pc:in-usb-1', validação: 'Som do microfone chega na mesa (check fed).', feedback: 'Microfone entra na mesa por XLR; a mesa manda a mixagem para o computador por USB.' },
      { id: 'monitor', action: 'Ligue o monitor numa saída do computador.', equipamento: 'monitor', porta: 'pc:out-hdmi-1 → monitor:in-hdmi-1', validação: 'Monitor mostrando o programa.', feedback: 'O monitor confere o que está indo ao ar.' },
      { id: 'power', action: 'Ligue tudo na energia; use uma régua na house mix.', equipamento: 'regua', porta: 'local-tomada:out-ac → regua:in-ac-1 → equipamentos', validação: 'Todos os equipamentos ativos.', feedback: 'A tomada tem três saídas: uma régua multiplica pontos sem ligar régua em régua.' },
      { id: 'tripe', action: 'Apoie a câmera no tripé.', equipamento: 'tripe', porta: null, validação: 'Tripé por câmera confirmado pelo checklist.', feedback: 'A câmera não fica na mão na avaliação.' },
      { id: 'budget', action: 'Feche a avaliação dentro da verba de $ 1.400.', equipamento: null, porta: null, validação: 'Custo da bancada ≤ verba da etapa.', feedback: 'Monte enxuto: só o que o checklist pede.' }
    ],
    requirements: [
      { id: 'cam', label: 'Câmera chegando na internet', check: { type: 'reach', role: 'camera', min: 1 }, hint: 'Câmera → captura → computador → internet.' },
      { id: 'mixer', label: 'Computador de corte na internet', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O computador precisa receber a câmera e o áudio e mandar o programa para a internet.' },
      { id: 'audio', label: 'Áudio do microfone chegando na mesa', check: { type: 'fed', role: 'audio-mixer', min: 1 }, hint: 'Ligue o microfone numa entrada XLR da mesa de som.' },
      { id: 'monitor', label: 'Monitor mostrando o programa', check: { type: 'monitor' }, hint: 'Ligue uma saída HDMI do computador no monitor.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Use a tomada e uma régua para ligar câmera, computador, monitor e mesa.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera não fica na mão.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A avaliação tem verba de $ 1.400; monte enxuto.' }
    ]
  }
];

// Anexa o dicionário sem alterar os campos canônicos usados por saves e pelo motor.
for (const phase of INTRO) phase.i18n = INTRO_I18N[phase.id] || {};

export const INTRO_IDS = INTRO.map((p) => p.id);
export const introText = (field, lang = 'pt') => ccText(field, lang);
export { localizeIntroPhase };

// O coach guiado usa o resultado real do motor para avançar: um passo só fecha
// quando o requisito ligado a ele é confirmado por evaluate(). Nunca liga cabos sozinho.
export function stepDone(step, evaluation) {
  if (!step || !evaluation || !Array.isArray(evaluation.reqs)) return false;
  const req = evaluation.reqs.find((r) => r.id === step.id);
  return !!req?.ok;
}

export const firstPendingStep = (phase, evaluation) =>
  (phase?.steps || []).find((step) => !stepDone(step, evaluation)) || null;
