// Dependência jogável da C31: cinco itens do catálogo de expansão e a porta de controle PTZ.
// Definições idênticas às da fonte (eddy/homologacao-expansao / eddy/lab-3d-v2, contrato
// CONTRACT_PATCHES). A base empilhada ainda não tem esses itens e ports.js não pode ser
// alterado nesta onda; por isso o apêndice é importado por briefings.js antes das fases.
// Quando o PR de catálogo correspondente for integrado, este arquivo pode ser removido.
import { PORTS, PHYSICAL_CABLES, CONTROL, ptText } from './ports.js';
import { EQUIPMENT, CATALOG } from './equipment.js';
import { classify } from './taxonomy.js';

const P = (dir, type, n = 1, req = false) =>
  Array.from({ length: n }, (_, i) => ({
    id: `${dir}-${type}-${i + 1}`, dir, type, req,
    label: ptText(Object.fromEntries(Object.entries(PORTS[type].label).map(([c, s]) => [c, s + (n > 1 ? ' ' + (i + 1) : '')])))
  }));
const AC = P('in', 'ac', 1, true);

if (!PORTS.ctrl) {
  PORTS.ctrl = {
    color: '#8b949e', cost: 5,
    label: { pt: 'Controle', en: 'Control', es: 'Control' },
    cable: { pt: 'Cabo de controle PTZ', en: 'PTZ control cable', es: 'Cable de control PTZ' },
    desc: {
      pt: 'Comanda pan, tilt, zoom e presets da câmera. Controle não transporta vídeo nem áudio de programa.',
      en: 'Commands pan, tilt, zoom and camera presets. Control carries neither program video nor audio.',
      es: 'Comanda pan, tilt, zoom y presets de la cámara. El control no transporta vídeo ni audio de programa.'
    }
  };
  CONTROL.add('ctrl');
  PHYSICAL_CABLES.push('ctrl');
}
PORTS.ctrl.label = ptText(PORTS.ctrl.label);
PORTS.ctrl.cable = ptText(PORTS.ctrl.cable);

// Textos visíveis mantidos em pt/en/es; sem "$"+dígito e com "house mix" nas três línguas.
const EXTRA = [
  { id: 'cam-ptz-ndi', cat: 'Vídeo', icon: 'camera', img: 'video/camera-ptz', name: { pt: 'Câmera PTZ 20x NDI', en: '20x NDI PTZ camera', es: 'Cámara PTZ 20x NDI' }, price: 450, roles: ['camera', 'camera-ptz'],
    desc: { pt: 'PTZ 20x com duas saídas SDI, HDMI e NDI. Pode ser alimentada por AC ou por PoE; o controle de pan/tilt/zoom vai numa porta separada, que não carrega vídeo. Para usar NDI, leve o fluxo a um decoder NDI.',
      en: '20x PTZ camera with two SDI outputs, HDMI and NDI. It can be powered by AC or PoE; pan/tilt/zoom control uses a separate port that carries no video. To use NDI, take the stream to an NDI decoder.',
      es: 'Cámara PTZ 20x con dos salidas SDI, HDMI y NDI. Puede alimentarse por AC o PoE; el control de pan/tilt/zoom va en una porta separada, que no transporta vídeo. Para usar NDI, lleva la señal a un decodificador NDI.' },
    ports: [...P('out', 'sdi', 2), ...P('out', 'hdmi'), ...P('out', 'ndi'), ...P('in', 'ac'), ...P('in', 'poe'), ...P('in', 'ctrl')],
    altReq: [['in-ac-1', 'in-poe-1']] },
  { id: 'conv-ndi-hdmi', cat: 'Vídeo', icon: 'conv', img: 'video/conversor-sdi-hdmi', name: { pt: 'Decoder NDI → HDMI', en: 'NDI → HDMI decoder', es: 'Decodificador NDI → HDMI' }, price: 380, roles: ['decoder'],
    desc: { pt: 'Recebe uma fonte NDI pela rede e devolve HDMI para casa de corte ou monitor. Depende de rede estável e de endereço configurado.',
      en: 'Receives an NDI source over the network and returns HDMI to the house mix or a monitor. Needs a stable network and a configured address.',
      es: 'Recibe una fuente NDI por la red y devuelve HDMI a la casa de corte o a un monitor. Necesita red estable y una dirección configurada.' },
    ports: [...P('in', 'ndi'), ...P('out', 'hdmi'), ...AC] },
  { id: 'conv-ndi-hdmi-4', cat: 'Vídeo', icon: 'conv', img: 'video/conversor-sdi-hdmi', name: { pt: 'Decodificador NDI 4× HDMI', en: '4× HDMI NDI decoder', es: 'Decodificador NDI 4× HDMI' }, price: 800, roles: ['decoder'],
    desc: { pt: 'Decodifica um fluxo NDI e entrega quatro saídas HDMI para monitores e telas. Depende da rede e de um encoder publicando o fluxo.',
      en: 'Decodes one NDI stream and delivers four HDMI outputs for monitors and screens. Depends on the network and on an encoder publishing the stream.',
      es: 'Decodifica un flujo NDI y entrega cuatro salidas HDMI para monitores y pantallas. Depende de la red y de un encoder que publique el flujo.' },
    ports: [...P('in', 'ndi'), ...P('out', 'hdmi', 4), ...AC] },
  { id: 'switch-rede-poe-8', cat: 'Rede', icon: 'globe', img: 'rede/roteador', name: { pt: 'Switch PoE de 8 portas', en: '8-port PoE switch', es: 'Switch PoE de 8 puertos' }, price: 300, roles: [],
    desc: { pt: 'Switch PoE de 8 portas, com oito saídas PoE e dois uplinks. Para câmeras IP e access points, confira a classe PoE de cada aparelho.',
      en: '8-port PoE switch with eight PoE outputs and two uplinks. For IP cameras and access points, check each device’s PoE class.',
      es: 'Switch PoE de 8 puertos con ocho salidas PoE y dos uplinks. Para cámaras IP y puntos de acceso, comprueba la clase PoE de cada equipo.' },
    ports: [...P('in', 'rj45', 8), ...P('out', 'rj45', 2), ...P('out', 'poe', 8), ...AC] },
  { id: 'switch-rede-12', cat: 'Rede', icon: 'globe', img: 'rede/roteador', name: { pt: 'Switch de rede 12 portas', en: '12-port network switch', es: 'Switch de red 12 puertos' }, price: 180, roles: [],
    desc: { pt: 'Switch de 12 portas para house mix média, com dois uplinks. Separe o tráfego de vídeo do tráfego de internet quando possível.',
      en: '12-port switch for a medium house mix, with two uplinks. Separate video traffic from internet traffic when possible.',
      es: 'Switch de 12 puertos para una house mix mediana, con dos uplinks. Separa el tráfico de vídeo del tráfico de internet cuando sea posible.' },
    ports: [...P('in', 'rj45', 12), ...P('out', 'rj45', 2), ...AC] }
];
for (const e of EXTRA) {
  if (CATALOG[e.id]) continue;
  Object.assign(e, classify(e));
  EQUIPMENT.push(e);
  CATALOG[e.id] = e;
}
const sdi = CATALOG['switcher-sdi'];
if (sdi && !sdi.ports.some((p) => p.id === 'out-ctrl-1')) sdi.ports.push(...P('out', 'ctrl'));

// #58 já publicou cam-ptz-ndi sem a porta de controle: acrescente-a sem substituir o item.
const ptz = CATALOG['cam-ptz-ndi'];
if (ptz && !ptz.ports.some((p) => p.id === 'in-ctrl-1')) ptz.ports.push(...P('in', 'ctrl'));
if (ptz && !ptz.altReq) ptz.altReq = [['in-ac-1', 'in-poe-1']];
