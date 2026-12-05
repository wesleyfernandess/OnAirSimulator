// Fonte única da taxonomia do catálogo.
// Departamentos e categorias são hierárquicos; cada equipamento recebe department/category/subcategory
// no carregamento (equipment.js), sem alterar ID, portas, preço ou roles existentes.
// Subcategorias vazias não precisam aparecer na interface.
export const DEPARTMENTS = [
  {
    id: 'video', name: 'Vídeo e Broadcast', categories: [
      { id: 'cameras', name: 'Câmeras', subcategories: ['Camcorder', 'Mirrorless', 'Cinema', 'Broadcast', 'PTZ', 'POV'] },
      { id: 'optica', name: 'Lentes e óptica', subcategories: ['Lentes'] },
      { id: 'switchers', name: 'Switchers', subcategories: ['Compacto', 'Intermediário', 'Profissional', 'Broadcast'] },
      { id: 'captura', name: 'Captura de vídeo', subcategories: ['USB', 'PCIe'] },
      { id: 'conversores', name: 'Conversores', subcategories: ['HDMI/SDI', 'SDI/HDMI', 'Fibra'] },
      { id: 'distribuicao', name: 'Distribuição', subcategories: ['Distribuidor', 'Matriz'] },
      { id: 'monitoracao', name: 'Monitoração', subcategories: ['Campo', 'Estúdio', 'Multiview'] },
      { id: 'gravacao', name: 'Gravação', subcategories: ['Gravador'] },
      { id: 'replay', name: 'Replay', subcategories: ['Servidor'] },
      { id: 'graficos', name: 'GC e grafismo', subcategories: ['Gerador de caracteres'] },
      { id: 'playback', name: 'Playback e playout', subcategories: ['Servidor'] },
      { id: 'prompter', name: 'Teleprompter', subcategories: ['Teleprompter'] },
      { id: 'engenharia', name: 'Engenharia broadcast', subcategories: ['Sincronismo', 'Outros'] }
    ]
  },
  {
    id: 'audio', name: 'Áudio e Sonorização', categories: [
      { id: 'microfones', name: 'Microfones com fio', subcategories: ['Dinâmico', 'Ambiente', 'Lapela', 'Headset', 'Shotgun', 'Púlpito'] },
      { id: 'semfio', name: 'Microfones sem fio', subcategories: ['Transmissor', 'Receptor', 'Sistema'] },
      { id: 'mesas', name: 'Mesas de áudio', subcategories: ['Analógica', 'Digital'] },
      { id: 'interfaces', name: 'Interfaces', subcategories: ['Interface'] },
      { id: 'stageboxes', name: 'Stageboxes e distribuição', subcategories: ['Stagebox', 'Splitter', 'Distribuidor', 'DI'] },
      { id: 'processamento', name: 'Processamento', subcategories: ['Processador'] },
      { id: 'gravacao-audio', name: 'Gravação de áudio', subcategories: ['Gravador'] },
      { id: 'sonorizacao', name: 'Sonorização', subcategories: ['Caixa ativa', 'Caixa passiva', 'Subwoofer', 'Amplificador'] },
      { id: 'retorno', name: 'Retorno e monitoração', subcategories: ['Monitor de palco', 'In-ear', 'Fone', 'Amplificador de fones'] }
    ]
  },
  {
    id: 'comunicacao', name: 'Comunicação e Controle', categories: [
      { id: 'ifb', name: 'IFB e talkback', subcategories: ['Transmissor', 'Receptor'] },
      { id: 'intercom', name: 'Intercom', subcategories: ['Central', 'Beltpack', 'Headset'] },
      { id: 'tally', name: 'Tally', subcategories: ['Tally'] },
      { id: 'controle', name: 'Controladores', subcategories: ['PTZ', 'Switcher', 'Replay', 'GC'] }
    ]
  },
  {
    id: 'informatica', name: 'Informática', categories: [
      { id: 'computadores', name: 'Computadores', subcategories: ['Produção', 'Projeção'] },
      { id: 'notebooks', name: 'Notebooks', subcategories: ['Notebook'] },
      { id: 'workstations', name: 'Workstations', subcategories: ['Workstation'] },
      { id: 'armazenamento', name: 'Armazenamento', subcategories: ['SSD', 'Cartão'] },
      { id: 'expansao', name: 'Expansão PCIe e Thunderbolt', subcategories: ['PCIe', 'Thunderbolt'] },
      { id: 'perifericos', name: 'Periféricos', subcategories: ['Monitor', 'Teclado'] }
    ]
  },
  {
    id: 'rede', name: 'Rede e Transmissão', categories: [
      { id: 'switches', name: 'Switches e roteadores', subcategories: ['Switch', 'Roteador', 'Local', 'PoE'] },
      { id: 'semfio-rede', name: 'Rede sem fio', subcategories: ['Access point'] },
      { id: 'encoders', name: 'Encoders e decoders', subcategories: ['Encoder', 'Decoder'] },
      { id: 'contribuicao', name: 'Contribuição remota', subcategories: ['Bonding', 'SRT'] },
      { id: 'fibra', name: 'Fibra óptica', subcategories: ['Conversor de mídia'] },
      { id: 'redundancia', name: 'Redundância', subcategories: ['Modem', 'Bonding', 'Nobreak de rede'] }
    ]
  },
  {
    id: 'projecao', name: 'Projeção e Exibição', categories: [
      { id: 'projetores', name: 'Projetores', subcategories: ['Projetor'] },
      { id: 'telas', name: 'Telas e painéis', subcategories: ['TV', 'Telão', 'Painel LED'] },
      { id: 'processamento-led', name: 'Processadoras LED', subcategories: ['Processadora'] },
      { id: 'retornos', name: 'TVs de retorno', subcategories: ['Retorno de palco'] }
    ]
  },
  {
    id: 'iluminacao', name: 'Iluminação', categories: [
      { id: 'estudio', name: 'Iluminação de estúdio', subcategories: ['Softbox', 'Painel'] },
      { id: 'cenica', name: 'Iluminação cênica', subcategories: ['PAR', 'Moving head'] },
      { id: 'controle-dmx', name: 'Controle DMX', subcategories: ['Controlador', 'Dimmer'] }
    ]
  },
  {
    id: 'energia', name: 'Energia', categories: [
      { id: 'distribuicao-eletrica', name: 'Distribuição elétrica', subcategories: ['Régua', 'Extensão', 'Distribuidor', 'Local'] },
      { id: 'fontes', name: 'Fontes', subcategories: ['Fonte AC/DC'] },
      { id: 'baterias', name: 'Baterias e pilhas', subcategories: ['Pilhas', 'Bateria'] },
      { id: 'carregadores', name: 'Carregadores', subcategories: ['Carregador'] },
      { id: 'nobreaks', name: 'Nobreaks', subcategories: ['Nobreak'] },
      { id: 'geradores', name: 'Geradores', subcategories: ['Gerador'] }
    ]
  },
  {
    id: 'suportes', name: 'Suportes e Movimentação', categories: [
      { id: 'cameras', name: 'Tripés e pedestais', subcategories: ['Tripé', 'Pedestal', 'Monopé', 'Suporte de monitor'] },
      { id: 'movimento', name: 'Movimento', subcategories: ['Gimbal', 'Slider', 'Grua'] },
      { id: 'microfones', name: 'Suportes de microfone', subcategories: ['Pedestal de microfone'] }
    ]
  },
  {
    id: 'estrutura', name: 'Estrutura e Logística', categories: [
      { id: 'racks', name: 'Racks', subcategories: ['Rack'] },
      { id: 'cases', name: 'Cases e maletas', subcategories: ['Case'] },
      { id: 'truss', name: 'Truss e fixação', subcategories: ['Truss', 'Clamp'] },
      { id: 'infraestrutura', name: 'Infraestrutura fixa', subcategories: ['Local'] }
    ]
  },
  {
    id: 'cabos', name: 'Cabos e Conectores', categories: [
      { id: 'video', name: 'Vídeo', subcategories: ['HDMI', 'SDI'] },
      { id: 'audio', name: 'Áudio', subcategories: ['XLR', 'P10'] },
      { id: 'rede', name: 'Rede', subcategories: ['Ethernet', 'Fibra'] },
      { id: 'energia', name: 'Energia', subcategories: ['Força'] }
    ]
  },
  {
    id: 'equipe', name: 'Equipe profissional', categories: [
      { id: 'montagem', name: 'Montagem', subcategories: ['Assistente', 'Montador'] },
      { id: 'cameras', name: 'Câmeras', subcategories: ['Cinegrafista', 'Operador PTZ'] },
      { id: 'video', name: 'Vídeo', subcategories: ['Técnico de vídeo'] },
      { id: 'audio', name: 'Áudio', subcategories: ['Técnico de áudio'] },
      { id: 'iluminacao', name: 'Iluminação', subcategories: ['Técnico de iluminação'] },
      { id: 'rede', name: 'Rede', subcategories: ['Técnico de rede'] },
      { id: 'broadcast', name: 'Broadcast', subcategories: ['Técnico broadcast'] },
      { id: 'operacao', name: 'Operação', subcategories: ['Corte', 'Replay', 'GC', 'Streaming', 'VT'] },
      { id: 'producao', name: 'Produção e direção', subcategories: ['Coordenador', 'Produtor', 'Diretor'] }
    ]
  }
];

const byId = new Map(DEPARTMENTS.map((d) => [d.id, d]));
export const departmentById = (id) => byId.get(id) || null;
export const categoryById = (department, category) =>
  departmentById(department)?.categories.find((c) => c.id === category) || null;

const PRO_ROLE = {
  assistant: ['montagem', 'Assistente'],
  rigger: ['montagem', 'Montador'],
  operator: ['operacao', 'Corte'],
  'operator-replay': ['operacao', 'Replay'],
  'operator-gc': ['operacao', 'GC'],
  'streaming-operator': ['operacao', 'Streaming'],
  'vt-operator': ['operacao', 'VT'],
  'camera-operator': ['cameras', 'Cinegrafista'],
  'ptz-operator': ['cameras', 'Operador PTZ'],
  'audio-tech': ['audio', 'Técnico de áudio'],
  'video-tech': ['video', 'Técnico de vídeo'],
  'lighting-tech': ['iluminacao', 'Técnico de iluminação'],
  'network-tech': ['rede', 'Técnico de rede'],
  'broadcast-tech': ['broadcast', 'Técnico broadcast'],
  producer: ['producao', 'Produtor'],
  director: ['producao', 'Diretor'],
  coordinator: ['producao', 'Coordenador']
};

const TIERS = ['Básico', 'Intermediário', 'Profissional', 'Avançado', 'Broadcast'];
const tierFor = (e) => {
  if (e.fixed) return 'Infraestrutura';
  if (e.price <= 80) return 'Básico';
  if (e.price <= 250) return 'Intermediário';
  if (e.price <= 700) return 'Profissional';
  if (e.price <= 1500) return 'Avançado';
  return 'Broadcast';
};
const RANK = { 'Infraestrutura': 0, 'Básico': 1, 'Intermediário': 2, 'Profissional': 3, 'Avançado': 4, 'Broadcast': 5 };

const supportIds = new Set(['tripe', 'tripe-pesado', 'tripe-mic', 'pedestal', 'monope', 'gimbal', 'slider', 'grua', 'suporte-monitor', 'rack-12u', 'rack-24u', 'case-rack', 'truss', 'truss-3m', 'tela-projecao']);

// Classificação por família. O fallback nunca deixa um item sem departamento válido.
export function classify(e) {
  const id = e.id, roles = e.roles || [];
  const pro = roles.find((r) => PRO_ROLE[r]);
  let department = 'video', category = 'engenharia', sub = 'Outros';

  if (pro) {
    [category, sub] = PRO_ROLE[pro];
    department = 'equipe';
  } else if (id === 'di-box') {
    department = 'audio'; category = 'stageboxes'; sub = 'DI';
  } else if (id === 'caixa-passiva') {
    department = 'audio'; category = 'sonorizacao'; sub = 'Caixa passiva';
  } else if (id === 'conversor-fibra-sdi' || id === 'conversor-fibra-hdmi') {
    department = 'video'; category = 'conversores'; sub = 'Fibra';
  } else if (id === 'controlador-dmx') {
    department = 'iluminacao'; category = 'controle-dmx'; sub = 'Controlador';
  } else if (id === 'dimmer-dmx') {
    department = 'iluminacao'; category = 'controle-dmx'; sub = 'Dimmer';
  } else if (id === 'tally-controller' || id === 'tally-lamp') {
    department = 'comunicacao'; category = 'tally'; sub = 'Tally';
  } else if (id === 'intercom-central') {
    department = 'comunicacao'; category = 'intercom'; sub = 'Central';
  } else if (id === 'genlock') {
    department = 'video'; category = 'engenharia'; sub = 'Sincronismo';
  } else if (id === 'poe-injector') {
    department = 'rede'; category = 'switches'; sub = 'PoE';
  } else if (id === 'dock-thunderbolt') {
    department = 'informatica'; category = 'expansao'; sub = 'Thunderbolt';
  } else if (id === 'local-telao') {
    department = 'projecao'; category = 'telas'; sub = 'Telão';
  } else if (id.startsWith('local-tomada')) {
    department = 'energia'; category = 'distribuicao-eletrica'; sub = 'Local';
  } else if (id === 'local-internet') {
    department = 'rede'; category = 'switches'; sub = 'Local';
  } else if (id === 'local-mesa-pa') {
    department = 'audio'; category = 'mesas'; sub = 'Digital';
  } else if (e.cat === 'Vídeo') {
    if (id === 'lente') { category = 'optica'; sub = 'Lentes'; }
    else if (id.startsWith('cam-')) {
      category = 'cameras';
      sub = id.includes('mirrorless') ? 'Mirrorless' : id.includes('cinema') ? 'Cinema'
        : id.includes('broadcast') ? 'Broadcast' : id.includes('ptz') ? 'PTZ'
        : id.includes('pov') ? 'POV' : 'Camcorder';
    } else if (id.startsWith('switcher')) {
      category = 'switchers';
      sub = id.includes('24') || id.includes('16') ? 'Broadcast' : id.includes('sdi') ? 'Profissional'
        : id.includes('12') || id.includes('8') ? 'Intermediário' : 'Compacto';
    } else if (id.startsWith('cap-') || id.startsWith('captura-')) {
      category = 'captura'; sub = id.includes('usb') ? 'USB' : 'PCIe';
    } else if (id.startsWith('conv-')) {
      category = 'conversores'; sub = id.includes('hdmi-sdi') ? 'HDMI/SDI' : 'SDI/HDMI';
    } else if (id.startsWith('dist-') || id === 'da-sdi' || id === 'switch-hdmi') {
      category = 'distribuicao'; sub = 'Distribuidor';
    } else if (id === 'matriz-hdmi') {
      category = 'distribuicao'; sub = 'Matriz';
    } else if (id.startsWith('monitor')) {
      category = 'monitoracao';
      sub = id.includes('campo') ? 'Campo' : id.includes('multiview') ? 'Multiview' : 'Estúdio';
    } else if (id.startsWith('gravador-')) {
      category = 'gravacao'; sub = 'Gravador';
    } else if (id.startsWith('servidor-replay')) {
      category = 'replay'; sub = 'Servidor';
    } else if (id.startsWith('gerador-caracteres')) {
      category = 'graficos'; sub = 'Gerador de caracteres';
    } else if (id.startsWith('servidor-playback')) {
      category = 'playback'; sub = 'Servidor';
    } else if (id === 'teleprompter') {
      category = 'prompter'; sub = 'Teleprompter';
    } else if (id === 'tv-retorno') {
      department = 'projecao'; category = 'retornos'; sub = 'Retorno de palco';
    } else if (id === 'projetor') {
      department = 'projecao'; category = 'projetores'; sub = 'Projetor';
    } else if (id === 'painel-led') {
      department = 'projecao'; category = 'telas'; sub = 'Painel LED';
    } else if (id === 'processadora-led') {
      department = 'projecao'; category = 'processamento-led'; sub = 'Processadora';
    }
  } else if (e.cat === 'Computadores') {
    if (id.startsWith('encoder')) {
      department = 'rede'; category = 'encoders'; sub = 'Encoder';
    } else if (id === 'pc-encoder') {
      department = 'rede'; category = 'encoders'; sub = 'Encoder';
    } else if (id === 'modem-4g') {
      department = 'rede'; category = 'redundancia'; sub = 'Modem';
    } else if (id.startsWith('notebook')) {
      department = 'informatica'; category = 'notebooks'; sub = 'Notebook';
    } else if (id === 'workstation') {
      department = 'informatica'; category = 'workstations'; sub = 'Workstation';
    } else if (id === 'pc-projecao') {
      department = 'informatica'; category = 'computadores'; sub = 'Projeção';
    } else {
      department = 'informatica'; category = 'computadores'; sub = 'Produção';
    }
  } else if (e.cat === 'Áudio') {
    if (id === 'pilhas') {
      department = 'energia'; category = 'baterias'; sub = 'Pilhas';
    } else if (id === 'mic-sf' || id === 'tx-bodypack') {
      department = 'audio'; category = 'semfio'; sub = 'Transmissor';
    } else if (id === 'mic-rx' || id === 'rx-4ch') {
      department = 'audio'; category = 'semfio'; sub = 'Receptor';
    } else if (id.startsWith('mic-')) {
      department = 'audio'; category = 'microfones';
      sub = id.includes('amb') ? 'Ambiente' : id.includes('lapela') ? 'Lapela'
        : id.includes('headset') ? 'Headset' : id.includes('shotgun') ? 'Shotgun'
        : id.includes('pulpito') ? 'Púlpito' : 'Dinâmico';
    } else if (id.startsWith('mesa-')) {
      department = 'audio'; category = 'mesas'; sub = id.includes('digital') ? 'Digital' : 'Analógica';
    } else if (id.startsWith('interface')) {
      department = 'audio'; category = 'interfaces'; sub = 'Interface';
    } else if (id.startsWith('splitter-mic') || id.startsWith('stagebox') || id === 'dist-audio' || id === 'di-passivo') {
      department = 'audio'; category = 'stageboxes';
      sub = id.includes('splitter') ? 'Splitter' : id.startsWith('stagebox') ? 'Stagebox'
        : id === 'di-passivo' ? 'DI' : 'Distribuidor';
    } else if (id.startsWith('caixa-ativa') || id === 'subwoofer' || id === 'amp-palco') {
      department = 'audio'; category = 'sonorizacao';
      sub = id === 'subwoofer' ? 'Subwoofer' : id === 'amp-palco' ? 'Amplificador' : 'Caixa ativa';
    } else if (id === 'monitor-palco') {
      department = 'audio'; category = 'retorno'; sub = 'Monitor de palco';
    } else if (id.startsWith('sistema-in-ear') || id === 'receptor-iem') {
      department = 'audio'; category = 'retorno'; sub = 'In-ear';
    } else if (id === 'fone') {
      department = 'audio'; category = 'retorno'; sub = 'Fone';
    } else if (id.startsWith('amp-fone')) {
      department = 'audio'; category = 'retorno'; sub = 'Amplificador de fones';
    } else if (id === 'gravador-audio') {
      department = 'audio'; category = 'gravacao-audio'; sub = 'Gravador';
    } else if (id.startsWith('ifb-')) {
      department = 'comunicacao'; category = 'ifb'; sub = id === 'ifb-tx' ? 'Transmissor' : 'Receptor';
    }
  } else if (e.cat === 'Rede') {
    department = 'rede';
    if (id.startsWith('roteador') || id.startsWith('switch-rede')) { category = 'switches'; sub = id.startsWith('roteador') ? 'Roteador' : 'Switch'; }
    else if (id.startsWith('modem-')) { category = 'redundancia'; sub = id.includes('bonding') ? 'Bonding' : 'Modem'; }
    else if (id.startsWith('decoder-')) { category = 'encoders'; sub = 'Decoder'; }
    else if (id.startsWith('encoder-')) { category = 'encoders'; sub = 'Encoder'; }
    else if (id.startsWith('access-point')) { category = 'semfio-rede'; sub = 'Access point'; }
    else if (id.startsWith('conversor-fibra')) { category = 'fibra'; sub = 'Conversor de mídia'; }
  } else if (e.cat === 'Energia') {
    department = 'energia';
    if (id.startsWith('regua')) { category = 'distribuicao-eletrica'; sub = 'Régua'; }
    else if (id.startsWith('extensao')) { category = 'distribuicao-eletrica'; sub = 'Extensão'; }
    else if (id.startsWith('nobreak')) { category = 'nobreaks'; sub = 'Nobreak'; }
    else if (id === 'pilhas') { category = 'baterias'; sub = 'Pilhas'; }
    else if (id.startsWith('carregador')) { category = 'carregadores'; sub = 'Carregador'; }
    else if (id.startsWith('fonte-')) { category = 'fontes'; sub = 'Fonte AC/DC'; }
    else if (id.startsWith('gerador')) { category = 'geradores'; sub = 'Gerador'; }
  } else if (e.cat === 'Suporte e equipe') {
    if (id === 'tripe' || id === 'tripe-pesado' || id === 'pedestal' || id === 'monope') {
      department = 'suportes'; category = 'cameras';
      sub = id === 'pedestal' ? 'Pedestal' : id === 'monope' ? 'Monopé' : 'Tripé';
    } else if (id === 'gimbal' || id === 'slider' || id === 'grua') {
      department = 'suportes'; category = 'movimento';
      sub = id === 'gimbal' ? 'Gimbal' : id === 'slider' ? 'Slider' : 'Grua';
    } else if (id === 'tripe-mic') {
      department = 'suportes'; category = 'microfones'; sub = 'Pedestal de microfone';
    } else if (id === 'suporte-monitor') {
      department = 'suportes'; category = 'cameras'; sub = 'Suporte de monitor';
    } else if (id.startsWith('rack-')) {
      department = 'estrutura'; category = 'racks'; sub = 'Rack';
    } else if (id === 'case-rack') {
      department = 'estrutura'; category = 'cases'; sub = 'Case';
    } else if (id.startsWith('truss')) {
      department = 'estrutura'; category = 'truss'; sub = 'Truss';
    } else if (id === 'tela-projecao') {
      department = 'projecao'; category = 'telas'; sub = 'Telão';
    }
  }

  const kind = e.fixed ? 'fixed' : pro ? 'professional' : supportIds.has(id) ? 'support'
    : id === 'pilhas' ? 'consumable' : 'equipment';
  const tier = tierFor(e);
  const signalPorts = (e.ports || []).filter((p) => !['ac', 'pilha', 'lente'].includes(p.type));
  const ins = signalPorts.filter((p) => p.dir === 'in').length;
  const outs = signalPorts.filter((p) => p.dir === 'out').length;
  const capacity = kind === 'professional' ? 'Diária' : kind === 'support' ? 'Suporte'
    : id === 'nobreak' ? '4 tomadas'
    : id === 'regua-8' ? '8 tomadas'
    : id === 'nobreak-2kva' ? '6 tomadas'
    : id === 'gerador-8' ? '8 tomadas'
    : ins || outs ? `${ins} entrada${ins === 1 ? '' : 's'} · ${outs} saída${outs === 1 ? '' : 's'}`
    : null;
  return {
    department, category, subcategory: sub, kind, tier,
    rank: RANK[tier] ?? 1,
    capacity,
    tags: [...new Set([...(roles || []), e.cat, department, category, tier])]
  };
}
