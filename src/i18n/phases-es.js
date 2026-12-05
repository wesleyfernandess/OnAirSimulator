// Mapa editorial en español para las 60 fases canónicas (issue #10).
// Las claves son los ids exactos de src/data/briefings.js (ALL_PHASES).
// title/summary/client/chapter cubren todas las fases. notes/rundown están
// traducidos para F1-F20; las demás conservan el PT (fallback documentado en
// localizePhase), de modo que EN/ES mantienen la misma estructura.
export const PHASES_ES = {
  'f0-tutorial': {
    title: 'A1 · Conociendo la bancada',
    client: 'Productora audiovisual · primer día',
    summary: 'Tu primer día. El instructor pide solo el comienzo: elegir una cámara y un trípode en el catálogo y poner los dos en la bancada. Todavía no hay energía, cable, monitor, transmisión ni internet.',
    chapter: 'Asistente de montaje'
  },
  'f0-02-energia': {
    title: 'A2 · Encendiendo la cámara',
    client: 'Productora audiovisual · primer día',
    summary: 'Ahora solo la cámara. El instructor quiere verte encontrar la entrada de energía y dejar el equipo activo, sin monitor y sin cable de video.',
    chapter: 'Asistente de montaje'
  },
  'f0-03-imagem': {
    title: 'A3 · Mi primera imagen',
    client: 'Productora audiovisual · primer día',
    summary: 'La cámara ya enciende. Ahora el instructor pide la primera imagen: un cable HDMI de la salida de la cámara a la entrada del monitor, con los dos equipos energizados.',
    chapter: 'Asistente de montaje'
  },
  'f0-04-audio': {
    title: 'A4 · Mi primer audio',
    client: 'Productora audiovisual · primer día',
    summary: 'La imagen ya aparece. Falta el sonido: el instructor entrega un micrófono con cable y una mesa de sonido y pide llevar el audio hasta la mesa.',
    chapter: 'Asistente de montaje'
  },
  'f0-05-conversor': {
    title: 'A5 · Entradas y conversores',
    client: 'Productora audiovisual · primer día',
    summary: 'El monitor solo tiene HDMI y la cámara está lejos, así que el instructor pide el camino profesional: SDI de la cámara a un conversor SDI → HDMI, y HDMI del conversor al monitor.',
    chapter: 'Asistente de montaje'
  },
  'f0-06-captura': {
    title: 'A6 · Capturando la cámara',
    client: 'Productora audiovisual · primer día',
    summary: 'Llegó la computadora. El instructor pide que la cámara entre en ella: HDMI de la cámara a la captura USB y la captura en una entrada USB de la computadora. El monitor muestra lo que recibe la computadora.',
    chapter: 'Asistente de montaje'
  },
  'f0-07-transmissao': {
    title: 'A7 · Primera transmisión',
    client: 'Productora audiovisual · primer día',
    summary: 'La imagen llega a la computadora. Ahora el instructor quiere ver salir el programa: un cable de red de la computadora al internet del local, con la cámara llegando a la computadora y el monitor revisando.',
    chapter: 'Asistente de montaje'
  },
  'f0-08-avaliacao': {
    title: 'A8 · Evaluación del asistente',
    client: 'Productora audiovisual · evaluación práctica',
    summary: 'Evaluación del primer día: montar solo una bancada completa con cámara, trípode, captura, computadora, monitor, micrófono, mesa de sonido, energía e internet. Si la señal llega y el presupuesto cierra, asciendes a operador de montaje.',
    chapter: 'Asistente de montaje'
  },
  'b1-gravacao': {
    title: 'B1 · Grabando un podcast',
    client: 'Estudio pequeño · grabación de episodio',
    summary: 'Primer trabajo como operador: grabar un episodio de podcast en video y audio, sin transmisión. La cámara debe aparecer en el monitor y en la grabadora de video, y el micrófono debe llegar a la grabadora de audio.',
    chapter: 'Operador de montaje'
  },
  'b2-reuniao': {
    title: 'B2 · Reunión híbrida',
    client: 'Oficina · reunión con participantes remotos',
    summary: 'Reunión híbrida: parte de las personas está en la sala y parte en la llamada. La cámara y el micrófono entran en la computadora, la TV de la sala muestra el programa y la reunión sale a internet.',
    chapter: 'Operador de montaje'
  },
  'f1-forum': {
    title: 'Fase 1 · Foro con charla',
    client: 'Asociación Comercial de la ciudad',
    summary: 'Evento de 3 horas en un auditorio, transmitido en vivo por internet. Tú montas toda la producción desde cero.',
    chapter: 'Fundamentos',
    notes: [
      'El audio ambiente del público (aplausos, preguntas) tiene que estar en la transmisión.',
      'El local solo tiene 3 tomacorrientes y un punto de internet por cable cerca de la house mix.',
      'El cliente paga $ 4.000 fijos por el evento. El costo del montaje suma equipos, cables y equipo humano; lo que sobre es la ganancia de la productora.'
    ],
    rundown: [
      ['00:00', 'Cortinilla de apertura', 'Arte fijo con el nombre del evento, reproducido desde la computadora.'],
      ['00:01', 'Entra el presentador', 'Abre el evento caminando por el escenario con un micrófono inalámbrico.'],
      ['00:05', 'Video introductorio', 'Video institucional de 2 minutos.'],
      ['00:08', 'Charla', 'El ponente habla en el atril con un micrófono y pasa diapositivas de PowerPoint desde su portátil.'],
      ['00:08', '3 cámaras', 'Plano general, primer plano del escenario y público, con corte en vivo.'],
      ['02:50', 'Video de cierre', 'Video de los patrocinadores y fin de la transmisión.']
    ]
  },
  'f2-podcast': {
    title: 'Fase 2 · Podcast con 2 cámaras',
    client: 'Canal de entrevistas (podcast semanal)',
    summary: 'Grabación y directo de 1h30 en un estudio pequeño. Dos presentadores y un invitado conversan sentados a la mesa, y el episodio sale en vivo a internet mientras se graba.',
    chapter: 'Producciones pequeñas',
    notes: [
      'Estudio pequeño: cámaras, mesa y house mix quedan a pocos metros. Un cable HDMI alcanza.',
      'Cada participante necesita oír a los demás en sus auriculares (retorno). Sin eso, uno habla encima del otro.',
      'Sin micrófono inalámbrico y sin diapositivas: todos permanecen sentados.',
      'El estudio tiene solo 3 tomacorrientes y un punto de internet por cable.',
      'El cliente paga $ 2.700 fijos por el episodio. Lo que quede después de equipos, cables y equipo humano es la ganancia de la productora.'
    ],
    rundown: [
      ['00:00', 'Cortinilla de apertura', 'Video corto con la marca del canal, reproducido desde una computadora.'],
      ['00:01', 'Bienvenida', 'Los 2 presentadores abren el episodio y llaman al invitado.'],
      ['00:05', 'Conversación', 'Tres personas hablando a la mesa, cada una con su micrófono.'],
      ['00:05', '2 cámaras', 'Una en el plano general de la mesa y otra en el invitado. El operador corta entre ellas según quién habla.'],
      ['01:25', 'Cierre', 'Agradecimientos y cortinilla final con las redes del canal.'],
      ['01:30', 'Fin del directo', 'Sale del aire y se detiene la grabación.']
    ]
  },
  'f3-culto': {
    title: 'Fase 3 · Culto con banda',
    client: 'Iglesia Bautista del barrio (equipo de medios)',
    summary: 'Culto de domingo por la noche, 2 horas, con banda en vivo. La iglesia quiere transmitir por internet y mostrar el mismo programa en la pantalla del templo.',
    chapter: 'Música y entretenimiento',
    notes: [
      'La banda y el pastor ya tienen micrófono del técnico de sonido de la iglesia. No microfonear todo de nuevo: pide una salida auxiliar (XLR) de la mesa del PA.',
      'La mesa del PA mezcla solo lo que está en el escenario. La congregación cantando necesita su propio micrófono ambiente, o el directo suena vacío.',
      'El programa (el corte) también va a la pantalla del templo, que tiene entrada HDMI y queda cerca de la house mix.',
      'La house mix está al fondo del templo: la cámara del plano general está a su lado, pero las cámaras del escenario y del atril quedan a unos 25 m. El cable HDMI no lleva señal confiable a esa distancia.',
      'El local entrega solo 3 tomacorrientes cerca de la house mix y un punto de internet por cable.',
      'La iglesia paga $ 3.000 fijos por el culto. Lo que quede después de equipos, cables y equipo humano es la ganancia de la productora.'
    ],
    rundown: [
      ['19:00', 'Apertura', 'Cortinilla con el nombre de la iglesia y cuenta regresiva, reproducida desde la computadora.'],
      ['19:05', 'Alabanza con la banda', 'Banda en el escenario y congregación cantando. Las letras de las canciones aparecen en pantalla.'],
      ['19:05', '3 cámaras', 'Plano general desde el fondo del templo, cámara en el escenario (banda) y cámara en el atril.'],
      ['19:35', 'Avisos', 'Arte de los avisos de la semana, reproducido desde la computadora.'],
      ['19:45', 'Mensaje del pastor', 'El pastor predica en el atril durante unos 50 minutos.'],
      ['20:35', 'Alabanza final', 'La banda vuelve, la congregación canta junto, con letras en pantalla.'],
      ['20:55', 'Cierre', 'Oración final, cortinilla con las redes de la iglesia y fin de la transmisión.']
    ]
  },
  'f4-culto-completo': {
    title: 'Fase 4 · Culto con estructura completa',
    client: 'Iglesia Bautista del barrio (su propio equipo de medios)',
    summary: 'La iglesia armó su propio equipo de medios y quiere la estructura completa: corte en una computadora, transmisión en otra computadora, 4 cámaras, mesa de sonido propia, proyección de letras en la pantalla y TVs de retorno en el escenario. Culto de domingo por la noche, 2 horas.',
    chapter: 'Música y entretenimiento',
    notes: [
      'Separar funciones: una computadora hace el corte y otra (el encoder) solo transmite. El programa sale por la salida de video de la computadora de corte y entra en una captura del encoder. Solo el encoder va a internet: si el corte se traba y hay que reiniciarlo, el directo no se cae con él.',
      'El equipo de proyección pasa letras, avisos y textos bíblicos en una computadora propia. Esa imagen va directo a la pantalla del templo y también entra al corte como fuente, para que el directo muestre la letra.',
      'En el piso del escenario hay 2 TVs de retorno mirando hacia el altar: una con las letras (para que el pastor y las voces sigan) y otra con el programa (lo que está al aire). La iglesia ya tiene el cableado hasta el frente del escenario: conecta las TVs como un HDMI común.',
      'La transmisión tiene su propia mezcla: una mesa de sonido de medios recibe el micrófono inalámbrico del pastor, los 2 micrófonos con cable de las voces (cada uno en su pedestal) y un micrófono ambiente para la congregación.',
      'La house mix está al fondo del templo, cerca de la pantalla. Las 4 cámaras quedan a más de 25 m: el HDMI no lleva señal a esa distancia.',
      'Energía: 3 tomacorrientes cerca de la house mix y 4 al frente del escenario, además de un punto de internet por cable. Conecta cada equipo en el tomacorriente más cercano: lo que está en el escenario o en el templo (cámaras, TVs de retorno) toma energía en el escenario, sin llevar una extensión de 25 m. Muchas cosas piden energía: cuenta antes de montar.',
      'La iglesia reservó $ 4.750 para el culto. Lo que quede después de equipos, cables y equipo humano es el ahorro del equipo de medios.'
    ],
    rundown: [
      ['18:50', 'Cuenta regresiva', 'Cortinilla con el nombre de la iglesia en la computadora de corte. El directo ya está al aire.'],
      ['19:00', 'Alabanza', 'Dos voces conducen la alabanza en el escenario, cada una con micrófono en el pedestal. La letra aparece en la pantalla para la congregación y también en el directo.'],
      ['19:00', '4 cámaras', 'Plano general desde el fondo del templo, escenario (banda), atril y un lateral que toma la congregación.'],
      ['19:30', 'Avisos', 'Diapositivas de los avisos de la semana, pasadas por la computadora de proyección.'],
      ['19:40', 'Mensaje', 'El pastor predica con micrófono inalámbrico, caminando por el escenario. Los textos bíblicos aparecen en la pantalla.'],
      ['20:35', 'Alabanza final', 'Las voces vuelven al escenario, la congregación canta junto con la letra en pantalla.'],
      ['20:55', 'Bendición y cierre', 'Oración final, cortinilla con las redes de la iglesia y fin de la transmisión.']
    ]
  },
  'f5-show': {
    title: 'Fase 5 · Concierto con cámaras lejos de la house mix',
    client: 'Productora del festival (escenario principal)',
    summary: 'Concierto de 3 horas en un escenario abierto, con 4 cámaras distribuidas y el audio de la banda saliendo de la mesa del PA. La house mix está a 30 m del escenario y el programa debe ir a internet y a dos TVs de retorno.',
    chapter: 'Música y entretenimiento',
    notes: [
      'El escenario tiene 4 tomacorrientes y la house mix tiene 3. No lleves una extensión de 30 m: cada equipo debe tomar energía del lado más cercano.',
      'Las cámaras 2, 3 y 4 están lejos de la house mix. El HDMI no lleva señal a 25 m; lleva SDI hasta la house mix.',
      'El audio de la banda ya está mezclado en la mesa del PA. Pide una salida auxiliar en lugar de microfonear todo de nuevo. El público necesita un micrófono ambiente.',
      'Dos TVs en el piso del escenario muestran el programa para que la banda siga lo que está al aire. Las dos deben recibir el corte, no una cámara suelta.',
      'Los vocalistas necesitan retorno. Una salida auxiliar de la mesa alimenta un amplificador de auriculares o un sistema in-ear.',
      'La productora reservó $ 5.000 para el concierto. Lo que quede después de equipos, cables y equipo humano es la ganancia.'
    ],
    rundown: [
      ['19:00', 'Apertura', 'Cortinilla del festival y cuenta regresiva en la pantalla y en el directo.'],
      ['19:10', 'Banda principal', 'La banda toca 1h30. El audio ya sale mezclado de la mesa del PA; la producción solo necesita tomar la salida auxiliar.'],
      ['19:10', '4 cámaras', 'Plano general del escenario, cámara en la pasarela, cámara en el público y cámara de detalle. Tres están a más de 25 m de la house mix.'],
      ['20:40', 'Cambio de escenario', 'Intervalo con video de patrocinadores desde el servidor de playback.'],
      ['21:00', 'Atracción principal', 'Segunda banda, con dos vocalistas usando retorno in-ear o auriculares con cable.'],
      ['22:00', 'Cierre', 'Agradecimiento, cortinilla final y salida del aire.']
    ]
  },
  'f6-futsal': {
    title: 'Fase 6 · Final de fútbol sala en el gimnasio',
    client: 'Liga regional de fútbol sala',
    summary: 'Final del campeonato regional de fútbol sala, transmitida en vivo por internet. Son 3 cámaras, narración, sonido de la hinchada y replay de la jugada. El gimnasio tiene internet por cable cerca de la mesa de arbitraje y tomacorrientes en los costados.',
    chapter: 'Deportes',
    notes: [
      'Dos cámaras están al otro lado de la cancha, a más de 25 m de la house mix. Usa SDI o un conversor junto a la cámara.',
      'La narración usa micrófono inalámbrico. Necesita pila y receptor; el receptor entrega XLR a la mesa.',
      'El sonido de la hinchada es parte de la transmisión: sin micrófono ambiente, el partido parece silencioso.',
      'El cliente quiere replay de los goles. El servidor de replay recibe las cámaras por SDI y devuelve la jugada al corte.',
      'El gimnasio entrega 3 tomacorrientes cerca de la house mix y 4 en el lateral de la cancha. El enlace de internet es por cable.',
      'La liga paga $ 6.000 por la transmisión. Equipo humano, equipos y cables salen de ese monto.'
    ],
    rundown: [
      ['19:00', 'Apertura', 'Cortinilla de la liga y presentación de los equipos.'],
      ['19:10', 'Primer tiempo', 'Partido corrido, con narración y sonido de la hinchada. El operador corta entre el plano general, el seguimiento y la cámara del gol.'],
      ['19:35', 'Descanso', 'Entrevista rápida al borde de la cancha y replay de las mejores jugadas.'],
      ['19:50', 'Segundo tiempo', 'Misma estructura, con replay inmediato de los goles.'],
      ['20:30', 'Premiación', 'Discurso de la organización, entrega de la copa y cierre.']
    ]
  },
  'f7-webinar': {
    title: 'Fase 7 · Seminario web corporativo',
    client: 'Empresa de tecnología (área de RR. HH.)',
    summary: 'Seminario web de 1 hora para 300 empleados, transmitido por internet. Una presentadora habla por micrófono, un portátil pasa las diapositivas y una cámara muestra el estudio. Producción pequeña, presupuesto ajustado y ningún espacio para equipo de sobra.',
    chapter: 'Fundamentos',
    notes: [
      'Es una producción ajustada: una cámara, un portátil y un micrófono. No agregues equipo que no esté en el checklist.',
      'La mesa de corte de hardware corta las dos fuentes (cámara y portátil) y transmite por la red. No necesita computadora de corte.',
      'El micrófono headset es XLR y entra directo en una entrada de audio de la mesa de corte.',
      'El local tiene 3 tomacorrientes y un punto de internet por cable. Una regleta resuelve el resto.',
      'La empresa paga $ 2.000 por el seminario web. El presupuesto es ajustado: cada equipo extra sale de la ganancia.'
    ],
    rundown: [
      ['14:00', 'Apertura', 'Cortinilla con el logo del seminario web, generada en el portátil de diapositivas.'],
      ['14:02', 'Presentación', 'La presentadora conduce la agenda con micrófono headset y diapositivas al lado.'],
      ['14:40', 'Preguntas', 'Preguntas del chat leídas por la presentadora. El audio es solo su voz.'],
      ['15:00', 'Cierre', 'Cortinilla final y salida del aire.']
    ]
  },
  'f8-camara': {
    title: 'Fase 8 · Sesión del Ayuntamiento',
    client: 'Ayuntamiento',
    summary: 'Sesión ordinaria de 3 horas, transmitida en vivo por el sitio del Ayuntamiento. Dos cámaras cubren la mesa y el pleno, cuatro micrófonos captan a los concejales y al presidente, y la sesión debe quedar grabada para el acta.',
    chapter: 'Producciones pequeñas',
    notes: [
      'El Ayuntamiento no tiene equipo de transmisión: la productora lleva cámaras, audio y grabación.',
      'Son 4 micrófonos con cable: tres en la mesa de los concejales y uno de atril para el presidente. Cada uno entra en un canal de la mesa de sonido.',
      'La sesión debe quedar grabada en archivo para el acta, además de ir en vivo. La grabadora queda fuera del camino del directo.',
      'El pleno tiene 3 tomacorrientes y un punto de internet por cable. La mesa de sonido y la computadora quedan en la house mix, al fondo de la sala.',
      'El Ayuntamiento paga $ 3.800 por la sesión. La grabación y la mesa de sonido deben caber en el presupuesto.'
    ],
    rundown: [
      ['09:00', 'Apertura', 'El presidente abre la sesión en el atril, con micrófono fijo.'],
      ['09:05', 'Lectura del orden del día', 'El secretario lee los proyectos. Cámara abierta en el pleno.'],
      ['09:20', 'Discusión', 'Los concejales hablan en micrófonos individuales. El operador corta entre la mesa y el pleno.'],
      ['11:30', 'Votación', 'Llamado nominal de los concejales, con audio de cada uno.'],
      ['12:00', 'Cierre', 'El presidente cierra la sesión y se finaliza la grabación.']
    ]
  },
  'f9-telejornal': {
    title: 'Fase 9 · Telediario en vivo',
    client: 'Emisora de TV local',
    summary: 'Telediario diario de 1 hora, en vivo. Tres cámaras en el estudio, micrófonos para el presentador y el invitado, teleprónter, GC con los nombres de los entrevistados y un servidor de playback para las notas. El programa va a internet por un encoder separado del corte.',
    chapter: 'Televisión',
    notes: [
      'El teleprónter recibe el texto de la computadora de corte por HDMI. El presentador debe mirar a la lente, no al papel.',
      'El GC es otra fuente de video: su salida HDMI entra en una captura de la computadora de corte.',
      'El servidor de playback pasa las notas y la cortinilla. Su salida HDMI también entra al corte.',
      'El programa va a internet por un encoder separado. La computadora de corte no se conecta directo a internet: si se reinicia, el directo sigue.',
      'La house mix tiene 3 tomacorrientes y el estudio tiene 4, además del punto de internet por cable. Son muchos equipos: planifica las regletas.',
      'La emisora paga $ 6.500 por el telediario. Equipo humano y equipos deben caber en el presupuesto.'
    ],
    rundown: [
      ['18:00', 'Apertura', 'Cortinilla del telediario desde el servidor de playback.'],
      ['18:01', 'Titulares', 'El presentador lee el texto en el teleprónter, con GC de nombre y cargo.'],
      ['18:10', 'Entrevista', 'El invitado entra al estudio. La cámara 2 cierra en el invitado y la 3 toma el plano de dos.'],
      ['18:30', 'Nota exterior', 'El video grabado corre desde el servidor de playback mientras el presentador comenta.'],
      ['18:50', 'Pronóstico del tiempo', 'GC con mapa y temperatura.'],
      ['19:00', 'Cierre', 'Créditos y salida del aire.']
    ]
  },
  'f10-debate': {
    title: 'Fase 10 · Debate electoral',
    client: 'Emisora de TV (coordinación de elecciones)',
    summary: 'Debate electoral de 2 horas, en vivo, con 4 candidatos en el estudio. Cada candidato tiene micrófono y retorno de auricular, el programa va a internet por un encoder separado y una TV de retorno muestra lo que está al aire.',
    chapter: 'Televisión',
    notes: [
      'Son 4 candidatos, cada uno con micrófono con cable y retorno de auricular. El retorno ayuda a oír al moderador y su propia voz.',
      'La mesa de sonido necesita al menos 4 canales de micrófono y una salida auxiliar para el amplificador de auriculares.',
      'El GC muestra nombre y partido. Su salida HDMI entra en una captura de la computadora de corte.',
      'Una TV de retorno mirando a los candidatos muestra el programa. Debe recibir el corte, no una cámara suelta.',
      'El programa va a internet por un encoder separado. La computadora de corte no puede tener camino directo a internet.',
      'La house mix tiene 3 tomacorrientes y el estudio tiene 4, además del punto de internet. Son 11 equipos enchufados: dos regletas en la house mix, sin conectar regleta en regleta.',
      'La emisora reservó $ 7.000 para el debate. El equipo humano y el encoder pesan en el presupuesto.'
    ],
    rundown: [
      ['20:00', 'Apertura', 'Cortinilla y presentación de los candidatos, con GC de nombre y partido.'],
      ['20:05', 'Reglas', 'El presentador explica los bloques. Los 4 candidatos ya tienen micrófono y auricular.'],
      ['20:10', 'Primer bloque', 'Preguntas del moderador y respuestas. El operador corta entre los planos y abre el micrófono de quien habla.'],
      ['21:00', 'Intervalo', 'GC con el tiempo de cada bloque y replays cortos.'],
      ['21:10', 'Bloques finales', 'Consideraciones finales de cada candidato.'],
      ['22:00', 'Cierre', 'Agradecimiento y salida del aire.']
    ]
  },
  'f11-formatura': {
    title: 'Fase 11 · Graduación en el teatro',
    client: 'Facultad São Rafael · ceremonia de graduación',
    summary: 'Graduación de 2h30 en el teatro de la ciudad, con 60 graduandos y sus familias en la platea. El equipo del teatro ya opera el sonido de los discursos y de la banda; la productora lleva las cámaras, el corte, la transmisión y una grabación de audio de la lectura de nombres.',
    chapter: 'Eventos sociales y corporativos',
    notes: [
      'El teatro tiene técnico de sonido propio: los discursos, el himno y la banda ya salen mezclados de la mesa del PA. Pide la salida auxiliar en XLR en lugar de microfonear el escenario de nuevo.',
      'Los aplausos y la reacción de las familias son parte de la ceremonia: un micrófono ambiente apuntado al público evita un directo mudo.',
      'La cámara del fondo del teatro y la del público están a más de 25 m de la house mix. El HDMI no lleva señal a esa distancia: lleva SDI hasta la house mix.',
      'La facultad quiere una grabación de audio de la ceremonia para revisar la lectura de los nombres. Queda fuera del camino del directo: si la transmisión se cae, la grabación continúa.',
      'La maestra de ceremonias sigue el programa en un auricular, para no hablar encima de lo que ya está al aire.',
      'Energía: 3 tomacorrientes cerca de la house mix y 4 al frente del escenario, además del punto de internet por cable. Cada equipo toma energía del lado más cercano.',
      'La facultad reservó $ 4.950 para la graduación. Lo que quede después de equipos, cables y equipo humano es la ganancia de la productora.'
    ],
    rundown: [
      ['19:00', 'Apertura', 'Himno y palabras de apertura de la maestra de ceremonias, con el audio saliendo del PA del teatro.'],
      ['19:15', 'Entrada de los graduandos', 'Los 60 graduandos entran en fila por la platea. La cámara del fondo del teatro toma el pasillo.'],
      ['19:40', 'Entrega de diplomas', 'Cada nombre se llama en el micrófono del ceremonial. El operador alterna entre el plano del escenario y el del público.'],
      ['20:30', 'Discurso del orador', 'El orador habla en el atril unos 15 minutos, bajo los aplausos de las familias.'],
      ['21:00', 'Banda y cierre', 'Banda en vivo en el escenario, juramento y cortinilla final.'],
      ['21:30', 'Salida del aire', 'La transmisión termina y se cierra la grabación de control.']
    ]
  },
  'f12-leilao': {
    title: 'Fase 12 · Subasta en vivo',
    client: 'Casa de subastas Regional · subasta de ganado y máquinas',
    summary: 'Subasta de 4 horas en un salón con 80 compradores, transmitida para quienes pujan por internet. El subastador camina por el salón con micrófono inalámbrico, la mesa de apoyo revisa los lotes y el público debe oír todo por las cajas del PA. El GC muestra el lote y la puja actual.',
    chapter: 'Producciones pequeñas',
    notes: [
      'El subastador no se queda quieto: micrófono inalámbrico de mano para él y otro para la mesa de apoyo, que revisa los lotes y responde al público.',
      'Quien está en el salón debe oír al subastador por las cajas del PA. La mesa de sonido manda la mezcla a la transmisión y también a una caja activa.',
      'El público reacciona todo el tiempo, y quien mira por internet necesita oír las pujas y los aplausos: micrófono ambiente apuntado a la platea.',
      'El GC es la fuente del número de lote y de la puja actual. Su salida HDMI entra al corte como una fuente de video más.',
      'El salón es pequeño: las dos cámaras quedan a pocos metros de la house mix y van por HDMI. No hace falta SDI ni conversor.',
      'El local entrega 3 tomacorrientes y un punto de internet por cable. Son muchos equipos encendidos a la vez: planifica las regletas.',
      'La casa de subastas paga $ 5.400 por el evento. Lo que quede después de equipos, cables y equipo humano es la ganancia de la productora.'
    ],
    rundown: [
      ['09:00', 'Apertura', 'Cortinilla con el nombre de la casa de subastas y las reglas del remate.'],
      ['09:05', 'Primer lote', 'El subastador presenta el animal, camina por el salón y llama las pujas. El GC entra con el número de lote y el valor.'],
      ['09:30', 'Pujas del público', 'Los compradores en el salón levantan la mano y responden; el micrófono ambiente capta las voces y los aplausos.'],
      ['12:00', 'Intervalo', 'GC con el resumen de lotes vendidos y la previsión de regreso.'],
      ['12:20', 'Lotes finales', 'La mesa de apoyo revisa documentos mientras el subastador acelera el remate.'],
      ['13:00', 'Cierre', 'Cortinilla de agradecimiento y salida del aire.']
    ]
  },
  'f13-casamento': {
    title: 'Fase 13 · Boda en el jardín',
    client: 'Familia Almeida · ceremonia de boda',
    summary: 'Ceremonia de 1h30 en un jardín, para 60 invitados y transmisión para la familia que no pudo viajar. Dos novios con solapa, celebrante con micrófono de mano, aplausos del público y una grabación de audio de los votos separada del directo.',
    chapter: 'Eventos sociales y corporativos',
    notes: [
      'La solapa no tiene transmisor propio: entra en el bodypack de cintura, que manda el audio por RF al receptor. Sin el bodypack, la solapa no llega a la mesa.',
      'El celebrante usa micrófono de mano inalámbrico. Él y los bodypacks de los novios pueden ocupar canales del mismo receptor de 4 canales.',
      'Cada transmisor necesita su pila. Lleva repuesto: la ceremonia no se detiene para cambiar la batería.',
      'Los invitados aplauden y reaccionan durante toda la ceremonia. Un micrófono ambiente apuntado al público evita un directo mudo en los momentos importantes.',
      'La familia pidió una grabación de audio separada del directo, para guardar los votos. Graba la mezcla de la mesa, fuera del camino de la transmisión.',
      'El jardín es pequeño: las cámaras quedan cerca de la house mix y van por HDMI. El local entrega 3 tomacorrientes y un punto de internet.',
      'La familia reservó $ 4.700 para la ceremonia. Equipos, cables y equipo humano deben caber en el presupuesto.'
    ],
    rundown: [
      ['16:00', 'Apertura', 'Cortinilla con el nombre de los novios y cuenta regresiva.'],
      ['16:05', 'Entrada de los novios', 'La cámara del fondo toma el pasillo; la cámara del altar acompaña a los novios.'],
      ['16:15', 'Votos', 'Los novios hablan con solapa. El celebrante conduce la ceremonia con micrófono de mano.'],
      ['16:45', 'Anillos y aplausos', 'El público reacciona; el micrófono ambiente capta los aplausos y el clima del jardín.'],
      ['17:15', 'Cierre', 'Salida de los novios, saludos y cortinilla final.'],
      ['17:30', 'Fin del directo', 'La transmisión termina y se cierra la grabación de audio para control.']
    ]
  },
  'f14-entrevista': {
    title: 'Fase 14 · Entrevista de estudio',
    client: 'Canal de noticias · entrevista de estudio',
    summary: 'Entrevista de 45 minutos en un estudio pequeño, con presentador e invitado sentados frente a frente. Dos cámaras, una solapa en cada uno y el programa volviendo al oído del presentador por el IFB: necesita oír al invitado y su propia voz sin quitar el ojo del punto de cámara.',
    chapter: 'Fundamentos',
    notes: [
      'La solapa no transmite sola: cada una entra en el bodypack de cintura, que manda el audio por RF al receptor de 4 canales.',
      'El presentador sigue el programa por el IFB: la mesa manda una salida auxiliar a la estación IFB y él usa el receptor de cintura en el oído. Así sabe cuándo terminó la nota, sin mirar a la house mix.',
      'La mesa tiene solo dos salidas XLR y el programa debe ir al corte y al IFB al mismo tiempo: el distribuidor de audio lo resuelve sin cambiar cables en medio de la entrevista.',
      'El estudio entrega 3 tomacorrientes y un punto de internet por cable. Son 8 equipos encendidos: dos regletas alcanzan.',
      'El canal paga $ 5.200 por la entrevista. Lo que quede después de equipos, cables y equipo humano es la ganancia de la productora.'
    ],
    rundown: [
      ['20:00', 'Cortinilla de apertura', 'Cortinilla del programa y el nombre del invitado, desde el corte.'],
      ['20:01', 'El presentador abre', 'Bienvenida con el invitado ya sentado, solapa prendida en la camisa.'],
      ['20:03', 'Entrevista', 'Preguntas y respuestas en el mismo set, alternando entre el plano del presentador y el del invitado.'],
      ['20:30', 'Nota', 'Un video grabado entra al corte mientras los dos lo siguen por el retorno.'],
      ['20:44', 'Cierre', 'Despedida, cortinilla final y salida del aire.']
    ]
  },
  'f15-podcast-4': {
    title: 'Fase 15 · Podcast con cuatro participantes',
    client: 'Red PodCasters · grabación semanal',
    summary: 'Podcast semanal de 1h30 con cuatro personas alrededor de la mesa. Cada participante tiene su propio micrófono y su propio retorno de auricular; la conversación la cubren dos cámaras y se graba en audio aparte del directo, para el archivo del programa.',
    chapter: 'Producciones pequeñas',
    notes: [
      'Son cuatro personas hablando al mismo tiempo: cada una necesita su micrófono y su pedestal, sin compartir canal.',
      'El retorno debe llegar a los cuatro auriculares: la mesa manda una salida auxiliar al amplificador de auriculares de rack, que alimenta los cuatro. Es la misma mezcla para todos; mezclas distintas piden una mesa con más auxiliares.',
      'La grabación de audio es separada del directo: la mesa manda una salida a la grabadora, fuera del camino de la transmisión.',
      'Dos cámaras alcanzan para el formato: un plano general de la mesa y un primer plano de quien habla, con un trípode cada una.',
      'El estudio entrega 3 tomacorrientes y un punto de internet por cable. Son 8 equipos encendidos: dos regletas alcanzan.',
      'La red paga $ 5.600 por el episodio. Equipos, cables y equipo humano deben caber en el presupuesto.'
    ],
    rundown: [
      ['19:00', 'Cortinilla de apertura', 'Cortinilla del programa y el cuadro del episodio.'],
      ['19:02', 'Presentación de los participantes', 'Cada uno se presenta en su micrófono; el corte abre en el plano general y cierra en el primer plano de quien habla.'],
      ['19:10', 'Bloque principal', 'Conversación de cuarenta minutos, con cuatro canales abiertos al mismo tiempo.'],
      ['20:00', 'Mensajes y patrocinador', 'Lectura de los apoyos, con el plano general de la mesa al aire.'],
      ['20:20', 'Cierre', 'Despedida y cortinilla final; se cierra la grabación de audio para control.']
    ]
  },
  'f16-congresso': {
    title: 'Fase 16 · Congreso con múltiples retornos',
    client: 'Instituto Horizonte · congreso anual',
    summary: 'Plenaria de 3 horas en un auditorio con el escenario a 20 metros de la house mix. Tres micrófonos en el escenario (atril y dos de mano), público que reacciona, dos cajas de retorno para los ponentes, in-ear para quien presenta y el PA del auditorio para el público. La cámara del fondo está lejos y va por SDI; la del escenario va por HDMI.',
    chapter: 'Eventos sociales y corporativos',
    notes: [
      'El escenario está a 20 m de la house mix. El stagebox recoge los micrófonos del escenario y sube un solo cable hasta la mesa, en lugar de llevar un XLR por micrófono por el pasillo.',
      'La mesa digital tiene cuatro salidas: la primera va al corte, la segunda al distribuidor que alimenta las dos cajas de retorno y el transmisor in-ear, y la tercera al PA del auditorio.',
      'El retorno no es el PA: las cajas hacia el escenario existen para que quien habla se oiga; el público oye por las cajas del PA, que reciben otra salida de la mesa.',
      'La cámara del fondo de la platea está a más de 20 m: el HDMI no llega. Lleva SDI hasta la house mix y usa un switcher que acepte SDI y HDMI.',
      'El auditorio entrega 3 tomacorrientes en la house mix y 4 en el escenario, además del punto de internet por cable. Una regleta en cada lado cubre los equipos extra.',
      'El instituto paga $ 7.200 por el congreso. Equipos, cables y equipo humano deben caber en el presupuesto.'
    ],
    rundown: [
      ['08:00', 'Apertura', 'Cortinilla del congreso y llamado a la plenaria.'],
      ['08:10', 'Conferencia de apertura', 'El ponente habla en el atril y camina por el escenario con micrófono de mano.'],
      ['09:00', 'Mesa redonda', 'Tres invitados en el escenario; el operador alterna entre el plano general y el primer plano de quien habla.'],
      ['10:30', 'Preguntas del público', 'El micrófono ambiente capta las preguntas y los aplausos; el retorno ayuda a quienes están en el escenario a oír la sala.'],
      ['11:00', 'Cierre', 'Agradecimiento, cortinilla final y salida del aire.']
    ]
  },
  'f17-volei': {
    title: 'Fase 17 · Vóleibol en el gimnasio',
    client: 'Liga de Vóleibol del interior',
    summary: 'Final de vóleibol en un gimnasio municipal, con 3 cámaras, narración, hinchada, replay y una TV en la mesa de arbitraje que muestra el programa.',
    chapter: 'Deportes',
    notes: [
      'Dos cámaras están al otro lado de la cancha, a más de 25 m de la house mix: usa SDI.',
      'La narración es inalámbrica; la hinchada necesita micrófono ambiente.',
      'El replay recibe una cámara por SDI y devuelve la jugada al corte.',
      'La TV del arbitraje debe mostrar el programa, no una cámara suelta.',
      'La liga paga $ 4.500 por la transmisión.'
    ],
    rundown: [
      ['19:00', 'Apertura', 'Presentación de los equipos y cortinilla de la liga.'],
      ['19:10', 'Primer set', 'Narración, hinchada y tres cámaras: general, seguimiento y saque.'],
      ['19:40', 'Descanso', 'Replay de los mejores rallies y entrevista rápida.'],
      ['19:50', 'Sets finales', 'Replay en los puntos decisivos y TV del arbitraje en el programa.'],
      ['21:00', 'Premiación', 'Entrega de la copa y cierre.']
    ]
  },
  'f18-basquete': {
    title: 'Fase 18 · Básquetbol con marcador',
    client: 'Club de Básquetbol Horizonte',
    summary: 'Partido de básquetbol con 4 cámaras, dos narradores, hinchada, replay, marcador en el GC y encoder separado del corte.',
    chapter: 'Deportes',
    notes: [
      'Son 4 cámaras: general, seguimiento, canasta y banco. Al menos dos están lejos de la house mix.',
      'Dos narradores usan micrófonos inalámbricos; la hinchada necesita ambiente.',
      'El GC muestra marcador y nombres de los jugadores; la salida HDMI entra en una captura del corte.',
      'El programa va a internet por un encoder separado. El corte no se conecta directo a internet.',
      'El gimnasio tiene 3 tomacorrientes en la house mix y 4 en el lateral; usa dos regletas en la house mix.',
      'El club paga $ 6.500 por la transmisión.'
    ],
    rundown: [
      ['20:00', 'Apertura', 'Cortinilla del club y presentación de los equipos.'],
      ['20:10', 'Primer cuarto', 'Narración doble, hinchada y cuatro cámaras.'],
      ['20:35', 'Descanso', 'Replay de las mejores jugadas y marcador en el GC.'],
      ['20:45', 'Cuartos finales', 'Replay y marcador durante toda la transmisión.'],
      ['22:00', 'Cierre', 'Mejor jugador, entrevista y cortinilla final.']
    ]
  },
  'f19-futebol': {
    title: 'Fase 19 · Fútbol regional',
    client: 'Federación Regional de Fútbol',
    summary: 'Final en cancha abierta: 4 cámaras, 3 lejos de la house mix, narración, hinchada, replay, GC, encoder separado y módem 4G como enlace de respaldo.',
    chapter: 'Deportes',
    notes: [
      'Tres cámaras están al otro lado de la cancha, a más de 30 m de la house mix: SDI obligatorio.',
      'La narración es inalámbrica; la hinchada necesita ambiente.',
      'El GC muestra marcador y tarjetas. El encoder queda separado del corte.',
      'El módem 4G es el enlace de respaldo: el motor valida la presencia de dos fuentes de internet, no el failover automático.',
      'La cancha tiene 4 tomacorrientes en el lateral y 3 en la house mix. Dos regletas resuelven la house mix.',
      'La federación paga $ 7.500 por la final.'
    ],
    rundown: [
      ['15:00', 'Apertura', 'Cortinilla de la federación y entrada de los equipos.'],
      ['15:10', 'Primer tiempo', 'Cuatro cámaras, narración e hinchada.'],
      ['15:55', 'Descanso', 'Replay de las jugadas y estadísticas en el GC.'],
      ['16:10', 'Segundo tiempo', 'Replay, GC y cobertura de los laterales.'],
      ['17:00', 'Premiación', 'Entrega de la copa y cierre.']
    ]
  },
  'f20-kart': {
    title: 'Fase 20 · Kart en el circuito',
    client: 'Circuito Veloz',
    summary: 'Etapa de kart al aire libre, con 2 cámaras, reportero inalámbrico, sonido de los motores, monitor y enlace 4G de respaldo.',
    chapter: 'Deportes',
    notes: [
      'La cámara de la curva está a más de 30 m de la house mix: usa SDI.',
      'El reportero usa micrófono inalámbrico; los motores son el ambiente.',
      'El módem 4G es el enlace de respaldo. El motor valida la presencia, no el failover.',
      'El circuito tiene 3 tomacorrientes en la house mix y 4 en el área del podio.',
      'El cliente paga $ 4.200 por la etapa.'
    ],
    rundown: [
      ['10:00', 'Entrenamiento', 'Cámara general y cámara en la curva; reportero en la grilla.'],
      ['10:30', 'Largada', 'Narración, motores y seguimiento de la carrera.'],
      ['11:00', 'Final', 'Últimas vueltas, podio y entrevistas.'],
      ['11:30', 'Cierre', 'Cortinilla y salida del aire.']
    ]
  },
  'c1-esports': {
    title: 'C1 · E-sports con game feed y POV',
    client: 'Liga de e-sports · final transmitida desde la arena',
    summary: 'Final de e-sports de 2 horas. El juego sale de un portátil en HDMI, una cámara POV toma al jugador y una cámara abierta muestra la arena; los dos casters usan headset y necesitan oír el juego en el retorno.',
    chapter: 'Deportes'
  },
  'c2-aula-magna': {
    title: 'C2 · Clase magistral con pantalla y diapositivas',
    client: 'Universidad São Bento · clase magistral del semestre',
    summary: 'Clase magistral de 2 horas en el auditorio, con el ponente en el escenario y 200 alumnos en la platea. Las diapositivas deben aparecer en la pantalla y en el directo, el público debe oír por el PA y una cámara PTZ sigue las preguntas.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c3-feira-negocios': {
    title: 'C3 · Feria de negocios en el pabellón',
    client: 'Feria Expo Regional · escenario de negocios',
    summary: 'Feria de negocios de 4 horas en un pabellón. Dos presentadores caminan por el escenario con micrófono inalámbrico, la pantalla pasa el video institucional de los expositores y el público debe oír todo por el PA con subwoofer.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c4-show-acustico': {
    title: 'C4 · Concierto acústico con PA y grabadora',
    client: 'Sala de conciertos Villa Acústica · noche de voz y guitarra',
    summary: 'Concierto acústico de 2 horas en una sala pequeña: dos vocalistas, una guitarra, público y retorno de escenario. La mesa entrega el programa al directo, el PA al público, dos monitores a los músicos y una grabación de audio separada de la transmisión.',
    chapter: 'Música y entretenimiento'
  },
  'c5-podcast-plateia': {
    title: 'C5 · Podcast en vivo con público',
    client: 'Red PodCasters · episodio grabado con público',
    summary: 'Episodio de podcast en vivo, de 2 horas, con tres presentadores y un invitado frente a 40 personas. Cada participante tiene micrófono y retorno de auricular, el público oye por el PA y el audio del episodio se graba aparte del directo.',
    chapter: 'Producciones pequeñas'
  },
  'c6-treinamento-encoder': {
    title: 'C6 · Capacitación corporativa con encoder separado',
    client: 'Grupo Andrade · capacitación de liderazgo',
    summary: 'Capacitación de 3 horas para 60 gerentes, con dos instructores en el escenario y un panel de invitados. El programa va a internet por un encoder separado del corte, la presentación entra por SDI y el audio de la capacitación se graba para RR. HH.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c7-telejornal-gc': {
    title: 'C7 · Telediario con GC, playback y teleprónter',
    client: 'Emisora regional · telediario del mediodía',
    summary: 'Telediario de 1 hora en vivo, con presentador en el estudio y un invitado en el sofá. Dos cámaras, GC con nombre y cargo, servidor de playback para las notas y teleprónter en la lente. El programa sale del switcher hacia un encoder separado.',
    chapter: 'Televisión'
  },
  'c8-festival-led': {
    title: 'C8 · Festival con panel LED, PA y retorno',
    client: 'Productora del Festival Verano · escenario principal',
    summary: 'Noche de festival con 3 horas de banda en el escenario principal. El programa va a internet y a un panel LED detrás del escenario, el público oye por dos cajas activas y un subwoofer, y los músicos tienen dos monitores de retorno. Las cámaras están lejos y van por SDI.',
    chapter: 'Música y entretenimiento'
  },
  'c9-movel-esportiva': {
    title: 'C9 · Unidad móvil deportiva con replay y GC',
    client: 'Emisora deportiva · partido transmitido desde la unidad móvil',
    summary: 'Transmisión de un partido de 2 horas desde una unidad móvil en el estadio. Tres cámaras SDI, narración inalámbrica, sonido de la hinchada, replay de las jugadas y GC de marcador. El programa va a internet por un encoder separado.',
    chapter: 'Deportes'
  },
  'c10-externa-4g': {
    title: 'C10 · Directo exterior con transmisión por 4G',
    client: 'Marca deportiva · activación al aire libre',
    summary: 'Activación de 2 horas en una plaza, sin punto de red del local. La producción lleva un generador para la energía y transmite solo por el módem 4G. Dos cámaras, un portátil con la cortinilla de la marca, presentadora con solapa y el público en el ambiente.',
    chapter: 'Producciones pequeñas'
  },
  'c11-formatura-telao': {
    title: 'C11 · Graduación con pantalla y cámara remota',
    client: 'Facultad São Rafael · graduación en el teatro',
    summary: 'Graduación de 2h30 en el teatro, con la familia en la platea. El equipo del teatro ya mezcla los discursos en la mesa del PA; la productora lleva tres cámaras, una de ellas lejos por SDI, un proyector para la pantalla con el programa y una grabación de audio separada del directo.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c12-podcast-ifb': {
    title: 'C12 · Podcast de estudio con IFB y grabación',
    client: 'Canal PodCasters · episodio con invitado',
    summary: 'Episodio de podcast de 1h30 con presentador, invitado y un productor en la mesa. Dos cámaras, tres micrófonos, retorno IFB en el oído del presentador, auriculares para los otros dos y grabación de audio separada del directo.',
    chapter: 'Producciones pequeñas'
  },
  'c13-documentario-campo': {
    title: 'C13 · Documental y entrevista de campo',
    client: 'Productora Olhar Nômade · documental de campo',
    summary: 'Jornada de documental en una comunidad rural: entrevista sentada y caminatas con la protagonista. Dos cámaras pequeñas, una mirrorless montada en el gimbal, micrófono shotgun en la terraza, monitor de campo y una grabación de respaldo de la cámara principal. El equipo viaja ligero: el corte y la transmisión salen de un portátil de producción.',
    chapter: 'Televisión'
  },
  'c14-cozinha-ao-vivo': {
    title: 'C14 · Cocina en vivo con cámara suspendida',
    client: 'Canal Sabor em Casa · programa en vivo',
    summary: 'Programa de cocina de 1h30, en vivo desde el estudio-cocina. Una cámara PTZ en el plano general, una mirrorless en el primer plano del plato y una POV suspendida en el slider mirando la mesada. El chef y la invitada usan solapa y headset, el shotgun capta el sonido de la olla y el programa pasa recetas del servidor de playback con el GC mostrando el nombre del plato.',
    chapter: 'Televisión'
  },
  'c15-arena-esports-2': {
    title: 'C15 · Arena de e-sports con replay y pantalla',
    client: 'Liga Nexus · final presencial',
    summary: 'Final presencial de e-sports en una arena, con cuatro computadoras de juego en la mesa de los jugadores, dos casters y una cámara POV en la pantalla del público. El corte recibe los game feeds por HDMI y las cámaras por SDI, graba la jugada en el servidor de replay, muestra el marcador en el GC y lleva el programa al panel LED y al directo. El equipo usa intercom y tally.',
    chapter: 'Deportes'
  },
  'c16-congresso-hibrido': {
    title: 'C16 · Congreso híbrido con ponente remoto',
    client: 'Federación de Innovación · plenaria híbrida',
    summary: 'Plenaria de 3 horas con la mitad del público en el auditorio y un ponente remoto que entra por video. La cámara del fondo va por SDI, la PTZ cubre el escenario, el decoder devuelve al ponente remoto en HDMI y el portátil pasa las diapositivas. El stagebox recoge los micrófonos del escenario, el PA del auditorio usa cajas activas enlazadas y la grabación de audio queda separada del directo.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c17-casamento-externo': {
    title: 'C17 · Boda al aire libre con energía propia',
    client: 'Familia Albuquerque · ceremonia en el campo',
    summary: 'Ceremonia de boda al aire libre, al atardecer, en una finca sin tomacorrientes ni red. La producción lleva un generador de 8 tomas, un módem de bonding para el directo y tres cámaras: una cinema en el altar, una mirrorless en el lateral y una POV en el pasillo. Los novios y el celebrante usan solapa, el shotgun capta los votos y el ambiente recoge los aplausos; el PA suena para los invitados y el audio se graba aparte.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c18-comedia-clube': {
    title: 'C18 · Show de comedia con pantalla y matriz',
    client: 'Clube do Riso · noche de stand-up',
    summary: 'Noche de stand-up de 2 horas en un club lleno. Tres cámaras SDI cubren el escenario, al público y el primer plano del comediante; el servidor de playback abre el show, el GC acredita el nombre de cada invitado y una matriz HDMI lleva el programa a la pantalla del club y al encoder. La cámara broadcast graba en paralelo y el audio tiene solapa, micrófono inalámbrico del presentador, shotgun y ambiente.',
    chapter: 'Música y entretenimiento'
  },
  'c19-telemedicina': {
    title: 'C19 · Telemedicina con consulta remota',
    client: 'Centro de salud municipal · consulta con especialista remoto',
    summary: 'Consulta de telemedicina de 2 horas entre un centro de salud y un especialista que atiende desde otra ciudad. Dos cámaras muestran al paciente y el examen, el médico aparece en una videollamada en el portátil y la TV de la sala repite esa llamada para que el paciente la siga. El programa va a internet por un encoder separado.',
    chapter: 'Producciones pequeñas'
  },
  'c20-aula-remota': {
    title: 'C20 · Clase remota con dos cámaras',
    client: 'Escuela estatal · clase híbrida para el turno nocturno',
    summary: 'Clase híbrida de 1h30 en la sala de ciencias. El profesor habla por un headset y una cámara fija muestra la sala; la segunda cámara, una POV, cierra en el experimento de la mesada. La computadora de proyección pasa las diapositivas en la pantalla y también entra en el corte, y el profesor oye a la clase remota por un auricular de retorno.',
    chapter: 'Producciones pequeñas'
  },
  'c21-leilao-arte': {
    title: 'C21 · Subasta de arte con dos destinos',
    client: 'Casa de subastas · remate de arte contemporáneo',
    summary: 'Subasta de arte de 3 horas con público en la sala y pujas por internet. Dos cámaras muestran al subastador y el detalle de la obra, el GC entra con lote y puja, y el programa tiene dos destinos: el panel LED detrás del atril y la transmisión. Un servidor de playback pasa las fichas de las obras.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c22-desfile-moda': {
    title: 'C22 · Desfile de moda con LED y playback',
    client: 'Semana de la moda · desfile de la colección verano',
    summary: 'Desfile de 2 horas en una pasarela con panel LED al fondo. La cámara cinema capta el detalle de la ropa y la PTZ sigue la pasarela; el servidor de playback pasa las cortinillas de los patrocinadores en el LED. El público oye por dos cajas activas y un subwoofer, y la presentadora usa solapa.',
    chapter: 'Música y entretenimiento'
  },
  'c23-feira-agro': {
    title: 'C23 · Feria agropecuaria con PA y exterior',
    client: 'Feria agropecuaria regional · escenario exterior del pabellón',
    summary: 'Apertura de la feria agropecuaria al aire libre, con 3 horas de escenario y transmisión. El local no tiene tomacorrientes ni red: la producción lleva generador y módem 4G. Una cámara broadcast queda lejos, en lo alto del pabellón, y va por SDI; una PTZ cubre el escenario. El PA tiene dos cajas y un subwoofer, y el panel LED muestra el programa.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c24-culto-natal': {
    title: 'C24 · Culto de Navidad con coro y pantalla',
    client: 'Parroquia São José · culto de Navidad con coro',
    summary: 'Culto de Navidad de 2 horas con coro de 30 voces y pesebre en el altar. Tres cámaras muestran el coro, el pesebre y la nave; la pantalla del templo exhibe el programa y el feed del PA de la parroquia ya llega mezclado. Dos shotguns captan el coro, una solapa queda con el solista y un micrófono ambiente recoge la congregación.',
    chapter: 'Música y entretenimiento'
  },
  'c25-final-campeonato': {
    title: 'C25 · Final de campeonato con replay y cuatro cámaras',
    client: 'Federación Nacional de Fútbol Sala · final en el gimnasio de la capital',
    summary: 'Final de fútbol sala de 2 horas en el gimnasio, con cuatro cámaras, replay de dos ángulos, marcador y estadísticas en el GC, narración inalámbrica, sonido de la hinchada y un micrófono de borde de cancha. El programa va a internet por un encoder separado y queda grabado como respaldo.',
    chapter: 'Deportes'
  },
  'c26-festival-inverno': {
    title: 'C26 · Festival de invierno con retorno in-ear',
    client: 'Productora Noite Branca · festival indoor de invierno',
    summary: 'Festival indoor de 4 horas con tres bandas en el escenario principal. El programa va a internet y al panel LED, el público oye por dos cajas activas enlazadas y un subwoofer, y los músicos usan retorno in-ear en lugar de monitores de escenario.',
    chapter: 'Música y entretenimiento'
  },
  'c27-opera-legendas': {
    title: 'C27 · Ópera en el teatro con subtítulos',
    client: 'Teatro Municipal · temporada lírica',
    summary: 'Transmisión de una ópera de 3 horas en el teatro municipal. Dos cámaras, subtítulos en portugués en la pantalla y en una TV de escenario, audio ya mezclado por la mesa del PA del teatro, shotgun en el solista, ambiente del público y grabación de audio separada del directo.',
    chapter: 'Música y entretenimiento'
  },
  'c28-apuracao-eleitoral': {
    title: 'C28 · Escrutinio electoral con GC y datos',
    client: 'Red pública · noche de escrutinio',
    summary: 'Noche de escrutinio de 6 horas en un estudio de TV. Tres cámaras, GC de datos con resultados por estado, playback de mapas y notas, cuatro fuentes de voz, dos monitores de house mix, tally, intercom, genlock y grabación del programa como respaldo.',
    chapter: 'Televisión'
  },
  'c29-formatura-militar': {
    title: 'C29 · Graduación militar al aire libre',
    client: 'Academia Militar · ceremonia de graduación',
    summary: 'Ceremonia de graduación de 3 horas en el patio de la academia, sin tomacorrientes en el lugar. Un generador alimenta toda la producción. Dos cámaras SDI, proyector para las familias, audio del atril, del comandante y de la banda, PA para el patio y grabación del programa.',
    chapter: 'Eventos sociales y corporativos'
  },
  'c30-final-esportiva': {
    title: 'C30 · Gran final deportiva con enlace redundante',
    client: 'Liga Nacional · gran final en la arena',
    summary: 'La gran final de la temporada, con 3 horas de juego en la arena. Cuatro cámaras, replay de cuatro canales, GC de marcador y estadísticas, cinco fuentes de audio, retorno para el comentarista, tally, intercom, genlock y enlace de internet redundante con bonding.',
    chapter: 'Deportes'
  },
  'c31-estudio-ptz-remoto': {
    title: 'C31 · Estudio remoto con PTZ, NDI y PoE',
    client: 'Cadena regional · telediario de estudio remoto',
    summary: 'Un telediario de una hora en un estudio remoto montado en una sala comercial. Una cámara PTZ NDI alimentada por PoE, vídeo por red hasta un decodificador NDI a HDMI, corte en una mesa SDI, un codificador separado para internet y un segundo enlace de respaldo. El control de pan/tilt/zoom y el tally quedan aparte del programa.',
    chapter: 'Televisión'
  }
};
export default PHASES_ES;
