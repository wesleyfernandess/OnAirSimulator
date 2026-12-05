// Lote de campanha C1–C6: seis produções com eixo didático próprio.
// Vive fora de BRIEFINGS para não mexer na progressão F1–F20; entra em ALL_PHASES
// depois de INTRO, OPERATOR e BRIEFINGS. Só usa equipamentos, portas, roles e
// checks que já existem no catálogo/motor.
export const CAMPAIGN2 = [
  {
    id: 'c1-esports',
    title: 'C1 · E-sports com game feed e POV',
    chapter: 'Esportes',
    client: 'Liga de e-sports · final transmitida da arena',
    minLevel: 3,
    requires: ['f1-forum'],
    budget: 2800,
    stars: { efficiency: 1.05, mistakes: 1 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Final de e-sports de 2 horas. O jogo sai de um notebook em HDMI, uma câmera POV pega o jogador e uma câmera aberta mostra a arena; os dois casters usam headset e precisam ouvir o jogo no retorno.',
    rundown: [
      ['18:00', 'Abertura', 'Cartela da liga rodando do notebook de jogo, com os casters já no ar.'],
      ['18:05', 'Game feed', 'O notebook do jogo entra em tela cheia; a câmera POV mostra o jogador na cabine.'],
      ['18:30', 'Primeira partida', 'Casters comentam no headset enquanto o operador alterna game feed, POV e câmera aberta.'],
      ['19:20', 'Intervalo', 'Replay da rodada anterior no telão dos casters e cartela de patrocinadores.'],
      ['20:00', 'Encerramento', 'Entrevista rápida no palco e cartela final.']
    ],
    notes: [
      'O game feed é mais uma fonte HDMI: ele entra no corte como qualquer câmera, não vai direto para a internet.',
      'O notebook de jogo também alimenta a TV dos casters. Uma saída só liga num lugar: para o mesmo jogo ir ao corte e à TV, distribua o HDMI.',
      'Cada caster usa headset e precisa ouvir o jogo no fone. O retorno sai da mesa de som para um amplificador de fones; fone não liga direto no microfone.',
      'A arena libera 3 tomadas e um ponto de internet cabeada. São 9 equipamentos na energia: duas réguas e uma tomada direta resolvem.',
      'A liga paga $ 2.800 pela final. O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma POV na cabine do jogador e uma aberta na arena; as duas entram no corte.' },
      { id: 'pov', label: 'Câmera POV no jogador', check: { type: 'reach', role: 'camera-pov', min: 1 }, hint: 'A câmera compacta POV é a que mostra o rosto e as mãos do jogador.' },
      { id: 'game', label: 'Game feed no ar', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'O notebook do jogo é uma fonte de vídeo: saída HDMI dele para o corte.' },
      { id: 'mics', label: '2 casters no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'Um microfone headset por caster, cada um num canal da mesa.' },
      { id: 'headset', label: 'Headsets dos casters no ar', check: { type: 'reach', role: 'mic-headset', min: 2 }, hint: 'Use dois microfones headset: eles deixam as mãos livres para o mouse e o teclado.' },
      { id: 'returns', label: 'Retorno nos fones dos 2 casters', check: { type: 'fed', role: 'headphone', min: 2 }, hint: 'A saída auxiliar da mesa vai para o amplificador de fones; cada caster usa um fone.' },
      { id: 'game-tv', label: 'TV dos casters mostrando o jogo', check: { type: 'shows', role: 'return-tv', source: 'playback', min: 1 }, hint: 'A TV precisa receber o game feed, não o programa do corte. Distribua a saída HDMI do notebook.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte junta game feed, câmeras e áudio e manda o programa para a internet.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para ver game feed, POV e câmera aberta.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Notebook, 2 câmeras, corte, mesa, amplificador, distribuidor, TV e monitor pedem energia.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A POV pode ir num monopé; a câmera aberta pede tripé. Um apoio por câmera.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa alternar game feed, POV e câmera aberta durante as partidas.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa HDMI de hardware resolve o corte sem computador de produção; o dinheiro fica para a POV e a equipe.' }
    ]
  },
  {
    id: 'c2-aula-magna',
    title: 'C2 · Aula magna com telão e slides',
    chapter: 'Eventos sociais e corporativos',
    client: 'Universidade São Bento · aula magna do semestre',
    minLevel: 5,
    requires: ['c1-esports'],
    budget: 3900,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet', 'local-telao'],
    summary: 'Aula magna de 2 horas no auditório, com o palestrante no palco e 200 alunos na plateia. Os slides precisam aparecer no telão e na live, a plateia precisa ouvir pelo PA e uma câmera PTZ acompanha as perguntas.',
    rundown: [
      ['19:00', 'Abertura', 'Cartela da universidade no telão e na live, com a plateia entrando.'],
      ['19:05', 'Aula magna', 'O palestrante fala no headset enquanto os slides passam no telão.'],
      ['19:40', 'Perguntas', 'A câmera PTZ vira para a plateia; o microfone ambiente capta as perguntas e os aplausos.'],
      ['20:30', 'Encerramento', 'Agradecimento da reitoria, cartela final e saída do ar.'],
      ['20:40', 'Fim da live', 'A transmissão é encerrada e o telão volta para a programação do auditório.']
    ],
    notes: [
      'O telão desta fase mostra os slides, não o programa do corte. A saída HDMI do notebook precisa ser distribuída: uma cópia para o telão e outra para o corte.',
      'O palestrante usa headset para gesticular à vontade. A plateia reage e pergunta: microfone ambiente apontado para os alunos.',
      'A plateia precisa ouvir o palestrante pelas caixas do PA. A mesa de som tem duas saídas: uma para o corte e outra para a caixa ativa.',
      'A PTZ permite enquadrar a plateia sem trocar a câmera de lugar; a câmera aberta fica no palco.',
      'O auditório libera 3 tomadas e um ponto de internet. São 8 equipamentos na energia: duas réguas e uma tomada direta dão conta.',
      'A universidade reservou $ 3.900 para a aula magna. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera aberta no palco e uma PTZ para a plateia; as duas entram no corte.' },
      { id: 'ptz', label: 'Câmera PTZ para as perguntas', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'A PTZ reposiciona o enquadramento sem ninguém trocar a câmera de lugar.' },
      { id: 'slides', label: 'Slides no ar', check: { type: 'reach', role: 'slides', min: 1 }, hint: 'O notebook do palestrante é uma fonte HDMI do corte.' },
      { id: 'telao', label: 'Slides no telão do auditório', check: { type: 'shows', role: 'screen', source: 'slides', min: 1 }, hint: 'Nesta fase o telão mostra os slides, não o programa. Ligue o telão numa saída que venha do notebook.' },
      { id: 'mics', label: '2 fontes de voz no ar', check: { type: 'reach', role: 'mic', min: 2 }, hint: 'O headset do palestrante e o microfone ambiente da plateia precisam chegar na transmissão.' },
      { id: 'headset', label: 'Headset do palestrante no ar', check: { type: 'reach', role: 'mic-headset', min: 1 }, hint: 'O headset deixa o palestrante com as mãos livres para apontar os slides.' },
      { id: 'amb', label: 'Perguntas e aplausos da plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone condensador apontado para a plateia, entrando na mesa de som.' },
      { id: 'pa', label: 'Plateia ouvindo pelo PA', check: { type: 'fed', role: 'pa-speaker', min: 1 }, hint: 'A caixa ativa recebe uma saída da mesa de som. Sem ela, só quem está perto do palco ouve.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte junta as câmeras, os slides e o áudio e manda o programa para a internet.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para acompanhar o palco e a plateia.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Notebook, 2 câmeras, corte, mesa, caixa, distribuidor e monitor pedem energia.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A aula é longa: nenhuma câmera fica na mão.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre palco, slides e plateia durante a aula.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Headset, ambiente e PA: o áudio precisa de alguém dedicado para a plateia ouvir e a live não ficar muda.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa HDMI de hardware evita computador e placas de captura; o dinheiro vai para a PTZ e o PA.' }
    ]
  },
  {
    id: 'c3-feira-negocios',
    title: 'C3 · Feira de negócios no pavilhão',
    chapter: 'Eventos sociais e corporativos',
    client: 'Feira Expo Regional · palco de negócios',
    minLevel: 7,
    requires: ['c2-aula-magna'],
    budget: 4600,
    stars: { efficiency: 1.05, mistakes: 1 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-telao'],
    summary: 'Feira de negócios de 4 horas num pavilhão. Dois apresentadores andam pelo palco com microfone sem fio, o telão roda o vídeo institucional dos expositores e a plateia precisa ouvir tudo pelo PA com subwoofer.',
    rundown: [
      ['09:00', 'Abertura', 'Cartela da feira e vídeo institucional no telão.'],
      ['09:10', 'Palestras curtas', 'Dois apresentadores se revezam no palco com microfone sem fio; a plateia reage.'],
      ['11:00', 'Rodada de negócios', 'A câmera PTZ acompanha a mesa; a câmera POV mostra o produto em destaque.'],
      ['13:00', 'Intervalo', 'Vídeo dos expositores no telão e musica ambiente.'],
      ['16:00', 'Encerramento', 'Sorteio, agradecimento e cartela final.']
    ],
    notes: [
      'Os dois apresentadores não param no lugar: cada um usa microfone sem fio de mão, com pilha e receptor de 4 canais.',
      'O telão roda o vídeo institucional dos expositores. Ele recebe a saída HDMI do servidor de playback, não o programa do corte.',
      'A plateia precisa ouvir o palco: uma caixa ativa e um subwoofer dão o corpo do som. A mesa tem uma saída master; distribua o áudio para o corte e para as duas caixas.',
      'A câmera POV fica no palco, junto do produto; a PTZ cobre a plateia e a mesa. As duas vão de HDMI, porque o pavilhão é pequeno.',
      'O pavilhão libera 3 tomadas perto da house mix e 4 no palco, além do ponto de internet cabeada. Cada equipamento pega energia do lado mais próximo.',
      'A feira paga $ 4.600 pela produção. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma PTZ para a mesa e o público, outra POV no produto do expositor.' },
      { id: 'ptz', label: 'Câmera PTZ cobrindo o palco', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'A PTZ permite virar para a plateia e para a mesa sem trocar a câmera de lugar.' },
      { id: 'pov', label: 'Câmera POV no produto', check: { type: 'reach', role: 'camera-pov', min: 1 }, hint: 'A POV compacta mostra o detalhe do produto no palco.' },
      { id: 'wireless', label: '2 microfones sem fio no ar', check: { type: 'reach', role: 'mic-wireless', min: 2 }, hint: 'Dois apresentadores andando pelo palco: cada transmissor precisa de pilha e de um canal no receptor.' },
      { id: 'amb', label: 'Reação da plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para o auditório: sem ele, quem assiste pela internet não ouve as reações.' },
      { id: 'pa', label: 'Plateia ouvindo pelo PA', check: { type: 'fed', role: 'pa-speaker', min: 2 }, hint: 'A mesa manda o áudio para o distribuidor; uma cópia vai para o corte e as outras para a caixa ativa e o subwoofer. As duas caixas precisam receber som de microfone.' },
      { id: 'playback', label: 'Vídeo institucional no ar', check: { type: 'reach', role: 'playback', min: 1 }, hint: 'O servidor de playback roda o vídeo dos expositores; a saída HDMI dele entra no corte.' },
      { id: 'telao', label: 'Vídeo institucional no telão', check: { type: 'shows', role: 'screen', source: 'playback', min: 1 }, hint: 'O telão mostra o vídeo do servidor de playback, não o programa do corte. Distribua a saída HDMI.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte junta as câmeras, o playback e o áudio e manda o programa para a internet.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para acompanhar o palco e a plateia.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: corte, playback, mesa, receptor, distribuidores, caixa, sub e monitor. Palco: 2 câmeras.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A feira dura 4 horas: as duas câmeras ficam em tripé ou monopé.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre palco, plateia e playback durante a feira.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Dois sem fio, ambiente, PA, sub e distribuição: o áudio precisa de alguém dedicado.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O pavilhão é pequeno: HDMI resolve o vídeo. O dinheiro vai para os sem fio, o subwoofer e a equipe.' }
    ]
  },
  {
    id: 'c4-show-acustico',
    title: 'C4 · Show acústico com PA e gravador',
    chapter: 'Música e entretenimento',
    client: 'Casa de shows Villa Acústica · noite de voz e violão',
    minLevel: 9,
    requires: ['c3-feira-negocios'],
    budget: 4700,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: 'Show acústico de 2 horas numa casa pequena: dois vocalistas, um violão, plateia e retorno de palco. A mesa entrega o programa para a live, o PA para a plateia, dois monitores para os músicos e uma gravação em áudio separada da transmissão.',
    rundown: [
      ['21:00', 'Abertura', 'Cartela da casa e contagem regressiva; os músicos já estão no palco.'],
      ['21:05', 'Primeiro bloco', 'Dois vocalistas e o violão; a plateia canta junto e o retorno de palco ajuda os músicos.'],
      ['21:50', 'Intervalo', 'Música ambiente no PA e cartela de patrocinadores.'],
      ['22:05', 'Segundo bloco', 'Vozes e violão de novo, com o gravador rodando a mixagem da noite.'],
      ['23:00', 'Encerramento', 'Agradecimento, bis e saída do ar.']
    ],
    notes: [
      'O show tem mixagem própria: dois microfones com fio para as vozes, um microfone shotgun para o violão e um microfone ambiente para a plateia.',
      'A mesa digital tem quatro saídas: a master vai para o distribuidor, que alimenta a live, o PA e o subwoofer; as auxiliares alimentam os dois monitores de palco e o gravador.',
      'Retorno não é PA: os monitores virados para os músicos servem para eles se ouvirem; a plateia ouve pela caixa ativa e pelo subwoofer.',
      'A gravação em áudio é separada da live. Se a transmissão cair, o áudio da noite continua salvo para conferência.',
      'As duas câmeras ficam no palco e vão de HDMI até a house mix. A casa libera 3 tomadas na house mix e 4 no palco.',
      'A casa reservou $ 4.700 para a noite. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera aberta no palco e uma POV no violão; as duas entram no corte.' },
      { id: 'mirrorless', label: 'Câmera mirrorless no palco', check: { type: 'reach', role: 'camera-mirrorless', min: 1 }, hint: 'A mirrorless profissional aceita lente e dá o close do show. Não esqueça a lente.' },
      { id: 'mics', label: '4 fontes de áudio no ar', check: { type: 'reach', role: 'mic', min: 4 }, hint: 'Duas vozes, o violão e a plateia: quatro microfones chegando na mesa.' },
      { id: 'shotgun', label: 'Violão captado pelo shotgun', check: { type: 'reach', role: 'mic-shotgun', min: 1 }, hint: 'O shotgun pega o violão num feixe estreito e rejeita parte do barulho da casa.' },
      { id: 'amb', label: 'Plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para o público, entrando na mesa.' },
      { id: 'pa', label: 'PA e subwoofer no ar', check: { type: 'fed', role: 'pa-speaker', min: 2 }, hint: 'O distribuidor de áudio copia a master da mesa para o corte, a caixa ativa e o subwoofer. As duas caixas do PA precisam receber som de microfone.' },
      { id: 'returns', label: '2 monitores de palco no ar', check: { type: 'fed', role: 'stage-monitor', min: 2 }, hint: 'As saídas auxiliares da mesa alimentam os dois monitores virados para os músicos.' },
      { id: 'rec-audio', label: 'Gravação em áudio do show', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'O gravador de áudio recebe uma saída auxiliar da mesa, fora do caminho da live.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte recebe as câmeras e o áudio da mesa e manda o programa para a internet.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para acompanhar o palco.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'House mix: corte, mesa, distribuidor, PA, sub, gravador e monitor. Palco: 2 câmeras e 2 monitores.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'A noite é longa: nenhuma câmera fica na mão.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre o palco e o violão durante o show.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Quatro microfones, PA, retorno e gravação: o áudio da noite precisa de alguém dedicado.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'A mesa digital de 16 canais já dá conta de quatro microfones e quatro saídas; o dinheiro vai para os monitores, o PA e a equipe.' }
    ]
  },
  {
    id: 'c5-podcast-plateia',
    title: 'C5 · Podcast ao vivo com plateia',
    chapter: 'Pequenas produções',
    client: 'Rede PodCasters · episódio gravado com público',
    minLevel: 12,
    requires: ['c4-show-acustico'],
    budget: 4600,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Episódio de podcast ao vivo, de 2 horas, com três apresentadores e um convidado na frente de 40 pessoas. Cada participante tem microfone e retorno de fone, a plateia ouve pelo PA e o áudio do episódio é gravado separado da live.',
    rundown: [
      ['19:00', 'Abertura', 'Vinheta do programa rodando do corte; a plateia se acomoda.'],
      ['19:05', 'Apresentação', 'Os três apresentadores e o convidado se apresentam, cada um no seu microfone.'],
      ['19:15', 'Bloco principal', 'Conversa de uma hora com quatro canais abertos e retorno nos quatro fones.'],
      ['20:10', 'Perguntas da plateia', 'O microfone ambiente capta as perguntas e as risadas do público.'],
      ['20:50', 'Encerramento', 'Despedida, cartela final e fim da live; a gravação de áudio é encerrada.']
    ],
    notes: [
      'São quatro pessoas falando: três microfones com fio e um de lapela para o convidado. Cada um ocupa um canal da mesa.',
      'O retorno tem que chegar nos quatro fones. A mesa manda uma saída auxiliar para o amplificador de fones de rack, que alimenta os quatro.',
      'A plateia ouve o programa pela caixa ativa; o distribuidor de áudio copia a master da mesa para o corte e para o PA.',
      'O episódio é gravado em áudio separado da live: outra saída auxiliar da mesa alimenta o gravador.',
      'O estúdio libera 3 tomadas e um ponto de internet. São 9 equipamentos na energia: duas réguas e uma tomada direta resolvem.',
      'A rede paga $ 4.600 pelo episódio ao vivo. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma PTZ no plano geral da mesa e uma POV no close de quem fala.' },
      { id: 'ptz', label: 'Câmera PTZ na mesa', check: { type: 'reach', role: 'camera-ptz', min: 1 }, hint: 'A PTZ cobre o plano geral sem ocupar um cinegrafista.' },
      { id: 'mics', label: '4 microfones no ar', check: { type: 'reach', role: 'mic', min: 4 }, hint: 'Três apresentadores e um convidado: quatro microfones chegando na transmissão.' },
      { id: 'lapel', label: 'Lapela do convidado no ar', check: { type: 'reach', role: 'mic-lapel', min: 1 }, hint: 'O convidado senta no meio da mesa; a lapela com fio deixa as mãos livres.' },
      { id: 'amb', label: 'Plateia no ar', check: { type: 'reach', role: 'mic-ambient', min: 1 }, hint: 'Microfone ambiente apontado para o público: as perguntas e risadas precisam entrar na live.' },
      { id: 'returns', label: 'Retorno nos 4 fones', check: { type: 'fed', role: 'headphone', min: 4 }, hint: 'A saída auxiliar da mesa vai para o amplificador de fones de rack; um fone por participante.' },
      { id: 'pa', label: 'Plateia ouvindo pelo PA', check: { type: 'fed', role: 'pa-speaker', min: 1 }, hint: 'A caixa ativa recebe uma cópia da master da mesa. Sem ela, o público não ouve os apresentadores.' },
      { id: 'rec-audio', label: 'Gravação em áudio do episódio', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'O gravador recebe uma saída auxiliar da mesa, fora do caminho da live.' },
      { id: 'mixer', label: 'Corte no computador ou mesa', check: { type: 'reach', role: 'mixer', min: 1 }, hint: 'O corte junta as câmeras e o áudio da mesa e manda o programa para a internet.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do corte para acompanhar quem está falando.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Corte, 2 câmeras, mesa, amplificador, PA, distribuidor, gravador e monitor pedem energia.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'Duas câmeras, dois tripés.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Com quatro pessoas na mesa, alguém precisa escolher quem está no ar.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Quatro microfones, quatro retornos, PA e gravação: o áudio precisa de alguém dedicado.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O estúdio é pequeno: HDMI resolve o vídeo. O dinheiro vai para os microfones, os retornos e a gravação.' }
    ]
  },
  {
    id: 'c6-treinamento-encoder',
    title: 'C6 · Treinamento corporativo com encoder separado',
    chapter: 'Eventos sociais e corporativos',
    client: 'Grupo Andrade · treinamento de liderança',
    minLevel: 15,
    requires: ['c5-podcast-plateia'],
    budget: 5400,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: 'Treinamento de 3 horas para 60 gestores, com dois instrutores no palco e um painel de convidados. O programa vai para a internet por um encoder separado do corte, a apresentação entra em SDI e o áudio do treinamento é gravado para o RH.',
    rundown: [
      ['08:30', 'Abertura', 'Cartela do treinamento e apresentação da pauta no telão.'],
      ['08:40', 'Módulo 1', 'A instrutora fala no headset e caminha pelo palco; a câmera broadcast acompanha.'],
      ['10:00', 'Painel', 'Dois convidados sentados com lapela; a PTZ fecha no painel.'],
      ['11:00', 'Encerramento', 'Perguntas da plateia, agradecimento e cartela final.'],
      ['11:30', 'Fim da live', 'A transmissão é encerrada e a gravação de áudio é finalizada para o RH.']
    ],
    notes: [
      'O treinamento tem dois blocos de vídeo: as câmeras entram em SDI no switcher, e o notebook da apresentação entra por um conversor HDMI → SDI.',
      'O corte não vai direto para a internet: ele manda o programa em SDI para o encoder, e só o encoder transmite. Se o corte reiniciar, a live continua.',
      'A apresentação é uma fonte do corte. A saída HDMI do notebook precisa passar pelo conversor antes de entrar no switcher SDI.',
      'O áudio tem headset da instrutora e duas lapelas para o painel, todos na mesa. Uma saída auxiliar da mesa alimenta o gravador de áudio do RH.',
      'A sala libera 3 tomadas e um ponto de internet. São 9 equipamentos na energia: duas réguas e uma tomada direta resolvem.',
      'O grupo reservou $ 5.400 para o treinamento. Equipamentos, cabos e equipe precisam caber na verba.'
    ],
    requirements: [
      { id: 'cams', label: '2 câmeras chegando no ar', check: { type: 'reach', role: 'camera', min: 2 }, hint: 'Uma câmera broadcast no palco e uma PTZ no painel; as duas entram no corte.' },
      { id: 'broadcast', label: 'Câmera broadcast no palco', check: { type: 'reach', role: 'camera-broadcast', min: 1 }, hint: 'A câmera de ombro tem saídas SDI e aguenta o treinamento longo.' },
      { id: 'sdi', label: '2 câmeras chegando por SDI', check: { type: 'via', role: 'camera', cable: 'sdi', min: 2 }, hint: 'O switcher desta fase é SDI: leve as duas câmeras por SDI até ele.' },
      { id: 'slides', label: 'Apresentação no ar', check: { type: 'reach', role: 'slides', min: 1 }, hint: 'O notebook da apresentação é uma fonte do corte: HDMI → conversor → SDI.' },
      { id: 'mics', label: '3 fontes de voz no ar', check: { type: 'reach', role: 'mic', min: 3 }, hint: 'Headset da instrutora e duas lapelas do painel: três microfones na mesa.' },
      { id: 'headset', label: 'Headset da instrutora no ar', check: { type: 'reach', role: 'mic-headset', min: 1 }, hint: 'O headset deixa a instrutora com as mãos livres para escrever no quadro.' },
      { id: 'lapel', label: '2 lapelas do painel no ar', check: { type: 'reach', role: 'mic-lapel', min: 2 }, hint: 'Cada convidado do painel usa uma lapela com fio, num canal da mesa.' },
      { id: 'encoder', label: 'Programa indo pelo encoder separado', check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 }, hint: 'O corte manda o programa para o encoder, e só o encoder vai para a internet. Não ligue o switcher direto na rede.' },
      { id: 'mv', label: 'Multiview para o operador', check: { type: 'monitor' }, hint: 'Ligue um monitor numa saída do switcher para acompanhar câmeras e apresentação.' },
      { id: 'rec-audio', label: 'Gravação em áudio do treinamento', check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: 'O gravador recebe uma saída auxiliar da mesa, fora do caminho da live.' },
      { id: 'power', label: 'Tudo ligado e funcionando', check: { type: 'allActive' }, hint: 'Switcher, encoder, 2 câmeras, notebook, conversor, mesa, gravador e monitor pedem energia.' },
      { id: 'tripe', label: 'Um tripé por câmera', check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: 'O treinamento é longo: um tripé por câmera.' },
      { id: 'op', label: 'Operador de corte contratado', check: { type: 'count', role: 'operator', min: 1 }, hint: 'Alguém precisa cortar entre palco, painel e apresentação durante o treinamento.' },
      { id: 'video', label: 'Técnico de vídeo contratado', check: { type: 'count', role: 'video-tech', min: 1 }, hint: 'SDI, conversor, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.' },
      { id: 'audio', label: 'Técnico de áudio contratado', check: { type: 'count', role: 'audio-tech', min: 1 }, hint: 'Headset, duas lapelas e gravação: o áudio do treinamento precisa de alguém dedicado.' },
      { id: 'budget', label: 'Custo dentro da verba', check: { type: 'budget' }, hint: 'O encoder separado e a câmera broadcast pesam; a mesa analógica de 8 canais já cobre os três microfones.' }
    ]
  }
];
