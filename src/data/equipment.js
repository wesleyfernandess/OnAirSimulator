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
  { id: 'amp-fone', cat: 'Áudio', icon: 'iface', img: 'audio/interface-audio', name: 'Amplificador de fones (4 saídas)', price: 60, roles: [],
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

  // --- Expansão de catálogo (lote 1, issue #26) ---
  // Vídeo: câmeras com conectividade diferente, monitores, gravação e switchers.
  { id: 'cam-mirrorless-pro', cat: 'Vídeo', icon: 'camera', img: 'video/camera-cinema', name: 'Câmera mirrorless profissional', price: 380, roles: ['camera', 'camera-mirrorless'],
    desc: 'Corpo com lente cambiável e saídas HDMI e SDI. A SDI permite levar a imagem longe da house mix sem conversor.', ports: [...P('in', 'lente', 1, true), ...P('out', 'hdmi'), ...P('out', 'sdi'), ...AC] },
  { id: 'cam-cinema', cat: 'Vídeo', icon: 'camera', img: 'video/camera-cinema', name: 'Câmera cinematográfica', price: 550, roles: ['camera', 'camera-cinema'],
    desc: 'Câmera de cinema com lente intercambiável e duas saídas SDI, além de HDMI. Boa para show e entrevista com fundo desfocado.', ports: [...P('in', 'lente', 1, true), ...P('out', 'sdi', 2), ...P('out', 'hdmi'), ...AC] },
  { id: 'cam-broadcast', cat: 'Vídeo', icon: 'camera', img: 'video/camera-broadcast', name: 'Câmera broadcast de ombro', price: 650, roles: ['camera', 'camera-broadcast'],
    desc: 'Câmera de ENG/broadcast com duas saídas SDI e uma HDMI. Feita para operar no ombro e aguentar evento longo.', ports: [...P('out', 'sdi', 2), ...P('out', 'hdmi'), ...AC] },
  { id: 'cam-ptz', cat: 'Vídeo', icon: 'camera', img: 'video/camera-ptz', name: 'Câmera PTZ', price: 450, roles: ['camera', 'camera-ptz'],
    desc: 'Câmera robótica com pan, tilt e zoom. Nesta versão ela sai por SDI/HDMI; NDI e PoE ainda não são simulados.', ports: [...P('out', 'sdi'), ...P('out', 'hdmi'), ...AC] },
  { id: 'cam-pov', cat: 'Vídeo', icon: 'camera', img: 'tv/camera-portatil', name: 'Câmera compacta POV', price: 120, roles: ['camera', 'camera-pov'],
    desc: 'Câmera pequena para ângulo inusitado, como o pé do palco ou o teclado do músico. Só tem saída HDMI.', ports: [...P('out', 'hdmi'), ...AC] },
  { id: 'monitor-sdi', cat: 'Vídeo', icon: 'monitor', img: 'video/monitor-profissional', name: 'Monitor SDI', price: 90, roles: ['monitor'],
    desc: 'Monitor com entrada SDI. Útil quando o corte é uma mesa SDI e não sobra saída HDMI.', ports: [...P('in', 'sdi'), ...AC] },
  { id: 'monitor-multiview', cat: 'Vídeo', icon: 'monitor', img: 'video/monitor-multiview', name: 'Monitor multiview 4× SDI', price: 220, roles: ['monitor'],
    desc: 'Mostra o programa e as fontes numa tela só. No jogo, ligue a saída do corte nela; as entradas SDI extras são didáticas.', ports: [...P('in', 'sdi', 4), ...P('in', 'hdmi'), ...AC] },
  { id: 'gravador-sdi', cat: 'Vídeo', icon: 'card', img: 'video/gravador-video', name: 'Gravador SDI/HDMI', price: 180, roles: ['recorder'],
    desc: 'Grava o programa em cartão ou SSD. Fica fora do caminho da live: se a transmissão cair, a gravação continua.', ports: [...P('in', 'sdi'), ...P('in', 'hdmi'), ...AC] },
  { id: 'servidor-playback', cat: 'Vídeo', icon: 'pc', img: 'tv/servidor-playout', name: 'Servidor de playback', price: 400, roles: ['playback'],
    desc: 'Roda vinhetas, vídeos e cartelas sem travar no meio do programa. Tem duas saídas HDMI; a rede de controle não carrega programa.', ports: [...P('out', 'hdmi', 2), ...AC] },
  { id: 'switcher-sdi', cat: 'Vídeo', icon: 'switcher', img: 'video/switcher-profissional-sdi', name: 'Mesa de corte 8× SDI', price: 700, roles: ['mixer'],
    desc: 'Corta até 8 fontes SDI e recebe áudio XLR. É o padrão de broadcast para câmeras longe da régie.', ports: [...P('in', 'sdi', 8), ...P('out', 'sdi', 2), ...P('in', 'xlr', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'switcher-hdmi-8', cat: 'Vídeo', icon: 'switcher', img: 'tv/switcher-hdmi', name: 'Mesa de corte 8× HDMI', price: 480, roles: ['mixer'],
    desc: 'Corta até 8 fontes HDMI de perto. Para câmera longe, continue usando SDI ou conversor.', ports: [...P('in', 'hdmi', 8), ...P('out', 'hdmi', 2), ...P('in', 'xlr', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'switcher-hibrido', cat: 'Vídeo', icon: 'switcher', img: 'video/switcher-profissional-sdi', name: 'Mesa de corte híbrida', price: 900, roles: ['mixer'],
    desc: 'Aceita HDMI e SDI no mesmo equipamento. Resolve produções que misturam câmera de celular, PTZ e broadcast.', ports: [...P('in', 'hdmi', 4), ...P('in', 'sdi', 4), ...P('out', 'hdmi', 2), ...P('out', 'sdi', 2), ...P('in', 'xlr', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'switcher-encoder', cat: 'Vídeo', icon: 'switcher', img: 'video/switcher-video-hdmi', name: 'Mesa de corte com encoder integrado', price: 380, roles: ['mixer'],
    desc: 'Corta 4 fontes HDMI, recebe áudio XLR e transmite no mesmo aparelho. Se ele reiniciar, a live cai junto: produção grande separa corte e encoder.', ports: [...P('in', 'hdmi', 4), ...P('in', 'xlr', 2), ...P('out', 'hdmi'), ...P('out', 'usb'), ...P('out', 'rj45'), ...AC] },
  { id: 'teleprompter', cat: 'Vídeo', icon: 'monitor', img: 'video/teleprompter', name: 'Teleprompter', price: 120, roles: ['prompter'],
    desc: 'Mostra o texto para quem apresenta olhar para a lente. Recebe a imagem do computador por HDMI.', ports: [...P('in', 'hdmi'), ...AC] },
  { id: 'gerador-caracteres', cat: 'Vídeo', icon: 'pc', img: 'tv/gerador-caracteres', name: 'Gerador de caracteres (GC)', price: 280, roles: ['graphics'],
    desc: 'Gera tarjas com nome, cargo e placar. A saída HDMI entra no corte como mais uma fonte de vídeo.', ports: [...P('out', 'hdmi'), ...AC] },
  { id: 'servidor-replay', cat: 'Vídeo', icon: 'pc', img: 'tv/controlador-replay', name: 'Servidor de replay', price: 500, roles: ['replay'],
    desc: 'Grava as câmeras e reproduz o lance em slow motion. Recebe SDI e devolve o replay para o corte.', ports: [...P('in', 'sdi', 2), ...P('out', 'sdi'), ...P('out', 'hdmi'), ...AC] },
  { id: 'matriz-hdmi', cat: 'Vídeo', icon: 'switcher', img: 'hdmi/matriz-hdmi', name: 'Matriz HDMI 4×4', price: 350, roles: [],
    desc: 'Recebe 4 entradas HDMI e distribui para 4 saídas. No jogo o roteamento é simplificado: não há memória de crosspoint.', ports: [...P('in', 'hdmi', 4), ...P('out', 'hdmi', 4), ...AC] },
  { id: 'switch-hdmi', cat: 'Vídeo', icon: 'switch', img: 'hdmi/switch-hdmi-4x1', name: 'Seletor HDMI 4×1', price: 120, roles: [],
    desc: 'Escolhe uma entre 4 fontes HDMI para uma saída. Não mixa nem corta com transição: só troca a fonte.', ports: [...P('in', 'hdmi', 4), ...P('out', 'hdmi'), ...AC] },

  // Áudio: microfones por aplicação, sem fio, mesas digitais e retorno.
  { id: 'mic-lapela', cat: 'Áudio', icon: 'mic', img: 'audio/microfone-lapela', name: 'Microfone de lapela com fio', price: 55, roles: ['mic', 'mic-wired', 'mic-lapel'],
    desc: 'Prende na roupa e deixa as mãos livres. Bom para apresentador que anda no palco sem microfone na mão.', ports: P('out', 'xlr') },
  { id: 'mic-headset', cat: 'Áudio', icon: 'mic', img: 'audio/headset-mic', name: 'Microfone headset', price: 65, roles: ['mic', 'mic-wired', 'mic-headset'],
    desc: 'Fica preso na cabeça, com a cápsula perto da boca. Indicado para aula, webinar e quem precisa digitar enquanto fala.', ports: P('out', 'xlr') },
  { id: 'mic-shotgun', cat: 'Áudio', icon: 'mic', img: 'audio/mic-shotgun', name: 'Microfone shotgun', price: 85, roles: ['mic', 'mic-wired', 'mic-shotgun'],
    desc: 'Capta som num feixe estreito e rejeita o que está fora. Use para pegar uma fala específica sem o barulho da plateia.', ports: P('out', 'xlr') },
  { id: 'mic-pulpito', cat: 'Áudio', icon: 'mic', img: 'audio/mic-condensador', name: 'Microfone de púlpito', price: 60, roles: ['mic', 'mic-wired', 'mic-podium'],
    desc: 'Microfone fixo no púlpito, apontado para quem discursa. Não sai do lugar e não depende de pilha.', ports: P('out', 'xlr') },
  { id: 'tx-bodypack', cat: 'Áudio', icon: 'mic', img: 'sem-fio/transmissor-beltpack', name: 'Transmissor bodypack', price: 95, roles: ['mic', 'mic-wireless', 'mic-bodypack'],
    desc: 'Recebe a lapela ou o headset por XLR e transmite por RF. Precisa de pilha e de um receptor pareado.', ports: [...P('in', 'pilha', 1, true), ...P('in', 'xlr'), ...P('out', 'rf')] },
  { id: 'rx-4ch', cat: 'Áudio', icon: 'receiver', img: 'sem-fio/receptor-sem-fio-4ch', name: 'Receptor sem fio 4 canais', price: 220, roles: [],
    desc: 'Recebe até quatro transmissores e entrega uma saída XLR por canal. Um receptor atende vários microfones; cada um precisa do seu transmissor.', ports: [...P('in', 'rf', 4), ...P('out', 'xlr', 4), ...AC] },
  { id: 'mesa-digital-16', cat: 'Áudio', icon: 'mixer', img: 'audio/mesa-digital-16ch', name: 'Mesa digital 16 canais', price: 480, roles: ['audio-mixer'],
    desc: 'Mixa 16 canais com memória de cena e saída USB multicanal. Para podcast, culto e eventos com muitos microfones.', ports: [...P('in', 'xlr', 16), ...P('out', 'xlr', 4), ...P('out', 'usb'), ...AC] },
  { id: 'mesa-digital-32', cat: 'Áudio', icon: 'mixer', img: 'audio/mesa-digital-48ch', name: 'Mesa digital 32 canais', price: 850, roles: ['audio-mixer'],
    desc: 'Mesa de porte profissional para banda, debate e produção com muitos canais. Cada entrada tem ganho e processamento próprios.', ports: [...P('in', 'xlr', 32), ...P('out', 'xlr', 6), ...P('out', 'usb'), ...AC] },
  { id: 'interface-8', cat: 'Áudio', icon: 'iface', img: 'audio/interface-audio', name: 'Interface de áudio 8 canais', price: 280, roles: [],
    desc: 'Digitaliza até 8 microfones e entrega tudo num cabo USB. Não mixa: quem ajusta o volume é o software.', ports: [...P('in', 'xlr', 8), ...P('out', 'usb'), ...AC] },
  { id: 'caixa-ativa', cat: 'Áudio', icon: 'speaker', img: 'audio/caixa-ativa', name: 'Caixa ativa', price: 260, roles: ['pa-speaker'],
    desc: 'Caixa com amplificador embutido: recebe linha XLR e toca. Para o PA do evento e para a plateia ouvir.', ports: [...P('in', 'xlr'), ...AC] },
  { id: 'subwoofer', cat: 'Áudio', icon: 'speaker', img: 'audio/subwoofer', name: 'Subwoofer ativo', price: 300, roles: ['pa-speaker'],
    desc: 'Reforça os graves da banda e da trilha. Sem ele, o som fica fino e sem impacto no PA.', ports: [...P('in', 'xlr'), ...AC] },
  { id: 'monitor-palco', cat: 'Áudio', icon: 'speaker', img: 'audio/monitor-palco', name: 'Monitor de palco', price: 130, roles: ['stage-monitor'],
    desc: 'Caixa virada para o artista, para ele ouvir a própria voz e a banda. Recebe uma saída auxiliar da mesa.', ports: [...P('in', 'xlr'), ...AC] },
  { id: 'sistema-in-ear', cat: 'Áudio', icon: 'iface', img: 'audio/sistema-in-ear', name: 'Transmissor in-ear', price: 350, roles: ['iem-tx'],
    desc: 'Manda o retorno sem fio para um receptor de ouvido por artista. Para vários artistas, use um transmissor por pessoa.', ports: [...P('in', 'xlr'), ...P('out', 'rf'), ...AC] },
  { id: 'receptor-iem', cat: 'Áudio', icon: 'mic', img: 'sem-fio/monitor-retorno-iem', name: 'Receptor in-ear', price: 180, roles: ['headphone'],
    desc: 'Recebe o retorno do transmissor in-ear e toca no ouvido do artista. Precisa de pilha e de estar pareado.', ports: [...P('in', 'rf'), ...P('in', 'pilha', 1, true)] },

  // Computadores e transmissão.
  { id: 'workstation', cat: 'Computadores', icon: 'pc', img: 'computadores/computador', name: 'Workstation de produção', price: 650, roles: ['mixer', 'playback'],
    desc: 'Computador parrudo para vMix/OBS com 3 slots PCIe e 4 USB. Aguenta várias capturas e gravação ao mesmo tempo.', ports: [...P('in', 'pcie', 3), ...P('in', 'usb', 4), ...P('out', 'hdmi', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'notebook-producao', cat: 'Computadores', icon: 'laptop', img: 'computadores/notebook', name: 'Notebook de produção', price: 420, roles: ['mixer', 'playback'],
    desc: 'Notebook com USB, HDMI e rede para produções menores. Cuidado com o calor e a bateria em evento longo.', ports: [...P('in', 'usb', 3), ...P('out', 'hdmi'), ...P('out', 'rj45'), ...AC] },
  { id: 'encoder-hdmi', cat: 'Computadores', icon: 'conv', img: 'hdmi/encoder-streaming', name: 'Encoder HDMI', price: 300, roles: ['encoder'],
    desc: 'Recebe o programa em HDMI e transmite pela rede sem depender do computador de corte. Se o corte reiniciar, a live continua.', ports: [...P('in', 'hdmi'), ...P('out', 'rj45'), ...AC] },
  { id: 'encoder-sdi', cat: 'Computadores', icon: 'conv', img: 'hdmi/encoder-streaming', name: 'Encoder SDI', price: 350, roles: ['encoder'],
    desc: 'Versão SDI do encoder, para quem já trabalha com mesa de corte broadcast. Entra na rede e vai para a internet.', ports: [...P('in', 'sdi'), ...P('out', 'rj45'), ...AC] },
  { id: 'modem-4g', cat: 'Computadores', icon: 'router', img: 'rede/roteador', name: 'Modem 4G alternativo', price: 180, roles: ['internet'],
    desc: 'Link de internet alternativo por 4G. O motor trata cada fonte de internet como caminho válido; redundância automática ainda não é simulada.', ports: [...P('in', 'rj45'), ...AC] },
  { id: 'switch-rede', cat: 'Rede', icon: 'router', img: 'rede/ponto-de-rede', name: 'Switch de rede 8 portas', price: 120, roles: [],
    desc: 'Recebe até 4 equipamentos de rede e entrega um único uplink para o ponto do local. É assim que o motor representa um switch.', ports: [...P('in', 'rj45', 4), ...P('out', 'rj45'), ...AC] },

  // Suporte e equipe.
  { id: 'pedestal', cat: 'Suporte e equipe', icon: 'tripod', img: 'tv/pedestal-estudio', name: 'Pedestal de estúdio', price: 140, roles: ['tripod'],
    desc: 'Pedestal pesado para câmera de estúdio, com movimento suave de pan e tilt. Conta como tripé para uma câmera.', ports: [] },
  { id: 'monope', cat: 'Suporte e equipe', icon: 'tripod', img: 'video/tripe-profissional', name: 'Monopé', price: 35, roles: ['tripod'],
    desc: 'Apoio de uma perna só: ocupa pouco espaço e é rápido de reposicionar, mas não fica sozinho em pé.', ports: [] },
  { id: 'gimbal', cat: 'Suporte e equipe', icon: 'tripod', img: 'video/rig-camera', name: 'Gimbal', price: 90, roles: ['tripod'],
    desc: 'Estabiliza a câmera em movimento. Serve para cobertura andando, mas cansa o operador em evento longo.', ports: [] },
  { id: 'operador-replay', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Operador de replay (diária)', price: 500, roles: ['operator-replay'],
    desc: 'Escolhe e executa os replays durante o jogo. Sem essa pessoa, o servidor de replay fica parado.', ports: [] },
  { id: 'operador-gc', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Operador de GC (diária)', price: 450, roles: ['operator-gc'],
    desc: 'Digita nomes, cargos e placares no gerador de caracteres. Um erro de digitação vai ao ar na hora.', ports: [] },
  { id: 'tecnico-video', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Técnico de vídeo (diária)', price: 450, roles: ['video-tech'],
    desc: 'Cuida de conversores, cabos, energia e monitoração. É quem resolve o problema antes de virar tela preta.', ports: [] },
  { id: 'coordenador', cat: 'Suporte e equipe', icon: 'person', img: 'equipe/operador', name: 'Coordenador técnico (diária)', price: 700, roles: ['coordinator'],
    desc: 'Comanda a equipe e fala com o cliente. Em produção grande, alguém precisa tomar decisão sem parar o evento.', ports: [] },

  // --- Lote de homologação P1-001: distribuição de sinal e captura ---
  // Cada item adiciona uma combinação de portas que ainda não existia, sem substituir função antiga.
  { id: 'dist-audio', cat: 'Áudio', icon: 'conv', img: 'audio/distribuidor-audio', name: 'Distribuidor de áudio 1 → 4', price: 70, roles: [],
    desc: 'Copia uma saída XLR para até quatro destinos ao mesmo tempo, como mesa do PA, transmissão, gravador e retorno. Uma saída só liga num lugar; para o mesmo áudio em vários, distribua.', ports: [...P('in', 'xlr'), ...P('out', 'xlr', 4), ...AC] },
  { id: 'gravador-audio', cat: 'Áudio', icon: 'card', img: 'audio/gravador-audio-rack', name: 'Gravador de áudio 2 canais', price: 180, roles: ['audio-recorder'],
    desc: 'Grava a mixagem em cartão ou SSD, fora do caminho da transmissão. Se a live cair, o áudio do evento continua salvo para conferência e backup.', ports: [...P('in', 'xlr', 2), ...AC] },

  { id: 'da-sdi', cat: 'Vídeo', icon: 'conv', img: 'hdmi/distribuidor-hdmi', name: 'Distribuidor SDI 1 → 4', price: 110, roles: [],
    desc: 'Copia uma saída SDI para até quatro destinos de uma vez: corte, monitor, gravador e retorno. Uma saída de câmera só liga num lugar; para o mesmo sinal em vários, distribua.', ports: [...P('in', 'sdi'), ...P('out', 'sdi', 4), ...AC] },
  { id: 'monitor-campo', cat: 'Vídeo', icon: 'monitor', img: 'video/monitor-campo', name: 'Monitor de campo 7"', price: 80, roles: ['monitor'],
    desc: 'Monitor pequeno preso na câmera para o operador ver o enquadramento. Funciona a pilha, então não precisa de tomada no meio do salão.', ports: [...P('in', 'hdmi'), ...P('in', 'pilha', 1, true)] },
  { id: 'captura-sdi-usb', cat: 'Vídeo', icon: 'conv', img: 'video/captura-externa-usb', name: 'Captura SDI → USB', price: 90, roles: [],
    desc: 'Transforma uma câmera SDI numa entrada USB para o notebook. Use quando o computador não tem slot PCIe para uma placa de captura.', ports: [...P('in', 'sdi'), ...P('out', 'usb')] },

  // --- Lote de homologação P1-004: utilidades de áudio diretas ---
  // O distribuidor (dist-audio) e o amp de fones de 4 saídas (amp-fone) já existiam;
  // cada item abaixo é uma combinação de portas nova, sem clonar esses dois.
  { id: 'splitter-mic', cat: 'Áudio', icon: 'conv', img: 'audio/patch-bay', name: 'Splitter de microfone passivo (1 → 2)', price: 45, roles: [],
    desc: 'Divide um microfone em dois caminhos iguais, por exemplo a mesa do PA e a gravação. É passivo: não precisa de energia e não altera o som.', ports: [...P('in', 'xlr'), ...P('out', 'xlr', 2)] },
  { id: 'stagebox-analogico', cat: 'Áudio', icon: 'iface', img: 'audio/stage-box', name: 'Stagebox analógico 8 canais', price: 160, roles: ['stagebox'],
    desc: 'Recolhe até 8 microfones no palco e leva os canais para a mesa por um snake. Evita puxar um XLR por microfone até a régie. No jogo, as duas saídas representam os grupos do snake.', ports: [...P('in', 'xlr', 8), ...P('out', 'xlr', 2), ...AC] },
  { id: 'ifb-tx', cat: 'Áudio', icon: 'receiver', img: 'sem-fio/central-intercom-sem-fio', name: 'Estação transmissora IFB', price: 240, roles: ['ifb-tx'],
    desc: 'Leva o programa e o talkback por rádio até o ponto de ouvido de quem apresenta. Recebe o programa e a fala do operador em XLR e transmite por RF.', ports: [...P('in', 'xlr', 2), ...P('out', 'rf'), ...AC] },
  { id: 'ifb-rx', cat: 'Áudio', icon: 'receiver', img: 'sem-fio/beltpack-intercom', name: 'Receptor IFB de cinto', price: 120, roles: ['headphone'],
    desc: 'Recebe o retorno IFB por rádio e toca no fone de ouvido do apresentador. Trabalha a pilha e precisa estar pareado com a estação IFB.', ports: [...P('in', 'rf'), ...P('in', 'pilha', 1, true), ...P('out', 'fone')] },
  { id: 'amp-fone-rack', cat: 'Áudio', icon: 'iface', img: 'audio/amplificador', name: 'Amplificador de fones de rack (8 saídas)', price: 140, roles: [],
    desc: 'Versão de rack com duas entradas e oito saídas de fone, para dar retorno a uma equipe maior. O amplificador de 4 saídas continua no catálogo para montagens pequenas.', ports: [...P('in', 'xlr', 2), ...P('out', 'fone', 8), ...AC] },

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
