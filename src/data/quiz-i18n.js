// Traduções do quiz de formação. Dicionário isolado: a main não precisa editar strings.js.
// QUIZ_I18N é indexado por id de pergunta; cada campo guarda { en, es } (pt vem do próprio quiz.js).
// QUIZ_UI traduz os textos fixos da interface; LABEL gives symbolic keys to src/ui/quiz-ui.js.
// Nenhum texto visível em português fica em src/ui/quiz-ui.js.

export const LANGS = ['pt', 'en', 'es'];
export const LANG_KEY = 'onair-idioma-v1';

export const QUIZ_I18N = {
  q01: {
    prompt: { en: 'Which equipment produces the picture that goes to the house mix?', es: '¿Qué equipo produce la imagen que va al house mix?' },
    options: [{ en: 'Camera', es: 'Cámara' }, { en: 'Tripod', es: 'Trípode' }, { en: 'Power strip', es: 'Regleta' }, { en: 'Monitor', es: 'Monitor' }],
    explanation: { en: 'The camera is the image source. The tripod only supports, the power strip only distributes power and the monitor only shows the signal.', es: 'La cámara es la fuente de imagen. El trípode solo apoya, la regleta solo distribuye energía y el monitor solo muestra la señal.' }
  },
  q02: {
    prompt: { en: 'What is the tripod for on the bench?', es: '¿Para qué sirve el trípode en la mesa?' },
    options: [{ en: 'Support the camera and keep the picture steady', es: 'Apoyar la cámara y mantener la imagen quieta' }, { en: 'Amplify the audio', es: 'Amplificar el audio' }, { en: 'Convert HDMI to SDI', es: 'Convertir HDMI en SDI' }, { en: 'Stream to the internet', es: 'Transmitir a internet' }],
    explanation: { en: 'The tripod is support: it has no video cable and is not part of the signal path.', es: 'El trípode es apoyo: no tiene cable de vídeo y no forma parte del camino de la señal.' }
  },
  q04: {
    prompt: { en: 'Which camera port receives power?', es: '¿Qué puerto de la cámara recibe energía?' },
    options: [{ en: 'AC', es: 'AC' }, { en: 'HDMI', es: 'HDMI' }, { en: 'SDI', es: 'SDI' }, { en: 'XLR', es: 'XLR' }],
    explanation: { en: 'Power enters through the AC port (or a battery on field gear). HDMI and SDI carry video; XLR carries audio.', es: 'La energía entra por el puerto AC (o por pila en equipos de campo). HDMI y SDI llevan vídeo; XLR lleva audio.' }
  },
  q06: {
    prompt: { en: 'Without power on the required input, the device stays inactive and the signal does not pass through.', es: 'Sin energía en la entrada obligatoria, el equipo queda inactivo y la señal no pasa.' },
    options: [{ en: 'True', es: 'Verdadero' }, { en: 'False', es: 'Falso' }],
    explanation: { en: 'That is what the engine checks: required inputs (AC, battery, lens) need a cable from an active device.', es: 'Eso es lo que comprueba el motor: las entradas obligatorias (AC, pila, objetivo) necesitan un cable de un equipo activo.' }
  },
  q07: {
    prompt: { en: 'A wireless microphone usually needs…', es: 'Un micrófono inalámbrico normalmente necesita…' },
    options: [{ en: 'Batteries in the transmitter', es: 'Pilas en el transmisor' }, { en: 'XLR cable straight to the computer', es: 'Cable XLR directo a la computadora' }, { en: 'An HDMI input', es: 'Una entrada HDMI' }, { en: 'No power at all', es: 'Ninguna energía' }],
    explanation: { en: 'The transmitter uses batteries and the receiver plugs into an outlet; audio reaches the mixer over XLR.', es: 'El transmisor usa pilas y el receptor se enchufa a la toma; el audio llega a la consola por XLR.' }
  },
  q08: {
    prompt: { en: 'You plugged the camera AC input into the monitor AC input. What happens?', es: 'Conectaste la entrada AC de la cámara a la entrada AC del monitor. ¿Qué pasa?' },
    options: [{ en: 'Connection refused: output to input is required', es: 'Conexión rechazada: se exige salida a entrada' }, { en: 'The camera powers both', es: 'La cámara alimenta los dos' }, { en: 'The monitor becomes a source', es: 'El monitor se vuelve fuente' }, { en: 'The signal reaches the internet', es: 'La señal llega a internet' }],
    explanation: { en: 'Two inputs do not close the path. Use the AC output of the outlet or power strip for each input.', es: 'Dos entradas no cierran el camino. Usa la salida AC de la toma o de la regleta para cada entrada.' }
  },
  q09: {
    prompt: { en: 'Which cable carries the camera picture to the monitor?', es: '¿Qué cable lleva la imagen de la cámara al monitor?' },
    options: [{ en: 'HDMI', es: 'HDMI' }, { en: 'XLR', es: 'XLR' }, { en: 'RJ45', es: 'RJ45' }, { en: 'AC', es: 'AC' }],
    explanation: { en: 'HDMI is the common video cable on compact cameras and small monitors.', es: 'HDMI es el cable de vídeo común en cámaras compactas y monitores pequeños.' }
  },
  q10: {
    prompt: { en: 'Camera HDMI output plugged into the monitor HDMI output: what is wrong?', es: 'Salida HDMI de la cámara conectada a la salida HDMI del monitor: ¿qué falla?' },
    options: [{ en: 'Both ends are outputs', es: 'Ambos extremos son salidas' }, { en: 'HDMI does not exist', es: 'HDMI no existe' }, { en: 'The monitor needs no power', es: 'El monitor no necesita energía' }, { en: 'Internet is missing', es: 'Falta internet' }],
    explanation: { en: 'The signal must leave one port and enter another. Output to output is refused by the engine.', es: 'La señal debe salir de un puerto y entrar en otro. El motor rechaza salida con salida.' }
  },
  q11: {
    prompt: { en: 'The monitor stays dark even with the right HDMI cable. What to check?', es: 'El monitor sigue apagado aunque el cable HDMI sea correcto. ¿Qué revisar?' },
    options: [{ en: 'Monitor power', es: 'Energía del monitor' }, { en: 'Cable color', es: 'Color del cable' }, { en: 'Client name', es: 'Nombre del cliente' }, { en: 'Phase budget', es: 'Presupuesto de la fase' }],
    explanation: { en: 'The monitor has a required power input. Without it, it does not light up or show the signal.', es: 'El monitor tiene una entrada de energía obligatoria. Sin ella, no se enciende ni muestra la señal.' }
  },
  q12: {
    prompt: { en: 'HDMI is the best choice to run a camera 25 m to the house mix.', es: 'HDMI es la mejor opción para llevar una cámara 25 m hasta el house mix.' },
    options: [{ en: 'False', es: 'Falso' }, { en: 'True', es: 'Verdadero' }],
    explanation: { en: 'HDMI is not reliable over that distance: use SDI or convert to SDI next to the camera.', es: 'HDMI no es fiable a esa distancia: usa SDI o convierte a SDI junto a la cámara.' }
  },
  q13: {
    prompt: { en: 'A wired microphone outputs through which connector?', es: '¿Por qué conector sale un micrófono con cable?' },
    options: [{ en: 'XLR', es: 'XLR' }, { en: 'HDMI', es: 'HDMI' }, { en: 'RJ45', es: 'RJ45' }, { en: 'USB-C', es: 'USB-C' }],
    explanation: { en: 'XLR has three pins and a locking fit, and is the standard output for wired microphones.', es: 'XLR tiene tres pines, encaja con seguro y es la salida estándar de los micrófonos con cable.' }
  },
  q16: {
    prompt: { en: 'What does an audio interface do on its own?', es: '¿Qué hace por sí sola una interfaz de audio?' },
    options: [{ en: 'Digitizes channels for the computer', es: 'Digitaliza los canales para la computadora' }, { en: 'Mixes levels like a console', es: 'Mezcla niveles como una consola' }, { en: 'Cuts between cameras', es: 'Corta entre cámaras' }, { en: 'Publishes the live stream', es: 'Publica la transmisión' }],
    explanation: { en: 'An interface converts analog to digital; mixing is the audio mixer’s job.', es: 'La interfaz convierte analógico en digital; mezclar es trabajo de la consola.' }
  },
  q17: {
    prompt: { en: 'The camera outputs SDI and the monitor only has HDMI. What do you use?', es: 'La cámara sale por SDI y el monitor solo tiene HDMI. ¿Qué usas?' },
    options: [{ en: 'SDI → HDMI converter', es: 'Conversor SDI → HDMI' }, { en: 'HDMI → SDI converter', es: 'Conversor HDMI → SDI' }, { en: 'Another SDI monitor', es: 'Otro monitor SDI' }, { en: 'XLR cable', es: 'Cable XLR' }],
    explanation: { en: 'Direction matters: the converter input is SDI and its output is HDMI, reaching the monitor.', es: 'La dirección importa: la entrada del conversor es SDI y la salida es HDMI, llegando al monitor.' }
  },
  q18: {
    prompt: { en: 'You plugged HDMI into the converter SDI input. Why did it fail?', es: 'Conectaste HDMI a la entrada SDI del conversor. ¿Por qué falló?' },
    options: [{ en: 'Different types do not fit', es: 'Tipos distintos no encajan' }, { en: 'The camera is off', es: 'La cámara está apagada' }, { en: 'The monitor is on air', es: 'El monitor está al aire' }, { en: 'Internet is missing', es: 'Falta internet' }],
    explanation: { en: 'HDMI and SDI are different standards. Use the converter in the right direction.', es: 'HDMI y SDI son estándares distintos. Usa el conversor en la dirección correcta.' }
  },
  q19: {
    prompt: { en: 'An active converter also needs power on the bench.', es: 'Un conversor activo también necesita energía en la mesa.' },
    options: [{ en: 'True', es: 'Verdadero' }, { en: 'False', es: 'Falso' }],
    explanation: { en: 'Yes: active converters have a required input and do not pass signal without power.', es: 'Sí: los conversores activos tienen entrada obligatoria y no pasan señal sin energía.' }
  },
  q20: {
    prompt: { en: 'HDMI compact camera 25 m from the house mix. Which path works?', es: 'Cámara compacta HDMI a 25 m del house mix. ¿Qué camino funciona?' },
    options: [{ en: 'HDMI → HDMI/SDI converter near the camera → SDI cable', es: 'HDMI → conversor HDMI/SDI junto a la cámara → cable SDI' }, { en: 'HDMI direct for 25 m', es: 'HDMI directo a 25 m' }, { en: 'XLR to the monitor', es: 'XLR hasta el monitor' }, { en: 'AC cable to the capture', es: 'Cable AC hasta la capturadora' }],
    explanation: { en: 'The converter near the source turns HDMI into SDI, and the SDI cable handles the distance.', es: 'El conversor junto a la fuente transforma HDMI en SDI y el cable SDI aguanta la distancia.' }
  },
  q21: {
    prompt: { en: 'The computer has no HDMI input. How does the camera get in?', es: 'La computadora no tiene entrada HDMI. ¿Cómo entra la cámara?' },
    options: [{ en: 'Through an HDMI → USB capture', es: 'Mediante una capturadora HDMI → USB' }, { en: 'Over the AC cable', es: 'Por el cable AC' }, { en: 'Through the headphone jack', es: 'Por el conector de auriculares' }, { en: 'Through the monitor XLR port', es: 'Por el puerto XLR del monitor' }],
    explanation: { en: 'The USB capture has an HDMI input and USB output; that is how the computer receives video.', es: 'La capturadora USB tiene entrada HDMI y salida USB; así la computadora recibe el vídeo.' }
  },
  q22: {
    prompt: { en: 'The USB capture has an HDMI input and a … output.', es: 'La capturadora USB tiene entrada HDMI y salida…' },
    options: [{ en: 'USB', es: 'USB' }, { en: 'SDI', es: 'SDI' }, { en: 'XLR', es: 'XLR' }, { en: 'RJ45', es: 'RJ45' }],
    explanation: { en: 'The capture USB output goes to a computer USB port. HDMI does not plug straight into USB.', es: 'La salida USB de la capturadora va a un puerto USB de la computadora. HDMI no se conecta directo a USB.' }
  },
  q23: {
    prompt: { en: 'For four cameras into the computer, the best choice is…', es: 'Para cuatro cámaras en la computadora, lo más indicado es…' },
    options: [{ en: 'PCIe capture card with several inputs', es: 'Tarjeta capturadora PCIe con varias entradas' }, { en: 'Four USB captures in series', es: 'Cuatro capturadoras USB en serie' }, { en: 'An extra tripod', es: 'Un trípode extra' }, { en: 'A bigger power strip', es: 'Una regleta mayor' }],
    explanation: { en: 'A PCIe card has several HDMI/SDI inputs in the same device.', es: 'Una tarjeta PCIe tiene varias entradas HDMI/SDI en el mismo equipo.' }
  },
  q24: {
    prompt: { en: 'You plugged HDMI straight into the computer USB port. Why does the engine refuse it?', es: 'Conectaste HDMI directo al puerto USB de la computadora. ¿Por qué lo rechaza el motor?' },
    options: [{ en: 'Different connector type', es: 'Tipo de conector distinto' }, { en: 'USB port used by power', es: 'Puerto USB ocupado por energía' }, { en: 'The computer has no power', es: 'La computadora no tiene energía' }, { en: 'No monitor', es: 'Falta monitor' }],
    explanation: { en: 'HDMI and USB are different types: a capture card is needed in between.', es: 'HDMI y USB son tipos distintos: hace falta una capturadora en medio.' }
  },
  q25: {
    prompt: { en: 'The program leaves the computer for the internet through which port?', es: '¿Por qué puerto sale el programa de la computadora hacia internet?' },
    options: [{ en: 'RJ45', es: 'RJ45' }, { en: 'HDMI', es: 'HDMI' }, { en: 'XLR', es: 'XLR' }, { en: 'AC', es: 'AC' }],
    explanation: { en: 'The RJ45 network cable carries the stream to the venue internet point.', es: 'El cable de red RJ45 lleva la transmisión al punto de internet del local.' }
  },
  q26: {
    prompt: { en: 'A network cable is more stable than Wi-Fi for a live stream.', es: 'Un cable de red es más estable que Wi-Fi para una transmisión en vivo.' },
    options: [{ en: 'True', es: 'Verdadero' }, { en: 'False', es: 'Falso' }],
    explanation: { en: 'That is why the briefing asks for a wired internet point.', es: 'Por eso el briefing pide un punto de internet por cable.' }
  },
  q28: {
    prompt: { en: 'The camera reached the computer, but the live stream does not start. What is missing?', es: 'La cámara llegó a la computadora, pero la transmisión no sale. ¿Qué falta?' },
    options: [{ en: 'Network cable from the computer to the internet', es: 'Cable de red de la computadora a internet' }, { en: 'Another tripod', es: 'Otro trípode' }, { en: 'More batteries in the camera', es: 'Más pilas en la cámara' }, { en: 'An SDI converter', es: 'Un conversor SDI' }],
    explanation: { en: 'Without the RJ45 cable to the internet, the signal stops at the computer.', es: 'Sin el cable RJ45 hasta internet, la señal se detiene en la computadora.' }
  },
  q35: {
    prompt: { en: 'A network switch is used to…', es: 'Un switch de red sirve para…' },
    options: [{ en: 'Multiply RJ45 ports for network devices', es: 'Multiplicar puertos RJ45 para equipos de red' }, { en: 'Mix microphones', es: 'Mezclar micrófonos' }, { en: 'Convert SDI to HDMI', es: 'Convertir SDI en HDMI' }, { en: 'Support the camera', es: 'Apoyar la cámara' }],
    explanation: { en: 'The switch distributes wired network to the encoder, IP cameras and computers.', es: 'El switch distribuye la red cableada al codificador, cámaras IP y computadoras.' }
  },
  q29: {
    prompt: { en: 'Camera → capture → computer → internet. What enters the computer from the capture?', es: 'Cámara → capturadora → computadora → internet. ¿Qué entra a la computadora desde la capturadora?' },
    options: [{ en: 'Camera HDMI, leaving as USB', es: 'HDMI de la cámara, saliendo como USB' }, { en: 'AC from the outlet', es: 'AC de la toma' }, { en: 'XLR from the microphone', es: 'XLR del micrófono' }, { en: 'RJ45 from the internet', es: 'RJ45 de internet' }],
    explanation: { en: 'The capture takes the camera HDMI and delivers USB to the computer.', es: 'La capturadora toma el HDMI de la cámara y entrega USB a la computadora.' }
  },
  q30: {
    prompt: { en: 'In the diagram mic → mixer → computer, which cable leaves the mixer?', es: 'En el esquema mic → consola → computadora, ¿qué cable sale de la consola?' },
    options: [{ en: 'USB', es: 'USB' }, { en: 'HDMI', es: 'HDMI' }, { en: 'AC', es: 'AC' }, { en: 'SDI', es: 'SDI' }],
    explanation: { en: 'The audio mixer delivers the mix to the computer over USB on the bench.', es: 'La consola entrega la mezcla a la computadora por USB en la mesa.' }
  },
  q33: {
    prompt: { en: 'What does the switcher do at the house mix?', es: '¿Qué hace el mezclador en el house mix?' },
    options: [{ en: 'Picks which source goes on air', es: 'Elige qué fuente sale al aire' }, { en: 'Only lights the stage', es: 'Solo ilumina el escenario' }, { en: 'Distributes power', es: 'Distribuye energía' }, { en: 'Records audio', es: 'Graba audio' }],
    explanation: { en: 'The switcher takes the sources and chooses the program; it can be hardware or a computer.', es: 'El mezclador recibe las fuentes y elige el programa; puede ser hardware o una computadora.' }
  },
  q34: {
    prompt: { en: 'Why use an encoder separate from the switching computer?', es: '¿Por qué usar un codificador separado de la computadora de corte?' },
    options: [{ en: 'So the live does not drop if switching restarts', es: 'Para que la emisión no caiga si el corte se reinicia' }, { en: 'Because HDMI does not enter the monitor', es: 'Porque HDMI no entra al monitor' }, { en: 'To reduce camera count', es: 'Para reducir el número de cámaras' }, { en: 'Because the switcher has no power', es: 'Porque el mezclador no tiene energía' }],
    explanation: { en: 'Keeping switching and streaming apart means restarting the switch does not drop the stream.', es: 'Separar corte y transmisión evita que reiniciar el corte tire la emisión.' }
  },
  q38: {
    prompt: { en: 'The port is already used by another cable. What to do?', es: 'El puerto ya está ocupado por otro cable. ¿Qué hacer?' },
    options: [{ en: 'Use another free port of the same type or remove the cable', es: 'Usar otro puerto libre del mismo tipo o quitar el cable' }, { en: 'Plug another cable on top', es: 'Conectar otro cable encima' }, { en: 'Change the cable color', es: 'Cambiar el color del cable' }, { en: 'Reset the career', es: 'Borrar la carrera' }],
    explanation: { en: 'Each port accepts one cable. The engine refuses the second plug with reason "busy".', es: 'Cada puerto acepta un cable. El motor rechaza la segunda conexión con motivo "busy".' }
  },
  q39: {
    prompt: { en: 'A connection error on the bench…', es: 'Un error de conexión en la mesa…' },
    options: [{ en: 'Does not block the game: the refused cable is not added', es: 'No bloquea el juego: el cable rechazado no se agrega' }, { en: 'Erases the save', es: 'Borra la partida guardada' }, { en: 'Ends the career', es: 'Termina la carrera' }, { en: 'Costs XP right away', es: 'Quita XP al instante' }],
    explanation: { en: 'The refused plug only counts for the third star; you can fix it and continue.', es: 'La conexión rechazada solo cuenta para la tercera estrella; puedes corregirla y continuar.' }
  },
  q40: {
    prompt: { en: 'SDI cable into the monitor HDMI input: what is the diagnosis?', es: 'Cable SDI en la entrada HDMI del monitor: ¿cuál es el diagnóstico?' },
    options: [{ en: 'Different types: use a converter or change the port', es: 'Tipos distintos: usa un conversor o cambia el puerto' }, { en: 'The monitor is broken', es: 'El monitor está averiado' }, { en: 'A battery is missing', es: 'Falta una pila' }, { en: 'The cable is short', es: 'El cable es corto' }],
    explanation: { en: 'The engine flags the wrong type and suggests the converter in the right direction.', es: 'El motor avisa del tipo equivocado y sugiere el conversor en la dirección correcta.' }
  },
  q41: {
    prompt: { en: 'Two HDMI outputs plugged into each other. Why is it refused?', es: 'Dos salidas HDMI conectadas entre sí. ¿Por qué se rechaza?' },
    options: [{ en: 'Direction: an output must enter an input', es: 'Dirección: una salida debe entrar en una entrada' }, { en: 'Cable type', es: 'Tipo de cable' }, { en: 'Budget exceeded', es: 'Presupuesto excedido' }, { en: 'Port occupied', es: 'Puerto ocupado' }],
    explanation: { en: 'The reason is "dir": the signal must leave one end and enter the other.', es: 'El motivo es "dir": la señal debe salir de un extremo y entrar en el otro.' }
  }
};

export const QUIZ_UI = {
  'Formação · quiz': { en: 'Training · quiz', es: 'Formación · quiz' },
  'Fechar': { en: 'Close', es: 'Cerrar' },
  'Quiz da etapa': { en: 'Phase quiz', es: 'Cuestionario de la fase' },
  'Quiz': { en: 'Quiz', es: 'Cuestionario' },
  'Quiz de formação': { en: 'Training quiz', es: 'Cuestionario de formación' },
  'Perguntas curtas: errar explica e nunca trava o jogo.': { en: 'Short questions: wrong answers explain and never block the game.', es: 'Preguntas breves: equivocarse explica y nunca bloquea el juego.' },
  'Abrir quiz de formação': { en: 'Open training quiz', es: 'Abrir cuestionario de formación' },
  'Formação': { en: 'Training', es: 'Formación' },
  'Modo Livre não pontua': { en: 'Free mode does not score', es: 'El modo libre no puntúa' },
  '{context} · {count} perguntas · errou, explica e segue em frente': { en: '{context} · {count} questions · wrong answers explain and you move on', es: '{context} · {count} preguntas · equivocarse explica y sigues adelante' },
  'Múltipla escolha': { en: 'Multiple choice', es: 'Opción múltiple' },
  'Conector': { en: 'Connector', es: 'Conector' },
  'Equipamento': { en: 'Equipment', es: 'Equipo' },
  'Erro': { en: 'Error', es: 'Error' },
  'Solução': { en: 'Solution', es: 'Solución' },
  'Diagrama': { en: 'Diagram', es: 'Diagrama' },
  'Verdadeiro / falso': { en: 'True / false', es: 'Verdadero / falso' },
  'Verdadeiro': { en: 'True', es: 'Verdadero' },
  'Falso': { en: 'False', es: 'Falso' },
  'Pular': { en: 'Skip', es: 'Saltar' },
  'Próxima pergunta →': { en: 'Next question →', es: 'Siguiente pregunta →' },
  'Ver resultado →': { en: 'See result →', es: 'Ver resultado →' },
  'Isso mesmo!': { en: 'That’s right!', es: '¡Correcto!' },
  'Não é essa — e tudo bem.': { en: 'Not that one — and that’s fine.', es: 'No es esa — y está bien.' },
  'Resposta correta: {answer}.': { en: 'Correct answer: {answer}.', es: 'Respuesta correcta: {answer}.' },
  'Isso mesmo.': { en: 'That’s right.', es: 'Correcto.' },
  'Pergunta indisponível.': { en: 'Question unavailable.', es: 'Pregunta no disponible.' },
  'Quiz concluído': { en: 'Quiz complete', es: 'Cuestionario completado' },
  '{hits} de {total} respostas corretas nesta rodada. Errar não trava nada: a explicação já foi mostrada e você pode refazer quando quiser.': { en: '{hits} of {total} correct answers this round. Wrong answers never block anything: the explanation was shown and you can retry whenever you want.', es: '{hits} de {total} respuestas correctas en esta ronda. Equivocarse no bloquea nada: ya viste la explicación y puedes repetir cuando quieras.' },
  'Acertou': { en: 'Correct', es: 'Acertó' },
  'Reveja a explicação e tente de novo depois': { en: 'Review the explanation and try again later', es: 'Revisa la explicación e inténtalo de nuevo después' },
  'Modo Livre não pontua: nada foi gravado na carreira.': { en: 'Free mode does not score: nothing was saved to the career.', es: 'El modo libre no puntúa: no se guardó nada en la carrera.' },
  'Competências registradas em {key}. {learned} perguntas aprendidas, {mastered} competências dominadas.': { en: 'Skills saved in {key}. {learned} questions learned, {mastered} skills mastered.', es: 'Competencias guardadas en {key}. {learned} preguntas aprendidas, {mastered} competencias dominadas.' },
  'Voltar para a bancada': { en: 'Back to the bench', es: 'Volver a la mesa' },
  'Refazer este quiz': { en: 'Retake this quiz', es: 'Repetir este cuestionario' },
  'Sem perguntas disponíveis para esta etapa.': { en: 'No questions available for this phase.', es: 'No hay preguntas disponibles para esta fase.' },
  'Voltar': { en: 'Back', es: 'Volver' }
};

// Chaves simbólicas: a UI não contém nenhum texto pt literal.
// Os rótulos de interface usam o dicionário oficial (strings.js).
import { t as officialT } from '../i18n/i18n.js';
const LABEL = Object.create(null);
export const T = (key, lang, vars) => officialT('quiz.' + key, vars);

const normalize = (lang) => (lang === 'es' ? 'es' : lang === 'en' ? 'en' : 'pt');

export function currentLang(fallback = 'pt') {
  try {
    const saved = globalThis.localStorage?.getItem(LANG_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {}
  const prefix = String(globalThis.document?.documentElement?.lang || '').slice(0, 2).toLowerCase();
  return LANGS.includes(prefix) ? prefix : fallback;
}

// Texto pt | { en, es } com interpolação {var}. pt volta ao original quando não há entrada.
export function quizText(v, lang = currentLang(), vars) {
  if (v == null) return '';
  const src = typeof v === 'object' && !Array.isArray(v) ? (v.pt ?? v.en ?? v.es ?? '') : String(v);
  const entry = typeof v === 'object' && !Array.isArray(v) ? v : (QUIZ_UI[src] || null);
  const code = normalize(lang);
  let out = code === 'pt' ? src : (entry?.[code] || src);
  if (vars) out = String(out).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return String(out);
}

export function questionText(question, field, lang = currentLang(), vars) {
  if (!question) return quizText(LABEL.unavailable, lang, vars);
  const code = normalize(lang);
  if (code === 'pt') return quizText(question[field], 'pt', vars);
  const entry = QUIZ_I18N[question.id]?.[field];
  return entry ? quizText(entry, code, vars) : quizText(question[field], code, vars);
}

export function questionOptions(question, lang = currentLang()) {
  if (!question) return [];
  const code = normalize(lang);
  if (code === 'pt') return (question.options || []).slice();
  const list = QUIZ_I18N[question.id]?.options || [];
  return (question.options || []).map((o, i) => (list[i] ? quizText(list[i], code) : quizText(o, code)));
}


