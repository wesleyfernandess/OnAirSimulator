// Lote de campanha C7–C12: seis produções que fecham a campanha em 42 fases.
// Vive fora de BRIEFINGS como o C1–C6: entra em ALL_PHASES depois de INTRO, OPERATOR,
// BRIEFINGS e CAMPAIGN2. Só usa equipamentos, portas, roles e checks que já existem.
// Eixos didáticos (um por fase, sem repetir a assinatura de equipamentos das fases antigas):
//  C7  estúdio de TV: GC + playback + teleprompter + encoder separado
//  C8  festival: painel de LED, PA com subwoofer, retorno de palco e câmera cinema por SDI
//  C9  unidade móvel: três câmeras SDI, replay alimentado pelas câmeras e GC de placar
//  C10 externa sem rede: energia pelo gerador e internet só pelo modem 4G
//  C11 formatura: telão com o programa, câmera longe por SDI e áudio do PA do teatro
//  C12 podcast: mesa digital, retorno IFB para o apresentador e gravação separada
export const CAMPAIGN3 = [
  {
    id: 'c7-telejornal-gc',
    title: 'C7 · Telejornal com GC, playback e teleprompter',
    chapter: 'Televisão',
    client: 'Emissora regional · telejornal do meio-dia',
    minLevel: 10,
    requires: ['c6-treinamento-encoder'],
    budget: 5200,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Telejornal de 1 hora ao vivo, com âncora no estúdio e um convidado no sofá. Duas câmeras, GC com nome e cargo, servidor de playback para as matérias e teleprompter na lente. O programa sai do switcher para um encoder separado.',
    rundown: [
      ['12:00', 'Abertura', 'Vinheta do telejornal rodando do servidor de playback.'],
      ['12:01', 'Manchetes', 'A âncora lê no teleprompter, com o GC de nome e cargo entrando no ar.'],
      ['12:10', 'Entrevista', 'O convidado senta no sofá; a câmera 2 fecha nele e a câmera 1 mantém o plano de dois.'],
      ['12:35', 'Matéria', 'Vídeo gravado roda do playback enquanto a âncora comenta.'],
      ['12:55', 'Encerramento', 'Créditos, cartela do horário e saída do ar.']
    ],
    notes: [
      'O teleprompter não gera imagem: ele mostra o texto que vem de uma saída do corte. Ligue o programa nele, como faria com um monitor.',
      'O GC é uma fonte de vídeo a mais. A saída HDMI dele entra no switcher; sem ela, o nome do convidado nunca aparece.',
      'O servidor de playback toca vinheta e matéria. Também é uma fonte HDMI do switcher, não vai direto para a internet.',
      'O programa não sai do switcher direto para a rede: ele vai por HDMI para o encoder, e só o encoder transmite. Se o switcher reiniciar, a live continua.',
      'O auditório é pequeno: a câmera de ombro trabalha em SDI e a câmera fixa em HDMI, por isso o switcher desta fase é híbrido.',
      'Energia: 3 tomadas na house mix e 4 no estúdio. São 9 equipamentos na tomada: duas réguas e uma tomada direta resolvem.',
      'A emissora paga $ 5.200 pelo telejornal. Equipe, equipamentos e cabos saem desse valor.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera de ombro no plano de dois e uma fixa no close do convidado; as duas entram no switcher.' },
      { id: 'broadcast', label: 'Câmera broadcast no estúdio', check: { type: 'reach', role: 'camera-broadcast', min: 1 }, hint: 'A câmera de ombro tem duas saídas SDI e aguenta o programa inteiro.' },
      { id: 'sdi', label: 'Câmera chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 }, hint: 'A câmera broadcast sai em SDI. Leve esse cabo até uma entrada SDI do switcher.' },
      { id: 'playback', label: 'Playback no ar', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'A saída HDMI do servidor de playback entra numa entrada do switcher.' },
      { id: 'gc', label: 'GC no ar', check: { type: 'reach', role: 'graphics', min: 1 }, hint: 'O gerador de caracteres é uma fonte HDMI: ligue a saída dele no switcher.' },
      { id: 'prompter', label: 'Teleprompter recebendo o corte', check: { type: 'shows', role: 'prompter', source: 'mixer', min: 1 }, hint: 'O teleprompter precisa receber uma saída do switcher para mostrar o texto. Não ligue uma câmera nele.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder, e só o encoder vai para a internet. Nada de cabo de rede saindo do switcher.' },
      { id: 'mics', label: '2 microfones no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Uma lapela na âncora e um microfone com fio para o convidado, cada um num canal da mesa.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher junta câmeras, playback, GC e áudio e entrega o programa ao encoder.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do switcher para acompanhar as fontes.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, encoder, 2 câmeras, playback, GC, teleprompter, monitor e mesa pedem energia.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre âncora, convidado, playback e GC.' },
      { id: 'gc-op', label: 'Operador de GC contratado', check: { type: 'count', role: 'operator-gc', min: 1 }, hint: 'Nome e cargo do convidado precisam ser digitados ao vivo.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa analógica de 8 canais cobre dois microfones; o dinheiro extra vai para o encoder e o playback.' }
    ]
  },
  {
    id: 'c8-festival-led',
    title: 'C8 · Festival com painel LED, PA e retorno',
    chapter: 'Música e entretenimento',
    client: 'Produtora do Festival Verão · palco principal',
    minLevel: 12,
    requires: ['c7-telejornal-gc'],
    budget: 7800,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Noite de festival com 3 horas de banda no palco principal. O programa vai para a internet e para um painel de LED atrás do palco, a plateia ouve por duas caixas ativas e um subwoofer, e os músicos têm dois monitores de retorno. As câmeras ficam longe e vão de SDI.',
    rundown: [
      ['19:00', 'Abertura', 'Cartela do festival no painel de LED e na live.'],
      ['19:10', 'Primeira banda', 'Banda no palco; a câmera cinema pega o detalhe e a fixa o plano geral. Os vocalistas usam microfone sem fio.'],
      ['20:10', 'Intervalo', 'Vídeo de patrocinadores no LED e música ambiente.'],
      ['20:30', 'Atração principal', 'Segunda banda; o operador alterna os planos e confere o retorno dos músicos.'],
      ['22:00', 'Encerramento', 'Agradecimento, cartela final e saída do ar.']
    ],
    notes: [
      'O painel de LED é uma tela do programa: recebe uma saída HDMI do switcher. Não ligue uma câmera direto nele.',
      'PA e retorno são caminhos diferentes. As duas caixas ativas e o subwoofer tocam para a plateia; os dois monitores de palco são virados para os músicos.',
      'A mesa digital tem quatro saídas: a primeira vai para o switcher, a segunda passa por um distribuidor e alimenta o PA, e a terceira passa por outro distribuidor e alimenta os retornos.',
      'A câmera cinema tem duas saídas SDI. Use uma no switcher e a outra no servidor de replay, sem precisar de distribuidor.',
      'O festival é grande: o programa vai para a internet por um encoder separado do switcher.',
      'O palco libera 4 tomadas e a house mix 3, além do ponto de internet. São 16 equipamentos na energia: três réguas e quatro tomadas diretas dão conta.',
      'A produtora reservou $ 7.800 para a noite. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera cinema no detalhe do palco e uma fixa no plano geral; as duas entram no switcher.' },
      { id: 'cine', label: 'Câmera cinema no palco', check: { type: 'reach', role: 'camera-cinema', min: 1 }, hint: 'A câmera cinematográfica tem duas saídas SDI e fundo desfocado para o show. Não esqueça a lente.' },
      { id: 'sdi', label: 'Câmera longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 }, hint: 'A câmera cinema fica longe da house mix: use a saída SDI direto no switcher híbrido.' },
      { id: 'led', label: 'Programa no painel de LED', check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 }, hint: 'O painel de LED mostra o programa do corte. Ligue uma saída HDMI do switcher nele.' },
      { id: 'pa', label: 'PA com caixas e subwoofer no ar', check: { type: 'fed', role: 'pa-speaker', min: 3 }, hint: 'A mesa manda o áudio para um distribuidor, que alimenta as duas caixas ativas e o subwoofer. Os três precisam receber som de microfone.' },
      { id: 'returns', label: '2 monitores de retorno no palco', check: { type: 'fed', role: 'stage-monitor', min: 2 }, hint: 'Outra saída da mesa passa por um distribuidor e alimenta os dois monitores virados para os músicos.' },
      { id: 'wireless', label: '2 microfones sem fio no ar', check: { type: 'reach', role: 'mic-wireless', min: 2 }, hint: 'Cada transmissor precisa de pilha e de um canal no receptor de 4 canais.' },
      { id: 'amb', label: 'Público no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para a plateia: o festival sem reação soa vazio.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher junta câmeras e áudio e manda o programa para o LED e para o encoder.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída SDI do switcher para acompanhar as câmeras.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: switcher, encoder, playback, mesa, receptor, distribuidores, monitor e monitor de LED. Palco: 2 câmeras, LED, PA e retornos.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A noite é longa: nenhuma câmera fica na mão.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa alternar os planos durante as bandas.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Dois sem fio, ambiente, PA, sub e retorno: o áudio precisa de alguém dedicado.' },
      { id: 'video', label: 'Técnico de vídeo contratado', check: { type: 'count', role: 'video-tech', min: 1 }, hint: 'SDI, LED, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O painel de LED e o PA pesam; o retorno usa a mesa digital, sem mesa extra.' }
    ]
  },
  {
    id: 'c9-movel-esportiva',
    title: 'C9 · Unidade móvel esportiva com replay e GC',
    chapter: 'Esportes',
    client: 'Emissora esportiva · jogo transmitido da unidade móvel',
    minLevel: 14,
    requires: ['c8-festival-led'],
    budget: 8000,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Transmissão de um jogo de 2 horas a partir de uma unidade móvel no estádio. Três câmeras SDI, narração sem fio, som da torcida, replay dos lances e GC de placar. O programa vai para a internet por um encoder separado.',
    rundown: [
      ['15:00', 'Abertura', 'Cartela da emissora e escalação das equipes no GC.'],
      ['15:10', 'Primeiro tempo', 'O operador alterna plano geral, acompanhamento e câmera do gol. O replay grava as câmeras.'],
      ['15:55', 'Intervalo', 'Replay dos melhores lances e GC com o placar.'],
      ['16:10', 'Segundo tempo', 'Mesma estrutura, com replay imediato dos gols.'],
      ['17:00', 'Encerramento', 'Entrevista na beira do campo, GC final e saída do ar.']
    ],
    notes: [
      'As três câmeras ficam longe da unidade móvel. Todas vão de SDI até o switcher: nada de HDMI no gramado.',
      'O servidor de replay precisa receber as câmeras para gravar o lance. A câmera cinema e a broadcast têm duas saídas SDI: uma vai para o switcher e a outra para o replay.',
      'O GC de placar é uma fonte HDMI do switcher. Ele não substitui o replay: são dois equipamentos diferentes.',
      'A narração é sem fio: transmissor com pilha, receptor de 4 canais e um canal no switcher. A torcida entra pelo microfone ambiente.',
      'O programa sai do switcher e vai para o encoder; só o encoder transmite. O switcher não tem cabo de rede para a internet.',
      'A unidade móvel libera 3 tomadas e o estádio libera 4, além do ponto de internet. São 10 equipamentos na energia: duas réguas e duas tomadas diretas resolvem.',
      'A emissora paga $ 8.000 pela transmissão. Replay, GC e equipe pesam no orçamento.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Plano geral, acompanhamento e câmera do gol: três fontes de vídeo no switcher.' },
      { id: 'sdi', label: '3 câmeras longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 3 }, hint: 'Todas as câmeras estão longe da unidade móvel. Leve SDI do gramado até o switcher.' },
      { id: 'replay', label: 'Replay no ar', check: { type: 'reach', role: 'replay', min: 1 }, hint: 'A saída SDI do servidor de replay entra numa entrada do switcher.' },
      { id: 'replay-in', label: 'Replay recebendo sinal de câmera', check: { type: 'shows', role: 'replay', source: 'camera', min: 1 }, hint: 'Não basta ter replay na bancada: uma câmera precisa entrar nele para gravar o lance. Use a segunda saída SDI de uma câmera.' },
      { id: 'gc', label: 'GC de placar no ar', check: { type: 'reach', role: 'graphics', min: 1 }, hint: 'O gerador de caracteres é uma fonte HDMI: ligue a saída dele no switcher.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet. Sem caminho direto do switcher para a rede.' },
      { id: 'mics', label: 'Narração e torcida no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Narração sem fio e microfone ambiente da arquibancada precisam chegar na transmissão.' },
      { id: 'narra', label: 'Narração sem fio no ar', check: { type: 'reach', role: 'mic-wireless', min: 1 }, hint: 'Microfone sem fio + pilha + receptor + uma entrada de áudio no switcher.' },
      { id: 'torcida', label: 'Som da torcida no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para a arquibancada.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher junta as três câmeras, o replay, o GC e o áudio.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do switcher para acompanhar as câmeras e o replay.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, encoder, 3 câmeras, replay, GC, monitor, mesa e receptor pedem energia.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Três câmeras, três tripés ou pedestais.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar o jogo no dia.' },
      { id: 'replay-op', label: 'Operador de replay contratado', check: { type: 'count', role: 'operator-replay', min: 1 }, hint: 'O servidor de replay precisa de alguém escolhendo e executando o lance.' },
      { id: 'gc-op', label: 'Operador de GC contratado', check: { type: 'count', role: 'operator-gc', min: 1 }, hint: 'Placar e nome dos jogadores mudam ao vivo: alguém precisa digitar.' },
      { id: 'crew', label: '2 cinegrafistas nas câmeras', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Com três câmeras e jogo corrido, duas pessoas acompanhando a ação fazem diferença.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Replay, GC e equipe pesam. Não superdimensione o switcher: 8 entradas SDI bastam.' }
    ]
  },
  {
    id: 'c10-externa-4g',
    title: 'C10 · Live externa com transmissão por 4G',
    chapter: 'Pequenas produções',
    client: 'Marca esportiva · ativação ao ar livre',
    minLevel: 16,
    requires: ['c9-movel-esportiva'],
    budget: 4200,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada'],
    summary: 'Ativação de 2 horas numa praça, sem ponto de rede do local. A produção leva um gerador para a energia e transmite só pelo modem 4G. Duas câmeras, um notebook com a cartela da marca, apresentadora de lapela e o público no ambiente.',
    rundown: [
      ['10:00', 'Abertura', 'Cartela da marca rodando do notebook, com o gerador já ligado.'],
      ['10:05', 'Apresentação', 'A apresentadora fala de lapela e caminha pela ativação; a PTZ acompanha e a POV pega o detalhe.'],
      ['10:40', 'Demonstração', 'Convidados testam o produto; o microfone ambiente capta as reações do público.'],
      ['11:30', 'Sorteio', 'Cartela do sorteio no notebook e encerramento.'],
      ['12:00', 'Saída do ar', 'A live é encerrada e o gerador é desligado.']
    ],
    notes: [
      'A praça não tem tomada nem ponto de rede. O gerador entrega quatro tomadas, e as réguas multiplicam para os equipamentos.',
      'Não existe internet cabeada do local: o único caminho para o ar é o modem 4G. O encoder manda o programa em RJ45 para o modem.',
      'O notebook roda a cartela da marca e entra no switcher por HDMI, como qualquer outra fonte.',
      'A apresentadora usa lapela com fio, e o público reage: o microfone ambiente precisa estar na transmissão.',
      'O programa não pode sair do switcher direto para o modem: ele passa pelo encoder, que é quem transmite.',
      'São 8 equipamentos na energia, todos no gerador. Duas réguas dão conta das quatro tomadas dele.',
      'A marca reservou $ 4.200 para a ativação. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma PTZ no plano da ativação e uma POV no detalhe do produto.' },
      { id: 'ptz', label: 'Câmera PTZ na ativação', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'A PTZ reposiciona o enquadramento sem ninguém trocar a câmera de lugar.' },
      { id: 'playback', label: 'Cartela da marca no ar', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'O notebook é uma fonte HDMI do switcher.' },
      { id: 'mics', label: 'Apresentadora e público no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Lapela da apresentadora e microfone ambiente do público, cada um num canal da mesa.' },
      { id: 'amb', label: 'Reação do público no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para quem assiste à ativação.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher junta as câmeras, a cartela e o áudio e entrega o programa ao encoder.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; ele sai em RJ45 para o modem 4G. Nada de rede saindo do switcher.' },
      { id: 'net4g', label: 'Transmissão saindo pelo modem 4G', check: { type: 'reach', role: 'internet', min: 1 }, hint: 'A praça não tem rede do local: o modem 4G precisa estar ligado e recebendo o cabo do encoder.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do switcher.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'O gerador é a única fonte de energia: switcher, encoder, modem, 2 câmeras, notebook, monitor e mesa precisam estar ligados nele.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre PTZ, POV e cartela durante a ativação.' },
      { id: 'stream', label: 'Operador de streaming contratado', check: { type: 'count', role: 'streaming-operator', min: 1 }, hint: 'Com 4G e link instável, alguém precisa acompanhar o encoder e o bitrate.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O gerador e o modem 4G pesam; o resto da produção é pequeno. Corte o que não entra no checklist.' }
    ]
  },
  {
    id: 'c11-formatura-telao',
    title: 'C11 · Formatura com telão e câmera longe',
    chapter: 'Eventos sociais e corporativos',
    client: 'Faculdade São Rafael · colação de grau no teatro',
    minLevel: 18,
    requires: ['c10-externa-4g'],
    budget: 5400,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-mesa-pa'],
    summary: 'Colação de grau de 2h30 no teatro, com a família na plateia. O cerimonial do teatro já mixa as falas na mesa do PA; a produtora leva três câmeras, sendo uma longe por SDI, um projetor para o telão com o programa e uma gravação em áudio separada da live.',
    rundown: [
      ['19:00', 'Abertura', 'Hino e fala do mestre de cerimônias, com o áudio saindo do PA do teatro.'],
      ['19:15', 'Entrada dos formandos', 'A câmera POV pega o corredor da plateia; a fixa acompanha o palco.'],
      ['19:40', 'Entrega dos diplomas', 'O operador alterna palco e plateia; o telão mostra o programa para quem está no fundo.'],
      ['20:30', 'Discurso do orador', 'A câmera do fundo fecha no púlpito por SDI.'],
      ['21:30', 'Saída do ar', 'A transmissão termina e a gravação de áudio é encerrada.']
    ],
    notes: [
      'O telão do teatro é um projetor: ele recebe o programa em HDMI, como uma TV de retorno, e mostra o que está no ar.',
      'A câmera do fundo do teatro fica longe da house mix. Use a câmera mirrorless profissional com lente e leve SDI até o switcher híbrido.',
      'As falas e o hino já saem mixados da mesa do PA do teatro. Peça a saída auxiliar em XLR em vez de microfonear o palco de novo.',
      'Aplausos e reações das famílias precisam entrar na live: microfone ambiente apontado para a plateia.',
      'A faculdade quer uma gravação em áudio da leitura dos nomes. O gravador recebe uma saída auxiliar da mesa, fora do caminho da transmissão.',
      'O programa vai para a internet por um encoder separado. O switcher não se liga direto na rede.',
      'Energia: 3 tomadas na house mix e 4 no palco, além do ponto de internet. Cada equipamento pega energia do lado mais próximo.',
      'A faculdade reservou $ 5.400 para a colação. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Uma câmera no fundo do teatro, uma fixa no palco e uma POV na plateia.' },
      { id: 'sdi', label: 'Câmera longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 }, hint: 'A câmera do fundo está longe da house mix: use a saída SDI da mirrorless profissional direto no switcher híbrido.' },
      { id: 'pov', label: 'Câmera POV no corredor', check: { type: 'reach', role: 'camera-pov', min: 1 }, hint: 'A POV compacta pega a entrada dos formandos pelo corredor da plateia.' },
      { id: 'telao', label: 'Programa no telão do teatro', check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 }, hint: 'O projetor mostra o programa do corte. Ligue uma saída HDMI do switcher nele.' },
      { id: 'pa', label: 'Áudio do PA do teatro no ar', check: { type: 'reach', role: 'pa-feed', min: 1 }, hint: 'A mesa do PA já está na bancada. Leve a saída auxiliar XLR dela até a sua mesa de som.' },
      { id: 'amb', label: 'Aplausos da plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone condensador apontado para a plateia, entrando na sua mesa de som.' },
      { id: 'rec-audio', label: 'Gravação em áudio da cerimônia', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'O gravador recebe som que saiu de um microfone passando pela sua mesa. Grave a mixagem, não uma entrada isolada.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher junta as três câmeras e o áudio da mesa e manda o programa para o telão e o encoder.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do switcher para acompanhar palco, plateia e fundo.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: switcher, encoder, monitor, mesa e gravador. Palco: 3 câmeras e o projetor.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A cerimônia é longa: um apoio por câmera.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa alternar palco, plateia e fundo durante a chamada dos nomes.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'PA, ambiente, gravação e retorno: alguém precisa cuidar do áudio e conferir se a gravação está rodando.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Você não paga pelos microfones do palco (o PA do teatro entrega). Gaste em câmeras, telão e gravação.' }
    ]
  },
  {
    id: 'c12-podcast-ifb',
    title: 'C12 · Podcast de estúdio com IFB e gravação',
    chapter: 'Pequenas produções',
    client: 'Canal PodCasters · episódio com convidado',
    minLevel: 20,
    requires: ['c11-formatura-telao'],
    budget: 4400,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Episódio de podcast de 1h30 com apresentador, convidado e um produtor na mesa. Duas câmeras, três microfones, retorno IFB no ouvido do apresentador, fones para os outros dois e gravação em áudio separada da live.',
    rundown: [
      ['19:00', 'Abertura', 'Vinheta do programa rodando do próprio switcher com encoder integrado.'],
      ['19:02', 'Apresentação', 'O apresentador e o convidado se apresentam; a PTZ fecha em quem fala e a POV pega o plano da mesa.'],
      ['19:10', 'Bloco principal', 'Conversa de 1 hora com três canais abertos e retorno nos fones.'],
      ['20:10', 'Perguntas', 'O produtor lê as perguntas do chat e o convidado responde.'],
      ['20:25', 'Encerramento', 'Despedida, cartela final e fim da live; a gravação de áudio é encerrada.']
    ],
    notes: [
      'O apresentador acompanha o programa pelo IFB: a mesa manda uma saída auxiliar para a estação, que transmite por RF para o receptor de cinto. Assim ele ouve o programa sem tirar o olho da câmera.',
      'O convidado e o produtor usam fones com fio ligados no amplificador de rack. O retorno sai de outra saída auxiliar da mesa.',
      'São três microfones: lapela no apresentador, lapela no convidado e headset no produtor. Cada um num canal da mesa digital.',
      'O episódio é gravado em áudio separado da live: mais uma saída da mesa alimenta o gravador.',
      'O switcher desta fase já tem encoder integrado e vai direto para a internet. Para um episódio pequeno, isso evita um equipamento a mais.',
      'O estúdio libera 3 tomadas e um ponto de internet. São 8 equipamentos na energia: duas réguas e uma tomada direta resolvem.',
      'A rede paga $ 4.400 pelo episódio. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma PTZ no close de quem fala e uma POV no plano da mesa; as duas entram no switcher.' },
      { id: 'ptz', label: 'Câmera PTZ na mesa', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'A PTZ cobre o close sem ocupar um cinegrafista.' },
      { id: 'mics', label: '3 microfones no ar', check: { type: 'reach', role: 'mic', min: 3 }, hint: 'Apresentador, convidado e produtor: três microfones chegando na transmissão.' },
      { id: 'lapel', label: '2 lapelas no ar', check: { type: 'reach', role: 'mic-lapel', min: 2 }, hint: 'Uma lapela no apresentador e outra no convidado, cada uma num canal da mesa.' },
      { id: 'mic-headset', label: 'Headset do produtor no ar', check: { type: 'reach', role: 'mic-headset', min: 1 }, hint: 'O produtor digita e fala ao mesmo tempo: headset deixa as mãos livres.' },
      { id: 'returns', label: 'Retorno nos 3 fones', check: { type: 'fed', role: 'headphone', min: 3 }, hint: 'O IFB leva o programa ao ouvido do apresentador; o amplificador de rack alimenta os outros dois fones. Todos precisam receber som de microfone.' },
      { id: 'rec-audio', label: 'Gravação em áudio do episódio', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'O gravador recebe uma saída da mesa, fora do caminho da live. Gravar a mixagem, não uma câmera isolada.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher com encoder integrado junta as câmeras e o áudio e transmite pela rede.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor na saída HDMI do switcher.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, 2 câmeras, monitor, mesa, IFB, amplificador e gravador pedem energia.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa escolher quem está no ar durante a conversa.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Três microfones, IFB, dois fones e gravação: o áudio precisa de alguém dedicado.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa digital de 16 canais resolve os três microfones e as quatro saídas sem distribuidor extra.' }
    ]
  }
];
