// Tipos de porta/cabo. Cada porta de equipamento usa um destes tipos.
// Só liga porta de SAÍDA em porta de ENTRADA do mesmo tipo.
export const PORTS = {
  sdi:   { label: 'SDI',     color: '#ffb21e', cable: 'Cabo SDI (BNC)',       cost: 15, desc: 'Vídeo profissional com conector BNC que trava. Aguenta cabos longos (100 m ou mais).' },
  hdmi:  { label: 'HDMI',    color: '#4aa3ff', cable: 'Cabo HDMI',            cost: 10, desc: 'Vídeo e áudio digital, comum em câmeras e notebooks. Não vai longe: acima de uns 10 m começa a dar problema.' },
  xlr:   { label: 'XLR',     color: '#b07cff', cable: 'Cabo XLR (microfone)', cost: 8,  desc: 'Áudio balanceado de microfone e mesa de som. Três pinos, com trava.' },
  usb:   { label: 'USB',     color: '#c9d1d9', cable: 'Cabo USB',             cost: 5,  desc: 'Liga interface de áudio e captura externa ao computador.' },
  rj45:  { label: 'Rede',    color: '#2fcf63', cable: 'Cabo de rede (RJ45)',  cost: 5,  desc: 'Internet e rede local. Para transmitir, cabo é sempre mais seguro que Wi-Fi.' },
  ac:    { label: 'Energia', color: '#ec3b32', cable: 'Cabo de força',        cost: 0,  desc: 'Tomada. Sem energia o equipamento não liga e o sinal morre nele.' },
  pcie:  { label: 'PCIe',    color: '#ff7a3d', cable: 'Encaixe no slot',      cost: 0,  desc: 'Slot interno do computador onde a placa de captura é encaixada.' },
  pilha: { label: 'Pilha',   color: '#d9c38a', cable: 'Encaixe das pilhas',   cost: 0,  desc: 'Microfone sem fio funciona a pilha. Leve sempre reserva.' },
  lente: { label: 'Lente',   color: '#9aa4b2', cable: 'Encaixe da lente',     cost: 0,  desc: 'Câmera de lente cambiável não faz imagem nenhuma sem lente.' },
  rf:    { label: 'RF',      color: '#ff5fa2', cable: 'Pareamento sem fio',   cost: 0,  desc: 'Rádio entre o microfone sem fio e o receptor. Precisam estar pareados.' },
  fone:  { label: 'Fone',    color: '#5fd6c0', cable: 'Cabo de fone (P10/P2)', cost: 6, desc: 'Leva o áudio de retorno até o fone de quem está falando.' },
  p10:   { label: 'P10',     color: '#e8a24a', cable: 'Cabo P10 (linha/instrumento)', cost: 6, desc: 'Áudio analógico de linha ou instrumento. Não é a mesma coisa que XLR de microfone.' },
  speakon: { label: 'Speakon', color: '#ff8d4d', cable: 'Cabo de alto-falante (Speakon)', cost: 12, desc: 'Áudio já amplificado para caixas passivas. Não ligue saída amplificada em entrada de microfone.' },
  fiber: { label: 'Fibra',   color: '#49d6ff', cable: 'Cabo de fibra óptica', cost: 30, desc: 'Vídeo e dados a longas distâncias, imune a interferência elétrica. Precisa de conversores nas pontas.' },
  ndi:   { label: 'NDI',     color: '#7ee787', cable: 'Fluxo NDI (rede)',     cost: 0,  desc: 'Vídeo por rede IP. Não é um cabo HDMI disfarçado: precisa de rede e equipamentos NDI.' },
  dante: { label: 'Dante',   color: '#c792ea', cable: 'Fluxo Dante (rede)',   cost: 0,  desc: 'Áudio digital por rede IP. O relógio e a descoberta fazem parte do protocolo.' },
  poe:   { label: 'PoE',     color: '#2fcf63', cable: 'Rede PoE',             cost: 6,  desc: 'Ethernet com alimentação pelo cabo. Alimenta a câmera, mas não substitui um caminho de vídeo de programa.' },
  phantom: { label: 'Phantom 48 V', color: '#f2cc60', cable: 'Alimentação phantom (48 V)', cost: 0, desc: 'Alimentação de 48 V para microfone condensador. Na prática vai pelo próprio XLR; aqui é uma porta separada para o motor cobrar a fonte.' },
  ctrl:  { label: 'Controle', color: '#8b949e', cable: 'Cabo de controle PTZ',  cost: 5,  desc: 'Comanda pan, tilt, zoom e presets da câmera. Controle não transporta vídeo nem áudio de programa.' },
  dmx:   { label: 'DMX',     color: '#ffd166', cable: 'Cabo DMX',             cost: 5,  desc: 'Controle de iluminação. Não carrega vídeo nem áudio de programa.' },
  tally: { label: 'Tally',   color: '#ff5c5c', cable: 'Cabo de tally',        cost: 5,  desc: 'Sinal de controle que acende a luz vermelha da câmera. Não é programa.' },
  intercom: { label: 'Intercom', color: '#9ad0ff', cable: 'Cabo de intercom', cost: 8, desc: 'Comunicação da equipe. Não entra no programa nem no ranking de áudio.' },
  genlock: { label: 'Genlock', color: '#b0b8c4', cable: 'Cabo de sincronismo', cost: 10, desc: 'Sincroniza o relógio de vídeo entre equipamentos. Não carrega imagem.' },
  timecode: { label: 'Timecode', color: '#c0a080', cable: 'Cabo de timecode', cost: 0, desc: 'Referência de tempo para replay e edição. Não carrega programa.' },
  thunderbolt: { label: 'Thunderbolt', color: '#8ab4f8', cable: 'Cabo Thunderbolt', cost: 15, desc: 'Dados e vídeo em alta velocidade entre computador e expansão.' },
  usbc:  { label: 'USB-C',  color: '#a8c7fa', cable: 'Cabo USB-C',           cost: 8,  desc: 'Dados, vídeo e energia em um conector. A capacidade depende do equipamento.' }
};

// Tipos que não carregam sinal de programa: só "habilitam" o equipamento.
export const UTILITY = new Set(['ac', 'pilha', 'lente', 'phantom']);
// Controle/comunicação/sincronismo: não são programa, mesmo sendo cabo de sinal.
export const CONTROL = new Set(['dmx', 'tally', 'intercom', 'genlock', 'timecode', 'ctrl']);
// PoE leva dados e energia no mesmo cabo, mas é uma alimentação: não é caminho de programa.
// Auditoria B07: a compatibilidade histórica que marcava `carriesProgram('poe')` como
// true foi removida. Nenhum consumidor de produção dependia dela; o motor e os
// testes agora tratam alimentação, controle e transporte como categorias distintas.
export const POWER = new Set(['poe', 'phantom']);
export const carriesProgram = (type) => !UTILITY.has(type) && !CONTROL.has(type) && !POWER.has(type);
export const carriesSignal = (type) => carriesProgram(type);
// Tipos que viram item na lista de cabos para levar.
export const PHYSICAL_CABLES = ['sdi', 'hdmi', 'xlr', 'usb', 'rj45', 'ac', 'fone', 'p10', 'speakon', 'fiber', 'ndi', 'dante', 'poe', 'phantom', 'ctrl', 'dmx', 'tally', 'intercom', 'genlock', 'timecode', 'thunderbolt', 'usbc'];
