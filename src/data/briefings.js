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
// Dificuldades reutilizáveis (v0.6+): a mesma fase jogada com modificadores no motor, sem duplicar briefings.
// A escolha fica salva junto com a bancada da fase (`onair-bancada-<id>`); save antigo sem o campo continua Normal.
//  budgetFactor   -> multiplica a verba da fase (arredondada a $ 10)
//  efficiencyDelta-> soma ao stars.efficiency da fase (3ª estrela: custo <= referência × fator)
//  mistakesDelta  -> soma à tolerância de encaixes recusados da fase
//  zeroMistakes   -> ignora a tolerância da fase: nenhum erro de conexão tolerado
//  hints          -> mostra as dicas dos itens que falham no teste de transmissão
export const DEFAULT_DIFFICULTY = 'normal';
export const DIFFICULTIES = [
  {
    id: 'facil',
    name: 'Fácil',
    summary: 'Verba 5% maior, 3ª estrela mais tolerante e 2 encaixes recusados extras.',
    budgetFactor: 1.05,
    efficiencyDelta: 0.10,
    mistakesDelta: 2,
    hints: true
  },
  {
    id: 'normal',
    name: 'Normal',
    summary: 'As regras originais da fase.',
    budgetFactor: 1,
    efficiencyDelta: 0,
    mistakesDelta: 0,
    hints: true
  },
  {
    id: 'profissional',
    name: 'Profissional',
    summary: 'Verba 3% menor, 3ª estrela só no custo da referência, nenhum erro tolerado e dicas desligadas.',
    budgetFactor: 0.97,
    efficiencyDelta: -0.05,
    zeroMistakes: true,
    hints: false
  }
];

export const CHAPTERS = [
  'Fundamentos',
  'Pequenas produções',
  'Eventos sociais e corporativos',
  'Música e entretenimento',
  'Esportes',
  'Televisão',
];

// Primeiro dia: tutorial curto, guiado e sem equipe paga. A pessoa entra como assistente,
// aprende energia, HDMI, captura USB, monitor e rede, e ao concluir é promovida a operador.
import { SPORTS } from './sports.js';

export const TUTORIAL = {
  id: 'f0-tutorial',
  title: 'Tutorial · Primeiro dia como assistente',
  tutorial: true,
  client: 'Sua produtora · primeiro dia',
  minLevel: 1,
  budget: 1200,
  stars: { efficiency: 1.15, mistakes: 3 },
  summary: 'Você entrou como assistente de montagem. Antes do primeiro evento, o operador pediu uma bancada simples: uma câmera, um computador, um monitor e internet. Sem equipamento sobrando e sem pressa.',
  rundown: [
    ['09:00', 'Chegada', 'O operador explica a bancada e pede para você montar o caminho da câmera até a internet.'],
    ['09:10', 'Montagem', 'Câmera no tripé, energia, HDMI, captura USB, computador e monitor.'],
    ['09:30', 'Teste', 'Você confere o sinal e mostra que a imagem chega na internet.'],
    ['09:40', 'Promoção', 'Primeiro dia concluído: agora você é operador de montagem.']
  ],
  notes: [
    'Este é o tutorial: o checklist e as dicas explicam cada passo. Não há operador, cartas ou verba apertada.',
    'A câmera precisa de energia. O computador precisa de energia. O monitor também.',
    'A câmera só tem HDMI; o computador não tem entrada HDMI. Use a captura HDMI → USB.',
    'A internet é o destino final: o cabo de rede do computador precisa chegar nela.',
    'Ao concluir, a carreira promove você de assistente para operador de montagem.'
  ],
  coach: [
    'Adicione uma câmera, um tripé e um monitor do catálogo.',
    'Ligue a câmera, o computador e o monitor na tomada do local.',
    'Ligue o HDMI da câmera na entrada HDMI da captura USB.',
    'Ligue a captura USB numa entrada USB do computador.',
    'Ligue o HDMI do computador na entrada do monitor.',
    'Ligue o RJ45 do computador na internet e clique em Testar transmissão.'
  ],
  requirements: [
    { id: 'cam', label: 'Câmera ligada e chegando no ar', check: { type: 'reach', role: 'camera', min: 1 }, hint: 'Câmera → captura USB → computador → internet. Comece pela energia.' },
    { id: 'mixer', label: 'Computador de corte no ar', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O computador junta a câmera e manda o programa para a internet.' },
    { id: 'monitor', label: 'Monitor mostrando o programa', check: { type: 'monitor' }, hint: 'Ligue uma saída HDMI do computador na entrada do monitor.' },
    { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Câmera, computador e monitor precisam de energia. A tomada do local tem 3 saídas.' },
    { id: 'tripe', label: 'Tripé na câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A câmera não fica na mão no primeiro dia: use um tripé.' },
    { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O tutorial tem verba curta: não adicione equipamento que não está no checklist.' }
  ]
};

export const BRIEFINGS = [
  {
    id: 'f1-forum',
    title: 'Fase 1 · Fórum com palestra',
    chapter: 'Fundamentos',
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
    chapter: 'Pequenas produções',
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
    chapter: 'Música e entretenimento',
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
  },
  {
    id: 'f4-culto-completo',
    title: 'Fase 4 · Culto com estrutura completa',
    chapter: 'Música e entretenimento',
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
      'A igreja reservou $ 4.750 para o culto. O que sobrar depois de equipamentos, cabos e equipe é a economia da equipe de mídia.'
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
  },
  {
    id: 'f5-show',
    title: 'Fase 5 · Show com câmeras longe da house mix',
    chapter: 'Música e entretenimento',
    client: 'Produtora do festival (palco principal)',
    minLevel: 5,
    budget: 5000,
    stars: { efficiency: 1.05, mistakes: 1 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-mesa-pa'],
    summary: 'Show de 3 horas num palco aberto, com 4 câmeras espalhadas e o áudio da banda vindo da mesa do PA. A house mix fica a 30 m do palco e o programa precisa ir para a internet e para duas TVs de retorno.',
    rundown: [
      ['19:00', 'Abertura', 'Cartela do festival e contagem regressiva no telão e na live.'],
      ['19:10', 'Banda principal', 'Banda toca por 1h30. O áudio já sai mixado da mesa do PA; a produção só precisa pegar a saída auxiliar.'],
      ['19:10', '4 câmeras', 'Plano geral do palco, câmera na passarela, câmera no público e câmera de detalhe. Três ficam a mais de 25 m da house mix.'],
      ['20:40', 'Troca de palco', 'Intervalo com vídeo de patrocinadores rodando do servidor de playback.'],
      ['21:00', 'Atração principal', 'Segunda banda, com dois vocalistas usando retorno in-ear ou fone com fio.'],
      ['22:00', 'Encerramento', 'Agradecimento, cartela final e saída do ar.']
    ],
    notes: [
      'O palco tem 4 tomadas e a house mix tem 3. Não puxe extensão de 30 m: cada equipamento deve pegar energia do lado mais próximo.',
      'As câmeras 2, 3 e 4 ficam longe da house mix. HDMI não chega com sinal a 25 m; leve SDI até a régie.',
      'O áudio da banda já está mixado na mesa do PA. Peça uma saída auxiliar em vez de microfonear tudo de novo. A plateia precisa de um microfone ambiente.',
      'Duas TVs no chão do palco mostram o programa para a banda acompanhar o que está no ar. As duas precisam receber o corte, não uma câmera solta.',
      'Os vocalistas precisam de retorno. Uma saída auxiliar da mesa alimenta um amplificador de fones ou um sistema in-ear.',
      'A produtora reservou $ 5.000 para o show. O que sobrar depois de equipamentos, cabos e equipe é o lucro.'
    ],
    requirements: [
      { id: 'cams', label: '4 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 4 }, hint: 'Uma placa de captura com 4 entradas SDI resolve as 4 câmeras num computador de corte.' },
      { id: 'cine', label: 'Câmera cinematográfica no show', check: { type: 'reach', role: 'camera-cinema', min: 1 }, hint: 'Use a câmera de cinema para o plano de detalhe do palco; ela tem duas saídas SDI.' },
      { id: 'sdi', label: '3 câmeras longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 3 }, hint: 'Câmera com saída SDI direto na captura, ou câmera HDMI + conversor HDMI → SDI ao lado dela.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte junta as câmeras e manda o programa para a internet.' },
      { id: 'pa', label: 'Áudio da mesa do PA no ar', check: { type: 'reach', role: 'pa-feed', min: 1 }, hint: 'A mesa do PA já está na bancada. Leve a saída auxiliar XLR dela para a sua mesa ou interface.' },
      { id: 'amb', label: 'Público (ambiente) no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone condensador apontado para a plateia, entrando na sua mesa de som.' },
      { id: 'retorno', label: 'Retorno para 2 vocalistas', check: { type: 'fed', role: 'headphone', min: 2 }, hint: 'A saída auxiliar da mesa vai para um amplificador de fones ou transmissor in-ear. Fone não liga direto no microfone.' },
      { id: 'tv', label: '2 TVs de retorno mostrando o programa', check: { type: 'shows', role: 'return-tv', source: 'mixer', min: 2 }, hint: 'O corte tem uma saída só para as duas TVs? Distribua o programa com um distribuidor HDMI.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do computador ou da mesa de corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Separe a energia da house mix da energia do palco. Cada lado tem um número limitado de tomadas.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés, pedestais ou monopés do catálogo.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa operar o corte durante o show.' },
      { id: 'coord', label: 'Coordenador técnico no show', check: { type: 'count', role: 'coordinator', min: 1 }, hint: 'Com palco, house mix e energia separada, alguém precisa coordenar a equipe e falar com o cliente.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa do PA e o microfone ambiente são mais baratos que microfonear a banda inteira.' }
    ]
  },
  {
    id: 'f6-futsal',
    title: 'Fase 6 · Final de futsal no ginásio',
    chapter: 'Esportes',
    client: 'Liga regional de futsal',
    minLevel: 6,
    budget: 5500,
    stars: { efficiency: 1.05, mistakes: 1 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Final do campeonato regional de futsal, transmitida ao vivo para a internet. São 3 câmeras, narração, som da torcida e replay do lance. O ginásio tem internet cabeada perto da mesa de arbitragem e tomadas nas laterais.',
    rundown: [
      ['19:00', 'Abertura', 'Cartela da liga e apresentação das equipes.'],
      ['19:10', 'Primeiro tempo', 'Jogo corrido, com narração e som da torcida. O operador corta entre o plano geral, o acompanhamento e a câmera do gol.'],
      ['19:35', 'Intervalo', 'Entrevista rápida na beira da quadra e replay dos melhores lances.'],
      ['19:50', 'Segundo tempo', 'Mesma estrutura, com replay imediato dos gols.'],
      ['20:30', 'Premiação', 'Discurso da organização, entrega da taça e encerramento.']
    ],
    notes: [
      'Duas câmeras ficam do outro lado da quadra, a mais de 25 m da house mix. Use SDI ou conversor ao lado da câmera.',
      'A narração usa microfone sem fio. Ele precisa de pilha e de receptor; o receptor entrega XLR para a mesa.',
      'O som da torcida é parte da transmissão: sem microfone ambiente, o jogo parece uma partida silenciosa.',
      'O cliente quer replay dos gols. O servidor de replay recebe as câmeras por SDI e devolve o lance para o corte.',
      'O ginásio libera 3 tomadas perto da house mix e 4 na lateral da quadra. O link de internet é cabeado.',
      'A liga paga $ 6.000 pela transmissão. Equipe, equipamentos e cabos saem desse valor.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Plano geral, acompanhamento e câmera do gol: três fontes de vídeo no corte.' },
      { id: 'sdi', label: '2 câmeras longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 2 }, hint: 'As câmeras do outro lado da quadra precisam de SDI. Câmera HDMI + conversor também resolve.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte recebe as câmeras e o replay e manda o programa para a internet.' },
      { id: 'narra', label: 'Narração no ar', check: { type: 'reach', role: 'mic-wireless', min: 1 }, hint: 'Microfone sem fio + pilha + receptor + entrada XLR na mesa.' },
      { id: 'torcida', label: 'Som da torcida no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Um microfone ambiente apontado para a arquibancada.' },
      { id: 'replay', label: 'Replay chegando no ar', check: { type: 'reach', role: 'replay', min: 1 }, hint: 'O servidor de replay precisa estar ligado e com a saída SDI/HDMI entrando no corte.' },
      { id: 'replay-in', label: 'Replay recebendo sinal de câmera', check: { type: 'shows', role: 'replay', source: 'camera', min: 1 }, hint: 'Não basta ter replay na bancada: pelo menos uma câmera precisa entrar nele para gravar o lance.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Conte as tomadas da house mix e da lateral da quadra separadamente.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés ou pedestais para as 3 câmeras.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar o jogo no dia.' },
      { id: 'replay-op', label: 'Operador de replay contratado', check: { type: 'count', role: 'operator-replay', min: 1 }, hint: 'O servidor de replay precisa de alguém escolhendo e executando o lance.' },
      { id: 'crew', label: '2 cinegrafistas para as câmeras', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Com 3 câmeras e uma casa cheia, duas pessoas acompanhando a ação fazem diferença.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Replay e equipe pesam no orçamento. Corte os equipamentos que não entram no checklist.' }
    ]
  },
  {
    id: 'f7-webinar',
    title: 'Fase 7 · Webinar corporativo',
    chapter: 'Fundamentos',
    client: 'Empresa de tecnologia (área de RH)',
    minLevel: 7,
    budget: 1800,
    stars: { efficiency: 1.05, mistakes: 2 },
    summary: 'Webinar de 1 hora para 300 funcionários, transmitido pela internet. Uma apresentadora fala ao microfone, um notebook passa os slides e uma câmera mostra o estúdio. Produção pequena, verba apertada e nenhum espaço para equipamento sobrando.',
    rundown: [
      ['14:00', 'Abertura', 'Cartela com o logo do webinar, gerada no notebook de slides.'],
      ['14:02', 'Apresentação', 'A apresentadora conduz a pauta com microfone headset e slides passando ao lado.'],
      ['14:40', 'Perguntas', 'Perguntas do chat lidas pela apresentadora. O áudio é só a voz dela.'],
      ['15:00', 'Encerramento', 'Cartela final e saída do ar.']
    ],
    notes: [
      'É uma produção enxuta: uma câmera, um notebook e um microfone. Não adicione equipamento que não entra no checklist.',
      'A mesa de corte de hardware corta as duas fontes (câmera e notebook) e transmite pela rede. Não precisa de computador de corte.',
      'O microfone headset é XLR e entra direto numa entrada de áudio da mesa de corte.',
      'O local tem 3 tomadas e um ponto de internet cabeada. Uma régua resolve o resto.',
      'A empresa paga $ 2.000 pelo webinar. A verba é apertada: cada equipamento extra sai do lucro.'
    ],
    requirements: [
      { id: 'cam', label: 'Câmera chegando no ar', check: { type: 'reach', role: 'camera', min: 1 }, hint: 'Uma câmera HDMI já basta para o estúdio.' },
      { id: 'slides', label: 'Slides do notebook no ar', check: { type: 'reach', role: 'slides', min: 1 }, hint: 'Ligue a saída HDMI do notebook numa entrada da mesa de corte.' },
      { id: 'slides-corte', label: 'Slides passando pelo corte', check: { type: 'through', role: 'slides', via: 'mixer', min: 1 }, hint: 'O notebook não pode ir direto na internet: os slides precisam passar pela mesa de corte.' },
      { id: 'mic', label: 'Microfone da apresentadora no ar', check: { type: 'reach', role: 'mic', min: 1 }, hint: 'O headset tem saída XLR: entra direto na mesa de corte.' },
      { id: 'mixer', label: 'Corte e transmissão funcionando', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'A mesa de corte precisa estar ligada e com o cabo de rede indo para a internet.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor na saída HDMI da mesa de corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'São 4 equipamentos na tomada e só 3 tomadas: uma régua resolve.' },
      { id: 'tripe', label: 'Tripé para a câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Câmera na mão por 1 hora cansa e treme. Use um tripé.' },
      { id: 'op', label: 'Operador contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa operar o corte e acompanhar o chat.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Não precisa de computador de corte nem de placa de captura: a mesa HDMI resolve.' }
    ]
  },
  {
    id: 'f8-camara',
    title: 'Fase 8 · Sessão da Câmara Municipal',
    chapter: 'Pequenas produções',
    client: 'Câmara Municipal',
    minLevel: 8,
    budget: 3200,
    stars: { efficiency: 1.05, mistakes: 1 },
    summary: 'Sessão ordinária de 3 horas, transmitida ao vivo pelo site da Câmara. Duas câmeras cobrem a mesa e o plenário, quatro microfones captam os vereadores e o presidente, e a sessão precisa ficar gravada para a ata.',
    rundown: [
      ['09:00', 'Abertura', 'Presidente abre a sessão no púlpito, com microfone fixo.'],
      ['09:05', 'Leitura da pauta', 'Secretário lê os projetos. Câmera aberta no plenário.'],
      ['09:20', 'Discussão', 'Vereadores falam em microfones individuais. O operador corta entre a mesa e o plenário.'],
      ['11:30', 'Votação', 'Chamada nominal dos vereadores, com áudio de cada um.'],
      ['12:00', 'Encerramento', 'Presidente encerra a sessão e a gravação é finalizada.']
    ],
    notes: [
      'A Câmara não tem equipe de transmissão: a produtora leva câmeras, áudio e gravação.',
      'São 4 microfones com fio: três na mesa dos vereadores e um de púlpito para o presidente. Cada um entra num canal da mesa de som.',
      'A sessão precisa ser gravada em arquivo para a ata, além de ir ao vivo. O gravador fica fora do caminho da live.',
      'O plenário tem 3 tomadas e um ponto de internet cabeada. A mesa de som e o computador ficam na régie, no fundo da sala.',
      'A Câmara paga $ 3.800 pela sessão. A gravação e a mesa de som precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera aberta no plenário e outra na mesa. As duas precisam entrar no corte.' },
      { id: 'ptz', label: 'Câmera PTZ cobrindo o plenário', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'Uma PTZ permite reposicionar o enquadramento sem trocar a câmera de lugar.' },
      { id: 'mics', label: '4 microfones no ar', check: { type: 'reach', role: 'mic', min: 4 }, hint: 'Três microfones de mesa e um de púlpito, cada um num canal da mesa de som.' },
      { id: 'podium', label: 'Microfone de púlpito no ar', check: { type: 'reach', role: 'mic-podium', min: 1 }, hint: 'O presidente fala no púlpito. Use um microfone de púlpito, não um lapela.' },
      { id: 'audio', label: 'Mesa de som da Câmara no ar', check: { type: 'reach', role: 'audio-mixer', min: 1 }, hint: 'A mesa junta os 4 microfones e manda a mixagem para o computador de corte por USB.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte recebe as câmeras e o áudio e transmite pela internet.' },
      { id: 'rec', label: 'Gravador recebendo o programa', check: { type: 'shows', role: 'recorder', source: 'mixer', min: 1 }, hint: 'Não basta ter gravador: ele precisa receber a saída do corte para gravar a sessão.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'São 6 equipamentos na tomada e 3 tomadas na parede: uma régua resolve.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés para as 2 câmeras.' },
      { id: 'op', label: 'Operador contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar e acompanhar a sessão.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa analógica de 8 canais já dá conta dos 4 microfones. Não precisa de mesa digital de 32.' }
    ]
  },
  {
    id: 'f9-telejornal',
    title: 'Fase 9 · Telejornal ao vivo',
    chapter: 'Televisão',
    client: 'Emissora de TV local',
    minLevel: 9,
    budget: 6500,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Telejornal diário de 1 hora, ao vivo. Três câmeras no estúdio, âncora e convidado com microfones, teleprompter, GC com o nome dos entrevistados e um servidor de playback para as matérias. O programa vai para a internet por um encoder separado do corte.',
    rundown: [
      ['18:00', 'Abertura', 'Vinheta do telejornal rodando do servidor de playback.'],
      ['18:01', 'Manchetes', 'Âncora lê o texto no teleprompter, com GC de nome e cargo.'],
      ['18:10', 'Entrevista', 'Convidado entra no estúdio. Câmera 2 fecha no convidado e a 3 pega o plano de dois.'],
      ['18:30', 'Matéria externa', 'Vídeo gravado roda do servidor de playback enquanto a âncora comenta.'],
      ['18:50', 'Previsão do tempo', 'GC com mapa e temperatura.'],
      ['19:00', 'Encerramento', 'Créditos e saída do ar.']
    ],
    notes: [
      'O teleprompter recebe o texto do computador de corte por HDMI. O âncora precisa olhar para a lente, não para o papel.',
      'O GC é mais uma fonte de vídeo: a saída HDMI dele entra numa captura do computador de corte.',
      'O servidor de playback roda as matérias e a vinheta. A saída HDMI dele também entra no corte.',
      'O programa vai para a internet por um encoder separado. O computador de corte não se liga direto na internet: se ele reiniciar, a live continua.',
      'A régie tem 3 tomadas e o estúdio tem 4, além do ponto de internet cabeada. São muitos equipamentos: planeje as réguas.',
      'A emissora paga $ 6.500 pelo telejornal. Equipe e equipamentos precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Plano do âncora, close do convidado e plano de dois. Use uma captura com 3 entradas SDI.' },
      { id: 'broadcast', label: 'Câmera broadcast no estúdio', check: { type: 'reach', role: 'camera-broadcast', min: 1 }, hint: 'A câmera de ombro tem duas saídas SDI e aguenta o estúdio; use uma delas no corte.' },
      { id: 'mics', label: '2 microfones no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Um microfone para o âncora e outro para o convidado, cada um num canal da mesa.' },
      { id: 'playback', label: 'Servidor de playback no ar', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'A saída HDMI do servidor entra numa captura USB do computador de corte.' },
      { id: 'gc', label: 'GC no ar', check: { type: 'reach', role: 'graphics', min: 1 }, hint: 'O gerador de caracteres é uma fonte de vídeo: HDMI dele para uma captura do corte.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O corte manda o programa para o encoder, e só o encoder vai para a internet. Nada de cabo de rede saindo do computador de corte.' },
      { id: 'prompter', label: 'Teleprompter recebendo o corte', check: { type: 'shows', role: 'prompter', source: 'mixer', min: 1 }, hint: 'Não basta ter teleprompter: ele precisa receber uma saída do corte para mostrar o texto.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'São 11 equipamentos na tomada. Use as 3 tomadas da parede e duas réguas, sem ligar régua em régua.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés para as 3 câmeras.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar o telejornal no dia.' },
      { id: 'gc-op', label: 'Operador de GC contratado', check: { type: 'count', role: 'operator-gc', min: 1 }, hint: 'O GC precisa de alguém digitando nomes e cargos durante o programa.' },
      { id: 'video-tech', label: 'Técnico de vídeo na régie', check: { type: 'count', role: 'video-tech', min: 1 }, hint: 'Com 3 câmeras, playback, GC e encoder, alguém precisa cuidar de cabos e monitoração.' },
      { id: 'crew', label: '2 cinegrafistas no estúdio', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Com 3 câmeras e convidado entrando ao vivo, duas pessoas operando evitam câmera parada.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa analógica de 8 canais resolve o áudio; o dinheiro extra vai para o encoder e o playback.' }
    ]
  },
  {
    id: 'f10-debate',
    title: 'Fase 10 · Debate eleitoral',
    chapter: 'Televisão',
    client: 'Emissora de TV (coordenação de eleições)',
    minLevel: 10,
    budget: 6300,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Debate eleitoral de 2 horas, ao vivo, com 4 candidatos no estúdio. Cada candidato tem microfone e retorno de fone, o programa vai para a internet por um encoder separado e uma TV de retorno mostra o que está no ar.',
    rundown: [
      ['20:00', 'Abertura', 'Vinheta e apresentação dos candidatos, com GC de nome e partido.'],
      ['20:05', 'Regras', 'Apresentador explica os blocos. Os 4 candidatos já estão com microfone e fone.'],
      ['20:10', 'Primeiro bloco', 'Perguntas do mediador e respostas. O operador corta entre os planos e abre o microfone de quem fala.'],
      ['21:00', 'Intervalo', 'GC com o tempo de cada bloco e replays curtos.'],
      ['21:10', 'Blocos finais', 'Considerações finais de cada candidato.'],
      ['22:00', 'Encerramento', 'Agradecimento e saída do ar.']
    ],
    notes: [
      'São 4 candidatos, cada um com microfone com fio e retorno de fone. O retorno ajuda a ouvir o mediador e a própria voz.',
      'A mesa de som precisa de pelo menos 4 canais de microfone e uma saída auxiliar para o amplificador de fones.',
      'O GC mostra nome e partido. A saída HDMI dele entra numa captura do computador de corte.',
      'Uma TV de retorno virada para os candidatos mostra o programa. Ela precisa receber o corte, não uma câmera solta.',
      'O programa vai para a internet por um encoder separado. O computador de corte não pode ter caminho direto para a internet.',
      'A régie tem 3 tomadas e o estúdio tem 4, além do ponto de internet. São 11 equipamentos na tomada: duas réguas na régie, sem ligar régua em régua.',
      'A emissora reservou $ 7.000 para o debate. A equipe e o encoder pesam no orçamento.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Plano geral, câmera do mediador e câmera dos candidatos. Captura com 3 entradas SDI.' },
      { id: 'mics', label: '4 microfones no ar', check: { type: 'reach', role: 'mic', min: 4 }, hint: 'Um microfone por candidato, cada um num canal da mesa de som.' },
      { id: 'retorno', label: 'Retorno nos 4 fones', check: { type: 'fed', role: 'headphone', min: 4 }, hint: 'A saída auxiliar da mesa vai para um amplificador de fones. Um fone por candidato.' },
      { id: 'gc', label: 'GC com nome e partido no ar', check: { type: 'reach', role: 'graphics', min: 1 }, hint: 'O gerador de caracteres é uma fonte HDMI que precisa entrar numa captura do corte.' },
      { id: 'tv', label: 'TV de retorno mostrando o programa', check: { type: 'shows', role: 'return-tv', source: 'mixer', min: 1 }, hint: 'Ligue a TV numa saída do corte ou num distribuidor que venha do corte.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O corte manda o programa para o encoder, e só o encoder vai para a internet. Sem caminho direto do corte para a rede.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Conte os equipamentos da régie: PC, 3 câmeras, mesa, amplificador, GC, distribuidor, TV, monitor e encoder. Duas réguas nas 3 tomadas.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Adicione tripés para as 3 câmeras.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar o debate no dia.' },
      { id: 'gc-op', label: 'Operador de GC contratado', check: { type: 'count', role: 'operator-gc', min: 1 }, hint: 'Nome e partido de cada candidato precisam ser digitados ao vivo no GC.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Quatro microfones e quatro retornos ao vivo pedem alguém dedicado ao áudio.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa analógica de 8 canais cobre os 4 microfones. O dinheiro extra vai para o encoder e a equipe.' }
    ]
  },
  {
    id: 'f11-formatura',
    title: 'Fase 11 · Formatura no teatro',
    chapter: 'Eventos sociais e corporativos',
    client: 'Faculdade São Rafael · cerimônia de colação de grau',
    minLevel: 11,
    budget: 4950,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-mesa-pa'],
    summary: 'Colação de grau de 2h30 no teatro da cidade, com 60 formandos e a família na plateia. O cerimonial do teatro já opera o som das falas e da banda; a produtora leva as câmeras, o corte, a transmissão e a gravação em áudio da leitura dos nomes.',
    rundown: [
      ['19:00', 'Abertura', 'Hino e fala de abertura do mestre de cerimônias, com o áudio saindo do PA do teatro.'],
      ['19:15', 'Entrada dos formandos', 'Os 60 formandos entram em fila pela plateia. A câmera do fundo do teatro pega o corredor.'],
      ['19:40', 'Entrega dos diplomas', 'Cada nome é chamado no microfone do cerimonial. O operador alterna entre o plano do palco e o da plateia.'],
      ['20:30', 'Discurso do orador', 'O orador fala no púlpito por uns 15 minutos, sob os aplausos das famílias.'],
      ['21:00', 'Banda e encerramento', 'Banda ao vivo no palco, juramento e cartela final.'],
      ['21:30', 'Saída do ar', 'A transmissão termina e a gravação de conferência é encerrada.']
    ],
    notes: [
      'O teatro tem técnico de som próprio: as falas, o hino e a banda já saem mixados na mesa do PA. Peça a saída auxiliar em XLR em vez de microfonear o palco de novo.',
      'Aplausos e reação das famílias fazem parte da cerimônia: um microfone ambiente apontado para a plateia evita uma live muda.',
      'A câmera do fundo do teatro e a da plateia ficam a mais de 25 m da house mix. HDMI não chega com sinal a essa distância: leve SDI até a régie.',
      'A faculdade quer uma gravação em áudio da cerimônia para conferir a leitura dos nomes. Ela fica fora do caminho da live: se a transmissão cair, a gravação continua.',
      'A mestre de cerimônias acompanha o programa num fone, para não falar por cima do que já está no ar.',
      'Energia: 3 tomadas perto da house mix e 4 na frente do palco, além do ponto de internet cabeada. Cada equipamento pega energia do lado mais próximo.',
      'A faculdade reservou $ 4.950 para a colação. O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'Plano geral do fundo do teatro, câmera do palco e câmera da plateia: três fontes de vídeo no corte.' },
      { id: 'sdi', label: '2 câmeras longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 2 }, hint: 'As câmeras do fundo do teatro e da plateia estão longe da house mix. Câmera com saída SDI direto na captura, ou câmera HDMI + conversor HDMI → SDI ao lado dela.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'Alguém precisa juntar as três câmeras e mandar o programa para a internet.' },
      { id: 'pa', label: 'Áudio do PA do teatro no ar', check: { type: 'reach', role: 'pa-feed', min: 1 }, hint: 'A mesa do PA já está na bancada. Leve a saída auxiliar XLR dela até a sua mesa de som.' },
      { id: 'amb', label: 'Aplausos da plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone condensador apontado para a plateia, entrando na sua mesa de som.' },
      { id: 'rec-audio', label: 'Gravação em áudio da cerimônia', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'O gravador de áudio precisa receber som que saiu de um microfone, passando pela sua mesa: grave a mixagem da cerimônia, não uma entrada isolada.' },
      { id: 'retorno', label: 'Retorno no fone da mestre de cerimônias', check: { type: 'fed', role: 'headphone', min: 1 }, hint: 'Fone não liga direto na mesa de som: a saída auxiliar XLR vai para um amplificador de fones, e o fone liga no amplificador.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do computador ou da mesa de corte. Se a mesa só tem saída SDI, use um monitor com entrada SDI.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Conte separado o que fica na house mix (computador/mesa, monitor, mesa de som, gravador, amplificador) e o que fica no palco (câmeras).' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A cerimônia é longa: nenhuma câmera fica na mão.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre palco, plateia e fundo do teatro durante a chamada dos nomes.' },
      { id: 'crew', label: '2 cinegrafistas para as câmeras', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Com palco e plateia acontecendo ao mesmo tempo, duas pessoas operando evitam câmera parada.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'PA, microfone ambiente, gravação e retorno no fone: alguém precisa cuidar do áudio e conferir a gravação.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Você não paga pelos microfones do palco (o PA do teatro entrega) nem pelo telão. Gaste em câmeras SDI, gravação e equipe.' }
    ]
  },
  {
    id: 'f12-leilao',
    title: 'Fase 12 · Leilão ao vivo',
    chapter: 'Pequenas produções',
    client: 'Leiloeira Regional · leilão de gado e máquinas',
    minLevel: 12,
    budget: 5400,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Leilão de 4 horas num salão com 80 compradores, transmitido para quem dá lance pela internet. O leiloeiro anda pelo salão com microfone sem fio, a mesa de apoio confere os lotes e o público precisa ouvir tudo pelas caixas do PA. O GC mostra o lote e o lance atual.',
    rundown: [
      ['09:00', 'Abertura', 'Cartela com o nome da leiloeira e as regras do pregão.'],
      ['09:05', 'Primeiro lote', 'O leiloeiro apresenta o animal, anda pelo salão e chama os lances. O GC entra com o número do lote e o valor.'],
      ['09:30', 'Lances da plateia', 'Compradores no salão levantam a mão e respondem; o microfone ambiente capta as falas e os aplausos.'],
      ['12:00', 'Intervalo', 'GC com o resumo dos lotes vendidos e a previsão de retorno.'],
      ['12:20', 'Lotes finais', 'A mesa de apoio confere documentos enquanto o leiloeiro acelera o pregão.'],
      ['13:00', 'Encerramento', 'Cartela de agradecimento e saída do ar.']
    ],
    notes: [
      'O leiloeiro não para no lugar: microfone sem fio de mão para ele e outro para a mesa de apoio, que confere os lotes e responde ao público.',
      'Quem está no salão precisa ouvir o leiloeiro pelas caixas do PA. A mesa de som manda a mixagem para a transmissão e também para uma caixa ativa.',
      'O público reage o tempo todo, e quem assiste pela internet precisa ouvir os lances e os aplausos: microfone ambiente apontado para a plateia.',
      'O GC é a fonte do número do lote e do lance atual. A saída HDMI dele entra no corte como mais uma fonte de vídeo.',
      'O salão é pequeno: as duas câmeras ficam a poucos metros da régie e vão de HDMI. Não precisa de SDI nem de conversor.',
      'O local libera 3 tomadas e um ponto de internet cabeada. São muitos equipamentos ligados ao mesmo tempo: planeje as réguas.',
      'A leiloeira paga $ 5.400 pelo evento. O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera no leiloeiro e outra na mesa de apoio. As duas entram no computador por HDMI.' },
      { id: 'wireless', label: '2 microfones sem fio no ar', check: { type: 'reach', role: 'mic-wireless', min: 2 }, hint: 'Leiloeiro e mesa de apoio andam pelo salão. Cada transmissor precisa de pilha e de um canal no receptor.' },
      { id: 'amb', label: 'Lances da plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para o salão: sem ele, quem assiste pela internet não ouve as respostas nem os aplausos.' },
      { id: 'mics', label: '3 fontes de áudio no ar', check: { type: 'reach', role: 'mic', min: 3 }, hint: 'Dois sem fio + ambiente = três microfones chegando na transmissão.' },
      { id: 'pa', label: 'Leiloeiro audível no PA do salão', check: { type: 'fed', role: 'pa-speaker', min: 1 }, hint: 'A mesa de som tem duas saídas XLR: uma vai para o corte e a outra para a caixa ativa que o público escuta.' },
      { id: 'gc', label: 'GC com lote e lance no ar', check: { type: 'reach', role: 'graphics', min: 1 }, hint: 'O gerador de caracteres é uma fonte HDMI: ligue a saída dele numa captura do computador de corte.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'Alguém precisa juntar as câmeras, o GC e o áudio e mandar para a internet.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para acompanhar o que está no ar.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'PC, 2 câmeras, monitor, mesa, caixa, GC e receptor pedem energia. Use as 3 tomadas e duas réguas.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre leiloeiro, mesa e GC durante o pregão.' },
      { id: 'gc-op', label: 'Operador de GC contratado', check: { type: 'count', role: 'operator-gc', min: 1 }, hint: 'O número do lote e o lance mudam a cada minuto: alguém precisa digitar ao vivo.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Dois sem fio, ambiente, PA e transmissão: o áudio precisa de alguém dedicado.' },
      { id: 'crew', label: '2 cinegrafistas no salão', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Uma câmera no leiloeiro e outra na mesa de apoio: duas pessoas para acompanhar o pregão.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O salão é pequeno: não gaste com SDI nem com equipamento de show. O dinheiro vai para o GC, o PA e a equipe.' }
    ]
  },
  {
    id: 'f13-casamento',
    title: 'Fase 13 · Casamento no jardim',
    chapter: 'Eventos sociais e corporativos',
    client: 'Família Almeida · cerimônia de casamento',
    minLevel: 13,
    budget: 4700,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Cerimônia de 1h30 num jardim, para 60 convidados e transmissão para a família que não pôde viajar. Dois noivos com lapela, celebrante com microfone de mão, aplausos da plateia e uma gravação em áudio dos votos separada da live.',
    rundown: [
      ['16:00', 'Abertura', 'Cartela com o nome dos noivos e contagem regressiva.'],
      ['16:05', 'Entrada dos noivos', 'A câmera do fundo pega o corredor; a câmera do altar acompanha os noivos.'],
      ['16:15', 'Votos', 'Os noivos falam com lapela. O celebrante conduz a cerimônia com microfone de mão.'],
      ['16:45', 'Alianças e aplausos', 'A plateia reage; o microfone ambiente capta os aplausos e o clima do jardim.'],
      ['17:15', 'Encerramento', 'Saída dos noivos, cumprimentos e cartela final.'],
      ['17:30', 'Fim da live', 'A transmissão termina e a gravação de áudio é encerrada para conferência.']
    ],
    notes: [
      'A lapela não tem transmissor próprio: ela entra no bodypack de cinto, que manda o áudio por RF para o receptor. Sem o bodypack, a lapela não chega na mesa.',
      'O celebrante usa microfone de mão sem fio. Ele e o bodypack dos noivos podem ocupar canais do mesmo receptor de 4 canais.',
      'Cada transmissor precisa da sua pilha. Leve reserva: a cerimônia não para para trocar bateria.',
      'Os convidados aplaudem e reagem durante toda a cerimônia. Um microfone ambiente apontado para a plateia evita uma live muda nos momentos importantes.',
      'A família pediu uma gravação em áudio separada da live, para guardar os votos. Grave a mixagem da mesa, fora do caminho da transmissão.',
      'O jardim é pequeno: as câmeras ficam perto da régie e vão de HDMI. O local libera 3 tomadas e um ponto de internet.',
      'A família reservou $ 4.700 para a cerimônia. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera no fundo do jardim, pegando o corredor, e outra perto do altar. As duas entram no corte.' },
      { id: 'lapel', label: 'Lapela dos noivos no ar', check: { type: 'reach', role: 'mic-lapel', min: 1 }, hint: 'A lapela tem saída XLR, mas não transmite sozinha: ligue-a no bodypack de cinto.' },
      { id: 'bodypack', label: 'Bodypack dos noivos pareado', check: { type: 'reach', role: 'mic-bodypack', min: 1 }, hint: 'O bodypack precisa de pilha e de um canal RF no receptor. É ele que leva a lapela até a mesa.' },
      { id: 'wireless', label: '2 canais sem fio no ar', check: { type: 'reach', role: 'mic-wireless', min: 2 }, hint: 'O bodypack dos noivos e o microfone de mão do celebrante: dois transmissores, dois canais no receptor.' },
      { id: 'amb', label: 'Aplausos da plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para os convidados. Sem ele, a live fica muda nas reações.' },
      { id: 'mics', label: '3 microfones no ar', check: { type: 'reach', role: 'mic', min: 3 }, hint: 'Lapela dos noivos, mão do celebrante e ambiente: três fontes de áudio na mesa.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte recebe as câmeras e o áudio e manda o programa para a internet.' },
      { id: 'rec-audio', label: 'Gravação em áudio dos votos', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'O gravador de áudio precisa receber som que saiu de um microfone, passando pela mesa. Grave a mixagem da cerimônia, não uma câmera isolada.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para acompanhar o enquadramento e o áudio.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'PC, 2 câmeras, monitor, mesa, receptor e gravador pedem energia. Use as 3 tomadas e duas réguas.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A cerimônia é longa: nenhuma câmera fica na mão.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre corredor, altar e plateia durante a cerimônia.' },
      { id: 'crew', label: '2 cinegrafistas na cerimônia', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Com corredor e altar acontecendo ao mesmo tempo, duas pessoas operando evitam câmera parada.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Lapela, bodypack, mão, ambiente e gravação: alguém precisa cuidar do áudio e conferir se a gravação está rodando.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O jardim é pequeno: HDMI resolve o vídeo. O dinheiro vai para os transmissores, a gravação e a equipe.' }
    ]
  },
  {
    id: 'f14-entrevista',
    title: 'Fase 14 · Entrevista de estúdio',
    chapter: 'Fundamentos',
    client: 'Canal de notícias · entrevista de estúdio',
    minLevel: 14,
    budget: 5200,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Entrevista de 45 minutos num estúdio pequeno, com apresentador e convidado sentados frente a frente. Duas câmeras, uma lapela em cada um e o programa voltando no ouvido do apresentador pelo IFB: ele precisa ouvir o convidado e a própria voz sem tirar o olho do ponto de câmera.',
    rundown: [
      ['20:00', 'Cartela de abertura', 'Vinheta do programa e o nome do convidado, rodando do corte.'],
      ['20:01', 'Apresentador abre', 'Boas-vindas com o convidado já sentado, lapela presa na camisa.'],
      ['20:03', 'Entrevista', 'Perguntas e respostas no mesmo cenário, alternando entre o plano do apresentador e o do convidado.'],
      ['20:30', 'Reportagem', 'Um vídeo gravado entra no corte enquanto os dois acompanham pelo retorno.'],
      ['20:44', 'Encerramento', 'Despedida, cartela final e saída do ar.']
    ],
    notes: [
      'Lapela não transmite sozinha: cada uma entra no bodypack de cinto, que manda o áudio por RF para o receptor de 4 canais.',
      'O apresentador acompanha o programa pelo IFB: a mesa manda uma saída auxiliar para a estação IFB e ele usa o receptor de cinto no ouvido. Assim ele sabe quando a reportagem acabou, sem olhar para a régie.',
      'A mesa tem só duas saídas XLR e o programa precisa ir para o corte e para o IFB ao mesmo tempo: o distribuidor de áudio resolve sem trocar cabo no meio da entrevista.',
      'O estúdio libera 3 tomadas e um ponto de internet cabeada. São 8 equipamentos ligados: duas réguas dão conta.',
      'O canal paga $ 5.200 pela entrevista. O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera no apresentador e outra no convidado. As duas entram no corte por HDMI.' },
      { id: 'lapel', label: 'Lapela no apresentador e no convidado', check: { type: 'reach', role: 'mic-lapel', min: 2 }, hint: 'A lapela tem saída XLR, mas não transmite sozinha: ligue cada uma no seu bodypack de cinto.' },
      { id: 'bodypack', label: '2 bodypacks pareados', check: { type: 'reach', role: 'mic-bodypack', min: 2 }, hint: 'Cada bodypack precisa de pilha e de um canal livre no receptor de 4 canais. É ele que leva a lapela até a mesa.' },
      { id: 'mics', label: '2 microfones no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'As duas lapelas chegando na transmissão contam como dois microfones no ar.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte recebe as duas câmeras e o áudio e manda o programa para a internet.' },
      { id: 'return', label: 'Retorno de programa no ouvido do apresentador', check: { type: 'fed', role: 'headphone', min: 1 }, hint: 'Mande uma saída auxiliar da mesa para a estação IFB; o receptor de cinto leva o programa ao ouvido do apresentador. Um amplificador de fones com fone com fio também cumpre o retorno.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para acompanhar o enquadramento e o áudio.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, duas câmeras, monitor, mesa, receptor, distribuidor e estação IFB pedem energia. São 3 tomadas: use duas réguas.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A entrevista é sentada, mas nenhuma câmera fica na mão: um tripé por câmera.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre o apresentador e o convidado durante a conversa.' },
      { id: 'crew', label: '2 cinegrafistas no estúdio', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Duas câmeras, dois cinegrafistas: um acompanha cada pessoa.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Lapelas, bodypacks, IFB e distribuidor: alguém precisa cuidar do áudio e conferir as pilhas.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O estúdio é pequeno: não gaste com SDI nem com estrutura de show. O dinheiro vai para os transmissores, o IFB e a equipe.' }
    ]
  },
  {
    id: 'f15-podcast-4',
    title: 'Fase 15 · Podcast com quatro participantes',
    chapter: 'Pequenas produções',
    client: 'Rede PodCasters · gravação semanal',
    minLevel: 15,
    budget: 5000,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Podcast semanal de 1h30 com quatro pessoas em volta da mesa. Cada participante tem o próprio microfone e o próprio retorno de fone; a conversa é cortada por duas câmeras e gravada em áudio separada da live, para o arquivo do programa.',
    rundown: [
      ['19:00', 'Cartela de abertura', 'Vinheta do programa e o quadro do episódio.'],
      ['19:02', 'Apresentação dos participantes', 'Cada um se apresenta no seu microfone; o corte abre no plano geral e fecha no close de quem fala.'],
      ['19:10', 'Bloco principal', 'Conversa de quarenta minutos, com quatro canais abertos ao mesmo tempo.'],
      ['20:00', 'Recados e patrocinador', 'Leitura dos apoios, com o plano geral da mesa no ar.'],
      ['20:20', 'Encerramento', 'Despedida e cartela final; a gravação de áudio é encerrada para conferência.']
    ],
    notes: [
      'São quatro pessoas falando ao mesmo tempo: cada uma precisa do seu microfone e do seu pedestal, sem compartilhar canal.',
      'O retorno tem que chegar nos quatro fones: a mesa manda uma saída auxiliar para o amplificador de fones de rack, que alimenta os quatro. É a mesma mixagem para todos; mixes diferentes pedem uma mesa com mais auxiliares.',
      'A gravação em áudio é separada da live: a mesa manda uma saída para o gravador, fora do caminho da transmissão.',
      'Duas câmeras bastam para o formato: um plano geral da mesa e um close de quem fala, com um tripé cada.',
      'O estúdio libera 3 tomadas e um ponto de internet cabeada. São 8 equipamentos ligados: duas réguas dão conta.',
      'A rede paga $ 5.600 pelo episódio. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Um plano geral da mesa e um close de quem fala: as duas câmeras entram no corte por HDMI.' },
      { id: 'mics', label: '4 microfones no ar', check: { type: 'reach', role: 'mic', min: 4 }, hint: 'Quatro participantes, quatro microfones chegando na transmissão. Cada um no seu canal da mesa.' },
      { id: 'stands', label: 'Um pedestal por microfone', check: { type: 'perRole', role: 'mic-stand', per: 'mic' }, hint: 'Microfone de mesa sem pedestal fica no ar ou na mão de alguém: coloque um tripé de microfone em cada um.' },
      { id: 'returns', label: 'Retorno nos quatro fones', check: { type: 'fed', role: 'headphone', min: 4 }, hint: 'A mesa manda uma saída auxiliar para o amplificador de fones de rack, e cada participante usa um fone. Sem o amplificador, o retorno não chega em todos.' },
      { id: 'rec-audio', label: 'Gravação em áudio do episódio', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'O gravador precisa receber a mixagem que saiu da mesa. Gravar uma câmera isolada não serve.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte junta as duas câmeras e o áudio da mesa e manda o programa para a internet.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para acompanhar quem está no ar.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, duas câmeras, monitor, mesa, amplificador de fones e gravador pedem energia. São 3 tomadas: use duas réguas.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'O episódio é longo: nenhuma câmera fica na mão.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Com quatro pessoas na mesa, alguém precisa escolher quem está no ar.' },
      { id: 'crew', label: '2 cinegrafistas no estúdio', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Duas câmeras, dois cinegrafistas: um no plano geral e outro no close.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Quatro microfones, quatro retornos e a gravação: o áudio precisa de alguém dedicado.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O estúdio é pequeno: HDMI resolve o vídeo. O dinheiro vai para os microfones, o retorno de todos e a gravação.' }
    ]
  },
  {
    id: 'f16-congresso',
    title: 'Fase 16 · Congresso com múltiplos retornos',
    chapter: 'Eventos sociais e corporativos',
    client: 'Instituto Horizonte · congresso anual',
    minLevel: 16,
    budget: 7200,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Plenária de 3 horas num auditório com o palco a 20 metros da régie. Três microfones no palco (púlpito e dois de mão), plateia reagindo, duas caixas de retorno para os palestrantes, in-ear para quem apresenta e o PA do auditório para a plateia. A câmera do fundo fica longe e vai de SDI; a do palco vai de HDMI.',
    rundown: [
      ['08:00', 'Abertura', 'Cartela do congresso e chamada para a plenária.'],
      ['08:10', 'Palestra de abertura', 'O palestrante fala no púlpito e caminha pelo palco com microfone de mão.'],
      ['09:00', 'Mesa-redonda', 'Três convidados no palco; o operador alterna entre o plano geral e o close de quem fala.'],
      ['10:30', 'Perguntas da plateia', 'O microfone ambiente capta as perguntas e os aplausos; o retorno ajuda quem está no palco a ouvir a sala.'],
      ['11:00', 'Encerramento', 'Agradecimento, cartela final e saída do ar.']
    ],
    notes: [
      'O palco fica a 20 m da régie. O stagebox recolhe os microfones do palco e sobe um cabo só até a mesa, em vez de puxar um XLR por microfone pelo corredor.',
      'A mesa digital tem quatro saídas: a primeira vai para o corte, a segunda para o distribuidor que alimenta as duas caixas de retorno e o transmissor in-ear, e a terceira para o PA do auditório.',
      'Retorno não é PA: as caixas viradas para o palco existem para quem fala se ouvir; a plateia ouve pelas caixas do PA, que recebem outra saída da mesa.',
      'A câmera do fundo da plateia fica a mais de 20 m: HDMI não chega. Leve SDI até a régie e use um switcher que aceite SDI e HDMI.',
      'O auditório libera 3 tomadas na régie e 4 no palco, além do ponto de internet cabeada. Uma régua em cada lado resolve os equipamentos extras.',
      'O instituto paga $ 7.200 pelo congresso. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'A câmera do fundo pega o palco inteiro e a do palco fecha nos convidados.' },
      { id: 'sdi', label: 'Câmera do fundo chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 }, hint: 'A câmera do fundo está a mais de 20 m da régie. Use uma câmera com saída SDI (ou HDMI + conversor ao lado dela) e leve SDI até o switcher.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher recebe as câmeras, o áudio da mesa e manda o programa para a internet.' },
      { id: 'stagebox', label: 'Áudio do palco passando pelo stagebox', check: { type: 'reach', role: 'stagebox', min: 1 }, hint: 'Ligue os microfones do palco no stagebox e leve as saídas dele até a mesa. Assim o áudio do palco chega na transmissão sem um cabo por microfone.' },
      { id: 'mics', label: '3 microfones do palco no ar', check: { type: 'reach', role: 'mic', min: 3 }, hint: 'Púlpito e dois microfones de mão para a mesa-redonda: três fontes de voz chegando na transmissão.' },
      { id: 'amb', label: 'Perguntas e aplausos da plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para a plateia, entrando na mesa de som. Sem ele, quem assiste não ouve as perguntas.' },
      { id: 'pa', label: 'Plateia ouvindo pelo PA do auditório', check: { type: 'fed', role: 'pa-speaker', min: 1 }, hint: 'Uma saída da mesa vai para a caixa ativa do PA. O público precisa ouvir quem está no palco.' },
      { id: 'returns', label: 'Duas caixas de retorno no palco', check: { type: 'fed', role: 'stage-monitor', min: 2 }, hint: 'A saída auxiliar da mesa passa pelo distribuidor e alimenta as duas caixas viradas para o palco. Os palestrantes precisam se ouvir.' },
      { id: 'iem', label: 'In-ear do apresentador', check: { type: 'fed', role: 'headphone', min: 1 }, hint: 'O distribuidor manda o programa para o transmissor in-ear; o receptor de cinto, com pilha, vai no ouvido do apresentador.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do switcher. Se ele só tiver SDI, use um monitor com entrada SDI.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Na régie: switcher, monitor, mesa, distribuidor e PA. No palco: stagebox, duas câmeras, duas caixas de retorno e o transmissor in-ear. Use uma régua em cada lado.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A plenária é longa e as câmeras ficam paradas: um tripé por câmera.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre palco, plateia e fundo do auditório durante a plenária.' },
      { id: 'crew', label: '2 cinegrafistas no auditório', check: { type: 'count', role: 'camera-operator', min: 2 }, hint: 'Uma câmera no fundo e outra no palco: duas pessoas acompanhando o evento.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Stagebox, retornos, PA, in-ear e ambiente: o áudio do congresso precisa de alguém dedicado.' },
      { id: 'video', label: 'Técnico de vídeo contratado', check: { type: 'count', role: 'video-tech', min: 1 }, hint: 'SDI do fundo, switcher híbrido e monitoração: alguém precisa conferir os cabos e o sinal.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O dinheiro vai para o stagebox, os retornos, o in-ear e a equipe. Não superdimensione o vídeo: duas câmeras bastam.' }
    ]
  },
  ...SPORTS
];

// Todas as fases do roadmap de expansão (lote 2) estão implementadas até a F16.
// A lista fica vazia até o contrato do próximo lote; o portal mostra só fases jogáveis.
export const ALL_PHASES = [TUTORIAL, ...BRIEFINGS];

export const UPCOMING = [];
