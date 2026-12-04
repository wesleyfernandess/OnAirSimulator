// Briefings (fases). Os requisitos usam um mini-DSL avaliado em engine/graph.js:
//  reach   { role, min }      -> N equipamentos com essa função com sinal chegando na internet
//  monitor { role? }          -> um equipamento com esse role (padrão 'monitor') ligado e recebendo cabo de
//                                sinal direto de um mixer que está no ar. Ex.: { type: 'monitor' } = multiview;
//                                { type: 'monitor', role: 'screen' } = programa no telão do local
//  allActive {}               -> todo equipamento no tabuleiro está funcionando (energia, pilha, lente)
//  count   { role, min }      -> N itens com essa função no tabuleiro (ex.: operador)
//  perRole { role, per }      -> pelo menos um "role" para cada "per" (ex.: tripé por câmera)
//  fed     { role, min }      -> N equipamentos com essa função, ligados, recebendo som que saiu de
//                                um microfone (ex.: retorno nos fones: mic -> mesa de som -> amplificador -> fone)
//  via     { role, cable, min } -> N equipamentos com essa função no ar cujo sinal chega na internet passando
//                                por pelo menos um cabo do tipo `cable`. Ex.: { role:'camera', cable:'sdi', min:3 }:
//                                câmera HDMI -> conversor HDMI→SDI -> cabo SDI -> captura conta; HDMI direto não conta
//  budget  {}                 -> custo total do setup (equipamentos, cabos e equipe) <= briefing.budget
//
// Campos do briefing ligados ao orçamento (v0.3):
//  budget                     -> verba/cachê fixo que o cliente paga pelo evento, em $ (moeda neutra do jogo)
//  stars.efficiency           -> 3ª estrela pede custo <= custo da referência × efficiency
//  minLevel                   -> nível da Carreira que libera a fase (v0.2)
//
// Campo do local:
//  venue                      -> ids de equipamentos fixos do local (fixed: true) que já começam na bancada.
//                                Padrão, sem venue: ['local-tomada', 'local-internet'].
//                                Ex.: Fase 3 acrescenta 'local-mesa-pa' (mesa do PA da igreja) e 'local-telao'.
export const BRIEFINGS = [
  {
    id: 'f1-forum',
    title: 'Fase 1 · Fórum com palestra',
    client: 'Associação Comercial da cidade',
    minLevel: 1,
    budget: 4000,
    stars: { efficiency: 1.05 },
    summary: 'Evento de 3 horas num auditório, transmitido ao vivo pela internet. Você monta toda a produção do zero.',
    rundown: [
      ['00:00', 'Cartela de abertura', 'Arte parada com o nome do evento, rodando do computador.'],
      ['00:01', 'Apresentador entra', 'Abre o evento andando pelo palco, com microfone sem fio.'],
      ['00:05', 'Vídeo introdutório', 'Vídeo institucional de 2 minutos.'],
      ['00:08', 'Palestra', 'Palestrante fala no púlpito, com microfone, e passa slides de PowerPoint no notebook dele.'],
      ['00:08', '3 câmeras', 'Plano geral, close do palco e plateia, cortando ao vivo.'],
      ['02:50', 'Vídeo de encerramento', 'Vídeo dos patrocinadores e fim da transmissão.']
    ],
    notes: [
      'Áudio ambiente da plateia (palmas, perguntas) tem que estar na transmissão.',
      'O local só tem 3 tomadas e um ponto de internet cabeada perto da house mix.',
      'O cliente paga $ 4.000 fechados pelo evento. O custo do setup soma equipamentos, cabos e equipe; o que sobrar é o lucro da produtora.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Câmera → (conversor) → captura ou mesa de corte → computador → internet.' },
      { id: 'mixer', label: 'Corte num computador ou mesa de corte', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'Alguém precisa juntar as fontes e mandar para a internet.' },
      { id: 'slides', label: 'Slides do palestrante no ar', check: { type: 'reach', role: 'slides', min: 1 }, hint: 'Saída HDMI do notebook precisa entrar numa captura ou na mesa de corte.' },
      { id: 'playback', label: 'Cartela e vídeos rodando', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'Um computador ou notebook no fluxo roda os vídeos.' },
      { id: 'mic-sf', label: 'Microfone sem fio do apresentador no ar', check: { type: 'reach', role: 'mic-wireless', min: 1 }, hint: 'Microfone sem fio precisa de pilhas, receptor e uma entrada XLR.' },
      { id: 'mics', label: '3 microfones no ar (2 vozes + ambiente)', check: { type: 'reach', role: 'mic', min: 3 }, hint: 'Apresentador + palestrante + ambiente = 3 microfones chegando no ar.' },
      { id: 'amb', label: 'Áudio ambiente no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone condensador apontado para a plateia.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor na saída do computador ou da mesa de corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Confira energia, pilhas e lentes.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés do catálogo.' },
      { id: 'op', label: 'Operador contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa operar no dia.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Some equipamentos, cabos e equipe e tire o que sobra.' }
    ]
  },
  {
    id: 'f2-podcast',
    title: 'Fase 2 · Podcast com 2 câmeras',
    client: 'Canal de entrevistas (podcast semanal)',
    minLevel: 2,
    budget: 2700,
    stars: { efficiency: 1.05 },
    summary: 'Gravação e live de 1h30 num estúdio pequeno. Dois apresentadores e um convidado conversam sentados à mesa, e o episódio vai ao vivo para a internet enquanto grava.',
    rundown: [
      ['00:00', 'Vinheta de abertura', 'Vídeo curto com a marca do canal, rodando de um computador.'],
      ['00:01', 'Boas-vindas', 'Os 2 apresentadores abrem o episódio e chamam o convidado.'],
      ['00:05', 'Conversa', 'Três pessoas falando à mesa, cada uma com o seu microfone.'],
      ['00:05', '2 câmeras', 'Uma no plano geral da mesa e outra no convidado. O operador corta entre elas conforme quem fala.'],
      ['01:25', 'Encerramento', 'Agradecimentos e cartela final com as redes do canal.'],
      ['01:30', 'Fim da live', 'Sai do ar e a gravação é encerrada.']
    ],
    notes: [
      'Estúdio pequeno: câmeras, mesa e house mix ficam a poucos metros. Cabo HDMI dá conta.',
      'Cada participante precisa ouvir os outros no fone (retorno). Sem isso, um fala por cima do outro.',
      'Sem microfone sem fio e sem slides: todo mundo fica sentado.',
      'O estúdio tem só 3 tomadas e um ponto de internet cabeada.',
      'O cliente paga $ 2.700 fechados pelo episódio. O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Estúdio pequeno: câmera → cabo HDMI → mesa de corte ou captura → internet.' },
      { id: 'mixer', label: 'Corte num computador ou mesa de corte', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'Alguém precisa juntar as câmeras e mandar o programa para a internet.' },
      { id: 'playback', label: 'Vinheta e cartela rodando', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'A vinheta sai de um computador. Se o corte for numa mesa de hardware, ela não roda vídeo sozinha.' },
      { id: 'mics', label: '3 microfones no ar', check: { type: 'reach', role: 'mic', min: 3 }, hint: 'Um microfone por pessoa. Eles entram numa mesa de som, e a mesa manda o áudio para o corte.' },
      { id: 'fones', label: 'Retorno nos 3 fones', check: { type: 'fed', role: 'headphone', min: 3 }, hint: 'Fone não liga direto no microfone. A mesa de som tem uma saída que pode ir para um amplificador de fones.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor na saída do computador ou da mesa de corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Conte quantos equipamentos pedem energia. São só 3 tomadas na parede.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés do catálogo.' },
      { id: 'op', label: 'Operador contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa operar o corte no dia.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A verba é menor que a do fórum. Escolha o caminho de corte mais barato que ainda cumpra tudo.' }
    ]
  },
  {
    id: 'f3-culto',
    title: 'Fase 3 · Culto com banda',
    client: 'Igreja Batista do bairro (equipe de mídia)',
    minLevel: 3,
    budget: 3000,
    stars: { efficiency: 1.05 },
    venue: ['local-tomada', 'local-internet', 'local-mesa-pa', 'local-telao'],
    summary: 'Culto de domingo à noite, 2 horas, com banda ao vivo. A igreja quer transmitir pela internet e mostrar o mesmo programa no telão do templo.',
    rundown: [
      ['19:00', 'Abertura', 'Cartela com o nome da igreja e contagem regressiva, rodando do computador.'],
      ['19:05', 'Louvor com a banda', 'Banda no palco e congregação cantando. Letras das músicas aparecem na tela.'],
      ['19:05', '3 câmeras', 'Plano geral do fundo do templo, câmera no palco (banda) e câmera no púlpito.'],
      ['19:35', 'Avisos', 'Arte dos avisos da semana, rodando do computador.'],
      ['19:45', 'Mensagem do pastor', 'Pastor prega no púlpito por cerca de 50 minutos.'],
      ['20:35', 'Louvor final', 'Banda volta, congregação canta junto, com letras na tela.'],
      ['20:55', 'Encerramento', 'Oração final, cartela com as redes da igreja e fim da transmissão.']
    ],
    notes: [
      'A banda e o pastor já são microfonados pelo técnico de som da igreja. Não microfone tudo de novo: peça uma saída auxiliar (XLR) da mesa do PA.',
      'A mesa do PA mistura só o que está no palco. A congregação cantando precisa de um microfone ambiente próprio, senão a live soa vazia.',
      'O programa (o corte) também vai para o telão do templo, que tem entrada HDMI e fica perto da house mix.',
      'A house mix fica no fundo do templo: a câmera do plano geral está ao lado dela, mas as câmeras do palco e do púlpito ficam a uns 25 m dela. Cabo HDMI não chega com sinal a essa distância.',
      'O local libera só 3 tomadas perto da house mix e um ponto de internet cabeada.',
      'A igreja paga $ 3.000 fechados pelo culto. O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Palco e púlpito ficam longe da house mix. Que tipo de cabo aguenta essa distância?' },
      { id: 'sdi', label: 'Câmeras longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 3 }, hint: 'HDMI não aguenta 25 m: a imagem falha bem antes disso. SDI aguenta. Use câmera com saída SDI ou um conversor HDMI → SDI ao lado da câmera, e leve o cabo SDI até a house mix.' },
      { id: 'mixer', label: 'Corte num computador ou mesa de corte', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'Conte quantas saídas de vídeo o corte precisa: uma para o multiview e outra para o telão.' },
      { id: 'playback', label: 'Letras e avisos rodando', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'Letras e avisos saem de um computador. Se o corte já é um computador, ele pode rodar isso também.' },
      { id: 'pa', label: 'Áudio da mesa do PA no ar', check: { type: 'reach', role: 'pa-feed', min: 1 }, hint: 'A mesa do PA já está na bancada. A saída auxiliar dela é XLR: onde o corte recebe XLR?' },
      { id: 'amb', label: 'Congregação (ambiente) no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone condensador apontado para a congregação. Ele entra junto com a mesa do PA no mesmo caminho de áudio.' },
      { id: 'telao', label: 'Programa no telão', check: { type: 'monitor', role: 'screen' }, hint: 'O telão mostra o corte, não uma câmera solta. Ligue uma saída do corte na entrada HDMI dele.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do computador ou da mesa de corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'A mesa do PA e o telão são da igreja. Conte só o que você trouxe e precisa de tomada.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés do catálogo.' },
      { id: 'op', label: 'Operador contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa operar o corte no dia.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Você não precisa pagar microfones para a banda: a mesa do PA já entrega tudo.' }
    ]
  }
];

export const UPCOMING = [
  { id: 'f4-show',    title: 'Fase 4 · Show com câmeras longe da house mix', minLevel: 4 },
];
