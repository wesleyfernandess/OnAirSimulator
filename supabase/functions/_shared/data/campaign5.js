// Lote de campanha C19–C24: seis produções avançadas em módulo próprio.
// Entra em ALL_PHASES depois de CAMPAIGN4 (C13–C18); por isso o primeiro elo
// aponta para 'c18-show-comedia'. Só usa equipamentos, portas, roles e checks
// que já existem no catálogo e no motor.
// Eixos didáticos (um por fase):
//  C19 telemedicina: chamada remota em notebook, TV da sala e câmera POV no exame
//  C20 aula remota: duas câmeras, projeção de slides no telão e retorno do professor
//  C21 leilão de arte: câmera broadcast em SDI, GC do lote e programa em dois destinos
//  C22 desfile de moda: LED de fundo, playback de patrocinadores e PA com subwoofer
//  C23 feira agro: externa com gerador, modem 4G, PA no palco e câmera longe em SDI
//  C24 culto de Natal: coral com dois shotguns, telão com o programa e feed do PA
export const CAMPAIGN5 = [
  {
    id: 'c19-telemedicina',
    title: 'C19 · Telemedicina com consulta remota',
    chapter: 'Pequenas produções',
    client: 'Posto de saúde municipal · consulta com especialista remoto',
    minLevel: 30,
    requires: ['c18-show-comedia'],
    budget: 4200,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Consulta de telemedicina de 2 horas entre um posto de saúde e um especialista que atende de outra cidade. Duas câmeras mostram o paciente e o exame, o médico aparece numa chamada de vídeo no notebook, e a TV da sala repete essa chamada para o paciente acompanhar. O programa vai para a internet por um encoder separado.',
    rundown: [
      ['08:00', 'Abertura', 'Cartela do posto e teste de link com o especialista remoto.'],
      ['08:05', 'Triagem', 'A enfermeira apresenta o paciente; a PTZ fecha no rosto e a POV pega o exame na mesa.'],
      ['08:20', 'Consulta', 'O especialista aparece no notebook e conversa pelo headset; a TV da sala mostra a mesma chamada para o paciente.'],
      ['09:30', 'Segunda opinião', 'O profissional mostra exames impressos na POV e o operador alterna os planos.'],
      ['10:00', 'Encerramento', 'Orientações finais, cartela e saída do ar.']
    ],
    notes: [
      'A chamada do especialista é a fonte de vídeo do notebook. Ela entra no corte e, por um distribuidor HDMI, também vai para a TV da sala.',
      'A TV precisa mostrar o médico, não o programa do corte: distribua a saída do notebook. Se ligar o corte nela, o paciente vê a própria imagem com atraso.',
      'A câmera PTZ cobre o rosto do paciente e a POV compacta mostra o exame e as mãos do profissional. As duas precisam chegar ao switcher.',
      'O headset fica com o profissional e a lapela com o paciente. A mesa de som junta os dois canais e manda a conversa em XLR para o switcher.',
      'O programa sai do switcher em HDMI para o encoder, e só o encoder vai para a rede do posto. O switcher não se liga direto na internet.',
      'São 9 equipamentos na energia e o posto libera 3 tomadas: duas réguas e uma tomada direta resolvem, sem régua ligada em régua.',
      'O posto reservou $ 4.200 para a consulta. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma PTZ no rosto do paciente e uma POV no exame; as duas entram no switcher.' },
      { id: 'ptz', label: 'Câmera PTZ na consulta', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'A PTZ reposiciona o enquadramento sem ninguém trocar a câmera de lugar.' },
      { id: 'remote', label: 'Especialista remoto no ar', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'A chamada de vídeo do notebook é uma fonte HDMI: ela precisa entrar no corte.' },
      { id: 'tv', label: 'TV da sala mostrando a chamada', check: { type: 'shows', role: 'return-tv', source: 'playback', min: 1 }, hint: 'A TV mostra o notebook, não o programa. Leve a saída do notebook a um distribuidor HDMI e dele para a TV.' },
      { id: 'mics', label: '2 microfones no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Headset do profissional e lapela do paciente, cada um num canal da mesa.' },
      { id: 'headset', label: 'Headset do profissional no ar', check: { type: 'reach', role: 'mic-headset', min: 1 }, hint: 'O profissional fala e digita ao mesmo tempo: use headset para deixar as mãos livres.' },
      { id: 'lapel', label: 'Lapela do paciente no ar', check: { type: 'reach', role: 'mic-lapel', min: 1 }, hint: 'A lapela prende na roupa do paciente e deixa o rosto e as mãos livres para o exame.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher junta as duas câmeras, a chamada remota e o áudio da mesa.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder transmite. Nada de rede saindo do switcher.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída HDMI do switcher para acompanhar paciente, exame e chamada.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, encoder, 2 câmeras, notebook, distribuidor, TV, monitor e mesa pedem energia nas 3 tomadas do posto.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa alternar paciente, exame e chamada remota durante a consulta.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Dois microfones, mesa e retorno para o profissional pedem alguém dedicado ao áudio.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa analógica de 8 canais cobre os dois microfones; o dinheiro extra fica para o encoder e a POV.' }
    ]
  },
  {
    id: 'c20-aula-remota',
    title: 'C20 · Aula remota com duas câmeras',
    chapter: 'Pequenas produções',
    client: 'Escola estadual · aula híbrida para a turma do período noturno',
    minLevel: 32,
    requires: ['c19-telemedicina'],
    budget: 4000,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet', 'local-telao'],
    summary: 'Aula híbrida de 1h30 na sala de ciências. O professor fala de um headset e uma câmera fixa mostra a sala; a segunda câmera, uma POV, fecha no experimento da bancada. O computador de projeção roda os slides no telão e também entra no corte, e o professor ouve a turma remota por um fone de retorno.',
    rundown: [
      ['19:00', 'Abertura', 'Cartela da escola no telão e na live, com a turma entrando na sala.'],
      ['19:05', 'Chamada', 'O professor fala de headset enquanto a câmera fixa mostra a sala e os alunos presos presenciais.'],
      ['19:15', 'Explicação', 'Os slides passam do computador de projeção para o telão e para a live.'],
      ['19:40', 'Experimento', 'A POV fecha na bancada; o operador alterna a câmera fixa e a POV.'],
      ['20:20', 'Perguntas', 'O professor ouve a turma remota no fone e responde olhando para a câmera.'],
      ['20:30', 'Encerramento', 'Resumo, cartela final e saída do ar.']
    ],
    notes: [
      'Duas câmeras fazem o trabalho: a fixa mostra a sala e a POV compacta fecha no experimento da bancada. A POV não substitui a câmera aberta.',
      'O computador de projeção é uma fonte de vídeo. A saída HDMI dele passa por um distribuidor: uma cópia vai para o telão da sala e a outra entra no switcher.',
      'O telão mostra os slides, não o programa. O que entra nele é a saída do computador de projeção, senão a turma presente vê a própria imagem.',
      'A turma remota pergunta pelo chat ou pelo microfone da sala. O professor ouve o retorno pelo fone ligado no amplificador, que recebe uma saída auxiliar da mesa.',
      'O programa vai para a internet por um encoder separado do switcher. Se o corte reiniciar, a aula não cai junto.',
      'São 9 equipamentos na energia e a sala libera 3 tomadas: duas réguas e uma tomada direta resolvem.',
      'A escola reservou $ 4.000 para a aula. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera fixa na sala e uma POV no experimento; as duas entram no switcher.' },
      { id: 'pov', label: 'Câmera POV no experimento', check: { type: 'reach', role: 'camera-pov', min: 1 }, hint: 'A POV compacta fecha na bancada sem ocupar o espaço da câmera principal.' },
      { id: 'slides', label: 'Slides da aula no ar', check: { type: 'reach', role: 'slides', min: 1 }, hint: 'O computador de projeção roda os slides; a saída HDMI dele precisa entrar no switcher.' },
      { id: 'telao', label: 'Slides no telão da sala', check: { type: 'shows', role: 'screen', source: 'slides', min: 1 }, hint: 'O telão da sala mostra a projeção, não o programa. Ligue a saída do computador de projeção nele por um distribuidor.' },
      { id: 'mics', label: 'Professor e turma no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Headset do professor e microfone ambiente da sala, cada um num canal da mesa.' },
      { id: 'headset', label: 'Headset do professor no ar', check: { type: 'reach', role: 'mic-headset', min: 1 }, hint: 'O professor escreve na lousa e fala ao mesmo tempo: headset deixa as mãos livres.' },
      { id: 'amb', label: 'Perguntas da turma no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para a turma presente, para as perguntas entrarem na live.' },
      { id: 'return', label: 'Retorno no fone do professor', check: { type: 'fed', role: 'headphone', min: 1 }, hint: 'A saída auxiliar da mesa vai para o amplificador de fones; o professor ouve a turma remota no fone.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher junta as duas câmeras, os slides e o áudio da mesa.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do switcher para acompanhar sala, experimento e slides.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, encoder, 2 câmeras, computador de projeção, distribuidor, monitor, mesa e amplificador pedem energia.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre a câmera da sala, a POV e os slides.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Professor, turma, retorno e slides com áudio pedem alguém dedicado ao som.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O computador de projeção e a POV pesam; a mesa analógica de 8 canais basta para os dois microfones.' }
    ]
  },
  {
    id: 'c21-leilao-arte',
    title: 'C21 · Leilão de arte com dois destinos',
    chapter: 'Eventos sociais e corporativos',
    client: 'Casa de leilões · pregão de arte contemporânea',
    minLevel: 34,
    requires: ['c20-aula-remota'],
    budget: 7000,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Leilão de arte de 3 horas com público na sala e lances pela internet. Duas câmeras mostram o leiloeiro e o detalhe da obra, o GC entra com lote e lance, e o programa tem dois destinos: o painel de LED atrás do púlpito e a transmissão. Um servidor de playback roda as fichas das obras.',
    rundown: [
      ['19:00', 'Abertura', 'Cartela da casa de leilões no painel de LED e na transmissão.'],
      ['19:05', 'Primeiro lote', 'O leiloeiro apresenta a obra; a PTZ fecha no detalhe e o GC entra com o número do lote.'],
      ['19:40', 'Lances', 'O público na sala e os lances remotos aparecem no GC; o playback mostra a ficha da obra.'],
      ['20:50', 'Intervalo', 'Vídeo de apresentação da próxima coleção no painel.'],
      ['21:30', 'Lote final', 'O leiloeiro bate o martelo, o GC fecha o valor e a transmissão é encerrada.']
    ],
    notes: [
      'O painel de LED é uma tela do programa: recebe uma saída HDMI do switcher. Ele não é destino dos lances nem recebe câmera solta.',
      'A transmissão é o segundo destino. O switcher manda o programa em HDMI para o encoder, e só o encoder vai para a internet.',
      'A câmera broadcast fica no fundo da sala e trabalha em SDI; a PTZ cobre o detalhe da obra em HDMI. O switcher desta fase é híbrido.',
      'O GC é uma fonte de vídeo a mais: a saída HDMI dele entra no switcher e mostra lote, valor e nome da obra.',
      'O servidor de playback roda as fichas e o vídeo de intervalo. Também é uma fonte HDMI do switcher.',
      'Três microfones: lapela no leiloeiro, shotgun para o martelo e as perguntas, e ambiente para a sala. Cada um num canal da mesa digital.',
      'São 9 equipamentos na energia. O palco libera 4 tomadas e a house mix 3: duas réguas na house mix e tomadas diretas no palco dão conta.',
      'A casa reservou $ 7.000 para o pregão. LED, GC e equipe pesam no orçamento.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera broadcast no fundo da sala e uma PTZ no detalhe da obra; as duas entram no switcher.' },
      { id: 'broadcast', label: 'Câmera broadcast no pregão', check: { type: 'reach', role: 'camera-broadcast', min: 1 }, hint: 'A câmera de ombro aguenta o leilão inteiro e tem saída SDI para a distância.' },
      { id: 'sdi', label: 'Câmera longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 }, hint: 'A câmera broadcast fica longe da house mix: leve a saída SDI até uma entrada SDI do switcher híbrido.' },
      { id: 'playback', label: 'Fichas das obras no ar', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'A saída HDMI do servidor de playback entra numa entrada do switcher.' },
      { id: 'gc', label: 'GC de lote e lance no ar', check: { type: 'reach', role: 'graphics', min: 1 }, hint: 'O gerador de caracteres é uma fonte HDMI: ligue a saída dele no switcher.' },
      { id: 'led', label: 'Programa no painel de LED', check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 }, hint: 'O painel mostra o programa do corte. Ligue uma saída HDMI do switcher nele.' },
      { id: 'mics', label: '3 microfones no ar', check: { type: 'reach', role: 'mic', min: 3 }, hint: 'Leiloeiro, martelo/perguntas e ambiente da sala, cada um num canal da mesa.' },
      { id: 'lapel', label: 'Lapela do leiloeiro no ar', check: { type: 'reach', role: 'mic-lapel', min: 1 }, hint: 'O leiloeiro anda e gesticula: a lapela deixa as mãos livres.' },
      { id: 'shotgun', label: 'Shotgun no martelo e nas perguntas', check: { type: 'reach', role: 'mic-shotgun', min: 1 }, hint: 'O shotgun capta uma fonte específica sem trazer o ruído da sala inteira.' },
      { id: 'amb', label: 'Ambiente da sala no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para o público, para os lances presenciais entrarem na live.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher híbrido junta as câmeras, o playback, o GC e o áudio da mesa.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor SDI numa saída SDI do switcher para acompanhar as fontes.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, encoder, 2 câmeras, LED, playback, GC, monitor e mesa pedem energia. Palco e house mix têm tomadas separadas.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa alternar leiloeiro, detalhe da obra, playback e GC.' },
      { id: 'gc-op', label: 'Operador de GC contratado', check: { type: 'count', role: 'operator-gc', min: 1 }, hint: 'Lote, valor e nome da obra mudam a cada martelada: alguém precisa digitar ao vivo.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Três microfones e a mesa do pregão pedem alguém dedicado ao áudio.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O LED e o GC são os itens caros; a mesa digital de 16 canais cobre os três microfones sem distribuidor extra.' }
    ]
  },
  {
    id: 'c22-desfile-moda',
    title: 'C22 · Desfile de moda com LED e playback',
    chapter: 'Música e entretenimento',
    client: 'Semana de moda · desfile da coleção verão',
    minLevel: 36,
    requires: ['c21-leilao-arte'],
    budget: 7800,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Desfile de 2 horas numa passarela com painel de LED ao fundo. A câmera cinema pega o detalhe das roupas e a PTZ acompanha a passarela; o servidor de playback roda as vinhetas dos patrocinadores no LED. A plateia ouve por duas caixas ativas e um subwoofer, e a apresentadora usa lapela.',
    rundown: [
      ['20:00', 'Abertura', 'Vinheta da semana de moda no painel de LED e na transmissão.'],
      ['20:05', 'Primeiro look', 'A modelo entra na passarela; a PTZ acompanha o corpo inteiro e a câmera cinema fecha no tecido.'],
      ['20:30', 'Coleção principal', 'Sequência de looks; o playback entra com a cartela de cada patrocinador no LED.'],
      ['21:20', 'Final', 'Todas as modelos voltam à passarela e a apresentadora agradece de lapela.'],
      ['22:00', 'Encerramento', 'Cartela final, créditos e saída do ar.']
    ],
    notes: [
      'O painel de LED é o fundo do palco e mostra o programa do corte. Também recebe as vinhetas do playback, mas sempre pelo switcher.',
      'O playback dos patrocinadores é uma fonte HDMI do switcher. Ele não vai direto no LED: quem escolhe o que aparece é o corte.',
      'A câmera cinema tem duas saídas SDI. Use a SDI no switcher híbrido; a segunda saída fica livre para o making of ou para uma gravação.',
      'A PTZ acompanha a passarela e a câmera cinema pega o detalhe do tecido. As duas entram no switcher.',
      'O áudio da passarela é a voz da apresentadora e o som da plateia. A mesa digital manda o programa para o switcher e a mixagem para o PA.',
      'O PA tem duas caixas ativas e um subwoofer. A saída auxiliar da mesa passa por um distribuidor de áudio para alimentar os três.',
      'São 12 equipamentos na energia. O palco libera 4 tomadas e a house mix 3: três réguas e tomadas diretas do palco atendem a montagem.',
      'A produção reservou $ 7.800 para o desfile. LED, PA e câmera cinema pesam no orçamento.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera cinema no detalhe e uma PTZ acompanhando a passarela; as duas entram no switcher.' },
      { id: 'cinema', label: 'Câmera cinema na passarela', check: { type: 'reach', role: 'camera-cinema', min: 1 }, hint: 'A câmera cinematográfica tem duas saídas SDI e fundo desfocado para o detalhe do tecido.' },
      { id: 'playback', label: 'Vinhetas dos patrocinadores no ar', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'O servidor de playback é uma fonte HDMI do switcher; sem ele, o LED fica só com o programa.' },
      { id: 'led', label: 'Programa no painel de LED', check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 }, hint: 'O LED mostra o programa do corte. Ligue uma saída HDMI do switcher nele.' },
      { id: 'pa', label: 'PA com caixas e subwoofer no ar', check: { type: 'fed', role: 'pa-speaker', min: 3 }, hint: 'A mesa manda o áudio para um distribuidor, que alimenta as duas caixas ativas e o subwoofer. Os três precisam receber som de microfone.' },
      { id: 'mics', label: 'Apresentadora e plateia no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Lapela da apresentadora e microfone ambiente da plateia, cada um num canal da mesa.' },
      { id: 'lapel', label: 'Lapela da apresentadora no ar', check: { type: 'reach', role: 'mic-lapel', min: 1 }, hint: 'A apresentadora anda pela passarela: a lapela deixa as mãos livres.' },
      { id: 'amb', label: 'Reação da plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para o público, para os aplausos entrarem na live.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher junta as câmeras, o playback e o áudio e manda o programa para o LED e o encoder.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor SDI numa saída SDI do switcher para acompanhar a passarela.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: switcher, encoder, playback, mesa, distribuidor, monitor. Palco: 2 câmeras, LED, 2 caixas e subwoofer.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A passarela é longa: nenhuma câmera fica na mão.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa alternar a PTZ, a câmera cinema e o playback durante o desfile.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Lapela, ambiente, PA e subwoofer pedem alguém dedicado ao áudio.' },
      { id: 'video', label: 'Técnico de vídeo contratado', check: { type: 'count', role: 'video-tech', min: 1 }, hint: 'SDI, LED, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O LED e o PA pesam; a mesa digital de 16 canais resolve o áudio sem mesa extra.' }
    ]
  },
  {
    id: 'c23-feira-agro',
    title: 'C23 · Feira agro com PA e externa',
    chapter: 'Eventos sociais e corporativos',
    client: 'Feira agropecuária regional · palco externo do pavilhão',
    minLevel: 38,
    requires: ['c22-desfile-moda'],
    budget: 8200,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: [],
    summary: 'Abertura da feira agropecuária ao ar livre, com 3 horas de palco e transmissão. O local não tem tomada nem rede: a produção leva gerador e modem 4G. Uma câmera broadcast fica longe, no alto do pavilhão, e vai de SDI; uma PTZ cobre o palco. O PA tem duas caixas e um subwoofer, e o painel de LED mostra o programa.',
    rundown: [
      ['09:00', 'Abertura', 'Cartela da feira no painel de LED, com o gerador e o modem 4G já ligados.'],
      ['09:10', 'Palco', 'Apresentador fala no microfone sem fio; a PTZ cobre o palco e a broadcast pega o pavilhão.'],
      ['10:30', 'Leilão de animais', 'O leiloeiro apresenta os lotes; o painel mostra o programa e o público acompanha pelo PA.'],
      ['11:30', 'Palestra técnica', 'Especialista fala no palco; o microfone ambiente capta as reações da praça.'],
      ['12:00', 'Encerramento', 'Agradecimento, cartela final e desligamento do gerador.']
    ],
    notes: [
      'A praça não tem tomada: o gerador é a única fonte de energia. Ele entrega quatro tomadas e as réguas multiplicam para os equipamentos.',
      'Também não existe internet cabeada no local. O único caminho para o ar é o modem 4G, que recebe o cabo do encoder.',
      'A câmera broadcast fica no alto do pavilhão, longe da house mix. Ela sai em SDI; a PTZ do palco pode ir em HDMI.',
      'O programa não sai do switcher direto para o modem: ele passa pelo encoder, que é quem transmite.',
      'O painel de LED mostra o programa do corte. Ele recebe uma saída HDMI do switcher, não uma câmera solta.',
      'O PA tem duas caixas ativas e um subwoofer. Outra saída da mesa passa por um distribuidor de áudio e alimenta os três.',
      'O apresentador usa microfone sem fio com pilha e receptor de 4 canais. A praça entra pelo microfone ambiente.',
      'São 12 equipamentos na energia. Três réguas no gerador e tomadas diretas atendem a montagem sem puxar extensão de um lado para o outro.',
      'A feira reservou $ 8.200 para a transmissão. Gerador, modem 4G, LED e PA pesam no orçamento.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma broadcast no alto do pavilhão e uma PTZ no palco; as duas entram no switcher.' },
      { id: 'broadcast', label: 'Câmera broadcast na externa', check: { type: 'reach', role: 'camera-broadcast', min: 1 }, hint: 'A câmera de ombro aguenta sol e poeira, e tem duas saídas SDI para a distância.' },
      { id: 'sdi', label: 'Câmera longe chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 }, hint: 'A broadcast fica longe da house mix: leve SDI até uma entrada SDI do switcher híbrido.' },
      { id: 'led', label: 'Programa no painel de LED', check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 }, hint: 'O painel mostra o programa do corte. Ligue uma saída HDMI do switcher nele.' },
      { id: 'pa', label: 'PA com caixas e subwoofer no ar', check: { type: 'fed', role: 'pa-speaker', min: 3 }, hint: 'A mesa manda o áudio para um distribuidor, que alimenta as duas caixas ativas e o subwoofer.' },
      { id: 'wireless', label: 'Microfone sem fio do apresentador no ar', check: { type: 'reach', role: 'mic-wireless', min: 1 }, hint: 'Transmissor com pilha, receptor de 4 canais e um canal na mesa de som.' },
      { id: 'amb', label: 'Público da feira no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para a praça, para a reação do público entrar na live.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher híbrido junta a broadcast, a PTZ, o áudio e entrega o programa ao encoder.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para o modem 4G.' },
      { id: 'net', label: 'Transmissão saindo pelo modem 4G', check: { type: 'reach', role: 'internet', min: 1 }, hint: 'A praça não tem rede: o modem 4G precisa estar ligado e recebendo o cabo do encoder.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor SDI numa saída SDI do switcher para acompanhar as duas câmeras.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'O gerador alimenta switcher, encoder, modem, 2 câmeras, LED, mesa, distribuidor, receptor, monitor, caixas e subwoofer.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre a broadcast do pavilhão e a PTZ do palco.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Sem fio, ambiente, PA e subwoofer: o áudio precisa de alguém dedicado.' },
      { id: 'video', label: 'Técnico de vídeo contratado', check: { type: 'count', role: 'video-tech', min: 1 }, hint: 'SDI, LED, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'Gerador, modem 4G e PA pesam; a mesa digital de 16 canais cobre o sem fio e o ambiente sem mesa extra.' }
    ]
  },
  {
    id: 'c24-culto-natal',
    title: 'C24 · Culto de Natal com coral e telão',
    chapter: 'Música e entretenimento',
    client: 'Paróquia São José · culto de Natal com coral',
    minLevel: 40,
    requires: ['c23-feira-agro'],
    budget: 5600,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-telao', 'local-mesa-pa'],
    summary: 'Culto de Natal de 2 horas com coral de 30 vozes e presépio no altar. Três câmeras mostram o coral, o presépio e a nave; o telão do templo exibe o programa e o feed do PA da paróquia já chega mixado. Dois shotguns captam o coral, uma lapela fica com o solista e um ambiente pega a congregação.',
    rundown: [
      ['19:00', 'Abertura', 'Cartela de Natal no telão e na live, com a nave enchendo.'],
      ['19:05', 'Coral', 'O coral canta; a câmera PTZ fecha nas vozes e a fixa mantém a nave.'],
      ['19:35', 'Presépio', 'As crianças encenam o presépio; a câmera POV pega o detalhe e o telão mostra o programa.'],
      ['20:10', 'Mensagem', 'O pároco fala no púlpito e a congregação responde; o ambiente entra na live.'],
      ['20:50', 'Canto final', 'Coral e congregação cantam juntos, com o telão no programa até a bênção.'],
      ['21:00', 'Encerramento', 'Bênção, cartela final e saída do ar.']
    ],
    notes: [
      'O telão do templo mostra o programa do corte. Ele recebe uma saída HDMI do switcher, como uma TV de retorno grande.',
      'O coral é captado por dois microfones shotgun pendurados à frente: eles pegam o conjunto sem abrir um canal por cantor.',
      'A lapela fica com o solista e o microfone ambiente com a congregação. O feed do PA da paróquia entra em outro canal da mesa.',
      'O feed do PA já vem mixado da mesa do local. Não microfonear o coral de novo pelo PA: use a saída auxiliar em XLR.',
      'A câmera PTZ cobre o coral, a fixa mostra a nave e a POV compacta fecha no presépio. As três entram no switcher.',
      'O programa vai para a internet por um encoder separado. O switcher não tem cabo de rede para a internet.',
      'São 7 equipamentos na energia. A house mix tem 3 tomadas e o palco 4: distribua as câmeras e o telão pelo lado mais próximo.',
      'A paróquia reservou $ 5.600 para o culto. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '3 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 3 }, hint: 'A fixa na nave, a PTZ no coral e a POV no presépio: três fontes no switcher.' },
      { id: 'ptz', label: 'Câmera PTZ no coral', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'A PTZ fecha nas vozes sem ninguém trocar a câmera de lugar.' },
      { id: 'pov', label: 'Câmera POV no presépio', check: { type: 'reach', role: 'camera-pov', min: 1 }, hint: 'A POV compacta pega o detalhe das crianças e do presépio.' },
      { id: 'telao', label: 'Programa no telão do templo', check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 }, hint: 'O telão mostra o programa do corte. Ligue uma saída HDMI do switcher nele.' },
      { id: 'pa', label: 'Feed do PA da paróquia no ar', check: { type: 'reach', role: 'pa-feed', min: 1 }, hint: 'A mesa do PA já está na bancada. Leve a saída auxiliar XLR dela até a sua mesa de som.' },
      { id: 'mics', label: '4 microfones no ar', check: { type: 'reach', role: 'mic', min: 4 }, hint: 'Dois shotguns do coral, a lapela do solista e o ambiente da congregação chegam à transmissão.' },
      { id: 'shotgun', label: '2 shotguns no coral', check: { type: 'reach', role: 'mic-shotgun', min: 2 }, hint: 'Dois shotguns à frente do coral captam o conjunto sem um canal por cantor.' },
      { id: 'lapel', label: 'Lapela do solista no ar', check: { type: 'reach', role: 'mic-lapel', min: 1 }, hint: 'O solista se move pelo altar: a lapela deixa as mãos livres.' },
      { id: 'amb', label: 'Congregação no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para a nave, para o canto da congregação entrar na live.' },
      { id: 'mixer', label: 'Corte no switcher', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O switcher híbrido junta as três câmeras e o áudio e manda o programa ao telão e ao encoder.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.' },
      { id: 'mv', label: 'Monitor para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor SDI numa saída SDI do switcher para acompanhar coral, nave e presépio.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: switcher, encoder, monitor e mesa. Palco: 3 câmeras. Use as 3 tomadas da house mix e as 4 do palco.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Três câmeras, três tripés ou pedestais.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar coral, nave e presépio durante o culto.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Dois shotguns, lapela, ambiente, feed do PA e mesa pedem alguém dedicado ao áudio.' },
      { id: 'video', label: 'Técnico de vídeo contratado', check: { type: 'count', role: 'video-tech', min: 1 }, hint: 'Três câmeras, telão, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O feed do PA já entrega o coral mixado; o dinheiro fica para as câmeras, o telão e a equipe.' }
    ]
  }
];
