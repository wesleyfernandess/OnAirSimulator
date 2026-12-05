// Dicionário base em português (pt-BR).
// Estrutura de chaves independente de idioma: ui.*, ports.*, equipment.*, errors.*, categories.*.
// Namespaces adicionais (chapters.* e phases.*) cobrem conteúdo editorial sem acoplar ao código.
// Equipamentos sem entrada em equipment.* continuam em PT por fallback documentado em index.js.
export const pt = {
  ui: {
    meta: {
      title: 'OnAirSimulator · Monte sua produção e vá ao ar',
      description: 'Jogo gratuito para treinar produção ao vivo: monte o setup de um evento, conecte equipamentos e cabos e vá ao ar.'
    },
    nav: {
      phases: 'Fases',
      career: 'Carreira',
      catalog: 'Catálogo',
      academy: 'Academia',
      sos: 'SOS',
      sandbox: 'Sandbox',
      encyclopedia: 'Enciclopédia',
      account: 'Conta'
    },
    actions: {
      start: 'Começar',
      back: 'Voltar',
      test: 'Testar',
      mount: 'Montar',
      organize: 'Organizar',
      operation: 'Operação',
      close: 'Fechar',
      briefing: 'Briefing',
      online: 'Online',
      report: 'Reportar',
      reset: 'Recomeçar',
      language: 'Idioma',
      difficulty: 'Dificuldade'
    },
    modes: {
      career: 'Carreira',
      free: 'Montagem livre',
      academy: 'Academia',
      sos: 'Plantão SOS',
      sandbox: 'Sandbox'
    },
    status: {
      onAir: 'No ar',
      offAir: 'Fora do ar',
      active: 'Ligado',
      inactive: 'Desligado',
      missingPower: 'Sem energia',
      missingBattery: 'Sem pilhas',
      missingLens: 'Sem lente',
      missingPort: 'Falta {port}'
    },
    checklist: {
      title: 'Checklist da transmissão',
      done: 'Tudo certo',
      pending: 'Falta ajustar',
      empty: 'Adicione equipamentos para começar.',
      budget: 'Custo dentro da verba',
      allActive: 'Tudo ligado e funcionando'
    },
    language: {
      label: 'Idioma',
      pt: 'Português',
      en: 'English',
      es: 'Español',
      changed: 'Idioma alterado para {language}.'
    }
  },

  ports: {
    sdi: {
      label: 'SDI',
      cable: 'Cabo SDI (BNC)',
      desc: 'Vídeo profissional com conector BNC que trava. Aguenta cabos longos (100 m ou mais).'
    },
    hdmi: {
      label: 'HDMI',
      cable: 'Cabo HDMI',
      desc: 'Vídeo e áudio digital, comum em câmeras e notebooks. Não vai longe: acima de uns 10 m começa a dar problema.'
    },
    xlr: {
      label: 'XLR',
      cable: 'Cabo XLR (microfone)',
      desc: 'Áudio balanceado de microfone e mesa de som. Três pinos, com trava.'
    },
    usb: {
      label: 'USB',
      cable: 'Cabo USB',
      desc: 'Liga interface de áudio e captura externa ao computador.'
    },
    rj45: {
      label: 'Rede',
      cable: 'Cabo de rede (RJ45)',
      desc: 'Internet e rede local. Para transmitir, cabo é sempre mais seguro que Wi-Fi.'
    },
    ac: {
      label: 'Energia',
      cable: 'Cabo de força',
      desc: 'Tomada. Sem energia o equipamento não liga e o sinal morre nele.'
    },
    pcie: {
      label: 'PCIe',
      cable: 'Encaixe no slot',
      desc: 'Slot interno do computador onde a placa de captura é encaixada.'
    },
    pilha: {
      label: 'Pilha',
      cable: 'Encaixe das pilhas',
      desc: 'Microfone sem fio funciona a pilha. Leve sempre reserva.'
    },
    lente: {
      label: 'Lente',
      cable: 'Encaixe da lente',
      desc: 'Câmera de lente cambiável não faz imagem nenhuma sem lente.'
    },
    rf: {
      label: 'RF',
      cable: 'Pareamento sem fio',
      desc: 'Rádio entre o microfone sem fio e o receptor. Precisam estar pareados.'
    },
    fone: {
      label: 'Fone',
      cable: 'Cabo de fone (P10/P2)',
      desc: 'Leva o áudio de retorno até o fone de quem está falando.'
    },
    p10: {
      label: 'P10',
      cable: 'Cabo P10 (linha/instrumento)',
      desc: 'Áudio analógico de linha ou instrumento. Não é a mesma coisa que XLR de microfone.'
    },
    speakon: {
      label: 'Speakon',
      cable: 'Cabo de alto-falante (Speakon)',
      desc: 'Áudio já amplificado para caixas passivas. Não ligue saída amplificada em entrada de microfone.'
    },
    fiber: {
      label: 'Fibra',
      cable: 'Cabo de fibra óptica',
      desc: 'Vídeo e dados a longas distâncias, imune a interferência elétrica. Precisa de conversores nas pontas.'
    },
    ndi: {
      label: 'NDI',
      cable: 'Fluxo NDI (rede)',
      desc: 'Vídeo por rede IP. Não é um cabo HDMI disfarçado: precisa de rede e equipamentos NDI.'
    },
    dante: {
      label: 'Dante',
      cable: 'Fluxo Dante (rede)',
      desc: 'Áudio digital por rede IP. O relógio e a descoberta fazem parte do protocolo.'
    },
    poe: {
      label: 'PoE',
      cable: 'Rede PoE',
      desc: 'Ethernet com alimentação pelo cabo. Alimenta a câmera, mas não substitui um caminho de vídeo de programa.'
    },
    phantom: {
      label: 'Phantom 48 V',
      cable: 'Alimentação phantom (48 V)',
      desc: 'Alimentação de 48 V para microfone condensador. Na prática vai pelo próprio XLR; aqui é uma porta separada para o motor cobrar a fonte.'
    },
    ctrl: {
      label: 'Controle',
      cable: 'Cabo de controle PTZ',
      desc: 'Comanda pan, tilt, zoom e presets da câmera. Controle não transporta vídeo nem áudio de programa.'
    },
    dmx: {
      label: 'DMX',
      cable: 'Cabo DMX',
      desc: 'Controle de iluminação. Não carrega vídeo nem áudio de programa.'
    },
    tally: {
      label: 'Tally',
      cable: 'Cabo de tally',
      desc: 'Sinal de controle que acende a luz vermelha da câmera. Não é programa.'
    },
    intercom: {
      label: 'Intercom',
      cable: 'Cabo de intercom',
      desc: 'Comunicação da equipe. Não entra no programa nem no ranking de áudio.'
    },
    genlock: {
      label: 'Genlock',
      cable: 'Cabo de sincronismo',
      desc: 'Sincroniza o relógio de vídeo entre equipamentos. Não carrega imagem.'
    },
    timecode: {
      label: 'Timecode',
      cable: 'Cabo de timecode',
      desc: 'Referência de tempo para replay e edição. Não carrega programa.'
    },
    thunderbolt: {
      label: 'Thunderbolt',
      cable: 'Cabo Thunderbolt',
      desc: 'Dados e vídeo em alta velocidade entre computador e expansão.'
    },
    usbc: {
      label: 'USB-C',
      cable: 'Cabo USB-C',
      desc: 'Dados, vídeo e energia em um conector. A capacidade depende do equipamento.'
    }
  },

  equipment: {
    'cam-fixa': {
      name: 'Câmera de lente fixa',
      desc: 'Camcorder com zoom embutido. Tem saída SDI e HDMI.'
    },
    switcher: {
      name: 'Mesa de corte 4× HDMI',
      desc: 'Switcher de hardware: corta 4 fontes HDMI, recebe áudio e transmite direto pela rede.'
    },
    notebook: {
      name: 'Notebook',
      desc: 'Passa slides ou roda vídeos. Mande a saída HDMI para o corte. Bateria não segura evento longo: ligue na tomada.'
    },
    'mesa-som': {
      name: 'Mesa de som 8 canais',
      desc: 'Mixa até 8 entradas. A saída master leva a mixagem de programa (PGM) para o corte; a auxiliar manda o retorno para os fones ou o palco.'
    },
    'mic-fio': {
      name: 'Microfone com fio (bastão)',
      desc: 'Microfone dinâmico com saída XLR. Não precisa de pilha.'
    },
    'caixa-ativa': {
      name: 'Caixa ativa',
      desc: 'Caixa com amplificador embutido: recebe linha XLR e toca. Para o PA do evento e para a plateia ouvir.'
    },
    'local-internet': {
      name: 'Internet do local',
      desc: 'Ponto de rede cabeada do local. A transmissão sai por aqui.'
    },
    nobreak: {
      name: 'Nobreak 1 kVA',
      desc: 'Passa a energia e distribui quatro tomadas. O motor valida o caminho elétrico; a autonomia real da bateria ainda não é simulada.'
    },
    'cam-ptz': {
      name: 'Câmera PTZ',
      desc: 'Câmera robótica com pan, tilt e zoom. Nesta versão ela sai por SDI/HDMI; NDI e PoE ainda não são simulados.'
    },
    'stagebox-analogico': {
      name: 'Stagebox analógico 8 canais',
      desc: 'Recolhe até 8 microfones no palco e leva os canais para a mesa por um snake. Evita puxar um XLR por microfone até a régie. No jogo, as duas saídas representam os grupos do snake.'
    },
    'ifb-tx': {
      name: 'Estação transmissora IFB',
      desc: 'Leva o programa e o talkback por rádio até o ponto de ouvido de quem apresenta. Recebe o programa e a fala do operador em XLR e transmite por RF.'
    },
    'tally-controller': {
      name: 'Central de tally 4 câmeras',
      desc: 'Acende a luz vermelha da câmera que está no ar. É comunicação de controle, separada do vídeo.'
    }
  },

  categories: {
    video: 'Vídeo',
    computers: 'Computadores',
    audio: 'Áudio',
    network: 'Rede',
    power: 'Energia',
    support: 'Suporte e equipe',
    lighting: 'Iluminação',
    local: 'Local'
  },

  chapters: {
    assistant: 'Assistente de montagem',
    operator: 'Operador de montagem',
    fundamentals: 'Fundamentos',
    smallProductions: 'Pequenas produções',
    corporate: 'Eventos sociais e corporativos',
    music: 'Música e entretenimento',
    sports: 'Esportes',
    television: 'Televisão'
  },

  // Conteúdo editorial traduzido por id de fase. Fases sem entrada aqui
  // continuam com o texto original em PT (fallback explícito e testado).
  phases: {
    'f1-forum': {
      title: 'Fase 1 · Fórum com palestra',
      client: 'Associação Comercial da cidade',
      summary: 'Evento de 3 horas num auditório, transmitido ao vivo pela internet. Você monta toda a produção do zero.',
      notes: [
        'Áudio ambiente da plateia (palmas, perguntas) tem que estar na transmissão.',
        'O local só tem 3 tomadas e um ponto de internet cabeada perto da house mix.',
        'O cliente paga $ 4.000 fechados pelo evento. O custo do setup soma equipamentos, cabos e equipe; o que sobrar é o lucro da produtora.'
      ],
      rundown: [
        ['00:00', 'Cartela de abertura', 'Arte parada com o nome do evento, rodando do computador.'],
        ['00:01', 'Apresentador entra', 'Abre o evento andando pelo palco, com microfone sem fio.'],
        ['00:05', 'Vídeo introdutório', 'Vídeo institucional de 2 minutos.'],
        ['00:08', 'Palestra', 'Palestrante fala no púlpito, com microfone, e passa slides de PowerPoint no notebook dele.'],
        ['00:08', '3 câmeras', 'Plano geral, close do palco e plateia, cortando ao vivo.'],
        ['02:50', 'Vídeo de encerramento', 'Vídeo dos patrocinadores e fim da transmissão.']
      ]
    }
  },

  errors: {
    wrong_type: 'Não encaixa: {from} não liga em {to}.',
    busy: 'Essa porta já está ocupada.',
    missing_power: 'Este equipamento está sem energia. Ligue a entrada AC numa tomada.',
    no_signal: 'Nenhum sinal chegou ao destino. Confira o caminho dos cabos desde a fonte.',
    phantom_required: 'Este microfone condensador precisa de phantom power (+48 V) da mesa ou da interface.',
    poe_required: 'Este equipamento precisa de PoE. Use um switch PoE ou injetor.',
    unknown: 'Erro desconhecido ({code}).'
  }
};

export default pt;
