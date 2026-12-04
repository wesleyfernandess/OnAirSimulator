import { PORTS } from './ports.js';

// Gera portas: P('in','sdi',4) => 4 entradas SDI. req = obrigatória para o equipamento funcionar.
const P = (dir, type, n = 1, req = false) =>
  Array.from({ length: n }, (_, i) => ({
    id: `${dir}-${type}-${i + 1}`, dir, type, req,
    label: PORTS[type].label + (n > 1 ? ' ' + (i + 1) : '')
  }));
const AC = P('in', 'ac', 1, true);

// Catálogo genérico. price = diária de locação em $ (moeda neutra do jogo; valores fictícios de referência).
// img = ícone ilustrado em assets/icons/<img>.webp (sem img, usa o ícone de traço de src/ui/icons.js).
// roles alimentam os requisitos dos briefings (ver briefings.js).
export const CATEGORIES = ['Vídeo', 'Computadores', 'Áudio', 'Rede', 'Energia', 'Suporte e equipe'];

export const EQUIPMENT = [
  // Vídeo
  { id: 'cam-fixa', cat: 'Vídeo', icon: 'camera', img: 'video/camcorder', name: 'Câmera de lente fixa', price: 300, roles: ['camera'],
    desc: 'Camcorder com zoom embutido. Tem saída SDI e HDMI.', ports: [...P('out', 'sdi'), ...P('out', 'hdmi'), ...AC] },
  { id: 'cam-mirrorless', cat: 'Vídeo', icon: 'camera', img: 'video/camera-mirrorless', name: 'Câmera mirrorless (corpo)', price: 220, roles: ['camera'],
    desc: 'Lente cambiável: precisa de uma lente. Só tem saída HDMI. Use fonte (dummy battery) para eventos longos.', ports: [...P('in', 'lente', 1, true), ...P('out', 'hdmi'), ...AC] },
  { id: 'lente', cat: 'Vídeo', icon: 'lens', img: 'video/lente-video', name: 'Lente zoom 24-70', price: 120, roles: [],
    desc: 'Lente para câmera mirrorless ou DSLR.', ports: P('out', 'lente') },
  { id: 'conv-hdmi-sdi', cat: 'Vídeo', icon: 'conv', img: 'hdmi/conversor-hdmi-sdi', name: 'Conversor HDMI → SDI', price: 60, roles: [],
    desc: 'Transforma HDMI em SDI para correr cabo longo até a house mix.', ports: [...P('in', 'hdmi'), ...P('out', 'sdi'), ...AC] },
  { id: 'conv-sdi-hdmi', cat: 'Vídeo', icon: 'conv', img: 'video/conversor-sdi-hdmi', name: 'Conversor SDI → HDMI', price: 60, roles: [],
    desc: 'Transforma SDI em HDMI, por exemplo para um monitor ou mesa HDMI.', ports: [...P('in', 'sdi'), ...P('out', 'hdmi'), ...AC] },
  { id: 'cap-sdi', cat: 'Vídeo', icon: 'card', img: 'video/placa-captura-pcie', name: 'Placa de captura PCIe 4× SDI', price: 200, roles: [],
    desc: 'Vai dentro do computador e recebe até 4 câmeras SDI.', ports: [...P('in', 'sdi', 4), ...P('out', 'pcie')] },
  { id: 'cap-hdmi', cat: 'Vídeo', icon: 'card', img: 'video/placa-captura-pcie', name: 'Placa de captura PCIe 4× HDMI', price: 180, roles: [],
    desc: 'Vai dentro do computador e recebe até 4 fontes HDMI.', ports: [...P('in', 'hdmi', 4), ...P('out', 'pcie')] },
  { id: 'cap-usb', cat: 'Vídeo', icon: 'conv', img: 'hdmi/captura-hdmi-usb', name: 'Captura USB 1× HDMI', price: 40, roles: [],
    desc: 'Captura externa simples: uma entrada HDMI, liga no USB do computador.', ports: [...P('in', 'hdmi'), ...P('out', 'usb')] },
  { id: 'switcher', cat: 'Vídeo', icon: 'switcher', img: 'video/switcher-video-hdmi', name: 'Mesa de corte 4× HDMI', price: 250, roles: ['mixer'],
    desc: 'Switcher de hardware: corta 4 fontes HDMI, recebe áudio e transmite direto pela rede.', ports: [...P('in', 'hdmi', 4), ...P('in', 'xlr', 2), ...P('out', 'hdmi'), ...P('out', 'rj45'), ...P('out', 'usb'), ...AC] },
  { id: 'monitor', cat: 'Vídeo', icon: 'monitor', img: 'video/monitor-profissional', name: 'Monitor 24"', price: 60, roles: ['monitor'],
    desc: 'Para o operador ver o multiview (todas as fontes + preview + program).', ports: [...P('in', 'hdmi'), ...AC] },

  // Computadores
  { id: 'pc', cat: 'Computadores', icon: 'pc', img: 'computadores/computador', name: 'Computador de produção (vMix)', price: 350, roles: ['mixer', 'playback'],
    desc: 'Faz o corte, roda vídeos, cartelas e GC, e transmite. Tem 2 slots PCIe para placas de captura.', ports: [...P('in', 'pcie', 2), ...P('in', 'usb', 3), ...P('out', 'hdmi', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'notebook', cat: 'Computadores', icon: 'laptop', img: 'computadores/notebook', name: 'Notebook', price: 150, roles: ['slides', 'playback'],
    desc: 'Passa slides ou roda vídeos. Mande a saída HDMI para o corte. Bateria não segura evento longo: ligue na tomada.', ports: [...P('in', 'usb', 2), ...P('out', 'hdmi'), ...P('out', 'rj45'), ...AC] },

  // Áudio
  { id: 'mic-sf', cat: 'Áudio', icon: 'mic', img: 'sem-fio/microfones-sem-fio-mao', name: 'Microfone sem fio (bastão)', price: 120, roles: ['mic', 'mic-wireless'],
    desc: 'Transmissor de mão. Precisa de pilhas e de um receptor pareado.', ports: [...P('in', 'pilha', 1, true), ...P('out', 'rf')] },
  { id: 'mic-rx', cat: 'Áudio', icon: 'receiver', img: 'sem-fio/receptor-sem-fio-2ch', name: 'Receptor do microfone sem fio', price: 80, roles: [],
    desc: 'Recebe o rádio do microfone e entrega áudio em XLR.', ports: [...P('in', 'rf'), ...P('out', 'xlr'), ...AC] },
  { id: 'mic-fio', cat: 'Áudio', icon: 'mic', img: 'audio/mic-dinamico', name: 'Microfone com fio (bastão)', price: 40, roles: ['mic'],
    desc: 'Microfone dinâmico com saída XLR. Não precisa de pilha.', ports: P('out', 'xlr') },
  { id: 'mic-amb', cat: 'Áudio', icon: 'mic', img: 'audio/mic-condensador', name: 'Microfone ambiente (condensador)', price: 70, roles: ['mic', 'mic-ambient'],
    desc: 'Capta palmas, risadas e o clima da plateia. Precisa de phantom power da interface ou mesa.', ports: P('out', 'xlr') },
  { id: 'pilhas', cat: 'Áudio', icon: 'battery', img: 'energia/pilhas-aa', name: 'Pilhas AA (par)', price: 10, roles: [],
    desc: 'Um par por microfone sem fio. Leve reserva.', ports: P('out', 'pilha') },
  { id: 'interface', cat: 'Áudio', icon: 'iface', img: 'audio/interface-audio', name: 'Interface de áudio 4 canais', price: 120, roles: [],
    desc: 'Recebe até 4 microfones (XLR) e entrega tudo no computador por USB.', ports: [...P('in', 'xlr', 4), ...P('out', 'usb'), ...AC] },
  { id: 'mesa-som', cat: 'Áudio', icon: 'mixer', img: 'audio/mesa-analogica', name: 'Mesa de som 8 canais', price: 200, roles: [],
    desc: 'Mixa até 8 entradas. Saída master em XLR e USB.', ports: [...P('in', 'xlr', 8), ...P('out', 'xlr', 2), ...P('out', 'usb'), ...AC] },

  // Rede
  { id: 'roteador', cat: 'Rede', icon: 'router', img: 'rede/roteador', name: 'Roteador', price: 60, roles: [],
    desc: 'Distribui a internet do local para vários equipamentos. LAN entra, WAN sai para o ponto do local.', ports: [...P('in', 'rj45', 4), ...P('out', 'rj45'), ...AC] },

  // Energia
  { id: 'regua', cat: 'Energia', icon: 'strip', img: 'energia/regua-energia', name: 'Régua de energia (4 tomadas)', price: 15, roles: [],
    desc: 'Multiplica uma tomada em quatro.', ports: [...P('in', 'ac', 1, true), ...P('out', 'ac', 4)] },

  // Suporte e equipe
  { id: 'tripe', cat: 'Suporte e equipe', icon: 'tripod', img: 'video/tripe-profissional', name: 'Tripé de vídeo', price: 50, roles: ['tripod'],
    desc: 'Um por câmera. Câmera na mão sem cinegrafista não existe.', ports: [] },
  { id: 'operador', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Operador de corte (diária)', price: 600, roles: ['operator'],
    desc: 'Quem opera a mesa e o vMix no dia. Também entra no custo.', ports: [] },
  { id: 'cinegrafista', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Cinegrafista (diária)', price: 450, roles: ['camera-operator'],
    desc: 'Opera a câmera: segue a ação, reenquadra e ajusta foco e zoom. Sem cinegrafista, a câmera fica travada no tripé num plano só.', ports: [] },
  { id: 'tecnico-audio', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Técnico de áudio (diária)', price: 500, roles: ['audio-tech'],
    desc: 'Cuida da mesa ou interface de áudio, acerta o ganho de cada microfone e troca as pilhas dos sem fio durante o evento.', ports: [] },

  // Fixos do local (não aparecem no catálogo)
  { id: 'local-tomada', cat: 'Local', icon: 'outlet', img: 'energia/tomada-parede', name: 'Tomada do local', price: 0, roles: [], fixed: true,
    desc: 'O local libera só 3 tomadas perto da house mix.', ports: P('out', 'ac', 3) },
  { id: 'local-internet', cat: 'Local', icon: 'globe', img: 'rede/ponto-de-rede', name: 'Internet do local', price: 0, roles: ['internet'], fixed: true,
    desc: 'Ponto de rede cabeada do local. A transmissão sai por aqui.', ports: P('in', 'rj45') }
];

export const CATALOG = Object.fromEntries(EQUIPMENT.map(e => [e.id, e]));
