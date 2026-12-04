// Briefings (fases). Os requisitos usam um mini-DSL avaliado em engine/graph.js:
//  reach   { role, min }      -> N equipamentos com essa função com sinal chegando na internet
//  monitor {}                 -> um monitor ligado recebendo sinal de um mixer que está no ar
//  allActive {}               -> todo equipamento no tabuleiro está funcionando (energia, pilha, lente)
//  count   { role, min }      -> N itens com essa função no tabuleiro (ex.: operador)
//  perRole { role, per }      -> pelo menos um "role" para cada "per" (ex.: tripé por câmera)
//  budget  {}                 -> custo total do setup (equipamentos, cabos e equipe) <= briefing.budget
//
// Campos do briefing ligados ao orçamento (v0.3):
//  budget                     -> verba/cachê fixo que o cliente paga pelo evento, em $ (moeda neutra do jogo)
//  stars.efficiency           -> 3ª estrela pede custo <= custo da referência × efficiency
export const BRIEFINGS = [
  {
    id: 'f1-forum',
    title: 'Fase 1 · Fórum com palestra',
    client: 'Associação Comercial da cidade',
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
  }
];

export const UPCOMING = [
  { id: 'f2-podcast', title: 'Fase 2 · Podcast com 2 câmeras', minLevel: 2 },
  { id: 'f3-culto',   title: 'Fase 3 · Culto com mesa de som', minLevel: 3 },
  { id: 'f4-show',    title: 'Fase 4 · Show com câmeras longe da house mix', minLevel: 4 },
];
