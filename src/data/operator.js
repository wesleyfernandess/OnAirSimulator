// Capítulo 2: primeiras produções como operador de montagem.
// B1 ensina gravação local (sem internet): distribuir vídeo, gravar e monitorar.
// B2 ensina reunião híbrida: microfone no computador, tela local e transmissão.
// Dificuldade recomendada: Fácil, ainda com instruções e tolerância a erros.
export const OPERATOR = [
  {
    id: 'b1-gravacao',
    title: 'B1 · Gravando um podcast',
    guided: true,
    local: true,
    client: 'Estúdio pequeno · gravação de episódio',
    chapter: 'Operador de montagem',
    minLevel: 1,
    requires: ['f0-08-avaliacao'],
    budget: 1300,
    stars: { efficiency: 1.15, mistakes: 3 },
    skill: 'Gravar vídeo e áudio com monitoração, sem internet',
    summary: 'Primeiro trabalho como operador: gravar um episódio de podcast em vídeo e áudio, sem transmissão. A câmera precisa aparecer no monitor e no gravador de vídeo, e o microfone precisa chegar no gravador de áudio.',
    rundown: [
      ['14:00', 'Briefing', 'O cliente quer o episódio gravado em vídeo e áudio separados.'],
      ['14:10', 'Vídeo', 'Câmera, distribuidor, monitor de conferência e gravador de vídeo.'],
      ['14:25', 'Áudio', 'Microfone na mesa e gravação de áudio fora da câmera.'],
      ['14:45', 'Conferência', 'Os dois gravadores recebem sinal; a internet não entra nesta etapa.']
    ],
    notes: [
      'Esta fase é local: não precisa de internet nem de transmissão.',
      'A câmera tem uma saída HDMI só. Para levar a mesma imagem ao monitor e ao gravador, distribua o sinal.',
      'O gravador de vídeo grava a imagem da câmera; o gravador de áudio grava a saída da mesa.',
      'O monitor serve para conferir o enquadramento enquanto a gravação acontece.',
      'A verba é de $ 1.300: dois gravadores e um distribuidor já pesam.'
    ],
    coach: [
      'Adicione câmera, tripé, distribuidor, monitor e gravador de vídeo.',
      'Distribua o HDMI da câmera para o monitor e para o gravador.',
      'Leve o microfone à mesa e a saída da mesa ao gravador de áudio.',
      'Ligue tudo e confira os dois gravadores.'
    ],
    requirements: [
      { id: 'vrec', label: 'Gravador de vídeo recebendo a câmera', check: { type: 'shows', role: 'recorder', source: 'camera', min: 1 }, hint: 'Câmera → distribuidor → gravador de vídeo. Não basta ter o gravador: ele precisa receber a imagem.' },
      { id: 'mon', label: 'Monitor mostrando a câmera', check: { type: 'shows', role: 'monitor', source: 'camera', min: 1 }, hint: 'A mesma saída da câmera precisa chegar ao monitor. Use o distribuidor.' },
      { id: 'arec', label: 'Gravador de áudio recebendo o microfone', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'Microfone → mesa de som → gravador de áudio por XLR.' },
      { id: 'dist', label: 'Distribuidor de vídeo na bancada', check: { type: 'count', role: 'distributor', min: 1 }, hint: 'Uma saída de câmera não alimenta dois destinos. Adicione um distribuidor.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Câmera, distribuidor, dois gravadores, monitor e mesa precisam de energia. Use réguas.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera fica firme no tripé durante a gravação.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A verba é de $ 1.300; não adicione transmissão nem equipamento fora do checklist.' }
    ]
  },
  {
    id: 'b2-reuniao',
    title: 'B2 · Reunião híbrida',
    guided: true,
    client: 'Escritório · reunião com participantes remotos',
    chapter: 'Operador de montagem',
    minLevel: 1,
    requires: ['b1-gravacao'],
    budget: 2000,
    stars: { efficiency: 1.15, mistakes: 3 },
    venue: ['local-tomada', 'local-internet', 'local-telao'],
    skill: 'Levar câmera e microfone ao computador e mostrar o programa na sala',
    summary: 'Reunião híbrida: parte das pessoas está na sala, parte está na chamada. A câmera e o microfone entram no computador, a TV da sala mostra o programa e a reunião vai para a internet.',
    rundown: [
      ['09:00', 'Abertura', 'O computador recebe a chamada e o apresentador fala na sala.'],
      ['09:05', 'Entrada', 'Câmera e microfone precisam chegar no computador.'],
      ['09:15', 'Sala', 'A TV local mostra o programa para quem está presencial.'],
      ['10:00', 'Encerramento', 'A chamada termina e a transmissão é encerrada.']
    ],
    notes: [
      'A câmera entra no computador pela captura HDMI → USB.',
      'O microfone entra na interface e a interface entrega o áudio ao computador por USB.',
      'A TV da sala mostra o programa do computador; é diferente do monitor do operador.',
      'A reunião vai para a internet pelo cabo de rede do computador.',
      'A TV do local é fixa; não precisa de energia da produtora nem entra na verba.'
    ],
    coach: [
      'Adicione câmera, tripé, captura, computador, interface, microfone e monitor.',
      'Câmera → captura → computador; microfone → interface → computador.',
      'Computador → TV da sala e computador → monitor do operador.',
      'Computador → internet e clique em Testar transmissão.'
    ],
    requirements: [
      { id: 'cam', label: 'Câmera chegando na internet', check: { type: 'reach', role: 'camera', min: 1 }, hint: 'Câmera → captura → computador → internet.' },
      { id: 'mixer', label: 'Computador de corte na internet', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'Ligue a saída de rede do computador na internet do local.' },
      { id: 'mic', label: 'Microfone chegando no computador', check: { type: 'fed', role: 'mixer', min: 1 }, hint: 'Microfone → interface → USB do computador. Sem áudio, a reunião fica muda.' },
      { id: 'sala', label: 'TV da sala mostrando o programa', check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 }, hint: 'Ligue uma saída HDMI do computador na TV da sala.' },
      { id: 'mon', label: 'Monitor do operador mostrando o programa', check: { type: 'shows', role: 'monitor', source: 'mixer', min: 1 }, hint: 'Se o computador tem uma saída só, distribua para a TV e para o monitor.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Câmera, computador, monitor e interface precisam de energia.' },
      { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera fica firme no tripé durante a reunião.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A verba é de $ 2.000; a TV do local não custa nada.' }
    ]
  }
];
