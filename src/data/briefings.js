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
//  shows   { role, source, min } -> N telas (role `role`, ligadas) mostrando um equipamento com role `source`.
//                                O que a tela mostra é o primeiro equipamento com role subindo pelo cabo de sinal
//                                que entra nela, atravessando itens sem role (distribuidor, conversor, captura).
//                                Ex.: { role:'return-tv', source:'projection', min:1 }: TV ← distribuidor ← PC de
//                                projeção conta; TV ← PC de corte mostra 'mixer', não a projeção
//  through { role, via, min }   -> N equipamentos com essa função no ar que só chegam na internet passando por um
//                                equipamento ligado com role `via`. Ex.: { role:'mixer', via:'encoder', min:1 }:
//                                corte → captura → PC encoder → internet conta; corte direto na internet não conta
//                                (nem se houver os dois caminhos ao mesmo tempo)
//  budget  {}                 -> custo total do setup (equipamentos, cabos e equipe) <= briefing.budget
//
// Campos do briefing ligados ao orçamento (v0.3):
//  budget                     -> verba/cachê fixo que o cliente paga pelo evento, em $ (moeda neutra do jogo)
//  stars.efficiency           -> 3ª estrela pede custo <= custo da referência × efficiency
//  stars.mistakes             -> encaixes recusados tolerados para a 3ª estrela (F1 3, F2 2, F3 1, F4 0)
//  minLevel                   -> nível da Carreira que libera a fase (v0.2)
//
// Campo do local:
//  venue                      -> ids de equipamentos fixos do local (fixed: true) que já começam na bancada.
//                                Padrão, sem venue: ['local-tomada', 'local-internet'].
//                                Ex.: Fase 3 acrescenta 'local-mesa-pa' (mesa do PA da igreja) e 'local-telao'.
//
// Roles novos da Fase 4: encoder (PC encoder), projection (PC de projeção), return-tv (TV de retorno do palco),
// mic-wired (microfone com fio), mic-stand (pedestal de microfone).
//
// Dificuldades: a mesma fase jogada com regras de pontuação diferentes, sem duplicar briefings.
// O motor aplica o perfil com applyDifficulty(briefing, perfil) (engine/graph.js). A escolha fica salva junto
// com a bancada da fase (`onair-bancada-<id>`, campo `difficulty`); save antigo sem o campo continua Normal
// (savedDifficulty). Os requisitos e a montagem não mudam: só verba, 3ª estrela e dicas.
// Campos de cada perfil:
//  id              -> identificador salvo no save ('facil' | 'normal' | 'profissional')
//  name            -> nome mostrado no seletor
//  summary         -> uma frase didática dizendo o que muda em relação à fase Normal
//  budgetFactor    -> multiplica a verba da fase (resultado arredondado a $ 10)
//  efficiencyDelta -> soma ao stars.efficiency da fase (3ª estrela: custo <= referência × fator)
//  mistakesDelta   -> soma à tolerância de encaixes recusados da fase (stars.mistakes)
//  zeroMistakes    -> ignora a tolerância da fase: nenhum encaixe recusado para a 3ª estrela
//  hints           -> true mostra a dica de cada requisito que falha no teste de transmissão
export const DEFAULT_DIFFICULTY = 'normal';
export const DIFFICULTIES = [
  {
    id: 'facil',
    name: 'Fácil',
    summary: 'Para aprender sem pressão: verba 5% maior, 3ª estrela com 10% a mais de folga no custo e 2 encaixes errados a mais tolerados. Dicas ligadas.',
    budgetFactor: 1.05,
    efficiencyDelta: 0.10,
    mistakesDelta: 2,
    hints: true
  },
  {
    id: 'normal',
    name: 'Normal',
    summary: 'A fase como o cliente pediu: verba, folga de custo e encaixes errados tolerados do próprio briefing. Dicas ligadas.',
    budgetFactor: 1,
    efficiencyDelta: 0,
    mistakesDelta: 0,
    hints: true
  },
  {
    id: 'profissional',
    name: 'Profissional',
    summary: 'Como num evento de verdade: verba 3% menor, 3ª estrela só com custo até o do setup enxuto de referência e nenhum encaixe errado. Sem dicas no teste de transmissão.',
    budgetFactor: 0.97,
    efficiencyDelta: -0.05,
    zeroMistakes: true,
    hints: false
  }
];

export const BRIEFINGS = [
  {
    id: 'f1-forum',
    title: 'Fase 1 · Fórum com palestra',
    client: 'Associação Comercial da cidade',
    minLevel: 1,
    budget: 4000,
    stars: { efficiency: 1.05, mistakes: 3 },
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
      'O cliente paga um valor fechado pelo evento (a verba do briefing). O custo do setup soma equipamentos, cabos e equipe; o que sobrar é o lucro da produtora.'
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
    stars: { efficiency: 1.05, mistakes: 2 },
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
      'O cliente paga um valor fechado pelo episódio (a verba do briefing). O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.'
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
    stars: { efficiency: 1.05, mistakes: 1 },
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
      'A igreja paga um valor fechado pelo culto (a verba do briefing). O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.'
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
  },
  {
    id: 'f4-culto-completo',
    title: 'Fase 4 · Culto com estrutura completa',
    client: 'Igreja Batista do bairro (a própria equipe de mídia)',
    minLevel: 4,
    budget: 4750,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-telao'],
    summary: 'A igreja montou a própria equipe de mídia e quer a estrutura completa: corte num computador, transmissão num computador separado, 4 câmeras, mesa de som própria, projeção de letras no telão e TVs de retorno no palco. Culto de domingo à noite, 2 horas.',
    rundown: [
      ['18:50', 'Contagem regressiva', 'Cartela com o nome da igreja rodando no computador de corte. A live já está no ar.'],
      ['19:00', 'Louvor', 'Duas vozes conduzem o louvor no palco, cada uma com microfone no pedestal. A letra aparece no telão para a congregação e também na live.'],
      ['19:00', '4 câmeras', 'Plano geral do fundo do templo, palco (banda), púlpito e uma lateral pegando a congregação.'],
      ['19:30', 'Avisos', 'Slides dos avisos da semana, passados pelo computador de projeção.'],
      ['19:40', 'Mensagem', 'Pastor prega com microfone sem fio, andando pelo palco. Os textos bíblicos aparecem no telão.'],
      ['20:35', 'Louvor final', 'Vozes voltam ao palco, congregação canta junto com a letra no telão.'],
      ['20:55', 'Bênção e encerramento', 'Oração final, cartela com as redes da igreja e fim da transmissão.']
    ],
    notes: [
      'Separar funções: um computador faz o corte e outro (o encoder) só transmite. O programa sai pela saída de vídeo do computador de corte e entra numa captura no encoder. Só o encoder vai para a internet: se o corte travar e precisar reiniciar, a live não cai junto.',
      'A equipe de projeção roda letras, avisos e textos bíblicos num computador próprio. Essa imagem vai direto para o telão do templo e também entra no corte como fonte, para a live mostrar a letra.',
      'No chão do palco ficam 2 TVs de retorno viradas para quem está no altar: uma com as letras (para pastor e vozes acompanharem) e outra com o programa (o que está indo ao ar). A igreja já tem a passagem de cabo até a frente do palco: ligue as TVs como HDMI comum.',
      'A transmissão tem mixagem própria: uma mesa de som da mídia recebe o microfone sem fio do pastor, os 2 microfones com fio das vozes (cada um no seu pedestal) e um microfone ambiente para a congregação.',
      'A house mix fica no fundo do templo, perto do telão. As 4 câmeras ficam a mais de 25 m dela: HDMI não chega com sinal a essa distância.',
      'Energia: 3 tomadas perto da house mix e 4 tomadas na frente do palco, além de um ponto de internet cabeada. Ligue cada equipamento na tomada mais perto dele: o que fica no palco ou no templo (câmeras, TVs de retorno) pega energia no palco, sem puxar extensão de 25 m. Muita coisa pede energia: conte antes de montar.',
      'A igreja reservou uma verba para o culto (a verba do briefing). O que sobrar depois de equipamentos, cabos e equipe é a economia da equipe de mídia.'
    ],
    requirements: [
      { id: 'cams', label: '4 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 4 }, hint: 'Quantas entradas de vídeo o computador de corte precisa só para as câmeras? Uma placa com 4 entradas resolve.' },
      { id: 'sdi', label: 'Câmeras longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 4 }, hint: 'Todas as câmeras estão a mais de 25 m da house mix. Leve cabo SDI até lá: câmera com saída SDI ou conversor HDMI → SDI ao lado dela.' },
      { id: 'encoder', label: 'Programa indo para a internet pelo encoder', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O encoder não tem entrada HDMI: ele recebe vídeo por uma captura (placa ou USB). E o cabo de rede do corte não vai na internet, senão o encoder não serve para nada.' },
      { id: 'proj', label: 'Letras da projeção na live', check: { type: 'reach', role: 'projection', min: 1 }, hint: 'O computador de projeção é mais uma fonte de vídeo: a saída HDMI dele precisa entrar numa captura do computador de corte.' },
      { id: 'telao', label: 'Letras no telão', check: { type: 'shows', role: 'screen', source: 'projection', min: 1 }, hint: 'Nesta igreja o telão mostra a projeção, não o programa. Ligue o telão numa saída que venha do computador de projeção.' },
      { id: 'tv-letras', label: 'TV de retorno com as letras', check: { type: 'shows', role: 'return-tv', source: 'projection', min: 1 }, hint: 'Se a TV estiver no corte, ela mostra o programa, e o pastor vê câmera em vez da letra. A imagem da projeção vai para 3 lugares: telão, TV e corte. Cada saída liga num lugar só; quando faltam saídas, distribua.' },
      { id: 'tv-pgm', label: 'TV de retorno com o programa', check: { type: 'shows', role: 'return-tv', source: 'mixer', min: 1 }, hint: 'O programa do corte já tem destino: o encoder. Conte as saídas de vídeo do computador de corte e veja se sobra uma para a TV, ou se o mesmo truque da projeção resolve.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'O monitor do operador liga direto numa saída do computador de corte, sem nada no meio.' },
      { id: 'mesa', label: 'Mesa de som da igreja no ar', check: { type: 'reach', role: 'audio-mixer', min: 1 }, hint: 'A mixagem da live é feita numa mesa de som: ela junta os microfones e ajusta o volume de cada um antes de o áudio chegar no corte. Uma interface de áudio só digitaliza os canais, não mistura.' },
      { id: 'mic-sf', label: 'Microfone sem fio do pastor no ar', check: { type: 'reach', role: 'mic-wireless', min: 1 }, hint: 'Sem fio = transmissor com pilhas + receptor na tomada. O receptor entrega XLR para a mesa de som.' },
      { id: 'mic-fio', label: '2 vozes com microfone com fio no ar', check: { type: 'reach', role: 'mic-wired', min: 2 }, hint: 'Microfones com fio entram em canais da mesa de som. Como a mixagem da mesa chega no computador de corte?' },
      { id: 'amb', label: 'Congregação (ambiente) no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone condensador apontado para a congregação, em mais um canal da mesa.' },
      { id: 'pedestal', label: 'Um pedestal por microfone com fio', check: { type: 'perRole', role: 'mic-stand', per: 'mic-wired' }, hint: 'Quem canta e toca precisa das mãos livres: tripé de microfone para cada microfone com fio.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Conte separado o que fica na house mix (computadores, monitor, distribuidores, mesa, receptor) e o que fica no palco (câmeras, TVs). Cada grupo usa as suas tomadas: quantas réguas cada lado pede?' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés de vídeo do catálogo.' },
      { id: 'op', label: 'Operador contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa operar o corte no dia.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Captura não precisa ser placa cara: para uma fonte HDMI só, uma captura USB simples resolve.' }
    ]
  }
];

export const UPCOMING = [
  { id: 'f5-show',    title: 'Fase 5 · Show com câmeras longe da house mix', minLevel: 5 },
];
