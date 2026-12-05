// Fase dedicada C31: estúdio remoto com PTZ, NDI e PoE.
// Vive fora de BRIEFINGS, como CAMPAIGN2..CAMPAIGN6: o coordenador integra em ALL_PHASES.
// Só usa equipamentos, portas, roles e checks que já existem no catálogo e no motor.
//
// Eixo didático: a imagem da câmera PTZ chega à internet por NDI (cabo de programa),
// enquanto PoE só alimenta a câmera e ctrl/tally são controle — nenhum dos dois
// carrega o programa. A referência usa PoE; a alternativa usa AC direto.
export const CAMPAIGN7 = [
  {
    id: 'c31-estudio-ptz-remoto',
    title: 'C31 · Estúdio remoto com PTZ, NDI e PoE',
    chapter: 'Televisão',
    client: 'Rede regional · telejornal de estúdio remoto',
    minLevel: 52,
    requires: ['c30-final-esportiva'],
    budget: 7000,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Telejornal de 1 hora num estúdio remoto montado em sala comercial. Uma câmera PTZ NDI alimentada por PoE, vídeo pela rede até um decoder NDI → HDMI, corte numa mesa SDI, encoder separado para a internet e um segundo link de reserva. O controle de pan/tilt/zoom e o tally ficam à parte do programa.',
    rundown: [
      ['18:00', 'Abertura', 'Vinheta e manchetes com a PTZ enquadrando a âncora; o programa já sai pelo encoder.'],
      ['18:08', 'Bloco local', 'O operador de PTZ reposiciona a câmera por presets enquanto o operador de corte chama o plano na mesa.'],
      ['18:30', 'Entrevista remota', 'A PTZ vira para o convidado; o decoder NDI entrega a imagem à house mix sem cabo HDMI longo.'],
      ['18:50', 'Últimas notícias', 'A central de tally acende na câmera; o link principal cai e a transmissão segue pelo modem de reserva.'],
      ['19:00', 'Encerramento', 'Créditos finais e saída do ar; a equipe confere a luz de tally e o estado dos dois links de internet.']
    ],
    notes: [
      'A câmera PTZ NDI tem duas entradas de alimentação: AC ou PoE. Na montagem enxuta, o switch PoE de 8 portas alimenta a câmera pelo cabo de rede PoE; na alternativa, a câmera vai direto na tomada. As duas opções deixam a câmera ligada — o importante é escolher uma.',
      'PoE é alimentação, não imagem: o cabo PoE não carrega o programa. O vídeo sai pela porta NDI da câmera e entra no decoder NDI → HDMI. Um cabo de controle liga a saída ctrl da mesa de corte na entrada ctrl da PTZ; ele comanda o movimento, mas não transporta vídeo nem áudio.',
      'O decoder devolve HDMI. Como a mesa de corte é SDI, o HDMI passa por um conversor HDMI → SDI antes de entrar na mesa. O programa sai da mesa por SDI para o monitor e para o encoder SDI separado; a mesa não vai direto na internet.',
      'O encoder entrega o programa a um switch de rede, que distribui o sinal ao ponto de internet do estúdio e ao modem 4G de reserva. São dois pontos de internet na bancada: se o principal falhar, o backup continua no ar.',
      'A central de tally acende a luz da câmera quando ela entra no ar. Tally e controle PTZ são sinais de operação: ficam fora do caminho do programa e não contam como vídeo.',
      'Um operador de corte e um operador de PTZ são necessários: um escolhe os planos na mesa, o outro cuida dos presets e do enquadramento da câmera robótica.',
      'A sala tem três tomadas na parede e um ponto de internet. Três réguas alimentam o switch PoE, o decoder, o conversor, a mesa, o encoder, o monitor, o switch de rede, o modem, a central de tally e a câmera na alternativa.',
      'A rede reservou $ 7.000 para o telejornal remoto. Decoder, conversor, switch PoE, encoder e os dois operadores precisam caber na verba.'
    ],
    requirements: [
      { id: 'ptz', label: 'Câmera PTZ no ar', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'A PTZ precisa estar ativa (AC ou PoE) e com o vídeo chegando à internet.' },
      { id: 'ndi', label: 'Vídeo da PTZ chega por NDI', check: { type: 'via', role: 'camera-ptz', cable: 'ndi', min: 1 }, hint: 'Ligue a saída NDI da câmera ao decoder NDI → HDMI. O cabo de controle não carrega imagem.' },
      { id: 'decoder', label: 'Decoder NDI → HDMI na house mix', check: { type: 'count', role: 'decoder', min: 1 }, hint: 'O fluxo NDI precisa virar HDMI antes de entrar no conversor para a mesa SDI.' },
      { id: 'mixer', label: 'Corte na mesa SDI', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'A mesa junta o vídeo da PTZ, o áudio e manda o programa ao encoder.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O encoder SDI recebe a saída da mesa e é o único caminho da mesa até a internet.' },
      { id: 'mv', label: 'Monitor no corte', check: { type: 'monitor' }, hint: 'Ligue um monitor SDI numa saída da mesa de corte para acompanhar o programa.' },
      { id: 'ptz-op', label: 'Operador de PTZ contratado', check: { type: 'count', role: 'ptz-operator', min: 1 }, hint: 'Alguém precisa operar os presets e o pan/tilt/zoom da câmera robótica.' },
      { id: 'tally', label: 'Central de tally no estúdio', check: { type: 'count', role: 'tally', min: 1 }, hint: 'A central acende a luz da câmera no ar. Tally é controle, não imagem.' },
      { id: 'backup', label: 'Internet principal e link de reserva', check: { type: 'count', role: 'internet', min: 2 }, hint: 'O ponto de internet do local e o modem 4G são os dois destinos do programa.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar o telejornal e chamar os planos da PTZ.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Confira AC ou PoE na câmera, a energia do decoder, do conversor, da mesa, do encoder, do monitor, do switch, do modem e da central de tally.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O conversor HDMI → SDI é barato e evita trocar a mesa inteira; o switch PoE substitui a fonte da câmera.' }
    ]
  }
];
