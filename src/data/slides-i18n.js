// Traduções dos slides de formação. Dicionário isolado: a main não precisa editar strings.js.
// Chaves = texto pt exatamente como aparece em src/data/slides.js (ou nos rótulos da UI/SVG).
// Valores = { en, es }; pt é a própria chave. slideText() resolve o idioma e interpola {var}.
// Nenhum texto visível fica em src/ui/slides.js: a UI só conhece as chaves simbólicas de LABEL.

export const LANGS = ['pt', 'en', 'es'];
export const LANG_KEY = 'onair-idioma-v1';

export const SLIDE_I18N = {
  // ----- dados (src/data/slides.js): nomes, títulos e textos dos quadros -----
  'Câmera': { en: 'Camera', es: 'Cámara' },
  'O que é': { en: 'What it is', es: 'Qué es' },
  'A câmera transforma a imagem da lente em um sinal de vídeo. É a fonte: sem ela não há imagem para cortar.': { en: 'The camera turns the lens image into a video signal. It is the source: without it there is no picture to cut.', es: 'La cámara transforma la imagen del objetivo en una señal de vídeo. Es la fuente: sin ella no hay imagen para cortar.' },
  'O que entra': { en: 'What goes in', es: 'Qué entra' },
  'Energia na entrada AC (ou pilha). Lente acoplada quando o corpo não vem com lente fixa.': { en: 'Power on the AC input (or battery). A lens is attached when the body does not have a fixed lens.', es: 'Energía en la entrada AC (o pila). Objetivo acoplado cuando el cuerpo no viene con lente fija.' },
  'O que sai': { en: 'What comes out', es: 'Qué sale' },
  'HDMI em câmeras compactas; SDI em câmeras de ombro, estúdio e cinema. Saída é sempre para uma entrada do mesmo tipo.': { en: 'HDMI on compact cameras; SDI on shoulder, studio and cinema cameras. An output always goes into an input of the same type.', es: 'HDMI en cámaras compactas; SDI en cámaras de hombro, estudio y cine. Una salida siempre va a una entrada del mismo tipo.' },
  'Exemplo na house mix': { en: 'Example at the house mix', es: 'Ejemplo en el house mix' },
  'Câmera → HDMI → captura USB → computador → rede. Se a câmera ficar longe, use SDI ou um conversor ao lado dela.': { en: 'Camera → HDMI → USB capture → computer → network. If the camera is far away, use SDI or a converter next to it.', es: 'Cámara → HDMI → capturadora USB → computadora → red. Si la cámara está lejos, usa SDI o un conversor a su lado.' },
  'Tripé': { en: 'Tripod', es: 'Trípode' },
  'O tripé apoia a câmera e a mantém parada. Não transporta sinal: é equipamento de apoio.': { en: 'The tripod supports the camera and keeps it steady. It carries no signal: it is support gear.', es: 'El trípode apoya la cámara y la mantiene quieta. No transporta señal: es equipo de apoyo.' },
  'Como usa': { en: 'How to use it', es: 'Cómo se usa' },
  'A câmera descança sobre a cabeça do tripé. Ajuste a altura e nivele antes de começar.': { en: 'The camera rests on the tripod head. Adjust the height and level it before starting.', es: 'La cámara descansa sobre la cabeza del trípode. Ajusta la altura y nivélala antes de empezar.' },
  'Sem cabo': { en: 'No cable', es: 'Sin cable' },
  'Não há entrada nem saída de vídeo. O jogo só pede um tripé por câmera na bancada.': { en: 'There is no video input or output. The game only asks for one tripod per camera on the bench.', es: 'No hay entrada ni salida de vídeo. El juego solo pide un trípode por cámara en la mesa.' },
  'Na prática': { en: 'In practice', es: 'En la práctica' },
  'Câmera no tripé, cabo HDMI ou SDI saindo dela. Pedestal, monope e gimbal contam como apoio.': { en: 'Camera on a tripod, HDMI or SDI cable coming out of it. Pedestals, monopods and gimbals count as support.', es: 'Cámara en el trípode, cable HDMI o SDI saliendo de ella. El pedestal, el monopié y el gimbal cuentan como apoyo.' },
  'Monitor de retorno': { en: 'Confidence monitor', es: 'Monitor de retorno' },
  'O monitor mostra o que o operador está vendo: programa, preview ou as fontes. É a referência visual da house mix.': { en: 'The monitor shows what the operator is seeing: program, preview or the sources. It is the visual reference at the house mix.', es: 'El monitor muestra lo que ve el operador: programa, vista previa o las fuentes. Es la referencia visual del house mix.' },
  'HDMI ou SDI, conforme o modelo. Precisa de energia para acender.': { en: 'HDMI or SDI, depending on the model. It needs power to turn on.', es: 'HDMI o SDI, según el modelo. Necesita energía para encenderse.' },
  'Geralmente nada. Alguns monitores têm saída de loop para repetir a imagem em outro ponto.': { en: 'Usually nothing. Some monitors have a loop output to repeat the image elsewhere.', es: 'Normalmente nada. Algunos monitores tienen salida en bucle para repetir la imagen en otro punto.' },
  'Exemplo': { en: 'Example', es: 'Ejemplo' },
  'Saída HDMI do computador ou da mesa de corte → entrada HDMI do monitor. O checklist confirma o que a tela mostra.': { en: 'Computer or switcher HDMI output → monitor HDMI input. The checklist confirms what the screen shows.', es: 'Salida HDMI de la computadora o del mezclador → entrada HDMI del monitor. El checklist confirma lo que muestra la pantalla.' },
  'Mesa de corte / switcher': { en: 'Switcher / vision mixer', es: 'Mezclador / switcher' },
  'O switcher junta várias fontes e escolhe qual vai ao ar. Pode ser hardware ou um computador com software de corte.': { en: 'The switcher brings several sources together and picks which one goes on air. It can be hardware or a computer running switching software.', es: 'El mezclador reúne varias fuentes y elige cuál sale al aire. Puede ser hardware o una computadora con software de corte.' },
  'Várias entradas HDMI ou SDI (uma por câmera) e, se houver áudio, entradas XLR ou USB.': { en: 'Several HDMI or SDI inputs (one per camera) and, if there is audio, XLR or USB inputs.', es: 'Varias entradas HDMI o SDI (una por cámara) y, si hay audio, entradas XLR o USB.' },
  'Programa em HDMI/SDI para monitor e retornos, e saída de rede para o encoder ou a internet.': { en: 'Program on HDMI/SDI for monitors and returns, plus a network output to the encoder or the internet.', es: 'Programa en HDMI/SDI para monitores y retornos, y salida de red al encoder o a internet.' },
  'Atenção': { en: 'Attention', es: 'Atención' },
  'O switcher com encoder integrado não conta como encoder separado no jogo: a transmissão dedicada protege a live se o corte reiniciar.': { en: 'A switcher with a built-in encoder does not count as a separate encoder in the game: a dedicated streamer protects the live if switching restarts.', es: 'Un mezclador con encoder integrado no cuenta como encoder separado en el juego: una transmisión dedicada protege la emisión si el corte se reinicia.' },
  'Captura USB': { en: 'USB capture', es: 'Capturadora USB' },
  'Um adaptador pequeno que transforma HDMI em USB para o computador enxergar uma câmera como se fosse webcam.': { en: 'A small adapter that turns HDMI into USB so the computer sees a camera as if it were a webcam.', es: 'Un adaptador pequeño que convierte HDMI en USB para que la computadora vea una cámara como si fuera una webcam.' },
  'HDMI da câmera ou do switcher na entrada do adaptador.': { en: 'HDMI from the camera or switcher into the adapter input.', es: 'HDMI de la cámara o del mezclador a la entrada del adaptador.' },
  'USB para uma porta USB do computador. HDMI não encaixa direto em USB.': { en: 'USB into a computer USB port. HDMI does not plug straight into USB.', es: 'USB a un puerto USB de la computadora. HDMI no se conecta directamente a USB.' },
  'Quando usar': { en: 'When to use it', es: 'Cuándo usarla' },
  'Uma fonte, curta distância e orçamento apertado. Para várias câmeras, use uma placa PCIe.': { en: 'One source, short distance and a tight budget. For several cameras, use a PCIe card.', es: 'Una fuente, corta distancia y presupuesto ajustado. Para varias cámaras, usa una tarjeta PCIe.' },
  'Captura PCIe': { en: 'PCIe capture', es: 'Capturadora PCIe' },
  'Placa instalada dentro do computador, com várias entradas de vídeo de uma vez.': { en: 'A card installed inside the computer, with several video inputs at once.', es: 'Una tarjeta instalada dentro de la computadora, con varias entradas de vídeo a la vez.' },
  'Quatro, oito ou mais entradas HDMI ou SDI, dependendo do modelo.': { en: 'Four, eight or more HDMI or SDI inputs, depending on the model.', es: 'Cuatro, ocho o más entradas HDMI o SDI, según el modelo.' },
  'O sinal entra direto no barramento do computador; na bancada, a placa repassa o sinal para o programa.': { en: 'The signal goes straight onto the computer bus; on the bench, the card passes the signal to the program.', es: 'La señal entra directo en el bus de la computadora; en la mesa, la tarjeta pasa la señal al programa.' },
  'Produções com várias câmeras. Com câmeras longe, prefira entradas SDI ou conversores na origem.': { en: 'Productions with several cameras. With cameras far away, prefer SDI inputs or converters at the source.', es: 'Producciones con varias cámaras. Con cámaras lejos, prefiere entradas SDI o conversores en el origen.' },
  'Microfone': { en: 'Microphone', es: 'Micrófono' },
  'O microfone transforma som em sinal elétrico. Com fio sai em XLR; sem fio precisa de transmissor e receptor.': { en: 'The microphone turns sound into an electrical signal. Wired mics output XLR; wireless ones need a transmitter and receiver.', es: 'El micrófono transforma el sonido en señal eléctrica. Con cable sale por XLR; inalámbrico necesita transmisor y receptor.' },
  'O som da voz ou do ambiente. Microfone sem fio usa pilhas; o com fio, não.': { en: 'The sound of a voice or the room. A wireless mic uses batteries; a wired one does not.', es: 'El sonido de la voz o del ambiente. El micrófono inalámbrico usa pilas; el de cable, no.' },
  'XLR para a mesa de som ou interface. A mesa precisa receber esse sinal para misturar.': { en: 'XLR to the audio mixer or interface. The mixer must receive the signal to mix it.', es: 'XLR a la consola de audio o a la interfaz. La consola debe recibir la señal para mezclarla.' },
  'Microfone → XLR → mesa de som → USB → computador de corte → internet.': { en: 'Microphone → XLR → audio mixer → USB → switching computer → internet.', es: 'Micrófono → XLR → consola de audio → USB → computadora de corte → internet.' },
  'Interface de áudio': { en: 'Audio interface', es: 'Interfaz de audio' },
  'A interface converte o analógico dos microfones em áudio digital para o computador.': { en: 'The interface converts analog microphone signals into digital audio for the computer.', es: 'La interfaz convierte la señal analógica de los micrófonos en audio digital para la computadora.' },
  'Entradas XLR para microfones e energia. Modelos maiores têm mais canais.': { en: 'XLR inputs for microphones and power. Larger models have more channels.', es: 'Entradas XLR para micrófonos y energía. Los modelos más grandes tienen más canales.' },
  'USB para o computador. Ela digitaliza, mas não faz a mixagem: isso é trabalho da mesa.': { en: 'USB to the computer. It digitizes but does not mix: that is the mixer’s job.', es: 'USB a la computadora. Digitaliza, pero no mezcla: eso es trabajo de la consola.' },
  'Diferença': { en: 'Difference', es: 'Diferencia' },
  'Mesa de som mistura e tem auxiliares de retorno; interface só converte canais.': { en: 'A mixer blends and has return auxiliaries; an interface only converts channels.', es: 'La consola mezcla y tiene auxiliares de retorno; la interfaz solo convierte canales.' },
  'Mesa de som': { en: 'Audio mixer', es: 'Consola de audio' },
  'A mesa recebe vários microfones, ajusta volume e equalização e monta a mixagem do evento.': { en: 'The mixer takes several microphones, adjusts level and EQ, and builds the event mix.', es: 'La consola recibe varios micrófonos, ajusta volumen y ecualización y arma la mezcla del evento.' },
  'Várias entradas XLR, uma por microfone, mais energia.': { en: 'Several XLR inputs, one per microphone, plus power.', es: 'Varias entradas XLR, una por micrófono, más energía.' },
  'Master XLR para o corte ou o PA, e auxiliar para retorno de fone ou in-ear.': { en: 'Master XLR to the switcher or PA, plus an auxiliary for headphone or in-ear return.', es: 'Master XLR al corte o al PA, y auxiliar para retorno de auriculares o in-ear.' },
  'Na house mix': { en: 'At the house mix', es: 'En el house mix' },
  'Microfone → entrada XLR da mesa → saída Master → computador. Retorno não é programa: sai pelo auxiliar.': { en: 'Microphone → mixer XLR input → Master output → computer. A return is not the program: it leaves through the auxiliary.', es: 'Micrófono → entrada XLR de la consola → salida Master → computadora. El retorno no es el programa: sale por el auxiliar.' },
  'Conversor HDMI/SDI': { en: 'HDMI/SDI converter', es: 'Conversor HDMI/SDI' },
  'O conversor traduz HDMI para SDI ou SDI para HDMI. Os dois padrões não encaixam diretamente.': { en: 'The converter translates HDMI to SDI or SDI to HDMI. The two standards do not plug into each other directly.', es: 'El conversor traduce HDMI a SDI o SDI a HDMI. Los dos estándares no se conectan directamente.' },
  'Direção': { en: 'Direction', es: 'Dirección' },
  'Respeite a seta do aparelho: entrada SDI e saída HDMI, ou entrada HDMI e saída SDI.': { en: 'Respect the arrow on the device: SDI in and HDMI out, or HDMI in and SDI out.', es: 'Respeta la flecha del aparato: entrada SDI y salida HDMI, o entrada HDMI y salida SDI.' },
  'Energia': { en: 'Power', es: 'Energía' },
  'A maioria dos conversores ativos precisa de energia na bancada.': { en: 'Most active converters need power on the bench.', es: 'La mayoría de los conversores activos necesitan energía en la mesa.' },
  'Por que usar': { en: 'Why use it', es: 'Por qué usarlo' },
  'HDMI é comum em compactas e monitores; SDI aguenta cabos longos. O conversor faz a ponte perto da câmera.': { en: 'HDMI is common on compact cameras and monitors; SDI handles long cables. The converter bridges them near the camera.', es: 'HDMI es común en cámaras compactas y monitores; el SDI aguanta cables largos. El conversor hace el puente cerca de la cámara.' },
  'Encoder de transmissão': { en: 'Streaming encoder', es: 'Codificador de transmisión' },
  'O encoder transforma o programa em stream e publica na internet. Pode ser um computador ou um aparelho dedicado.': { en: 'The encoder turns the program into a stream and publishes it online. It can be a computer or a dedicated device.', es: 'El codificador convierte el programa en una transmisión y la publica en internet. Puede ser una computadora o un aparato dedicado.' },
  'Vídeo por HDMI ou SDI (via captura, se for computador) e rede RJ45.': { en: 'Video over HDMI or SDI (through a capture card if it is a computer) and RJ45 network.', es: 'Vídeo por HDMI o SDI (mediante capturadora si es computadora) y red RJ45.' },
  'RJ45 para o switch ou o ponto de internet do local.': { en: 'RJ45 to the switch or the venue internet point.', es: 'RJ45 al switch o al punto de internet del local.' },
  'Encoder separado': { en: 'Separate encoder', es: 'Codificador separado' },
  'Na carreira, corte e transmissão em equipamentos diferentes evitam que um reinício derrube a live.': { en: 'In the career, switching and streaming on different devices prevent a restart from dropping the live.', es: 'En la carrera, cortar y transmitir en equipos distintos evita que un reinicio tire la emisión.' },
  'Switch de rede': { en: 'Network switch', es: 'Switch de red' },
  'O switch multiplica portas de rede e liga computadores, encoders, câmeras IP e controles na mesma rede.': { en: 'The switch multiplies network ports and connects computers, encoders, IP cameras and controls on the same network.', es: 'El switch multiplica puertos de red y conecta computadoras, codificadores, cámaras IP y controles en la misma red.' },
  'Várias portas RJ45, incluindo o uplink que traz a internet do local.': { en: 'Several RJ45 ports, including the uplink that brings the venue internet.', es: 'Varios puertos RJ45, incluido el uplink que trae internet del local.' },
  'Cada porta liga um equipamento por cabo de rede. Um cabo não atende dois destinos ao mesmo tempo.': { en: 'Each port connects one device by network cable. One cable cannot serve two destinations at once.', es: 'Cada puerto conecta un equipo por cable de red. Un cable no atiende dos destinos a la vez.' },
  'Internet do local → switch → encoder. Cabo de rede é mais estável que Wi-Fi na transmissão.': { en: 'Venue internet → switch → encoder. A network cable is more stable than Wi-Fi for streaming.', es: 'Internet del local → switch → codificador. El cable de red es más estable que Wi-Fi para transmitir.' },

  // ----- chrome da UI e rótulos dos desenhos SVG -----
  'Formação · house mix': { en: 'Training · house mix', es: 'Formación · house mix' },
  'Fechar': { en: 'Close', es: 'Cerrar' },
  'Slides': { en: 'Slides', es: 'Diapositivas' },
  'Slides de formação': { en: 'Training slides', es: 'Diapositivas de formación' },
  'Quadros curtos por equipamento, com desenho e explicação.': { en: 'Short frames per device, with drawings and explanations.', es: 'Cuadros breves por equipo, con dibujos y explicaciones.' },
  'Abrir slides de formação': { en: 'Open training slides', es: 'Abrir diapositivas de formación' },
  'Slides · {name}': { en: 'Slides · {name}', es: 'Diapositivas · {name}' },
  'Quadros locais em HTML/SVG: sem vídeo externo e sem servidor. Use Anterior e Próxima para estudar.': { en: 'Local HTML/SVG frames: no external video and no server. Use Previous and Next to study.', es: 'Cuadros locales en HTML/SVG: sin vídeo externo ni servidor. Usa Anterior y Siguiente para estudiar.' },
  '← Anterior': { en: '← Previous', es: '← Anterior' },
  'Próxima →': { en: 'Next →', es: 'Siguiente →' },
  'Quadro {n} de {total}': { en: 'Frame {n} of {total}', es: 'Cuadro {n} de {total}' },
  'Ir para o quadro {n}': { en: 'Go to frame {n}', es: 'Ir al cuadro {n}' },
  'Quadros do slide': { en: 'Slide frames', es: 'Cuadros de la diapositiva' },
  'Vídeo em breve: o espaço está reservado; os quadros acima já ensinam o equipamento.': { en: 'Video coming soon: the space is reserved; the frames above already teach the equipment.', es: 'Vídeo próximamente: el espacio está reservado; los cuadros de arriba ya enseñan el equipo.' },
  'Desenho esquemático: {kind}': { en: 'Schematic drawing: {kind}', es: 'Dibujo esquemático: {kind}' },
  'CÂMERA': { en: 'CAMERA', es: 'CÁMARA' },
  'MONITOR': { en: 'MONITOR', es: 'MONITOR' },
  'SWITCHER': { en: 'SWITCHER', es: 'MEZCLADOR' },
  'CAPTURA': { en: 'CAPTURE', es: 'CAPTURADORA' },
  'MIC': { en: 'MIC', es: 'MIC' },
  'INTERFACE': { en: 'INTERFACE', es: 'INTERFAZ' },
  'MESA DE SOM': { en: 'AUDIO MIXER', es: 'CONSOLA DE AUDIO' },
  'CONVERSOR': { en: 'CONVERTER', es: 'CONVERSOR' },
  'ENCODER': { en: 'ENCODER', es: 'CODIFICADOR' },
  'SWITCH': { en: 'SWITCH', es: 'SWITCH' },
  'PGM': { en: 'PGM', es: 'PGM' },
  'RED': { en: 'NETWORK', es: 'RED' },
  'FONTE': { en: 'SOURCE', es: 'FUENTE' },
  'CORTE': { en: 'SWITCHING', es: 'CORTE' },
  'NET': { en: 'NET', es: 'RED' },
  'TOMADA': { en: 'OUTLET', es: 'TOMA' },
  'EQUIPO': { en: 'DEVICE', es: 'EQUIPO' },
  'ENTRADAS': { en: 'INPUTS', es: 'ENTRADAS' },
  'SAÍDAS': { en: 'OUTPUTS', es: 'SALIDAS' },
  'in': { en: 'in', es: 'entrada' },
  'out': { en: 'out', es: 'salida' },
  'master': { en: 'master', es: 'master' },
  'aux': { en: 'aux', es: 'aux' },
  'XLR → mesa': { en: 'XLR → mixer', es: 'XLR → consola' },
  'apoio, não leva sinal': { en: 'support, carries no signal', es: 'apoyo, no lleva señal' },
  'programa / preview': { en: 'program / preview', es: 'programa / vista previa' },
  'entrada → saída': { en: 'input → output', es: 'entrada → salida' },
  'stream na internet': { en: 'stream online', es: 'transmisión en internet' },
  'RJ45 até o ponto do local': { en: 'RJ45 to the venue point', es: 'RJ45 hasta el punto del local' },
  'AC: saída → entrada obrigatória': { en: 'AC: output → required input', es: 'AC: salida → entrada obligatoria' },
  'saída': { en: 'output', es: 'salida' },
  'entrada': { en: 'input', es: 'entrada' }
};

// Chaves simbólicas usadas pela UI: nenhum texto pt aparece em src/ui/slides.js.
// Os rótulos de interface usam o dicionário oficial (strings.js).
import { t as officialT } from '../i18n/i18n.js';
const LABEL = Object.create(null);
export const T = (key, lang, vars) => officialT('slides.' + key, vars);

export function currentLang(fallback = 'pt') {
  try {
    const saved = globalThis.localStorage?.getItem(LANG_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {}
  const html = globalThis.document?.documentElement?.lang || '';
  const prefix = String(html).slice(0, 2).toLowerCase();
  return LANGS.includes(prefix) ? prefix : fallback;
}

// Resolve pt | {pt,en,es} | chave de LABEL. Idioma desconhecido cai em en e depois pt.
export function slideText(v, lang = currentLang(), vars) {
  if (v == null) return '';
  const source = typeof v === 'object' && !Array.isArray(v)
    ? (v.pt ?? v.en ?? v.es ?? '')
    : String(v);
  const entry = typeof v === 'object' && !Array.isArray(v) ? v : (SLIDE_I18N[source] || null);
  const code = LANGS.includes(lang) ? lang : 'en';
  let out = entry && entry[code] ? String(entry[code]) : source;
  if (!out && entry?.pt) out = String(entry.pt);
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return out;
}

// Atalho para a UI: T('camera') resolve LABEL.camera no idioma corrente.

