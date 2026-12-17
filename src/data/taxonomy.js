// Fonte única da taxonomia do catálogo.
// Departamentos e categorias são hierárquicos; cada equipamento recebe department/category/subcategory
// no carregamento (equipment.js), sem alterar ID, portas, preço ou roles existentes.
// Subcategorias vazias não precisam aparecer na interface.
// Textos visíveis em { pt, en, es } (docs/contratos/i18n.md); a interface lê com tx().
// classify() continua decidindo pela chave pt da subcategoria e devolve o objeto traduzido.
import { ptText } from './ports.js';

// Subcategorias por chave pt (a mesma subcategoria pode aparecer em mais de uma categoria).
const SUB = Object.fromEntries([
  ['Camcorder', 'Camcorder', 'Videocámara'], ['Mirrorless', 'Mirrorless', 'Mirrorless'], ['Cinema', 'Cinema', 'Cine'],
  ['Broadcast', 'Broadcast', 'Broadcast'], ['PTZ', 'PTZ', 'PTZ'], ['POV', 'POV', 'POV'], ['Lentes', 'Lenses', 'Lentes'],
  ['Compacto', 'Compact', 'Compacto'], ['Intermediário', 'Mid-range', 'Intermedio'], ['Profissional', 'Professional', 'Profesional'],
  ['USB', 'USB', 'USB'], ['PCIe', 'PCIe', 'PCIe'], ['HDMI/SDI', 'HDMI/SDI', 'HDMI/SDI'], ['SDI/HDMI', 'SDI/HDMI', 'SDI/HDMI'],
  ['Fibra', 'Fiber', 'Fibra'], ['Distribuidor', 'Splitter / DA', 'Distribuidor'], ['Matriz', 'Matrix', 'Matriz'],
  ['Campo', 'Field', 'Campo'], ['Estúdio', 'Studio', 'Estudio'], ['Multiview', 'Multiview', 'Multivista'],
  ['Gravador', 'Recorder', 'Grabador'], ['Servidor', 'Server', 'Servidor'],
  ['Gerador de caracteres', 'Character generator', 'Generador de caracteres'], ['Teleprompter', 'Teleprompter', 'Teleprompter'],
  ['Sincronismo', 'Sync', 'Sincronismo'], ['Outros', 'Other', 'Otros'],
  ['Dinâmico', 'Dynamic', 'Dinámico'], ['Ambiente', 'Ambient', 'Ambiente'], ['Lapela', 'Lavalier', 'Solapa'],
  ['Headset', 'Headset', 'Diadema'], ['Shotgun', 'Shotgun', 'Shotgun (cañón)'], ['Púlpito', 'Lectern', 'Atril'],
  ['Transmissor', 'Transmitter', 'Transmisor'], ['Receptor', 'Receiver', 'Receptor'], ['Sistema', 'System', 'Sistema'],
  ['Analógica', 'Analog', 'Analógica'], ['Digital', 'Digital', 'Digital'], ['Interface', 'Interface', 'Interfaz'],
  ['Stagebox', 'Stagebox', 'Stagebox'], ['Splitter', 'Splitter', 'Splitter'], ['DI', 'DI', 'DI'],
  ['Processador', 'Processor', 'Procesador'], ['Caixa ativa', 'Powered speaker', 'Caja activa'],
  ['Caixa passiva', 'Passive speaker', 'Caja pasiva'], ['Subwoofer', 'Subwoofer', 'Subwoofer'],
  ['Amplificador', 'Amplifier', 'Amplificador'], ['Monitor de palco', 'Stage monitor', 'Monitor de piso'],
  ['In-ear', 'In-ear', 'In-ear'], ['Fone', 'Headphones', 'Auriculares'],
  ['Amplificador de fones', 'Headphone amp', 'Amplificador de auriculares'],
  ['Central', 'Base station', 'Central'], ['Beltpack', 'Beltpack', 'Beltpack'], ['Tally', 'Tally', 'Tally'],
  ['Switcher', 'Switcher', 'Mezclador'], ['Replay', 'Replay', 'Replay'], ['GC', 'CG', 'GC'],
  ['Produção', 'Production', 'Producción'], ['Projeção', 'Projection', 'Proyección'], ['Notebook', 'Laptop', 'Notebook'],
  ['Workstation', 'Workstation', 'Estación de trabajo'], ['SSD', 'SSD', 'SSD'], ['Cartão', 'Memory card', 'Tarjeta'],
  ['Thunderbolt', 'Thunderbolt', 'Thunderbolt'], ['Monitor', 'Monitor', 'Monitor'], ['Teclado', 'Keyboard', 'Teclado'],
  ['Switch', 'Switch', 'Switch'], ['Roteador', 'Router', 'Router'], ['Local', 'Venue', 'Local'], ['PoE', 'PoE', 'PoE'],
  ['Access point', 'Access point', 'Access point'], ['Encoder', 'Encoder', 'Encoder'], ['Decoder', 'Decoder', 'Decoder'],
  ['Bonding', 'Bonding', 'Bonding'], ['SRT', 'SRT', 'SRT'], ['Conversor de mídia', 'Media converter', 'Conversor de medios'],
  ['Modem', 'Modem', 'Módem'], ['Nobreak de rede', 'Network UPS', 'UPS de red'],
  ['Projetor', 'Projector', 'Proyector'], ['TV', 'TV', 'TV'], ['Telão', 'Big screen', 'Pantalla gigante'],
  ['Painel LED', 'LED wall', 'Pantalla LED'], ['Processadora', 'Processor', 'Procesador'],
  ['Retorno de palco', 'Stage confidence monitor', 'Retorno de escenario'],
  ['Softbox', 'Softbox', 'Softbox'], ['Painel', 'Panel', 'Panel'], ['PAR', 'PAR', 'PAR'], ['Moving head', 'Moving head', 'Cabeza móvil'],
  ['Controlador', 'Controller', 'Controlador'], ['Dimmer', 'Dimmer', 'Dimmer'],
  ['Régua', 'Power strip', 'Regleta'], ['Extensão', 'Extension cord', 'Extensión'], ['Fonte AC/DC', 'AC/DC power supply', 'Fuente AC/DC'],
  ['Pilhas', 'Batteries', 'Pilas'], ['Bateria', 'Battery', 'Batería'], ['Carregador', 'Charger', 'Cargador'],
  ['Nobreak', 'UPS', 'UPS'], ['Gerador', 'Generator', 'Generador'],
  ['Tripé', 'Tripod', 'Trípode'], ['Pedestal', 'Pedestal', 'Pedestal'], ['Monopé', 'Monopod', 'Monopié'],
  ['Suporte de monitor', 'Monitor stand', 'Soporte de monitor'], ['Gimbal', 'Gimbal', 'Gimbal'], ['Slider', 'Slider', 'Slider'],
  ['Grua', 'Crane', 'Grúa'], ['Pedestal de microfone', 'Mic stand', 'Pie de micrófono'],
  ['Rack', 'Rack', 'Rack'], ['Case', 'Case', 'Case'], ['Truss', 'Truss', 'Truss'], ['Clamp', 'Clamp', 'Abrazadera (clamp)'],
  ['HDMI', 'HDMI', 'HDMI'], ['SDI', 'SDI', 'SDI'], ['XLR', 'XLR', 'XLR'], ['P10', 'P10', 'P10'], ['Ethernet', 'Ethernet', 'Ethernet'],
  ['Força', 'Power', 'Alimentación'],
  ['Assistente', 'Assistant', 'Asistente'], ['Montador', 'Rigger', 'Montador'], ['Cinegrafista', 'Camera operator', 'Camarógrafo'],
  ['Operador PTZ', 'PTZ operator', 'Operador PTZ'], ['Técnico de vídeo', 'Video technician', 'Técnico de video'],
  ['Técnico de áudio', 'Audio technician', 'Técnico de audio'], ['Técnico de iluminação', 'Lighting technician', 'Técnico de iluminación'],
  ['Técnico de rede', 'Network technician', 'Técnico de red'], ['Técnico broadcast', 'Broadcast engineer', 'Técnico broadcast'],
  ['Corte', 'Switching', 'Corte'], ['Streaming', 'Streaming', 'Streaming'], ['VT', 'VT', 'VT'],
  ['Coordenador', 'Coordinator', 'Coordinador'], ['Produtor', 'Producer', 'Productor'], ['Diretor', 'Director', 'Director']
].map(([pt, en, es]) => [pt, ptText({ pt, en, es })]));
// Lista de subcategorias de uma categoria: chave pt de SUB, ou objeto próprio quando o texto muda naquela categoria.
const subs = (...keys) => keys.map((k) => {
  if (typeof k === 'object') return ptText(k);
  if (!SUB[k]) throw new Error(`taxonomy: subcategoria sem tradução (${k})`);
  return SUB[k];
});
const C = (id, pt, en, es, list) => ({ id, name: ptText({ pt, en, es }), subcategories: list });
const D = (id, pt, en, es, categories) => ({ id, name: ptText({ pt, en, es }), categories });

export const DEPARTMENTS = [
  D('video', 'Vídeo e Broadcast', 'Video and Broadcast', 'Video y Broadcast', [
    C('cameras', 'Câmeras', 'Cameras', 'Cámaras', subs('Camcorder', 'Mirrorless', 'Cinema', 'Broadcast', 'PTZ', 'POV')),
    C('optica', 'Lentes e óptica', 'Lenses and optics', 'Lentes y óptica', subs('Lentes')),
    C('switchers', 'Switchers', 'Switchers', 'Mezcladores', subs('Compacto', 'Intermediário', 'Profissional', 'Broadcast')),
    C('captura', 'Captura de vídeo', 'Video capture', 'Captura de video', subs('USB', 'PCIe')),
    C('conversores', 'Conversores', 'Converters', 'Conversores', subs('HDMI/SDI', 'SDI/HDMI', 'Fibra')),
    C('distribuicao', 'Distribuição', 'Distribution', 'Distribución', subs('Distribuidor', 'Matriz')),
    C('monitoracao', 'Monitoração', 'Monitoring', 'Monitoreo', subs('Campo', 'Estúdio', 'Multiview')),
    C('gravacao', 'Gravação', 'Recording', 'Grabación', subs('Gravador')),
    C('replay', 'Replay', 'Replay', 'Replay', subs('Servidor')),
    C('graficos', 'GC e grafismo', 'CG and graphics', 'GC y grafismo', subs('Gerador de caracteres')),
    C('playback', 'Playback e playout', 'Playback and playout', 'Playback y playout', subs('Servidor')),
    C('prompter', 'Teleprompter', 'Teleprompter', 'Teleprompter', subs('Teleprompter')),
    C('engenharia', 'Engenharia broadcast', 'Broadcast engineering', 'Ingeniería broadcast', subs('Sincronismo', 'Outros'))
  ]),
  D('audio', 'Áudio e Sonorização', 'Audio and Sound Reinforcement', 'Audio y Sonorización', [
    C('microfones', 'Microfones com fio', 'Wired microphones', 'Micrófonos con cable', subs('Dinâmico', 'Ambiente', 'Lapela', 'Headset', 'Shotgun', 'Púlpito')),
    C('semfio', 'Microfones sem fio', 'Wireless microphones', 'Micrófonos inalámbricos', subs('Transmissor', 'Receptor', 'Sistema')),
    C('mesas', 'Mesas de áudio', 'Audio mixers', 'Consolas de audio', subs('Analógica', 'Digital')),
    C('interfaces', 'Interfaces', 'Interfaces', 'Interfaces', subs('Interface')),
    C('stageboxes', 'Stageboxes e distribuição', 'Stageboxes and distribution', 'Stageboxes y distribución', subs('Stagebox', 'Splitter', { pt: 'Distribuidor', en: 'Audio DA', es: 'Distribuidor' }, 'DI')),
    C('processamento', 'Processamento', 'Processing', 'Procesamiento', subs('Processador')),
    C('gravacao-audio', 'Gravação de áudio', 'Audio recording', 'Grabación de audio', subs('Gravador')),
    C('sonorizacao', 'Sonorização', 'PA and sound reinforcement', 'Sonorización', subs('Caixa ativa', 'Caixa passiva', 'Subwoofer', 'Amplificador')),
    C('retorno', 'Retorno e monitoração', 'Monitors and foldback', 'Retorno y monitoreo', subs('Monitor de palco', 'In-ear', 'Fone', 'Amplificador de fones'))
  ]),
  D('comunicacao', 'Comunicação e Controle', 'Communication and Control', 'Comunicación y Control', [
    C('ifb', 'IFB e talkback', 'IFB and talkback', 'IFB y talkback', subs('Transmissor', 'Receptor')),
    C('intercom', 'Intercom', 'Intercom', 'Intercom', subs('Central', 'Beltpack', 'Headset')),
    C('tally', 'Tally', 'Tally', 'Tally', subs('Tally')),
    C('controle', 'Controladores', 'Controllers', 'Controladores', subs('PTZ', 'Switcher', 'Replay', 'GC'))
  ]),
  D('informatica', 'Informática', 'Computers', 'Informática', [
    C('computadores', 'Computadores', 'Computers', 'Computadoras', subs('Produção', 'Projeção')),
    C('notebooks', 'Notebooks', 'Laptops', 'Notebooks', subs('Notebook')),
    C('workstations', 'Workstations', 'Workstations', 'Estaciones de trabajo', subs('Workstation')),
    C('armazenamento', 'Armazenamento', 'Storage', 'Almacenamiento', subs('SSD', 'Cartão')),
    C('expansao', 'Expansão PCIe e Thunderbolt', 'PCIe and Thunderbolt expansion', 'Expansión PCIe y Thunderbolt', subs('PCIe', 'Thunderbolt')),
    C('perifericos', 'Periféricos', 'Peripherals', 'Periféricos', subs('Monitor', 'Teclado'))
  ]),
  D('rede', 'Rede e Transmissão', 'Network and Streaming', 'Red y Transmisión', [
    C('switches', 'Switches e roteadores', 'Switches and routers', 'Switches y routers', subs('Switch', 'Roteador', 'Local', 'PoE')),
    C('semfio-rede', 'Rede sem fio', 'Wireless network', 'Red inalámbrica', subs('Access point')),
    C('encoders', 'Encoders e decoders', 'Encoders and decoders', 'Encoders y decoders', subs('Encoder', 'Decoder')),
    C('contribuicao', 'Contribuição remota', 'Remote contribution', 'Contribución remota', subs('Bonding', 'SRT')),
    C('fibra', 'Fibra óptica', 'Optical fiber', 'Fibra óptica', subs('Conversor de mídia')),
    C('redundancia', 'Redundância', 'Redundancy', 'Redundancia', subs('Modem', 'Bonding', 'Nobreak de rede'))
  ]),
  D('projecao', 'Projeção e Exibição', 'Projection and Display', 'Proyección y Pantallas', [
    C('projetores', 'Projetores', 'Projectors', 'Proyectores', subs('Projetor')),
    C('telas', 'Telas e painéis', 'Screens and panels', 'Pantallas y paneles', subs('TV', 'Telão', 'Painel LED')),
    C('processamento-led', 'Processadoras LED', 'LED processors', 'Procesadores LED', subs('Processadora')),
    C('retornos', 'TVs de retorno', 'Confidence monitors', 'TVs de retorno', subs('Retorno de palco'))
  ]),
  D('iluminacao', 'Iluminação', 'Lighting', 'Iluminación', [
    C('estudio', 'Iluminação de estúdio', 'Studio lighting', 'Iluminación de estudio', subs('Softbox', 'Painel')),
    C('cenica', 'Iluminação cênica', 'Stage lighting', 'Iluminación escénica', subs('PAR', 'Moving head')),
    C('controle-dmx', 'Controle DMX', 'DMX control', 'Control DMX', subs('Controlador', 'Dimmer'))
  ]),
  D('energia', 'Energia', 'Power', 'Energía', [
    C('distribuicao-eletrica', 'Distribuição elétrica', 'Power distribution', 'Distribución eléctrica', subs('Régua', 'Extensão', { pt: 'Distribuidor', en: 'Power distro', es: 'Distribuidor' }, 'Local')),
    C('fontes', 'Fontes', 'Power supplies', 'Fuentes de alimentación', subs('Fonte AC/DC')),
    C('baterias', 'Baterias e pilhas', 'Batteries', 'Baterías y pilas', subs('Pilhas', 'Bateria')),
    C('carregadores', 'Carregadores', 'Chargers', 'Cargadores', subs('Carregador')),
    C('nobreaks', 'Nobreaks', 'UPS units', 'UPS', subs('Nobreak')),
    C('geradores', 'Geradores', 'Generators', 'Generadores', subs('Gerador'))
  ]),
  D('suportes', 'Suportes e Movimentação', 'Supports and Camera Movement', 'Soportes y Movimiento', [
    C('cameras', 'Tripés e pedestais', 'Tripods and pedestals', 'Trípodes y pedestales', subs('Tripé', 'Pedestal', 'Monopé', 'Suporte de monitor')),
    C('movimento', 'Movimento', 'Camera movement', 'Movimiento de cámara', subs('Gimbal', 'Slider', 'Grua')),
    C('microfones', 'Suportes de microfone', 'Microphone stands', 'Soportes de micrófono', subs('Pedestal de microfone'))
  ]),
  D('estrutura', 'Estrutura e Logística', 'Structure and Logistics', 'Estructura y Logística', [
    C('racks', 'Racks', 'Racks', 'Racks', subs('Rack')),
    C('cases', 'Cases e maletas', 'Road cases and bags', 'Cases y maletas', subs('Case')),
    C('truss', 'Truss e fixação', 'Truss and rigging', 'Truss y fijación', subs('Truss', 'Clamp')),
    C('infraestrutura', 'Infraestrutura fixa', 'Venue infrastructure', 'Infraestructura fija', subs('Local'))
  ]),
  D('cabos', 'Cabos e Conectores', 'Cables and Connectors', 'Cables y Conectores', [
    C('video', 'Vídeo', 'Video', 'Video', subs('HDMI', 'SDI')),
    C('audio', 'Áudio', 'Audio', 'Audio', subs('XLR', 'P10')),
    C('rede', 'Rede', 'Network', 'Red', subs('Ethernet', 'Fibra')),
    C('energia', 'Energia', 'Power', 'Energía', subs('Força'))
  ]),
  D('equipe', 'Equipe profissional', 'Professional crew', 'Personal profesional', [
    C('montagem', 'Montagem', 'Setup', 'Montaje', subs('Assistente', 'Montador')),
    C('cameras', 'Câmeras', 'Cameras', 'Cámaras', subs('Cinegrafista', 'Operador PTZ')),
    C('video', 'Vídeo', 'Video', 'Video', subs('Técnico de vídeo')),
    C('audio', 'Áudio', 'Audio', 'Audio', subs('Técnico de áudio')),
    C('iluminacao', 'Iluminação', 'Lighting', 'Iluminación', subs('Técnico de iluminação')),
    C('rede', 'Rede', 'Network', 'Red', subs('Técnico de rede')),
    C('broadcast', 'Broadcast', 'Broadcast', 'Broadcast', subs('Técnico broadcast')),
    C('operacao', 'Operação', 'Operation', 'Operación', subs('Corte', 'Replay', 'GC', 'Streaming', 'VT')),
    C('producao', 'Produção e direção', 'Production and direction', 'Producción y dirección', subs('Coordenador', 'Produtor', 'Diretor'))
  ])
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
  } else if (id === 'controlador-ptz') {
    department = 'comunicacao'; category = 'controle'; sub = 'PTZ';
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
    if (id === 'roteador' || id.startsWith('switch-rede')) { category = 'switches'; sub = id === 'roteador' ? 'Roteador' : 'Switch'; }
    else if (id === 'modem-4g' || id === 'modem-bonding') { category = 'redundancia'; sub = id === 'modem-bonding' ? 'Bonding' : 'Modem'; }
    else if (id.startsWith('decoder-')) { category = 'encoders'; sub = 'Decoder'; }
  } else if (e.cat === 'Energia') {
    department = 'energia';
    if (id.startsWith('regua')) { category = 'distribuicao-eletrica'; sub = 'Régua'; }
    else if (id.startsWith('nobreak')) { category = 'nobreaks'; sub = 'Nobreak'; }
    else if (id === 'pilhas') { category = 'baterias'; sub = 'Pilhas'; }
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

  // Fallbacks technicalamente coerentes para os lotes profissionais com IDs novos.
  if (!category || category === 'engenharia') {
    if (e.cat === 'Rede') { department = 'rede'; category = 'switches'; sub = 'Roteador'; }
    else if (e.cat === 'Energia') { department = 'energia'; category = 'distribuicao-eletrica'; sub = 'Régua'; }
    else if (e.cat === 'Iluminação') { department = 'iluminacao'; category = 'estudio'; sub = 'Painel'; }
    else if (e.cat === 'Suporte e equipe') { department = 'suportes'; category = 'cameras'; sub = 'Tripé'; }
    else if (e.cat === 'Vídeo') { department = 'video'; category = 'cameras'; sub = 'Camcorder'; }
    else if (e.cat === 'Computadores') { department = 'informatica'; category = 'computadores'; sub = 'Produção'; }
  }

  const kind = e.fixed ? 'fixed' : pro ? 'professional' : supportIds.has(id) ? 'support'
    : id === 'pilhas' ? 'consumable' : 'equipment';
  const tier = tierFor(e);
  const signalPorts = (e.ports || []).filter((p) => !['ac', 'pilha', 'lente'].includes(p.type));
  const ins = signalPorts.filter((p) => p.dir === 'in').length;
  const outs = signalPorts.filter((p) => p.dir === 'out').length;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const io = (lang, i1, iN, o1, oN) => [lang, `${plural(ins, i1, iN)} · ${plural(outs, o1, oN)}`];
  const outlets = (n) => ({ pt: `${n} tomadas`, en: `${n} outlets`, es: `${n} tomas` });
  const capacity = kind === 'professional' ? { pt: 'Diária', en: 'Daily rate', es: 'Tarifa diaria' }
    : kind === 'support' ? { pt: 'Suporte', en: 'Support', es: 'Soporte' }
    : id === 'nobreak' ? outlets(4)
    : id === 'regua-8' ? outlets(8)
    : id === 'nobreak-2kva' ? outlets(6)
    : id === 'gerador-8' ? outlets(8)
    : ins || outs ? Object.fromEntries([
      io('pt', 'entrada', 'entradas', 'saída', 'saídas'),
      io('en', 'input', 'inputs', 'output', 'outputs'),
      io('es', 'entrada', 'entradas', 'salida', 'salidas')])
    : null;
  const cat = categoryById(department, category);
  const subcategory = cat?.subcategories.find((s) => s.pt === sub) ?? ptText({ pt: sub, en: sub, es: sub });
  // Busca do catálogo: além do idioma atual (a interface usa tx()), as tags levam os nomes em todos os idiomas,
  // para achar "Mesa de corte" com o jogo em inglês e "switcher" em português.
  const allLangs = (v) => (v && typeof v === 'object' ? Object.values(v) : [v]).filter(Boolean);
  const words = [e.name, subcategory, cat?.name, departmentById(department)?.name].flatMap(allLangs);
  return {
    department, category, subcategory, kind, tier,
    rank: RANK[tier] ?? 1,
    capacity: ptText(capacity),
    tags: [...new Set([...(roles || []), e.cat, department, category, tier, ...words])]
  };
}
