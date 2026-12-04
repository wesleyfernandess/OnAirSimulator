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
  { id: 'dist-hdmi', cat: 'Vídeo', icon: 'conv', img: 'hdmi/splitter-hdmi-1x4', name: 'Distribuidor HDMI 1 → 4', price: 40, roles: [],
    desc: 'Copia uma fonte HDMI para até 4 destinos ao mesmo tempo, como telão, TV de retorno e corte. Uma saída de vídeo só liga num lugar; para mandar a mesma imagem para vários, distribua.', ports: [...P('in', 'hdmi'), ...P('out', 'hdmi', 4), ...AC] },
  { id: 'tv-retorno', cat: 'Vídeo', icon: 'monitor', img: 'tv/monitor-programa', name: 'TV de retorno (palco)', price: 50, roles: ['return-tv'],
    desc: 'Fica no chão do palco virada para quem está se apresentando. Uma com as letras da projeção ajuda banda e pastor; outra com o programa mostra o que está indo ao ar.', ports: [...P('in', 'hdmi'), ...AC] },

  // Computadores
  { id: 'pc', cat: 'Computadores', icon: 'pc', img: 'computadores/computador', name: 'Computador de produção (vMix)', price: 350, roles: ['mixer', 'playback'],
    desc: 'Faz o corte, roda vídeos, cartelas e GC, e transmite. Tem 2 slots PCIe para placas de captura.', ports: [...P('in', 'pcie', 2), ...P('in', 'usb', 3), ...P('out', 'hdmi', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'notebook', cat: 'Computadores', icon: 'laptop', img: 'computadores/notebook', name: 'Notebook', price: 150, roles: ['slides', 'playback'],
    desc: 'Passa slides ou roda vídeos. Mande a saída HDMI para o corte. Bateria não segura evento longo: ligue na tomada.', ports: [...P('in', 'usb', 2), ...P('out', 'hdmi'), ...P('out', 'rj45'), ...AC] },
  { id: 'pc-encoder', cat: 'Computadores', icon: 'pc', img: 'computadores/computador', name: 'Computador encoder (transmissão)', price: 250, roles: ['encoder'],
    desc: 'Recebe o programa pronto do PC de corte por uma placa de captura e só cuida de transmitir. Separar corte e transmissão evita que um travamento no corte derrube a live.', ports: [...P('in', 'pcie'), ...P('in', 'usb', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'pc-projecao', cat: 'Computadores', icon: 'pc', img: 'computadores/computador', name: 'Computador de projeção (letras)', price: 200, roles: ['projection', 'slides'],
    desc: 'Roda o software de letras e avisos. A imagem vai para o telão e também entra no corte como fonte, para a live mostrar a letra.', ports: [...P('in', 'usb', 2), ...P('out', 'hdmi', 2), ...AC] },

  // Áudio
  { id: 'mic-sf', cat: 'Áudio', icon: 'mic', img: 'sem-fio/microfones-sem-fio-mao', name: 'Microfone sem fio (bastão)', price: 120, roles: ['mic', 'mic-wireless'],
    desc: 'Transmissor de mão. Precisa de pilhas e de um receptor pareado.', ports: [...P('in', 'pilha', 1, true), ...P('out', 'rf')] },
  { id: 'mic-rx', cat: 'Áudio', icon: 'receiver', img: 'sem-fio/receptor-sem-fio-2ch', name: 'Receptor do microfone sem fio', price: 80, roles: [],
    desc: 'Recebe o rádio do microfone e entrega áudio em XLR.', ports: [...P('in', 'rf'), ...P('out', 'xlr'), ...AC] },
  { id: 'mic-fio', cat: 'Áudio', icon: 'mic', img: 'audio/mic-dinamico', name: 'Microfone com fio (bastão)', price: 40, roles: ['mic', 'mic-wired'],
    desc: 'Microfone dinâmico com saída XLR. Não precisa de pilha.', ports: P('out', 'xlr') },
  { id: 'mic-amb', cat: 'Áudio', icon: 'mic', img: 'audio/mic-condensador', name: 'Microfone ambiente (condensador)', price: 70, roles: ['mic', 'mic-ambient'],
    desc: 'Capta palmas, risadas e o clima da plateia. Precisa de phantom power da interface ou mesa.', ports: P('out', 'xlr') },
  { id: 'pilhas', cat: 'Áudio', icon: 'battery', img: 'energia/pilhas-aa', name: 'Pilhas AA (par)', price: 10, roles: [],
    desc: 'Um par por microfone sem fio. Leve reserva.', ports: P('out', 'pilha') },
  { id: 'interface', cat: 'Áudio', icon: 'iface', img: 'audio/interface-audio', name: 'Interface de áudio 4 canais', price: 120, roles: [],
    desc: 'Recebe até 4 microfones (XLR) e entrega tudo no computador por USB.', ports: [...P('in', 'xlr', 4), ...P('out', 'usb'), ...AC] },
  { id: 'mesa-som', cat: 'Áudio', icon: 'mixer', img: 'audio/mesa-analogica', name: 'Mesa de som 8 canais', price: 200, roles: ['audio-mixer'],
    desc: 'Mixa até 8 entradas. A saída master leva a mixagem de programa (PGM) para o corte; a auxiliar manda o retorno para os fones ou o palco.',
    ports: [...P('in', 'xlr', 8),
      { id: 'out-xlr-1', dir: 'out', type: 'xlr', req: false, label: 'Master PGM' },
      { id: 'out-xlr-2', dir: 'out', type: 'xlr', req: false, label: 'Aux (retorno)' },
      ...P('out', 'usb'), ...AC] },
  { id: 'amp-fone', cat: 'Áudio', icon: 'iface', img: 'audio/distribuidor-audio', name: 'Amplificador de fones (4 saídas)', price: 60, roles: [],
    desc: 'Recebe a saída da mesa de som (XLR) e distribui o retorno para até 4 fones, cada um com volume próprio.', ports: [...P('in', 'xlr'), ...P('out', 'fone', 4), ...AC] },
  { id: 'fone', cat: 'Áudio', icon: 'mic', img: 'audio/fone-ouvido', name: 'Fone de ouvido fechado', price: 15, roles: ['headphone'],
    desc: 'Retorno do participante: ouve a si e aos outros. Fechado para o som não vazar no microfone.', ports: [...P('in', 'fone')] },

  // Rede
  { id: 'roteador', cat: 'Rede', icon: 'router', img: 'rede/roteador', name: 'Roteador', price: 60, roles: [],
    desc: 'Distribui a internet do local para vários equipamentos. LAN entra, WAN sai para o ponto do local.', ports: [...P('in', 'rj45', 4), ...P('out', 'rj45'), ...AC] },

  // Energia
  { id: 'regua', cat: 'Energia', icon: 'strip', img: 'energia/regua-energia', name: 'Régua de energia (4 tomadas)', price: 15, roles: [],
    desc: 'Multiplica uma tomada em quatro.', ports: [...P('in', 'ac', 1, true), ...P('out', 'ac', 4)] },

  // Suporte e equipe
  { id: 'tripe', cat: 'Suporte e equipe', icon: 'tripod', img: 'video/tripe-profissional', name: 'Tripé de vídeo', price: 50, roles: ['tripod'],
    desc: 'Um por câmera. Câmera na mão sem cinegrafista não existe.', ports: [] },
  { id: 'tripe-mic', cat: 'Suporte e equipe', icon: 'tripod', name: 'Tripé de microfone (pedestal)', price: 10, roles: ['mic-stand'],
    desc: 'Segura o microfone com fio na altura da boca e deixa as mãos livres para quem canta ou toca. Um por microfone com fio.', ports: [] },
  { id: 'operador', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Operador de corte (diária)', price: 600, roles: ['operator'],
    desc: 'Quem opera a mesa e o vMix no dia. Também entra no custo.', ports: [] },
  { id: 'cinegrafista', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Cinegrafista (diária)', price: 450, roles: ['camera-operator'],
    desc: 'Opera a câmera: segue a ação, reenquadra e ajusta foco e zoom. Sem cinegrafista, a câmera fica travada no tripé num plano só.', ports: [] },
  { id: 'tecnico-audio', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Técnico de áudio (diária)', price: 500, roles: ['audio-tech'],
    desc: 'Cuida da mesa ou interface de áudio, acerta o ganho de cada microfone e troca as pilhas dos sem fio durante o evento.', ports: [] },

  // Fixos do local (não aparecem no catálogo)
  { id: 'local-tomada', cat: 'Local', icon: 'outlet', img: 'energia/tomada-parede', name: 'Tomada do local', price: 0, roles: [], fixed: true,
    desc: 'O local libera só 3 tomadas perto da house mix.', ports: P('out', 'ac', 3) },
  { id: 'local-tomada-palco', cat: 'Local', icon: 'outlet', img: 'energia/tomada-parede', name: 'Tomadas do palco', price: 0, roles: [], fixed: true,
    desc: 'Tomadas na frente do palco. Equipamento longe da house mix pega energia aqui, sem puxar extensão de 25 m.', ports: P('out', 'ac', 4) },
  { id: 'local-internet', cat: 'Local', icon: 'globe', img: 'rede/ponto-de-rede', name: 'Internet do local', price: 0, roles: ['internet'], fixed: true,
    desc: 'Ponto de rede cabeada do local. A transmissão sai por aqui.', ports: P('in', 'rj45') },
  { id: 'local-mesa-pa', cat: 'Local', icon: 'mixer', img: 'audio/mesa-digital-16ch', name: 'Mesa de som do PA (técnico da igreja)', price: 0, roles: ['mic', 'pa-feed'], fixed: true,
    desc: 'Operada pelo técnico de som da igreja, que já microfonou banda e pastor. Peça uma mixagem numa saída auxiliar (XLR) em vez de microfonar tudo de novo.', ports: P('out', 'xlr', 2) },
  { id: 'local-telao', cat: 'Local', icon: 'monitor', img: 'hdmi/monitor-hdmi-4k', name: 'Telão da igreja', price: 0, roles: ['screen'], fixed: true,
    desc: 'Projetor/TV do local, com entrada HDMI. Mostra o que chegar nela: o programa do corte ou as letras da projeção, conforme o briefing.', ports: P('in', 'hdmi') }
];

export const CATALOG = Object.fromEntries(EQUIPMENT.map(e => [e.id, e]));
