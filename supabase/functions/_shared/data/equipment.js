import { PORTS } from './ports.js';
import { classify } from './taxonomy.js';
import { EXTRA_EQUIPMENT_A } from './equipment-extra-a.js';
import { EXTRA_EQUIPMENT_B } from './equipment-extra-b.js';
import { EXTRA_EQUIPMENT_C } from './equipment-extra-c.js';
import { EQUIPMENT_ART } from './equipment-art.js';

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
// `power`/`consumption` = consumo declarado em VA (estimativa didática, NÃO usado para
// ligar/desligar equipamentos). `capacityVa` = capacidade de fontes (tomada, nobreak, gerador).
// Equipamento sem consumo declarado não recebe valor inventado: powerBudget() lista em `unknown`.
export const CATEGORIES = ['Vídeo', 'Computadores', 'Áudio', 'Rede', 'Energia', 'Suporte e equipe', 'Iluminação'];

export const EQUIPMENT = [
  // Vídeo
  { id: 'cam-fixa', cat: 'Vídeo', icon: 'camera', img: 'video/camcorder', name: 'Câmera de lente fixa', price: 300, power: 35, roles: ['camera'],
    desc: 'Camcorder com zoom embutido. Tem saída SDI e HDMI.', ports: [...P('out', 'sdi'), ...P('out', 'hdmi'), ...AC] },
  { id: 'cam-mirrorless', cat: 'Vídeo', icon: 'camera', img: 'video/camera-mirrorless', name: 'Câmera mirrorless (corpo)', price: 220, roles: ['camera'],
    desc: 'Lente cambiável: precisa de uma lente. Só tem saída HDMI. Use fonte (dummy battery) para eventos longos.', ports: [...P('in', 'lente', 1, true), ...P('out', 'hdmi'), ...AC] },
  { id: 'lente', cat: 'Vídeo', icon: 'lens', img: 'video/lente-video', name: 'Lente zoom 24-70', price: 120, roles: [],
    desc: 'Lente para câmera mirrorless ou DSLR.', ports: P('out', 'lente') },
  { id: 'conv-hdmi-sdi', cat: 'Vídeo', icon: 'conv', img: 'hdmi/conversor-hdmi-sdi', name: 'Conversor HDMI → SDI', price: 60, roles: ['converter'],
    desc: 'Transforma HDMI em SDI para correr cabo longo até a house mix.', ports: [...P('in', 'hdmi'), ...P('out', 'sdi'), ...AC] },
  { id: 'conv-sdi-hdmi', cat: 'Vídeo', icon: 'conv', img: 'video/conversor-sdi-hdmi', name: 'Conversor SDI → HDMI', price: 60, roles: ['converter'],
    desc: 'Transforma SDI em HDMI, por exemplo para um monitor ou mesa HDMI.', ports: [...P('in', 'sdi'), ...P('out', 'hdmi'), ...AC] },
  { id: 'cap-sdi', cat: 'Vídeo', icon: 'card', img: 'video/placa-captura-pcie', name: 'Placa de captura PCIe 4× SDI', price: 200, roles: ['capture'],
    desc: 'Vai dentro do computador e recebe até 4 câmeras SDI.', ports: [...P('in', 'sdi', 4), ...P('out', 'pcie')] },
  { id: 'cap-hdmi', cat: 'Vídeo', icon: 'card', img: 'video/placa-captura-pcie', name: 'Placa de captura PCIe 4× HDMI', price: 180, roles: ['capture'],
    desc: 'Vai dentro do computador e recebe até 4 fontes HDMI.', ports: [...P('in', 'hdmi', 4), ...P('out', 'pcie')] },
  { id: 'cap-usb', cat: 'Vídeo', icon: 'conv', img: 'hdmi/captura-hdmi-usb', name: 'Captura USB 1× HDMI', price: 40, roles: ['capture'],
    desc: 'Captura externa simples: uma entrada HDMI, liga no USB do computador.', ports: [...P('in', 'hdmi'), ...P('out', 'usb')] },
  { id: 'switcher', cat: 'Vídeo', icon: 'switcher', img: 'video/switcher-video-hdmi', name: 'Mesa de corte 4× HDMI', price: 250, power: 120, roles: ['mixer'],
    desc: 'Switcher de hardware: corta 4 fontes HDMI, recebe áudio e transmite direto pela rede.', ports: [...P('in', 'hdmi', 4), ...P('in', 'xlr', 2), ...P('out', 'hdmi'), ...P('out', 'rj45'), ...P('out', 'usb'), ...AC] },
  { id: 'monitor', cat: 'Vídeo', icon: 'monitor', img: 'video/monitor-profissional', name: 'Monitor 24"', price: 60, power: 60, roles: ['monitor'],
    desc: 'Para o operador ver o multiview (todas as fontes + preview + program).', ports: [...P('in', 'hdmi'), ...AC] },
  { id: 'dist-hdmi', cat: 'Vídeo', icon: 'conv', img: 'hdmi/splitter-hdmi-1x4', name: 'Distribuidor HDMI 1 → 4', price: 40, roles: ['distributor'],
    desc: 'Copia uma fonte HDMI para até 4 destinos ao mesmo tempo, como telão, TV de retorno e corte. Uma saída de vídeo só liga num lugar; para mandar a mesma imagem para vários, distribua.', ports: [...P('in', 'hdmi'), ...P('out', 'hdmi', 4), ...AC] },
  { id: 'tv-retorno', cat: 'Vídeo', icon: 'monitor', img: 'tv/monitor-programa', name: 'TV de retorno (palco)', price: 50, roles: ['return-tv'],
    desc: 'Fica no chão do palco virada para quem está se apresentando. Uma com as letras da projeção ajuda banda e pastor; outra com o programa mostra o que está indo ao ar.', ports: [...P('in', 'hdmi'), ...AC] },

  // Computadores
  { id: 'pc', cat: 'Computadores', icon: 'pc', img: 'computadores/computador', name: 'Computador de produção (vMix)', price: 350, power: 350, roles: ['mixer', 'playback'],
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
    desc: 'Recebe até 4 microfones (XLR), fornece phantom power para condensadores e entrega tudo no computador por USB.', ports: [...P('in', 'xlr', 4), ...P('out', 'phantom', 2), ...P('out', 'usb'), ...AC] },
  { id: 'mesa-som', cat: 'Áudio', icon: 'mixer', img: 'audio/mesa-analogica', name: 'Mesa de som 8 canais', price: 200, roles: ['audio-mixer'],
    desc: 'Mixa até 8 entradas. A saída master leva a mixagem de programa (PGM) para o corte; a auxiliar manda o retorno para os fones ou o palco. Também fornece phantom power para microfones condensadores.',
    ports: [...P('in', 'xlr', 8),
      { id: 'out-xlr-1', dir: 'out', type: 'xlr', req: false, label: 'Master PGM' },
      { id: 'out-xlr-2', dir: 'out', type: 'xlr', req: false, label: 'Aux (retorno)' },
      ...P('out', 'phantom', 2),
      ...P('out', 'usb'), ...AC] },
  { id: 'amp-fone', cat: 'Áudio', icon: 'iface', img: 'audio/interface-audio', name: 'Amplificador de fones (4 saídas)', price: 60, roles: [],
    desc: 'Recebe a saída da mesa de som (XLR) e distribui o retorno para até 4 fones, cada um com volume próprio.', ports: [...P('in', 'xlr'), ...P('out', 'fone', 4), ...AC] },
  { id: 'fone', cat: 'Áudio', icon: 'mic', img: 'audio/fone-ouvido', name: 'Fone de ouvido fechado', price: 15, roles: ['headphone'],
    desc: 'Retorno do participante: ouve a si e aos outros. Fechado para o som não vazar no microfone.', ports: [...P('in', 'fone')] },

  // Rede
  { id: 'roteador', cat: 'Rede', icon: 'router', img: 'rede/roteador', name: 'Roteador', price: 60, power: 15, roles: [],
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
    desc: 'Corta até 8 fontes SDI e recebe áudio XLR. É o padrão de broadcast para câmeras longe da house mix. Também envia controle PTZ para as câmeras robóticas.',
    ports: [...P('in', 'sdi', 8), ...P('out', 'sdi', 2), ...P('in', 'xlr', 2), ...P('out', 'rj45'), ...P('out', 'ctrl'), ...AC] },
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
  { id: 'encoder-hdmi', cat: 'Computadores', icon: 'conv', img: 'hdmi/encoder-streaming', name: 'Encoder HDMI', price: 300, power: 40, roles: ['encoder'],
    desc: 'Recebe o programa em HDMI e transmite pela rede sem depender do computador de corte. Se o corte reiniciar, a live continua.', ports: [...P('in', 'hdmi'), ...P('out', 'rj45'), ...AC] },
  { id: 'encoder-sdi', cat: 'Computadores', icon: 'conv', img: 'hdmi/encoder-streaming', name: 'Encoder SDI', price: 350, roles: ['encoder'],
    desc: 'Versão SDI do encoder, para quem já trabalha com mesa de corte broadcast. Entra na rede e vai para a internet.', ports: [...P('in', 'sdi'), ...P('out', 'rj45'), ...AC] },
  { id: 'modem-4g', cat: 'Computadores', icon: 'router', img: 'rede/roteador', name: 'Modem 4G alternativo', price: 180, roles: ['internet'],
    desc: 'Link de internet alternativo por 4G. O motor trata cada fonte de internet como caminho válido; redundância automática ainda não é simulada.', ports: [...P('in', 'rj45'), ...AC] },
  { id: 'switch-rede', cat: 'Rede', icon: 'router', img: 'rede/ponto-de-rede', name: 'Switch de rede 8 portas', price: 120, power: 25, roles: [],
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

  { id: 'da-sdi', cat: 'Vídeo', icon: 'conv', img: 'hdmi/distribuidor-hdmi', name: 'Distribuidor SDI 1 → 4', price: 110, roles: ['distributor'],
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
    desc: 'Recolhe até 8 microfones no palco e leva os canais para a mesa por um snake. Evita puxar um XLR por microfone até a house mix. No jogo, as duas saídas representam os grupos do snake.', ports: [...P('in', 'xlr', 8), ...P('out', 'xlr', 2), ...AC] },
  { id: 'ifb-tx', cat: 'Áudio', icon: 'receiver', img: 'sem-fio/central-intercom-sem-fio', name: 'Estação transmissora IFB', price: 240, roles: ['ifb-tx'],
    desc: 'Leva o programa e o talkback por rádio até o ponto de ouvido de quem apresenta. Recebe o programa e a fala do operador em XLR e transmite por RF.', ports: [...P('in', 'xlr', 2), ...P('out', 'rf'), ...AC] },
  { id: 'ifb-rx', cat: 'Áudio', icon: 'receiver', img: 'sem-fio/beltpack-intercom', name: 'Receptor IFB de cinto', price: 120, roles: ['headphone'],
    desc: 'Beltpack de cinto que recebe o retorno IFB por rádio e toca no fone do apresentador. Também aceita o canal da central de intercom; trabalha a pilha e precisa estar pareado com a estação IFB.', ports: [...P('in', 'rf'), ...P('in', 'intercom'), ...P('in', 'pilha', 1, true), ...P('out', 'fone')] },
  { id: 'amp-fone-rack', cat: 'Áudio', icon: 'iface', img: 'audio/amplificador', name: 'Amplificador de fones de rack (8 saídas)', price: 140, roles: [],
    desc: 'Versão de rack com duas entradas e oito saídas de fone, para dar retorno a uma equipe maior. O amplificador de 4 saídas continua no catálogo para montagens pequenas.', ports: [...P('in', 'xlr', 2), ...P('out', 'fone', 8), ...AC] },

  // --- Variantes funcionais do catálogo (capacidade maior, mesma lógica de portas) ---
  // Sem imagem declarada de propósito: usam o ícone de traço até existir arte específica.
  { id: 'switcher-sdi-16', cat: 'Vídeo', icon: 'switcher', name: 'Mesa de corte 16× SDI', price: 1400, roles: ['mixer'],
    desc: 'Mesa de broadcast com 16 entradas SDI, duas saídas de programa e áudio XLR. Para eventos grandes, estúdios e múltiplas câmeras com replay e GC.', ports: [...P('in', 'sdi', 16), ...P('out', 'sdi', 2), ...P('in', 'xlr', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'cap-hdmi-8', cat: 'Vídeo', icon: 'card', name: 'Placa de captura PCIe 8× HDMI', price: 320, roles: ['capture'],
    desc: 'Recebe até 8 fontes HDMI num único slot PCIe. Para computadores de corte que precisam de muitas câmeras e fontes de jogo.', ports: [...P('in', 'hdmi', 8), ...P('out', 'pcie')] },
  { id: 'dist-hdmi-8', cat: 'Vídeo', icon: 'conv', name: 'Distribuidor HDMI 1 → 8', price: 80, roles: ['distributor'],
    desc: 'Copia uma fonte HDMI para até 8 destinos. Para alimentar vários monitores, TVs de retorno e gravadores sem perder a fonte original.', ports: [...P('in', 'hdmi'), ...P('out', 'hdmi', 8), ...AC] },
  { id: 'mesa-digital-48', cat: 'Áudio', icon: 'mixer', name: 'Mesa digital 48 canais', price: 1600, roles: ['audio-mixer'],
    desc: 'Mesa digital de grande porte, com 48 entradas XLR, duas saídas master e USB. Para bandas, congressos e produções com muitos microfones.', ports: [...P('in', 'xlr', 48), { id: 'out-xlr-1', dir: 'out', type: 'xlr', req: false, label: 'Master PGM' }, { id: 'out-xlr-2', dir: 'out', type: 'xlr', req: false, label: 'Aux (retorno)' }, ...P('out', 'usb'), ...AC] },
  { id: 'switch-rede-16', cat: 'Rede', icon: 'router', name: 'Switch de rede 16 portas', price: 220, roles: [],
    desc: 'Distribui a rede cabeada para 16 equipamentos, com 4 uplinks. Para house mixs com computadores, encoders, câmeras IP e controladores.', ports: [...P('in', 'rj45', 16), ...P('out', 'rj45', 4), ...AC] },
  { id: 'nobreak', cat: 'Energia', icon: 'battery', name: 'Nobreak 1 kVA', price: 180, capacityVa: 1000, roles: [],
    desc: 'Passa a energia e distribui quatro tomadas. O motor valida o caminho elétrico; a autonomia real da bateria ainda não é simulada.', ports: [...P('in', 'ac', 1, true), ...P('out', 'ac', 4)] },
  { id: 'projetor', cat: 'Vídeo', icon: 'monitor', name: 'Projetor portátil', price: 350, roles: ['screen'],
    desc: 'Projeta o programa numa tela grande. Recebe HDMI e precisa de energia; para eventos em que o telão do local não basta.', ports: [...P('in', 'hdmi'), ...AC] },
  { id: 'painel-led', cat: 'Vídeo', icon: 'monitor', name: 'Painel LED modular', price: 900, roles: ['screen'],
    desc: 'Painel de LED para palco e eventos. Recebe HDMI e precisa de energia; a imagem é tratada como uma tela de programa.', ports: [...P('in', 'hdmi'), ...AC] },
  { id: 'rack-12u', cat: 'Suporte e equipe', icon: 'sandbox', name: 'Rack 12U', price: 120, roles: [],
    desc: 'Organiza equipamentos de house mix em altura padrão. Não carrega sinal; é estrutura de montagem e transporte.', ports: [] },
  { id: 'case-rack', cat: 'Suporte e equipe', icon: 'sandbox', name: 'Case para rack', price: 80, roles: [],
    desc: 'Protege o rack no transporte. Não carrega sinal; é estrutura de logística.', ports: [] },
  { id: 'gerador', cat: 'Energia', icon: 'battery', name: 'Gerador portátil', price: 450, capacityVa: 7000, roles: [],
    desc: 'Fonte de energia para locais sem tomada suficiente. Entrega quatro tomadas; o motor valida a alimentação, não o consumo de combustível.', ports: [...P('out', 'ac', 4)] },
  { id: 'dist-sdi-8', cat: 'Vídeo', icon: 'conv', name: 'Distribuidor SDI 1 → 8', price: 180, roles: ['distributor'],
    desc: 'Copia uma saída SDI para oito destinos, como monitores, gravadores e retornos. Para o mesmo sinal em muitos lugares.', ports: [...P('in', 'sdi'), ...P('out', 'sdi', 8), ...AC] },
  { id: 'cap-sdi-8', cat: 'Vídeo', icon: 'card', name: 'Placa de captura PCIe 8× SDI', price: 360, roles: ['capture'],
    desc: 'Recebe até oito câmeras SDI num único slot PCIe. Para computadores de corte com muitas fontes profissionais.', ports: [...P('in', 'sdi', 8), ...P('out', 'pcie')] },
  { id: 'switch-rede-24', cat: 'Rede', icon: 'router', name: 'Switch de rede 24 portas', price: 320, roles: [],
    desc: 'Rede cabeada para 24 equipamentos, com quatro uplinks. Para house mixs grandes com câmeras IP, computadores e encoders.', ports: [...P('in', 'rj45', 24), ...P('out', 'rj45', 4), ...AC] },
  { id: 'slider', cat: 'Suporte e equipe', icon: 'tripod', name: 'Slider de câmera', price: 180, roles: ['tripod'],
    desc: 'Trilho curto para movimento lateral suave. Conta como suporte de câmera no checklist.', ports: [] },
  { id: 'grua', cat: 'Suporte e equipe', icon: 'tripod', name: 'Grua de câmera', price: 600, roles: ['tripod'],
    desc: 'Braço para planos altos e movimentos amplos. Conta como suporte de câmera no checklist.', ports: [] },
  { id: 'suporte-monitor', cat: 'Suporte e equipe', icon: 'monitor', name: 'Suporte de monitor', price: 40, roles: [],
    desc: 'Braço ou pedestal para posicionar o monitor na house mix. Não carrega sinal; é apoio de montagem.', ports: [] },
  { id: 'truss', cat: 'Suporte e equipe', icon: 'sandbox', name: 'Truss 2 m', price: 120, roles: [],
    desc: 'Estrutura para pendurar luzes, painéis e suportes. Não carrega sinal; é estrutura de palco.', ports: [] },
  { id: 'tela-projecao', cat: 'Suporte e equipe', icon: 'monitor', name: 'Tela de projeção 3×2 m', price: 90, roles: [],
    desc: 'Tela passiva para o projetor. Não tem porta: a imagem chega pelo projetor, não pela tela.', ports: [] },
  { id: 'processadora-led', cat: 'Vídeo', icon: 'conv', name: 'Processadora LED', price: 700, roles: [],
    desc: 'Recebe HDMI, processa e entrega HDMI para o painel de LED. O motor valida o caminho, não o mapeamento de pixels.', ports: [...P('in', 'hdmi'), ...P('out', 'hdmi'), ...AC] },

  // --- Lote de variantes funcionais (lote 2): capacidade real, portas diferentes ---
  // Cada item muda a quantidade de entradas/saídas ou a combinação de portas; não é só uma cor nova.
  // Sem `img`: usam o ícone de traço até existir arte específica.
  { id: 'switcher-hdmi-12', cat: 'Vídeo', icon: 'switcher', name: 'Mesa de corte 12× HDMI', price: 900, roles: ['mixer'],
    desc: 'Corta até 12 fontes HDMI de perto, com duas saídas de programa e áudio XLR. Para salas de aula, estúdios pequenos e eventos com muitas fontes de computador.',
    ports: [...P('in', 'hdmi', 12), ...P('in', 'xlr', 2), ...P('out', 'hdmi', 2), ...P('out', 'rj45'), ...AC] },
  { id: 'switcher-sdi-24', cat: 'Vídeo', icon: 'switcher', name: 'Mesa de corte 24× SDI', price: 2000, roles: ['mixer'],
    desc: 'Mesa de broadcast com 24 entradas SDI e quatro saídas de programa. Para arenas, emissoras e produções com câmeras, replay e GC em muitos canais.',
    ports: [...P('in', 'sdi', 24), ...P('in', 'xlr', 2), ...P('out', 'sdi', 4), ...P('out', 'rj45'), ...AC] },
  { id: 'cap-hdmi-2', cat: 'Vídeo', icon: 'card', name: 'Placa de captura PCIe 2× HDMI', price: 120, roles: ['capture'],
    desc: 'Recebe duas fontes HDMI num slot PCIe. É a placa econômica para quem precisa de duas câmeras ou de computador + câmera no corte.',
    ports: [...P('in', 'hdmi', 2), ...P('out', 'pcie')] },
  { id: 'cap-sdi-2', cat: 'Vídeo', icon: 'card', name: 'Placa de captura PCIe 2× SDI', price: 140, roles: ['capture'],
    desc: 'Recebe duas câmeras SDI num slot PCIe. Para transmissão com duas câmeras longe da house mix, sem conversor na entrada.',
    ports: [...P('in', 'sdi', 2), ...P('out', 'pcie')] },
  { id: 'dist-hdmi-2', cat: 'Vídeo', icon: 'conv', name: 'Distribuidor HDMI 1 → 2', price: 30, roles: ['distributor'],
    desc: 'Copia uma fonte HDMI para dois destinos, como o corte e um monitor. Versão compacta do distribuidor de quatro saídas.',
    ports: [...P('in', 'hdmi'), ...P('out', 'hdmi', 2), ...AC] },
  { id: 'dist-sdi-16', cat: 'Vídeo', icon: 'conv', name: 'Distribuidor SDI 1 → 16', price: 300, roles: ['distributor'],
    desc: 'Copia uma saída SDI para dezesseis destinos: monitores, gravadores, retornos e outras house mixs. Para quando o mesmo sinal precisa chegar em muita gente.',
    ports: [...P('in', 'sdi'), ...P('out', 'sdi', 16), ...AC] },
  { id: 'monitor-4k', cat: 'Vídeo', icon: 'monitor', name: 'Monitor 4K 27"', price: 240, roles: ['monitor'],
    desc: 'Monitor grande com duas entradas HDMI e uma SDI para conferir detalhe de foco e texto no programa em 4K. Escolha a entrada que combina com a saída do corte.',
    ports: [...P('in', 'hdmi', 2), ...P('in', 'sdi'), ...AC] },
  { id: 'monitor-estudio', cat: 'Vídeo', icon: 'monitor', name: 'Monitor de estúdio 17"', price: 380, roles: ['monitor'],
    desc: 'Monitor de house mix com duas entradas SDI e uma HDMI. Permite alternar entre programa, preview e uma fonte extra sem trocar cabo.',
    ports: [...P('in', 'sdi', 2), ...P('in', 'hdmi'), ...AC] },
  { id: 'gravador-2ch', cat: 'Vídeo', icon: 'card', name: 'Gravador de programa 2 canais', price: 260, roles: ['recorder'],
    desc: 'Grava duas fontes SDI ou uma HDMI e devolve uma saída HDMI para monitoração. Grava fora do caminho da live para não perder o programa se a transmissão cair.',
    ports: [...P('in', 'sdi', 2), ...P('in', 'hdmi'), ...P('out', 'hdmi'), ...AC] },
  { id: 'servidor-replay-4', cat: 'Vídeo', icon: 'pc', name: 'Servidor de replay 4 câmeras', price: 900, roles: ['replay'],
    desc: 'Grava quatro câmeras SDI ao mesmo tempo e devolve dois canais de replay, em SDI e HDMI. Para esporte com mais de um ângulo de lance.',
    ports: [...P('in', 'sdi', 4), ...P('out', 'sdi', 2), ...P('out', 'hdmi'), ...AC] },
  { id: 'gerador-caracteres-2', cat: 'Vídeo', icon: 'pc', name: 'Gerador de caracteres 2 canais', price: 420, roles: ['graphics'],
    desc: 'Recebe o vídeo base em HDMI e devolve duas saídas HDMI e uma SDI com as tarjas: uma para o corte, outra para o telão e uma para gravação. Para placar e nome de entrevistado ao mesmo tempo.',
    ports: [...P('in', 'hdmi'), ...P('out', 'hdmi', 2), ...P('out', 'sdi'), ...AC] },
  { id: 'servidor-playback-4', cat: 'Vídeo', icon: 'pc', name: 'Servidor de playback 4 saídas', price: 650, roles: ['playback'],
    desc: 'Roda vinhetas em quatro saídas HDMI independentes: corte, telão, retorno e gravação. Cada saída pode mostrar um material diferente.',
    ports: [...P('out', 'hdmi', 4), ...AC] },

  { id: 'mesa-digital-12', cat: 'Áudio', icon: 'mixer', name: 'Mesa digital 12 canais', price: 380, roles: ['audio-mixer'],
    desc: 'Mesa digital compacta com 12 entradas XLR, memória de cena e duas saídas master. Para podcast, sala de aula e culto com banda pequena.',
    ports: [...P('in', 'xlr', 12), ...P('out', 'xlr', 2), ...P('out', 'usb'), ...AC] },
  { id: 'mesa-digital-24', cat: 'Áudio', icon: 'mixer', name: 'Mesa digital 24 canais', price: 700, roles: ['audio-mixer'],
    desc: 'Mesa digital intermediária com 24 entradas e quatro saídas XLR. Dá conta de banda, debate e congresso com vários microfones e retornos.',
    ports: [...P('in', 'xlr', 24), ...P('out', 'xlr', 4), ...P('out', 'usb'), ...AC] },
  { id: 'mesa-digital-64', cat: 'Áudio', icon: 'mixer', name: 'Mesa digital 64 canais', price: 2200, roles: ['audio-mixer'],
    desc: 'Mesa de grande porte com 64 entradas e oito saídas XLR. Para festival, orquestra e produção com palco, PA e transmissão em canais separados.',
    ports: [...P('in', 'xlr', 64), ...P('out', 'xlr', 8), ...P('out', 'usb'), ...AC] },
  { id: 'interface-2', cat: 'Áudio', icon: 'iface', name: 'Interface de áudio 2 canais', price: 70, roles: [],
    desc: 'Digitaliza dois microfones e entrega no computador por USB. Boa para entrevista e podcast simples; não mixa, quem ajusta é o software.',
    ports: [...P('in', 'xlr', 2), ...P('out', 'usb'), ...AC] },
  { id: 'interface-16', cat: 'Áudio', icon: 'iface', name: 'Interface de áudio 16 canais', price: 520, roles: [],
    desc: 'Recebe 16 microfones em XLR e entrega todos os canais num único USB. Para gravação multitrack de banda e congresso sem mesa digital.',
    ports: [...P('in', 'xlr', 16), ...P('out', 'usb'), ...AC] },
  { id: 'stagebox-16', cat: 'Áudio', icon: 'iface', name: 'Stagebox analógico 16 canais', price: 320, roles: ['stagebox'],
    desc: 'Recolhe 16 microfones no palco e leva os canais para a mesa em quatro grupos de snake. Reduz a quantidade de cabos atravessando o salão.',
    ports: [...P('in', 'xlr', 16), ...P('out', 'xlr', 4), ...AC] },
  { id: 'splitter-mic-3', cat: 'Áudio', icon: 'conv', name: 'Splitter de microfone passivo (1 → 3)', price: 55, roles: [],
    desc: 'Divide um microfone em três caminhos iguais, por exemplo mesa do PA, transmissão e gravação. É passivo: não precisa de energia e não altera o som.',
    ports: [...P('in', 'xlr'), ...P('out', 'xlr', 3)] },
  { id: 'di-passivo', cat: 'Áudio', icon: 'conv', name: 'Caixa DI passiva 2 canais', price: 60, roles: [],
    desc: 'Isola dois sinais de linha em XLR, sem energia, para evitar ruído e loop de terra entre palco e house mix. Passa o áudio sem colorir.',
    ports: [...P('in', 'xlr', 2), ...P('out', 'xlr', 2)] },
  { id: 'amp-palco', cat: 'Áudio', icon: 'speaker', name: 'Amplificador de potência 2 canais', price: 450, roles: ['pa-amp'],
    desc: 'Recebe a linha da mesa em XLR, amplifica e entrega dois canais para as caixas. No jogo, a saída amplificada é representada em XLR; o motor valida o caminho, não a potência.',
    ports: [...P('in', 'xlr', 2), ...P('out', 'xlr', 2), ...AC] },
  { id: 'caixa-ativa-12', cat: 'Áudio', icon: 'speaker', name: 'Caixa ativa 12" com link', price: 420, roles: ['pa-speaker'],
    desc: 'Caixa amplificada de 12 polegadas com saída de link XLR. Recebe a linha da mesa e repassa o mesmo áudio para uma segunda caixa, sem distribuidor.',
    ports: [...P('in', 'xlr'), ...P('out', 'xlr'), ...AC] },
  { id: 'sistema-in-ear-2', cat: 'Áudio', icon: 'iface', name: 'Transmissor in-ear 2 canais', price: 600, roles: ['iem-tx'],
    desc: 'Manda dois mixes de retorno diferentes por RF, um para cada artista. Para banda em que cada músico precisa ouvir uma mixagem própria.',
    ports: [...P('in', 'xlr', 2), ...P('out', 'rf', 2), ...AC] },

  { id: 'switch-rede-48', cat: 'Rede', icon: 'router', name: 'Switch de rede 48 portas', price: 650, roles: [],
    desc: 'Rede cabeada para 48 equipamentos, com quatro uplinks. Para emissora, arena e house mix com muitas câmeras IP, computadores e encoders.',
    ports: [...P('in', 'rj45', 48), ...P('out', 'rj45', 4), ...AC] },
  { id: 'decoder-hdmi', cat: 'Rede', icon: 'conv', name: 'Decoder de rede HDMI', price: 280, roles: ['decoder'],
    desc: 'Recebe um stream pela rede e devolve vídeo em HDMI para um monitor ou telão. É o caminho inverso do encoder, sem depender de computador no destino.',
    ports: [...P('in', 'rj45'), ...P('out', 'hdmi'), ...AC] },
  { id: 'decoder-sdi', cat: 'Rede', icon: 'conv', name: 'Decoder de rede SDI', price: 320, roles: ['decoder'],
    desc: 'Recebe o stream pela rede e devolve SDI para equipamentos broadcast. Útil para levar o programa a uma house mix ou a um monitor SDI distante.',
    ports: [...P('in', 'rj45'), ...P('out', 'sdi'), ...AC] },
  { id: 'modem-bonding', cat: 'Rede', icon: 'router', name: 'Roteador de bonding 2 links', price: 320, roles: ['internet'],
    desc: 'Soma dois links de internet num único caminho para a live. O motor valida o caminho até o ponto de internet; a soma real de banda ainda não é simulada.',
    ports: [...P('in', 'rj45', 2), ...P('out', 'rj45'), ...AC] },

  { id: 'regua-8', cat: 'Energia', icon: 'strip', name: 'Régua de energia (8 tomadas)', price: 25, roles: [],
    desc: 'Multiplica uma tomada em oito. Para ligar racks, monitores e carregadores no mesmo ponto, sem várias extensões soltas.',
    ports: [...P('in', 'ac', 1, true), ...P('out', 'ac', 8)] },
  { id: 'nobreak-2kva', cat: 'Energia', icon: 'battery', name: 'Nobreak 2 kVA', price: 320, capacityVa: 2000, roles: [],
    desc: 'Passa a energia e distribui seis tomadas com bateria para segurar quedas curtas. O motor valida o caminho elétrico; a autonomia real ainda não é simulada.',
    ports: [...P('in', 'ac', 1, true), ...P('out', 'ac', 6)] },
  { id: 'gerador-8', cat: 'Energia', icon: 'battery', name: 'Gerador 8 tomadas', price: 750, capacityVa: 8000, roles: [],
    desc: 'Fonte de energia para locais sem tomada suficiente, com oito saídas. O motor valida a alimentação, não o consumo de combustível.',
    ports: [...P('out', 'ac', 8)] },

  { id: 'tripe-pesado', cat: 'Suporte e equipe', icon: 'tripod', name: 'Tripé pesado para cinema', price: 180, roles: ['tripod'],
    desc: 'Tripé de cabeça fluida para câmera grande e lente longa. Conta como suporte de câmera no checklist; o peso suportado não é simulado.',
    ports: [] },
  { id: 'rack-24u', cat: 'Suporte e equipe', icon: 'sandbox', name: 'Rack 24U', price: 220, roles: [],
    desc: 'Organiza 24 unidades de equipamento de house mix em altura padrão. Não carrega sinal; é estrutura de montagem e transporte.',
    ports: [] },
  { id: 'truss-3m', cat: 'Suporte e equipe', icon: 'sandbox', name: 'Truss 3 m', price: 180, roles: [],
    desc: 'Estrutura de três metros para pendurar luzes, painéis e suportes. Não carrega sinal; é estrutura de palco.',
    ports: [] },

  // --- Exemplos funcionais das novas famílias de sinal/controle (lote motor) ---
  { id: 'di-box', cat: 'Áudio', icon: 'conv', name: 'DI box passiva 2 canais', price: 70, roles: ['di-box'],
    desc: 'Recebe dois sinais P10 de linha/instrumento e entrega XLR balanceado para a mesa. Não precisa de energia.', ports: [...P('in', 'p10', 2), ...P('out', 'xlr', 2)] },
  { id: 'caixa-passiva', cat: 'Áudio', icon: 'speaker', name: 'Caixa passiva 12"', price: 180, roles: ['pa-speaker'],
    desc: 'Caixa sem amplificador: recebe áudio já amplificado por Speakon. Diferente da caixa ativa, não tem entrada de linha XLR.', ports: [...P('in', 'speakon')] },
  { id: 'conversor-fibra-sdi', cat: 'Vídeo', icon: 'conv', name: 'Conversor SDI → fibra', price: 220, roles: ['converter'],
    desc: 'Leva SDI por fibra óptica em longas distâncias. Precisa do conversor inverso na outra ponta.', ports: [...P('in', 'sdi'), ...P('out', 'fiber'), ...AC] },
  { id: 'conversor-fibra-hdmi', cat: 'Vídeo', icon: 'conv', name: 'Conversor fibra → HDMI', price: 220, roles: ['converter'],
    desc: 'Recebe fibra óptica e entrega HDMI para monitor ou switcher. Par do conversor SDI → fibra.', ports: [...P('in', 'fiber'), ...P('out', 'hdmi'), ...AC] },
  { id: 'controlador-dmx', cat: 'Iluminação', icon: 'switcher', name: 'Controlador DMX 2 universos', price: 180, roles: ['lighting-controller'],
    desc: 'Gera controle DMX para dimmers, moving heads e barras de LED. Controle não é vídeo: não entra no programa.', ports: [...P('out', 'dmx', 2), ...AC] },
  { id: 'tally-controller', cat: 'Vídeo', icon: 'conv', name: 'Central de tally 4 câmeras', price: 120, roles: ['tally'],
    desc: 'Acende a luz vermelha da câmera que está no ar. É comunicação de controle, separada do vídeo.', ports: [...P('out', 'tally', 4), ...AC] },
  { id: 'intercom-central', cat: 'Áudio', icon: 'receiver', name: 'Central de intercom 4 posições', price: 300, roles: ['intercom'],
    desc: 'Conecta a equipe de house mix e câmera em um canal de comunicação. Não carrega áudio de programa.', ports: [...P('out', 'intercom', 4), ...AC] },
  { id: 'genlock', cat: 'Vídeo', icon: 'conv', name: 'Gerador de genlock', price: 150, roles: ['sync'],
    desc: 'Distribui referência de sincronismo para câmeras e switchers. Sem genlock, cortes entre fontes podem piscar.', ports: [...P('out', 'genlock', 4), ...AC] },
  { id: 'poe-injector', cat: 'Rede', icon: 'router', name: 'Injetor PoE 1 porta', price: 60, roles: [],
    desc: 'Manda dados e alimentação pelo mesmo cabo de rede para uma câmera ou access point PoE. Nem todo equipamento aceita.', ports: [...P('in', 'rj45'), ...P('out', 'poe'), ...AC] },
  { id: 'dock-thunderbolt', cat: 'Computadores', icon: 'card', name: 'Dock Thunderbolt', price: 200, roles: [],
    desc: 'Expande o computador com Thunderbolt e USB-C para captura, armazenamento e monitores. A capacidade depende do host.', ports: [...P('in', 'thunderbolt'), ...P('out', 'usbc', 2), ...AC] },
  { id: 'dimmer-dmx', cat: 'Iluminação', icon: 'strip', name: 'Dimmer DMX 4 canais', price: 160, roles: [],
    desc: 'Recebe controle DMX e dimeriza quatro circuitos de luz. Controle não é programa: não entra no vídeo nem no áudio da live.', ports: [...P('in', 'dmx'), ...P('out', 'ac', 4)] },
  { id: 'tally-lamp', cat: 'Vídeo', icon: 'monitor', name: 'Luz de tally', price: 30, roles: [],
    desc: 'Acende quando a câmera está no ar. Recebe tally da central; é sinal de controle, não de imagem.', ports: [...P('in', 'tally')] },

  // Equipe profissional (aba própria; não é equipamento de bancada)
  { id: 'assistente-montagem', cat: 'Suporte e equipe', icon: 'person', name: 'Assistente de montagem (diária)', price: 300, roles: ['assistant'],
    desc: 'Apoia a montagem, separa cabos e confere energia. É o cargo inicial da carreira.', ports: [] },
  { id: 'montador', cat: 'Suporte e equipe', icon: 'person', name: 'Montador audiovisual (diária)', price: 380, roles: ['rigger'],
    desc: 'Monta racks, suportes e estruturas com segurança. Não opera o corte.', ports: [] },
  { id: 'operador-ptz', cat: 'Suporte e equipe', icon: 'person', name: 'Operador de PTZ (diária)', price: 500, roles: ['ptz-operator', 'camera-operator'],
    desc: 'Controla câmeras PTZ, presets e enquadramentos sem estar no palco.', ports: [] },
  { id: 'operador-streaming', cat: 'Suporte e equipe', icon: 'person', name: 'Operador de streaming (diária)', price: 450, roles: ['streaming-operator'],
    desc: 'Acompanha encoder, bitrate, rede e publicação da live.', ports: [] },
  { id: 'operador-vt', cat: 'Suporte e equipe', icon: 'person', name: 'Operador de VT (diária)', price: 400, roles: ['vt-operator'],
    desc: 'Opera playback, vinhetas, VTs e materiais gravados durante o programa.', ports: [] },
  { id: 'tecnico-iluminacao', cat: 'Suporte e equipe', icon: 'person', name: 'Técnico de iluminação (diária)', price: 450, roles: ['lighting-tech'],
    desc: 'Cuida de cenas, potência e controle de luz. Ainda não há motor de DMX nesta versão.', ports: [] },
  { id: 'tecnico-rede', cat: 'Suporte e equipe', icon: 'person', name: 'Técnico de rede (diária)', price: 500, roles: ['network-tech'],
    desc: 'Cuida de switches, links, IPs e redundância de internet.', ports: [] },
  { id: 'tecnico-broadcast', cat: 'Suporte e equipe', icon: 'person', name: 'Técnico broadcast (diária)', price: 650, roles: ['broadcast-tech'],
    desc: 'Cuida de SDI, fibra, sincronismo e matrizes em produções profissionais.', ports: [] },
  { id: 'produtor', cat: 'Suporte e equipe', icon: 'person', name: 'Produtor (diária)', price: 700, roles: ['producer'],
    desc: 'Responde pelo cliente, cronograma, equipe e custos da produção.', ports: [] },
  { id: 'diretor', cat: 'Suporte e equipe', icon: 'person', name: 'Diretor de corte (diária)', price: 900, roles: ['director'],
    desc: 'Decide o que entra no ar e comanda o corte, o replay e o GC.', ports: [] },

  // Fixos do local (não aparecem no catálogo)
  { id: 'local-tomada', cat: 'Local', icon: 'outlet', img: 'energia/tomada-parede', name: 'Tomada do local', price: 0, capacityVa: 1800, roles: [], fixed: true,
    desc: 'O local libera só 3 tomadas perto da house mix.', ports: P('out', 'ac', 3) },
  { id: 'local-tomada-palco', cat: 'Local', icon: 'outlet', img: 'energia/tomada-parede', name: 'Tomadas do palco', price: 0, capacityVa: 1800, roles: [], fixed: true,
    desc: 'Tomadas na frente do palco. Equipamento longe da house mix pega energia aqui, sem puxar extensão de 25 m.', ports: P('out', 'ac', 4) },
  { id: 'local-internet', cat: 'Local', icon: 'globe', img: 'rede/ponto-de-rede', name: 'Internet do local', price: 0, roles: ['internet'], fixed: true,
    desc: 'Ponto de rede cabeada do local. A transmissão sai por aqui.', ports: P('in', 'rj45') },
  { id: 'local-mesa-pa', cat: 'Local', icon: 'mixer', img: 'audio/mesa-digital-16ch', name: 'Mesa de som do PA (técnico da igreja)', price: 0, roles: ['mic', 'pa-feed'], fixed: true,
    desc: 'Operada pelo técnico de som da igreja, que já microfonou banda e pastor. Peça uma mixagem numa saída auxiliar (XLR) em vez de microfonar tudo de novo.', ports: P('out', 'xlr', 2) },
  { id: 'local-telao', cat: 'Local', icon: 'monitor', img: 'hdmi/monitor-hdmi-4k', name: 'Telão da igreja', price: 0, roles: ['screen'], fixed: true,
    desc: 'Projetor/TV do local, com entrada HDMI. Mostra o que chegar nela: o programa do corte ou as letras da projeção, conforme o briefing.', ports: P('in', 'hdmi') },

  // Lotes de expansão do catálogo (253 itens): vídeo/computadores, áudio/rede/energia e
  // suportes/iluminação/projeção. Mantidos em módulos próprios para revisão e diff menores.
  ...EXTRA_EQUIPMENT_A,
  ...EXTRA_EQUIPMENT_B,
  ...EXTRA_EQUIPMENT_C,
];

// Ajustes de contrato nos itens que já existem nos módulos de expansão. Não criamos IDs novos
// porque o catálogo é fechado em 420 itens (tests/catalog-expansion.test.mjs). A mutação é feita
// no próprio objeto do lote para que CATALOG, enciclopédia e testes vejam o mesmo item.
const CONTRACT_PATCHES = {
  // PTZ NDI/PoE: duas saídas SDI, HDMI, NDI, AC ou PoE e controle separado do vídeo.
  'cam-ptz-ndi': {
    name: 'Câmera PTZ 20x NDI',
    price: 450,
    power: 60,
    desc: 'PTZ 20x com duas saídas SDI, HDMI e NDI. Pode ser alimentada por AC ou por PoE; o controle de pan/tilt/zoom vai numa porta separada, que não carrega vídeo. Para usar NDI, leve o fluxo a um decoder NDI.',
    ports: [
      ...P('out', 'sdi', 2), ...P('out', 'hdmi'), ...P('out', 'ndi'),
      ...P('in', 'ac'), ...P('in', 'poe'), ...P('in', 'ctrl'),
    ],
    altReq: [['in-ac-1', 'in-poe-1']],
  },
  // Condensador de palco: o phantom é obrigatório, mas fica fora de `req` para o catálogo
  // continuar aceitando apenas ac/pilha/lente como requisito utilitário. O grupo de `altReq`
  // com uma única porta equivale a "precisa desta alimentação".
  'mic-condensador-palco': {
    desc: 'Condensador de palco para voz e instrumentos acústicos, com mais detalhe que um dinâmico. Precisa de phantom power de 48 V vindo da mesa ou da interface.',
    ports: [...P('out', 'xlr'), ...P('in', 'phantom')],
    altReq: [['in-phantom-1']],
  },
  // Headset de reportagem também é ponto de intercom: recebe o canal da central no fone
  // e continua podendo mandar o microfone por XLR para a mesa/IFB.
  'fone-broadcast': {
    desc: 'Headset de reportagem com fone e microfone boom. O fone recebe retorno ou intercom; o microfone sai em XLR para a mesa ou o IFB. Intercom é comunicação da equipe, não é áudio de programa.',
    ports: [...P('in', 'fone'), ...P('out', 'xlr'), ...P('in', 'intercom')],
  },
};
for (const e of EQUIPMENT) {
  const patch = CONTRACT_PATCHES[e.id];
  if (patch) Object.assign(e, patch);
}

// Arte dedicada para os itens que antes usavam apenas ícone genérico.
for (const e of EQUIPMENT) if (!e.img && EQUIPMENT_ART[e.id]) e.img = EQUIPMENT_ART[e.id];

export const CATALOG = Object.fromEntries(EQUIPMENT.map(e => [e.id, e]));

// Taxonomia anexada uma vez. Mantém `cat` legado para saves, enciclopédia e testes antigos.
for (const e of EQUIPMENT) Object.assign(e, classify(e));
