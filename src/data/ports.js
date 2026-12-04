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
  fone:  { label: 'Fone',    color: '#5fd6c0', cable: 'Cabo de fone (P10/P2)', cost: 6, desc: 'Leva o áudio de retorno até o fone de quem está falando.' }
};

// Tipos que não carregam sinal de programa: só "habilitam" o equipamento.
export const UTILITY = new Set(['ac', 'pilha', 'lente']);
// Tipos que viram item na lista de cabos para levar.
export const PHYSICAL_CABLES = ['sdi', 'hdmi', 'xlr', 'usb', 'rj45', 'ac', 'fone'];
