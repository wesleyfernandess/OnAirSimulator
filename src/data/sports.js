// Lote 2 de campanha: esportes. Fases separadas para manter briefings.js legível.
// Todos os equipamentos vêm do catálogo existente; nada de motor novo.
export const SPORTS = [
  {
    id: 'f17-volei',
    title: 'Fase 17 · Vôlei no ginásio',
    client: 'Liga de Vôlei do interior',
    minLevel: 17,
    chapter: 'Esportes',
    budget: 4500,
    stars: { efficiency: 1.05, mistakes: 1 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Final de vôlei em ginásio municipal, com 3 câmeras, narração, torcida, replay e uma TV na mesa da arbitragem mostrando o programa.',
    rundown: [
      ['19:00', 'Abertura', 'Apresentação das equipes e cartela da liga.'],
      ['19:10', 'Primeiro set', 'Narração, torcida e três câmeras: geral, acompanhamento e saque.'],
      ['19:40', 'Intervalo', 'Replay dos melhores rallys e entrevista rápida.'],
      ['19:50', 'Sets finais', 'Replay nos pontos decisivos e TV da arbitragem no programa.'],
      ['21:00', 'Premiação', 'Entrega da taça e encerramento.']
    ],
    notes: [
      'Duas câmeras ficam do outro lado da quadra, a mais de 25 m da house mix: use SDI.',
      'A narração é sem fio; a torcida precisa de microfone ambiente.',
      'O replay recebe uma câmera por SDI e devolve o lance para o corte.',
      'A TV da arbitragem precisa mostrar o programa, não uma câmera solta.',
      'A liga paga $ 4.500 pela transmissão.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Geral, acompanhamento e saque.' },
      { id: 'sdi', label: '2 câmeras longe por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 2 }, hint: 'As câmeras do outro lado da quadra precisam de SDI ou conversor.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte recebe câmeras, replay e áudio.' },
      { id: 'narra', label: 'Narração no ar', check: { type: 'reach', role: 'mic-wireless', min: 1 }, hint: 'Sem fio: pilha, receptor e XLR na mesa.' },
      { id: 'amb', label: 'Torcida no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente para a arquibancada.' },
      { id: 'replay', label: 'Replay chegando no ar', check: { type: 'reach', role: 'replay', min: 1 }, hint: 'Servidor de replay com câmera entrando e saída no corte.' },
      { id: 'tv', label: 'TV da arbitragem mostrando o programa', check: { type: 'shows', role: 'return-tv', source: 'mixer', min: 1 }, hint: 'A TV precisa receber o corte; distribua se faltar saída.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Monitor direto numa saída do corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Separe a energia da house mix e da lateral da quadra.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Três câmeras, três tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar o jogo.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Replay e equipe pesam; não adicione equipamento fora do checklist.' }
    ]
  },
  {
    id: 'f18-basquete',
    title: 'Fase 18 · Basquete com placar',
    client: 'Clube de Basquete Horizonte',
    minLevel: 18,
    chapter: 'Esportes',
    budget: 6500,
    stars: { efficiency: 1.05, mistakes: 1 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Jogo de basquete com 4 câmeras, dois narradores, torcida, replay, placar no GC e encoder separado do corte.',
    rundown: [
      ['20:00', 'Abertura', 'Cartela do clube e apresentação das equipes.'],
      ['20:10', 'Primeiro quarto', 'Narração dupla, torcida e quatro câmeras.'],
      ['20:35', 'Intervalo', 'Replay dos melhores lances e placar no GC.'],
      ['20:45', 'Quartos finais', 'Replay e placar durante toda a transmissão.'],
      ['22:00', 'Encerramento', 'Melhor jogador, entrevista e cartela final.']
    ],
    notes: [
      'São 4 câmeras: geral, acompanhamento, cesta e banco. Pelo menos duas ficam longe da house mix.',
      'Dois narradores usam microfones sem fio; a torcida precisa de ambiente.',
      'O GC mostra placar e nome dos jogadores; a saída HDMI entra numa captura do corte.',
      'O programa vai para a internet por um encoder separado. O corte não se liga direto na internet.',
      'O ginásio tem 3 tomadas na house mix e 4 na lateral; use duas réguas na house mix.',
      'O clube paga $ 6.500 pela transmissão.'
    ],
    requirements: [
      { id: 'cams', label: '4 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 4 }, hint: 'Geral, acompanhamento, cesta e banco.' },
      { id: 'sdi', label: '2 câmeras longe por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 2 }, hint: 'Câmera SDI ou HDMI + conversor ao lado da câmera.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte junta câmeras, replay, GC e áudio.' },
      { id: 'mics', label: '2 microfones no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Dois narradores, cada um com seu microfone.' },
      { id: 'amb', label: 'Torcida no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente para a arquibancada.' },
      { id: 'replay', label: 'Replay no ar', check: { type: 'reach', role: 'replay', min: 1 }, hint: 'Servidor de replay com câmera e saída no corte.' },
      { id: 'gc', label: 'GC do placar no ar', check: { type: 'reach', role: 'graphics', min: 1 }, hint: 'O GC é uma fonte HDMI; entre numa captura do corte.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O corte manda o programa para o encoder; só o encoder vai para a internet.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Monitor direto numa saída do corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: corte, replay, mesa, receptor, GC, monitor e encoder. Palco: 4 câmeras.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Quatro tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar o jogo.' },
      { id: 'crew', label: '2 cinegrafistas', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Quatro câmeras e dois operadores.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Encoder e GC pesam; controle câmeras e equipe.' }
    ]
  },
  {
    id: 'f19-futebol',
    title: 'Fase 19 · Futebol regional',
    client: 'Federação Regional de Futebol',
    minLevel: 19,
    chapter: 'Esportes',
    budget: 7500,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Final em campo aberto: 4 câmeras, 3 longe da house mix, narração, torcida, replay, GC, encoder separado e modem 4G como link reserva.',
    rundown: [
      ['15:00', 'Abertura', 'Cartela da federação e entrada das equipes.'],
      ['15:10', 'Primeiro tempo', 'Quatro câmeras, narração e torcida.'],
      ['15:55', 'Intervalo', 'Replay dos lances e estatísticas no GC.'],
      ['16:10', 'Segundo tempo', 'Replay, GC e cobertura das laterais.'],
      ['17:00', 'Premiação', 'Entrega da taça e encerramento.']
    ],
    notes: [
      'Três câmeras ficam do outro lado do campo, a mais de 30 m da house mix: SDI obrigatório.',
      'A narração é sem fio; a torcida precisa de ambiente.',
      'O GC mostra placar e cartões. O encoder fica separado do corte.',
      'O modem 4G é o link reserva: o motor valida a presença de duas fontes de internet, não o failover automático.',
      'O campo tem 4 tomadas na lateral e 3 na house mix. Duas réguas resolvem a house mix.',
      'A federação paga $ 7.500 pela final.'
    ],
    requirements: [
      { id: 'cams', label: '4 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 4 }, hint: 'Geral, lateral, gol e banco.' },
      { id: 'sdi', label: '3 câmeras longe por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 3 }, hint: 'Campo aberto: HDMI não chega; use SDI ou conversor.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte recebe as 4 câmeras, replay, GC e áudio.' },
      { id: 'mics', label: '2 microfones no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Narração principal e comentarista.' },
      { id: 'amb', label: 'Torcida no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente para o estádio.' },
      { id: 'replay', label: 'Replay no ar', check: { type: 'reach', role: 'replay', min: 1 }, hint: 'Servidor de replay com câmera e saída no corte.' },
      { id: 'gc', label: 'GC no ar', check: { type: 'reach', role: 'graphics', min: 1 }, hint: 'Placar e cartões são uma fonte HDMI do corte.' },
      { id: 'encoder', label: 'Programa pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O corte não vai direto na internet; só o encoder.' },
      { id: 'net', label: 'Duas fontes de internet na bancada', check: { type: 'count', role: 'internet', min: 2 }, hint: 'Internet do local + modem 4G de reserva.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Monitor direto numa saída do corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: corte, replay, mesa, receptor, GC, monitor, encoder e modem. Lateral: 4 câmeras.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Quatro tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar a final.' },
      { id: 'crew', label: '2 cinegrafistas', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Quatro câmeras e dois operadores.' },
      { id: 'video', label: 'Técnico de vídeo contratado', check: { type: 'count', role: 'video-tech', min: 1 }, hint: 'SDI, encoder e backup pedem alguém na infraestrutura.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Equipe e modem pesam; o resto precisa caber.' }
    ]
  },
  {
    id: 'f20-kart',
    title: 'Fase 20 · Kart no circuito',
    client: 'Circuito Veloz',
    minLevel: 20,
    chapter: 'Esportes',
    budget: 4200,
    stars: { efficiency: 1.05, mistakes: 1 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Etapa de kart ao ar livre, com 2 câmeras, repórter sem fio, som dos motores, monitor e link 4G de reserva.',
    rundown: [
      ['10:00', 'Treino', 'Câmera geral e câmera na curva; repórter no grid.'],
      ['10:30', 'Largada', 'Narração, motores e acompanhamento da prova.'],
      ['11:00', 'Final', 'Últimas voltas, pódio e entrevistas.'],
      ['11:30', 'Encerramento', 'Cartela e saída do ar.']
    ],
    notes: [
      'A câmera da curva fica a mais de 30 m da house mix: use SDI.',
      'O repórter usa microfone sem fio; os motores são o ambiente.',
      'O modem 4G é o link reserva. O motor valida a presença, não o failover.',
      'O circuito tem 3 tomadas na house mix e 4 na área do pódio.',
      'O cliente paga $ 4.200 pela etapa.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Geral e curva.' },
      { id: 'sdi', label: '1 câmera longe por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 }, hint: 'A câmera da curva está longe; HDMI não chega.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte junta as câmeras, o repórter e o ambiente.' },
      { id: 'report', label: 'Repórter no ar', check: { type: 'reach', role: 'mic-wireless', min: 1 }, hint: 'Sem fio: pilha, receptor e XLR na mesa.' },
      { id: 'amb', label: 'Motores no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente para a pista.' },
      { id: 'net', label: 'Duas fontes de internet na bancada', check: { type: 'count', role: 'internet', min: 2 }, hint: 'Internet do local + modem 4G.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Monitor numa saída do corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: corte, mesa, receptor, monitor e modem. Pódio: 2 câmeras.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar a prova.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A verba é curta: duas câmeras e um repórter bastam.' }
    ]
  }
];
