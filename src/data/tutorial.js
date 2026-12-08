// Tutorial A1–A8: primeiras experiências guiadas usando somente o catálogo oficial da main.
// Contrato puro; a UI fica em src/ui/tutorial.js. Nada aqui depende do hub de formação.
import { CATALOG } from './equipment.js';

export const TUTORIAL_CONTRACT = 'onair.tutorial/1';
const T = (pt, en, es) => ({ pt, en, es });

const at = (uid, type, col, row) => ({ uid, type, x: 24 + col * 250, y: 24 + row * 170 });
const cableId = (a, b) => `tut-${a.uid}-${a.port}-${b.uid}-${b.port}`;

export const TUTORIAL = [
  {
    id: 'a1', title: T('Energia primeiro', 'Power first', 'Energía primero'),
    goal: T('Ligue a câmera na tomada.', 'Plug the camera into the outlet.', 'Conecta la cámara al enchufe.'),
    hint: T('Uma entrada AC obrigatória precisa receber energia antes de qualquer sinal.', 'A required AC input needs power before any signal.', 'Una entrada AC obligatoria necesita energía antes de cualquier señal.'),
    from: { uid: 'outlet#1', port: 'out-ac-1' }, to: { uid: 'cam#1', port: 'in-ac-1' },
  },
  {
    id: 'a2', title: T('A lente faz a imagem', 'The lens makes the image', 'La lente hace la imagen'),
    goal: T('Ligue a lente à câmera mirrorless.', 'Connect the lens to the mirrorless camera.', 'Conecta la lente a la cámara mirrorless.'),
    hint: T('Corpo sem lente não gera imagem. Se os encaixes físicos estiverem ativos, anexe a lente no slot óptico.', 'A body without a lens produces no image. With physical slots installed, attach the lens to the optical slot.', 'Un cuerpo sin lente no genera imagen. Con los encajes activos, acopla la lente en la ranura óptica.'),
    from: { uid: 'lens#1', port: 'out-lente-1' }, to: { uid: 'mirror#1', port: 'in-lente-1' },
    accessory: { host: 'mirror#1', slotId: 'lens', type: 'lente' },
  },
  {
    id: 'a3', title: T('Imagem até o corte', 'Picture to the switcher', 'Imagen hasta el mezclador'),
    goal: T('Leve o HDMI da câmera até uma entrada do corte.', 'Run HDMI from the camera into a switcher input.', 'Lleva el HDMI de la cámara a una entrada del mezclador.'),
    hint: T('Saídas e entradas precisam ser do mesmo tipo.', 'Outputs and inputs must share the same type.', 'Las salidas y entradas deben ser del mismo tipo.'),
    from: { uid: 'mirror#1', port: 'out-hdmi-1' }, to: { uid: 'switch#1', port: 'in-hdmi-1' },
  },
  {
    id: 'a4', title: T('Programa na internet', 'Program to the internet', 'Programa a internet'),
    goal: T('Ligue a saída de rede do corte à internet do local.', 'Connect the switcher network output to the venue internet.', 'Conecta la salida de red del mezclador a internet del local.'),
    hint: T('Sem esse cabo o programa não sai do recinto.', 'Without this cable the program never leaves the venue.', 'Sin este cable el programa no sale del recinto.'),
    from: { uid: 'switch#1', port: 'out-rj45-1' }, to: { uid: 'net#1', port: 'in-rj45-1' },
  },
  {
    id: 'a5', title: T('Voz na mesa', 'Voice to the console', 'Voz a la consola'),
    goal: T('Ligue o microfone a uma entrada XLR da mesa.', 'Connect the microphone to an XLR input on the console.', 'Conecta el micrófono a una entrada XLR de la consola.'),
    hint: T('O microfone já tem saída XLR; basta escolher uma entrada livre.', 'The microphone already has an XLR output; pick a free input.', 'El micrófono ya tiene salida XLR; elige una entrada libre.'),
    from: { uid: 'mic#1', port: 'out-xlr-1' }, to: { uid: 'mixer#1', port: 'in-xlr-1' },
  },
  {
    id: 'a6', title: T('Som para a plateia', 'Sound for the audience', 'Sonido para el público'),
    goal: T('Mande a saída da mesa para a caixa do PA.', 'Send the console output to the PA speaker.', 'Envía la salida de la consola a la caja del PA.'),
    hint: T('A plateia ouve o programa pela saída principal, não pelo retorno.', 'The audience hears the program output, not the return feed.', 'El público escucha la salida principal, no el retorno.'),
    from: { uid: 'mixer#1', port: 'out-xlr-1' }, to: { uid: 'pa#1', port: 'in-xlr-1' },
  },
  {
    id: 'a7', title: T('Ver o programa', 'Watch the program', 'Ver el programa'),
    goal: T('Ligue uma saída HDMI do corte ao monitor.', 'Connect a switcher HDMI output to the monitor.', 'Conecta una salida HDMI del mezclador al monitor.'),
    hint: T('O monitor mostra o que recebe; ele não cria imagem.', 'A monitor shows what it receives; it creates no image.', 'El monitor muestra lo que recibe; no crea imagen.'),
    from: { uid: 'switch#1', port: 'out-hdmi-1' }, to: { uid: 'monitor#1', port: 'in-hdmi-1' },
  },
  {
    id: 'a8', title: T('Gravar sem sair do ar', 'Record without going off air', 'Grabar sin salir del aire'),
    goal: T('Leve o SDI da câmera ao gravador.', 'Run SDI from the camera to the recorder.', 'Lleva el SDI de la cámara al grabador.'),
    hint: T('O gravador fica fora do caminho da transmissão.', 'The recorder sits outside the live path.', 'El grabador queda fuera de la ruta de la transmisión.'),
    from: { uid: 'cam#1', port: 'out-sdi-1' }, to: { uid: 'rec#1', port: 'in-sdi-1' },
  },
];

export function tutorialText(v, lang = 'pt') {
  if (!v || typeof v !== 'object') return String(v ?? '');
  return v[lang] || v.pt || '';
}

export function freshTutorialState() {
  const devices = [
    at('outlet#1', 'local-tomada', 0, 0),
    at('net#1', 'local-internet', 0, 1),
    at('cam#1', 'cam-fixa', 1, 0),
    at('mirror#1', 'cam-mirrorless', 1, 1),
    at('lens#1', 'lente', 0, 2),
    at('switch#1', 'switcher', 2, 0),
    at('mic#1', 'mic-fio', 0, 3),
    at('mixer#1', 'mesa-som', 2, 2),
    at('pa#1', 'caixa-ativa', 3, 2),
    at('monitor#1', 'monitor', 3, 0),
    at('rec#1', 'gravador-sdi', 3, 1),
  ].filter((d) => CATALOG[d.type]);
  return { seq: devices.length, mistakes: 0, mistakeLog: [], cables: [], devices };
}

const hasCable = (state, a, b) => (state.cables || []).some((c) =>
  (c.from.uid === a.uid && c.from.port === a.port && c.to.uid === b.uid && c.to.port === b.port)
  || (c.from.uid === b.uid && c.from.port === b.port && c.to.uid === a.uid && c.to.port === a.port));

export function stepDone(state, step) {
  if (!state || !step) return false;
  if (hasCable(state, step.from, step.to)) return true;
  if (step.accessory) {
    const host = (state.devices || []).find((d) => d.uid === step.accessory.host);
    if (host?.accessories?.some((a) => a.slotId === step.accessory.slotId && a.type === step.accessory.type)) return true;
  }
  return false;
}

export const tutorialStepById = (id) => TUTORIAL.find((s) => s.id === id) || null;
export const tutorialNext = (id) => {
  const i = TUTORIAL.findIndex((s) => s.id === id);
  return i >= 0 ? TUTORIAL[i + 1] || null : null;
};
