// Formação B1–B2: primeiras produções como operador de montagem.
// Extraído da homologação (`src/data/operator.js`) com i18n oficial pt/en/es.
// B1 = gravação local sem internet; B2 = reunião híbrida com computador e internet.
// Segue o mesmo mini-DSL de requisitos de `briefings.js` (nenhum motor novo).

const T = (pt, en, es) => ({ pt, en, es });

export const OPERATOR = [
  {
    id: 'b1-gravacao',
    title: T('B1 · Gravando um podcast', 'B1 · Recording a podcast', 'B1 · Grabando un pódcast'),
    guided: true,
    local: true,
    client: T('Estúdio pequeno · gravação de episódio', 'Small studio · episode recording', 'Estudio pequeño · grabación de episodio'),
    chapter: T('Operador de montagem', 'Assembly operator', 'Operador de montaje'),
    minLevel: 1,
    requires: ['f0-08-avaliacao'],
    budget: 1300,
    stars: { efficiency: 1.15, mistakes: 3 },
    skill: T('Gravar vídeo e áudio com monitoração, sem internet', 'Record video and audio with monitoring, no internet', 'Grabar vídeo y audio con monitorización, sin internet'),
    summary: T(
      'Primeiro trabalho como operador: gravar um episódio de podcast em vídeo e áudio, sem transmissão. A câmera precisa aparecer no monitor e no gravador de vídeo, e o microfone precisa chegar no gravador de áudio.',
      'Your first job as an operator: record a podcast episode in video and audio, with no stream. The camera must appear on the monitor and on the video recorder, and the microphone must reach the audio recorder.',
      'Primer trabajo como operador: grabar un episodio de pódcast en vídeo y audio, sin transmisión. La cámara debe aparecer en el monitor y en el grabador de vídeo, y el micrófono debe llegar al grabador de audio.'
    ),
    rundown: [
      ['14:00', T('Briefing', 'Briefing', 'Briefing'), T('O cliente quer o episódio gravado em vídeo e áudio separados.', 'The client wants the episode recorded as separate video and audio files.', 'El cliente quiere el episodio grabado en vídeo y audio por separado.')],
      ['14:10', T('Vídeo', 'Video', 'Vídeo'), T('Câmera, distribuidor, monitor de conferência e gravador de vídeo.', 'Camera, distributor, conference monitor and video recorder.', 'Cámara, distribuidor, monitor de conferencia y grabador de vídeo.')],
      ['14:25', T('Áudio', 'Audio', 'Audio'), T('Microfone na mesa e gravação de áudio fora da câmera.', 'Microphone into the mixer, audio recorded outside the camera.', 'Micrófono en la mesa y grabación de audio fuera de la cámara.')],
      ['14:45', T('Conferência', 'Check', 'Comprobación'), T('Os dois gravadores recebem sinal; a internet não entra nesta etapa.', 'Both recorders receive signal; the internet is not involved at this stage.', 'Ambos grabadores reciben señal; internet no interviene en esta etapa.')],
    ],
    notes: [
      T('Esta fase é local: não precisa de internet nem de transmissão.', 'This phase is local: no internet or streaming is needed.', 'Esta fase es local: no necesita internet ni transmisión.'),
      T('A câmera tem uma saída HDMI só. Para levar a mesma imagem ao monitor e ao gravador, distribua o sinal.', 'The camera has only one HDMI output. To send the same image to the monitor and the recorder, distribute the signal.', 'La cámara tiene una sola salida HDMI. Para llevar la misma imagen al monitor y al grabador, distribuya la señal.'),
      T('O gravador de vídeo grava a imagem da câmera; o gravador de áudio grava a saída da mesa.', 'The video recorder captures the camera image; the audio recorder captures the mixer output.', 'El grabador de vídeo graba la imagen de la cámara; el grabador de audio graba la salida de la mesa.'),
      T('O monitor serve para conferir o enquadramento enquanto a gravação acontece.', 'The monitor lets you check the framing while recording.', 'El monitor sirve para comprobar el encuadre mientras se graba.'),
      T('A verba é apertada: dois gravadores e um distribuidor já pesam.', 'The budget is tight: two recorders and a distributor already add up.', 'El presupuesto es ajustado: dos grabadores y un distribuidor ya pesan.'),
    ],
    coach: [
      T('Adicione câmera, tripé, distribuidor, monitor e gravador de vídeo.', 'Add camera, tripod, distributor, monitor and video recorder.', 'Agregue cámara, trípode, distribuidor, monitor y grabador de vídeo.'),
      T('Distribua o HDMI da câmera para o monitor e para o gravador.', 'Distribute the camera HDMI to the monitor and the recorder.', 'Distribuya el HDMI de la cámara al monitor y al grabador.'),
      T('Leve o microfone à mesa e a saída da mesa ao gravador de áudio.', 'Run the microphone to the mixer and the mixer output to the audio recorder.', 'Lleve el micrófono a la mesa y la salida de la mesa al grabador de audio.'),
      T('Ligue tudo e confira os dois gravadores.', 'Power everything and check both recorders.', 'Encienda todo y compruebe ambos grabadores.'),
    ],
    requirements: [
      { id: 'vrec', label: T('Gravador de vídeo recebendo a câmera', 'Video recorder receiving the camera', 'Grabador de vídeo recibiendo la cámara'), check: { type: 'shows', role: 'recorder', source: 'camera', min: 1 }, hint: T('Câmera → distribuidor → gravador de vídeo. Não basta ter o gravador: ele precisa receber a imagem.', 'Camera → distributor → video recorder. Having the recorder is not enough: it must receive the image.', 'Cámara → distribuidor → grabador de vídeo. No basta tener el grabador: debe recibir la imagen.') },
      { id: 'mon', label: T('Monitor mostrando a câmera', 'Monitor showing the camera', 'Monitor mostrando la cámara'), check: { type: 'shows', role: 'monitor', source: 'camera', min: 1 }, hint: T('A mesma saída da câmera precisa chegar ao monitor. Use o distribuidor.', 'The same camera output must reach the monitor. Use a distributor.', 'La misma salida de la cámara debe llegar al monitor. Use un distribuidor.') },
      { id: 'arec', label: T('Gravador de áudio recebendo o microfone', 'Audio recorder receiving the microphone', 'Grabador de audio recibiendo el micrófono'), check: { type: 'fed', role: 'audio-recorder', min: 1 }, hint: T('Microfone → mesa de som → gravador de áudio por XLR.', 'Microphone → mixer → audio recorder over XLR.', 'Micrófono → mesa de sonido → grabador de audio por XLR.') },
      { id: 'dist', label: T('Distribuidor de vídeo na bancada', 'Video distributor on the bench', 'Distribuidor de vídeo en la mesa'), check: { type: 'count', role: 'distributor', min: 1 }, hint: T('Uma saída de câmera não alimenta dois destinos. Adicione um distribuidor.', 'One camera output cannot feed two destinations. Add a distributor.', 'Una salida de cámara no alimenta dos destinos. Agregue un distribuidor.') },
      { id: 'power', label: T('Tudo ligado e funcionando', 'Everything powered and running', 'Todo encendido y funcionando'), check: { type: 'allActive' }, hint: T('Câmera, distribuidor, dois gravadores, monitor e mesa precisam de energia. Use réguas.', 'Camera, distributor, both recorders, monitor and mixer need power. Use power strips.', 'Cámara, distribuidor, ambos grabadores, monitor y mesa necesitan energía. Use regletas.') },
      { id: 'tripe', label: T('Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'), check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: T('A câmera fica firme no tripé durante a gravação.', 'The camera stays steady on the tripod while recording.', 'La cámara permanece firme en el trípode durante la grabación.') },
      { id: 'budget', label: T('Custo dentro da verba', 'Cost within budget', 'Costo dentro del presupuesto'), check: { type: 'budget' }, hint: T('A verba é apertada; não adicione transmissão nem equipamento fora do checklist.', 'The budget is tight; do not add streaming or gear outside the checklist.', 'El presupuesto es ajustado; no agregue transmisión ni equipo fuera de la lista.') },
    ],
  },
  {
    id: 'b2-reuniao',
    title: T('B2 · Reunião híbrida', 'B2 · Hybrid meeting', 'B2 · Reunión híbrida'),
    guided: true,
    client: T('Escritório · reunião com participantes remotos', 'Office · meeting with remote participants', 'Oficina · reunión con participantes remotos'),
    chapter: T('Operador de montagem', 'Assembly operator', 'Operador de montaje'),
    minLevel: 1,
    requires: ['b1-gravacao'],
    budget: 2000,
    stars: { efficiency: 1.15, mistakes: 3 },
    venue: ['local-tomada', 'local-internet', 'local-telao'],
    skill: T('Levar câmera e microfone ao computador e mostrar o programa na sala', 'Bring camera and microphone into the computer and show the program in the room', 'Llevar cámara y micrófono a la computadora y mostrar el programa en la sala'),
    summary: T(
      'Reunião híbrida: parte das pessoas está na sala, parte está na chamada. A câmera e o microfone entram no computador, a TV da sala mostra o programa e a reunião vai para a internet.',
      'A hybrid meeting: some people are in the room, some are on the call. The camera and microphone feed the computer, the room TV shows the program and the meeting goes out to the internet.',
      'Una reunión híbrida: algunas personas están en la sala y otras en la llamada. La cámara y el micrófono entran a la computadora, la TV de la sala muestra el programa y la reunión va a internet.'
    ),
    rundown: [
      ['09:00', T('Abertura', 'Opening', 'Apertura'), T('O computador recebe a chamada e o apresentador fala na sala.', 'The computer receives the call and the presenter speaks in the room.', 'La computadora recibe la llamada y el presentador habla en la sala.')],
      ['09:05', T('Entrada', 'Inputs', 'Entradas'), T('Câmera e microfone precisam chegar no computador.', 'Camera and microphone must reach the computer.', 'La cámara y el micrófono deben llegar a la computadora.')],
      ['09:15', T('Sala', 'Room', 'Sala'), T('A TV local mostra o programa para quem está presencial.', 'The room TV shows the program to the people present.', 'La TV local muestra el programa a quienes están presentes.')],
      ['10:00', T('Encerramento', 'Closing', 'Cierre'), T('A chamada termina e a transmissão é encerrada.', 'The call ends and the stream is closed.', 'La llamada termina y la transmisión se cierra.')],
    ],
    notes: [
      T('A câmera entra no computador pela captura HDMI → USB.', 'The camera enters the computer through HDMI → USB capture.', 'La cámara entra a la computadora mediante captura HDMI → USB.'),
      T('O microfone entra na interface e a interface entrega o áudio ao computador por USB.', 'The microphone enters the interface and the interface delivers audio to the computer over USB.', 'El micrófono entra a la interfaz y la interfaz entrega el audio a la computadora por USB.'),
      T('A TV da sala mostra o programa do computador; é diferente do monitor do operador.', 'The room TV shows the computer program; it is different from the operator monitor.', 'La TV de la sala muestra el programa de la computadora; es distinta del monitor del operador.'),
      T('A reunião vai para a internet pelo cabo de rede do computador.', 'The meeting goes to the internet through the computer network cable.', 'La reunión va a internet por el cable de red de la computadora.'),
      T('A TV do local é fixa; não precisa de energia da produtora nem entra na verba.', 'The room TV is fixed; it needs no production power and is not counted in the budget.', 'La TV del local es fija; no necesita energía de producción ni cuenta en el presupuesto.'),
    ],
    coach: [
      T('Adicione câmera, tripé, captura, computador, interface, microfone e monitor.', 'Add camera, tripod, capture, computer, interface, microphone and monitor.', 'Agregue cámara, trípode, captura, computadora, interfaz, micrófono y monitor.'),
      T('Câmera → captura → computador; microfone → interface → computador.', 'Camera → capture → computer; microphone → interface → computer.', 'Cámara → captura → computadora; micrófono → interfaz → computadora.'),
      T('Computador → TV da sala e computador → monitor do operador.', 'Computer → room TV and computer → operator monitor.', 'Computadora → TV de la sala y computadora → monitor del operador.'),
      T('Computador → internet e clique em Testar transmissão.', 'Computer → internet and click Test stream.', 'Computadora → internet y haga clic en Probar transmisión.'),
    ],
    requirements: [
      { id: 'cam', label: T('Câmera chegando na internet', 'Camera reaching the internet', 'Cámara llegando a internet'), check: { type: 'reach', role: 'camera', min: 1 }, hint: T('Câmera → captura → computador → internet.', 'Camera → capture → computer → internet.', 'Cámara → captura → computadora → internet.') },
      { id: 'mixer', label: T('Computador de corte na internet', 'Switcher computer on the internet', 'Computadora de corte en internet'), check: { type: 'reach', role: 'mixer', min: 1 }, hint: T('Ligue a saída de rede do computador na internet do local.', 'Connect the computer network output to the venue internet.', 'Conecte la salida de red de la computadora a internet del local.') },
      { id: 'mic', label: T('Microfone chegando no computador', 'Microphone reaching the computer', 'Micrófono llegando a la computadora'), check: { type: 'fed', role: 'mixer', min: 1 }, hint: T('Microfone → interface → USB do computador. Sem áudio, a reunião fica muda.', 'Microphone → interface → computer USB. Without audio the meeting is silent.', 'Micrófono → interfaz → USB de la computadora. Sin audio, la reunión queda muda.') },
      { id: 'sala', label: T('TV da sala mostrando o programa', 'Room TV showing the program', 'TV de la sala mostrando el programa'), check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 }, hint: T('Ligue uma saída HDMI do computador na TV da sala.', 'Connect one computer HDMI output to the room TV.', 'Conecte una salida HDMI de la computadora a la TV de la sala.') },
      { id: 'mon', label: T('Monitor do operador mostrando o programa', 'Operator monitor showing the program', 'Monitor del operador mostrando el programa'), check: { type: 'shows', role: 'monitor', source: 'mixer', min: 1 }, hint: T('Se o computador tem uma saída só, distribua para a TV e para o monitor.', 'If the computer has a single output, distribute it to the TV and the monitor.', 'Si la computadora tiene una sola salida, distribúyala a la TV y al monitor.') },
      { id: 'power', label: T('Tudo ligado e funcionando', 'Everything powered and running', 'Todo encendido y funcionando'), check: { type: 'allActive' }, hint: T('Câmera, computador, monitor e interface precisam de energia.', 'Camera, computer, monitor and interface need power.', 'Cámara, computadora, monitor e interfaz necesitan energía.') },
      { id: 'tripe', label: T('Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'), check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: T('A câmera fica firme no tripé durante a reunião.', 'The camera stays steady on the tripod during the meeting.', 'La cámara permanece firme en el trípode durante la reunión.') },
      { id: 'budget', label: T('Custo dentro da verba', 'Cost within budget', 'Costo dentro del presupuesto'), check: { type: 'budget' }, hint: T('A verba comporta o setup; a TV do local não custa nada.', 'The budget covers the setup; the room TV costs nothing.', 'El presupuesto cubre el montaje; la TV del local no cuesta nada.') },
    ],
  },
];
