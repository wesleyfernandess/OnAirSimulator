// Campanha C19–C21 (telemedicina, aula remota, leilão de arte) extraída de
// eddy/homologacao-expansao (campaign5.js), como MÓDULO ISOLADO: não altera
// briefings.js, solutions.js, UPCOMING nem fases existentes. IDs, níveis, verba,
// venue, encadeamento, checagens e textos PT vêm da fonte; título/cliente/resumo/
// capítulo e rótulo/dica dos requisitos em EN/ES vêm dos dicionários oficiais
// phases-en/es e requirements-en/es. Roteiro e notas em EN/ES seguem a mesma
// edição, sem especificação nova. Valores de verba ficam só em budget (nunca
// com $ + dígito no texto). O primeiro elo mantém o id da fonte verbatim.
// Rótulos têm toString próprio e não enumerável para os avisos do motor.
const ptText = function () { return this.pt; };
const L = (pt, en, es) => {
  const t = { pt, en, es };
  Object.defineProperty(t, 'toString', { value: ptText });
  return t;
};

export const CAMPAIGN_C19_C21 = [
  {
    id: "c19-telemedicina",
    title: { pt: "C19 · Telemedicina com consulta remota", en: "C19 · Telemedicine with a remote consultation", es: "C19 · Telemedicina con consulta remota" },
    chapter: { pt: "Pequenas produções", en: "Small productions", es: "Producciones pequeñas" },
    client: { pt: "Posto de saúde municipal · consulta com especialista remoto", en: "Municipal health clinic · consultation with a remote specialist", es: "Centro de salud municipal · consulta con especialista remoto" },
    minLevel: 30,
    requires: ["c18-comedia-clube"],
    budget: 4200,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-internet"],
    summary: { pt: "Consulta de telemedicina de 2 horas entre um posto de saúde e um especialista que atende de outra cidade. Duas câmeras mostram o paciente e o exame, o médico aparece numa chamada de vídeo no notebook, e a TV da sala repete essa chamada para o paciente acompanhar. O programa vai para a internet por um encoder separado.", en: "A two-hour telemedicine consultation between a health clinic and a specialist working from another city. Two cameras show the patient and the exam, the doctor appears in a video call on the laptop, and the room TV mirrors that call so the patient can follow. The program goes to the internet through a separate encoder.", es: "Consulta de telemedicina de 2 horas entre un centro de salud y un especialista que atiende desde otra ciudad. Dos cámaras muestran al paciente y el examen, el médico aparece en una videollamada en la notebook y la TV de la sala repite esa llamada para que el paciente la siga. El programa va a internet por un encoder separado." },
    rundown: [
      ["08:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela do posto e teste de link com o especialista remoto.", en: "Clinic slate and a link test with the remote specialist.", es: "Placa del centro y prueba de enlace con el especialista remoto." }],
      ["08:05", { pt: "Triagem", en: "Triage", es: "Triaje" }, { pt: "A enfermeira apresenta o paciente; a PTZ fecha no rosto e a POV pega o exame na mesa.", en: "The nurse introduces the patient; the PTZ closes in on the face and the POV picks up the exam on the table.", es: "La enfermera presenta al paciente; la PTZ cierra en el rostro y la POV capta el examen en la mesa." }],
      ["08:20", { pt: "Consulta", en: "Consultation", es: "Consulta" }, { pt: "O especialista aparece no notebook e conversa pelo headset; a TV da sala mostra a mesma chamada para o paciente.", en: "The specialist appears on the laptop and talks through the headset; the room TV shows the same call to the patient.", es: "El especialista aparece en la notebook y habla por el headset; la TV de la sala muestra la misma llamada al paciente." }],
      ["09:30", { pt: "Segunda opinião", en: "Second opinion", es: "Segunda opinión" }, { pt: "O profissional mostra exames impressos na POV e o operador alterna os planos.", en: "The professional shows printed exams on the POV and the operator cuts between shots.", es: "El profesional muestra exámenes impresos con la POV y el operador alterna los planos." }],
      ["10:00", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Orientações finais, cartela e saída do ar.", en: "Final guidance, end card and end of the stream.", es: "Indicaciones finales, placa final y fin de la transmisión." }]
    ],
    notes: [
      { pt: "A chamada do especialista é a fonte de vídeo do notebook. Ela entra no corte e, por um distribuidor HDMI, também vai para a TV da sala.", en: "The specialist call is the laptop's video source. It enters the switcher and, through an HDMI distributor, also goes to the room TV.", es: "La llamada del especialista es la fuente de vídeo de la notebook. Entra en el corte y, por un distribuidor HDMI, también va a la TV de la sala." },
      { pt: "A TV precisa mostrar o médico, não o programa do corte: distribua a saída do notebook. Se ligar o corte nela, o paciente vê a própria imagem com atraso.", en: "The TV must show the doctor, not the switcher program: distribute the laptop output. If you feed the switcher to it, the patient sees their own image with a delay.", es: "La TV debe mostrar al médico, no el programa del corte: distribuye la salida de la notebook. Si conectas el corte en ella, el paciente ve su propia imagen con retraso." },
      { pt: "A câmera PTZ cobre o rosto do paciente e a POV compacta mostra o exame e as mãos do profissional. As duas precisam chegar ao switcher.", en: "The PTZ covers the patient's face and the compact POV shows the exam and the professional's hands. Both must reach the switcher.", es: "La PTZ cubre el rostro del paciente y la POV compacta muestra el examen y las manos del profesional. Ambas deben llegar al switcher." },
      { pt: "O headset fica com o profissional e a lapela com o paciente. A mesa de som junta os dois canais e manda a conversa em XLR para o switcher.", en: "The headset stays with the professional and the lav mic with the patient. The audio mixer combines both channels and sends the conversation over XLR to the switcher.", es: "El headset queda con el profesional y la lapela con el paciente. La mesa de sonido junta ambos canales y envía la conversación por XLR al switcher." },
      { pt: "O programa sai do switcher em HDMI para o encoder, e só o encoder vai para a rede do posto. O switcher não se liga direto na internet.", en: "The program leaves the switcher over HDMI to the encoder, and only the encoder goes to the clinic network. The switcher does not connect directly to the internet.", es: "El programa sale del switcher por HDMI hacia el encoder y solo el encoder va a la red del centro. El switcher no se conecta directamente a internet." },
      { pt: "São 9 equipamentos na energia e o posto libera 3 tomadas: duas réguas e uma tomada direta resolvem, sem régua ligada em régua.", en: "Nine devices need power and the clinic provides 3 outlets: two power strips and one direct outlet are enough, with no strip plugged into another strip.", es: "Nueve equipos necesitan energía y el centro ofrece 3 tomas: dos regletas y una toma directa bastan, sin regleta conectada a otra regleta." },
      { pt: "O posto reservou 4.200 para a consulta. Equipamentos, cabos e equipe precisam caber na verba.", en: "The clinic set aside 4,200 for the consultation. Equipment, cables and crew must fit within the budget.", es: "El centro reservó 4.200 para la consulta. Equipos, cables y personal deben caber en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("2 câmeras chegando no ar", "2 cameras on air", "2 cámaras en el aire"), check: {"type":"reach","role":"camera","min":2},
        hint: { pt: "Uma PTZ no rosto do paciente e uma POV no exame; as duas entram no switcher.", en: "A PTZ on the patient's face and a POV on the exam; both enter the switcher.", es: "Una PTZ en la cara del paciente y una POV en el examen; ambas entran en el switcher." } },
      { id: "ptz", label: L("Câmera PTZ na consulta", "PTZ camera at the consultation", "Cámara PTZ en la consulta"), check: {"type":"reach","role":"camera-ptz","min":1},
        hint: { pt: "A PTZ reposiciona o enquadramento sem ninguém trocar a câmera de lugar.", en: "The PTZ repositions the framing without anyone moving the camera.", es: "La PTZ reposiciona el encuadre sin que nadie mueva la cámara." } },
      { id: "remote", label: L("Especialista remoto no ar", "Remote specialist on air", "Especialista remoto en el aire"), check: {"type":"reach","role":"playback","min":1},
        hint: { pt: "A chamada de vídeo do notebook é uma fonte HDMI: ela precisa entrar no corte.", en: "The laptop video call is an HDMI source: it must feed the switcher.", es: "La videollamada de la notebook es una fuente HDMI: debe entrar al corte." } },
      { id: "tv", label: L("TV da sala mostrando a chamada", "Room TV showing the call", "TV de la sala que muestra la llamada"), check: {"type":"shows","role":"return-tv","source":"playback","min":1},
        hint: { pt: "A TV mostra o notebook, não o programa. Leve a saída do notebook a um distribuidor HDMI e dele para a TV.", en: "The TV shows the laptop, not the program. Feed the laptop output to an HDMI distributor and from it to the TV.", es: "La TV muestra la notebook, no el programa. Lleva la salida de la notebook a un distribuidor HDMI y de él a la TV." } },
      { id: "mics", label: L("2 microfones no ar", "2 microphones on air", "2 micrófonos en el aire"), check: {"type":"reach","role":"mic","min":2},
        hint: { pt: "Headset do profissional e lapela do paciente, cada um num canal da mesa.", en: "Professional's headset and patient's lav mic, each on a mixer channel.", es: "Headset del profesional y lapela del paciente, cada uno en un canal de la mesa." } },
      { id: "headset", label: L("Headset do profissional no ar", "Professional's headset on air", "Headset del profesional en el aire"), check: {"type":"reach","role":"mic-headset","min":1},
        hint: { pt: "O profissional fala e digita ao mesmo tempo: use headset para deixar as mãos livres.", en: "The professional talks and types at once: use a headset to keep hands free.", es: "El profesional habla y escribe a la vez: usa un headset para dejar las manos libres." } },
      { id: "lapel", label: L("Lapela do paciente no ar", "Patient's lav mic on air", "Micro de lapela del paciente en el aire"), check: {"type":"reach","role":"mic-lapel","min":1},
        hint: { pt: "A lapela prende na roupa do paciente e deixa o rosto e as mãos livres para o exame.", en: "The lav mic clips to the patient's clothing and leaves face and hands free for the exam.", es: "La lapela se prende a la ropa del paciente y deja la cara y las manos libres para el examen." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as duas câmeras, a chamada remota e o áudio da mesa.", en: "The switcher combines the two cameras, the remote call and mixer audio.", es: "El switcher junta las dos cámaras, la llamada remota y el audio de la mesa." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher manda o programa em HDMI para o encoder; só o encoder transmite. Nada de rede saindo do switcher.", en: "The switcher sends the program over HDMI to the encoder; only the encoder transmits. No network cable leaving the switcher.", es: "El switcher envía el programa en HDMI al encoder; solo el encoder transmite. Nada de red saliendo del switcher." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor numa saída HDMI do switcher para acompanhar paciente, exame e chamada.", en: "Connect a monitor to an HDMI output on the switcher to follow patient, exam and call.", es: "Conecta un monitor a una salida HDMI del switcher para seguir paciente, examen y llamada." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "Switcher, encoder, 2 câmeras, notebook, distribuidor, TV, monitor e mesa pedem energia nas 3 tomadas do posto.", en: "Switcher, encoder, 2 cameras, laptop, distributor, TV, monitor and mixer need power on the booth's 3 outlets.", es: "Switcher, encoder, 2 cámaras, notebook, distribuidor, TV, monitor y mesa necesitan energía en los 3 enchufes del puesto." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Duas câmeras, dois tripés.", en: "Two cameras, two tripods.", es: "Dos cámaras, dos trípodes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa alternar paciente, exame e chamada remota durante a consulta.", en: "Someone must switch between patient, exam and remote call during the consultation.", es: "Alguien debe alternar paciente, examen y llamada remota durante la consulta." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Dois microfones, mesa e retorno para o profissional pedem alguém dedicado ao áudio.", en: "Two mics, mixer and return for the professional need a dedicated audio person.", es: "Dos micrófonos, mesa y retorno para el profesional necesitan una persona dedicada al audio." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "A mesa analógica de 8 canais cobre os dois microfones; o dinheiro extra fica para o encoder e a POV.", en: "The 8-channel analog mixer covers the two mics; the extra money goes to the encoder and the POV.", es: "La mesa analógica de 8 canales cubre los dos micrófonos; el dinero extra queda para el encoder y la POV." } }
    ]
  },
  {
    id: "c20-aula-remota",
    title: { pt: "C20 · Aula remota com duas câmeras", en: "C20 · Remote class with two cameras", es: "C20 · Clase remota con dos cámaras" },
    chapter: { pt: "Pequenas produções", en: "Small productions", es: "Producciones pequeñas" },
    client: { pt: "Escola estadual · aula híbrida para a turma do período noturno", en: "State school · hybrid class for the evening group", es: "Escuela estatal · clase híbrida para el turno nocturno" },
    minLevel: 32,
    requires: ["c19-telemedicina"],
    budget: 4000,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-internet","local-telao"],
    summary: { pt: "Aula híbrida de 1h30 na sala de ciências. O professor fala de um headset e uma câmera fixa mostra a sala; a segunda câmera, uma POV, fecha no experimento da bancada. O computador de projeção roda os slides no telão e também entra no corte, e o professor ouve a turma remota por um fone de retorno.", en: "A 1h30 hybrid class in the science room. The teacher speaks through a headset and a fixed camera shows the room; the second camera, a POV, closes in on the bench experiment. The projection computer runs the slides on the screen and also feeds the switcher, and the teacher hears the remote class through a return earpiece.", es: "Clase híbrida de 1h30 en la sala de ciencias. El profesor habla por un headset y una cámara fija muestra la sala; la segunda cámara, una POV, cierra en el experimento de la mesada. La computadora de proyección pasa las diapositivas en la pantalla y también entra en el corte, y el profesor oye a la clase remota por un auricular de retorno." },
    rundown: [
      ["19:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela da escola no telão e na live, com a turma entrando na sala.", en: "School slate on the screen and the stream, with the class entering the room.", es: "Placa de la escuela en la pantalla y en el directo, con la clase entrando en la sala." }],
      ["19:05", { pt: "Chamada", en: "Roll call", es: "Pasada de lista" }, { pt: "O professor fala de headset enquanto a câmera fixa mostra a sala e os alunos presos presenciais.", en: "The teacher speaks through a headset while the fixed camera shows the room and the students in it.", es: "El profesor habla por headset mientras la cámara fija muestra la sala y los alumnos presentes." }],
      ["19:15", { pt: "Explicação", en: "Explanation", es: "Explicación" }, { pt: "Os slides passam do computador de projeção para o telão e para a live.", en: "The slides go from the projection computer to the screen and the stream.", es: "Las diapositivas pasan de la computadora de proyección a la pantalla y al directo." }],
      ["19:40", { pt: "Experimento", en: "Experiment", es: "Experimento" }, { pt: "A POV fecha na bancada; o operador alterna a câmera fixa e a POV.", en: "The POV closes in on the bench; the operator cuts between the fixed camera and the POV.", es: "La POV cierra en la mesada; el operador alterna la cámara fija y la POV." }],
      ["20:20", { pt: "Perguntas", en: "Questions", es: "Preguntas" }, { pt: "O professor ouve a turma remota no fone e responde olhando para a câmera.", en: "The teacher hears the remote class in the earpiece and answers while looking at the camera.", es: "El profesor oye a la clase remota en el auricular y responde mirando a la cámara." }],
      ["20:30", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Resumo, cartela final e saída do ar.", en: "Summary, end card and end of the stream.", es: "Resumen, placa final y fin de la transmisión." }]
    ],
    notes: [
      { pt: "Duas câmeras fazem o trabalho: a fixa mostra a sala e a POV compacta fecha no experimento da bancada. A POV não substitui a câmera aberta.", en: "Two cameras do the job: the fixed one shows the room and the compact POV closes in on the bench experiment. The POV does not replace the main camera.", es: "Dos cámaras hacen el trabajo: la fija muestra la sala y la POV compacta cierra en el experimento de la mesada. La POV no sustituye a la cámara principal." },
      { pt: "O computador de projeção é uma fonte de vídeo. A saída HDMI dele passa por um distribuidor: uma cópia vai para o telão da sala e a outra entra no switcher.", en: "The projection computer is a video source. Its HDMI output goes through a distributor: one copy goes to the room screen and the other enters the switcher.", es: "La computadora de proyección es una fuente de vídeo. Su salida HDMI pasa por un distribuidor: una copia va a la pantalla de la sala y la otra entra en el switcher." },
      { pt: "O telão mostra os slides, não o programa. O que entra nele é a saída do computador de projeção, senão a turma presente vê a própria imagem.", en: "The screen shows the slides, not the program. What feeds it is the projection computer output; otherwise the class in the room sees its own image.", es: "La pantalla muestra las diapositivas, no el programa. Lo que entra en ella es la salida de la computadora de proyección; si no, la clase presente ve su propia imagen." },
      { pt: "A turma remota pergunta pelo chat ou pelo microfone da sala. O professor ouve o retorno pelo fone ligado no amplificador, que recebe uma saída auxiliar da mesa.", en: "The remote class asks questions via chat or the room microphone. The teacher hears the return in the headphone connected to the amp, which receives an aux output from the mixer.", es: "La clase remota pregunta por el chat o por el micrófono de la sala. El profesor oye el retorno en el auricular conectado al amplificador, que recibe una salida auxiliar de la mesa." },
      { pt: "O programa vai para a internet por um encoder separado do switcher. Se o corte reiniciar, a aula não cai junto.", en: "The program goes to the internet through an encoder separate from the switcher. If the switcher restarts, the class does not drop with it.", es: "El programa va a internet por un encoder separado del switcher. Si el corte se reinicia, la clase no se cae con él." },
      { pt: "São 9 equipamentos na energia e a sala libera 3 tomadas: duas réguas e uma tomada direta resolvem.", en: "Nine devices need power and the room provides 3 outlets: two power strips and one direct outlet are enough.", es: "Nueve equipos necesitan energía y la sala ofrece 3 tomas: dos regletas y una toma directa bastan." },
      { pt: "A escola reservou 4.000 para a aula. Equipamentos, cabos e equipe precisam caber na verba.", en: "The school set aside 4,000 for the class. Equipment, cables and crew must fit within the budget.", es: "La escuela reservó 4.000 para la clase. Equipos, cables y personal deben caber en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("2 câmeras chegando no ar", "2 cameras on air", "2 cámaras en el aire"), check: {"type":"reach","role":"camera","min":2},
        hint: { pt: "Uma câmera fixa na sala e uma POV no experimento; as duas entram no switcher.", en: "A fixed camera in the room and a POV on the experiment; both enter the switcher.", es: "Una cámara fija en la sala y una POV en el experimento; ambas entran en el switcher." } },
      { id: "pov", label: L("Câmera POV no experimento", "POV camera on the experiment", "Cámara POV en el experimento"), check: {"type":"reach","role":"camera-pov","min":1},
        hint: { pt: "A POV compacta fecha na bancada sem ocupar o espaço da câmera principal.", en: "The compact POV closes in on the workbench without taking space from the main camera.", es: "La POV compacta enfoca la bancada sin quitar espacio a la cámara principal." } },
      { id: "slides", label: L("Slides da aula no ar", "Lesson slides on air", "Diapositivas de la clase en el aire"), check: {"type":"reach","role":"slides","min":1},
        hint: { pt: "O computador de projeção roda os slides; a saída HDMI dele precisa entrar no switcher.", en: "The projection computer runs the slides; its HDMI output must enter the switcher.", es: "La computadora de proyección ejecuta las diapositivas; su salida HDMI debe entrar en el switcher." } },
      { id: "telao", label: L("Slides no telão da sala", "Slides on the room screen", "Diapositivas en la pantalla de la sala"), check: {"type":"shows","role":"screen","source":"slides","min":1},
        hint: { pt: "O telão da sala mostra a projeção, não o programa. Ligue a saída do computador de projeção nele por um distribuidor.", en: "The room screen shows the projection, not the program. Connect the projection computer's output to it through a distributor.", es: "La pantalla de la sala muestra la proyección, no el programa. Conecta la salida de la computadora de proyección en ella por un distribuidor." } },
      { id: "mics", label: L("Professor e turma no ar", "Teacher and class on air", "Profesor y clase en el aire"), check: {"type":"reach","role":"mic","min":2},
        hint: { pt: "Headset do professor e microfone ambiente da sala, cada um num canal da mesa.", en: "Teacher's headset and room ambient mic, each on a mixer channel.", es: "Headset del profesor y micrófono ambiental de la sala, cada uno en un canal de la mesa." } },
      { id: "headset", label: L("Headset do professor no ar", "Teacher's headset on air", "Headset del profesor en el aire"), check: {"type":"reach","role":"mic-headset","min":1},
        hint: { pt: "O professor escreve na lousa e fala ao mesmo tempo: headset deixa as mãos livres.", en: "The teacher writes on the board and talks at once: the headset leaves hands free.", es: "El profesor escribe en la pizarra y habla a la vez: el headset deja las manos libres." } },
      { id: "amb", label: L("Perguntas da turma no ar", "Class questions on air", "Preguntas de la clase en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para a turma presente, para as perguntas entrarem na live.", en: "Ambient mic pointed at the class in the room so questions enter the stream.", es: "Micrófono ambiental apuntado a la clase presente para que las preguntas entren en la transmisión." } },
      { id: "return", label: L("Retorno no fone do professor", "Return in the teacher's earpiece", "Retorno en el auricular del profesor"), check: {"type":"fed","role":"headphone","min":1},
        hint: { pt: "A saída auxiliar da mesa vai para o amplificador de fones; o professor ouve a turma remota no fone.", en: "The mixer's aux output goes to the headphone amp; the teacher hears the remote class in the earpiece.", es: "La salida auxiliar de la mesa va al amplificador de auriculares; el profesor oye a la clase remota en el auricular." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as duas câmeras, os slides e o áudio da mesa.", en: "The switcher combines the two cameras, slides and mixer audio.", es: "El switcher junta las dos cámaras, las diapositivas y el audio de la mesa." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.", en: "The switcher sends the program over HDMI to the encoder; only the encoder goes to the internet.", es: "El switcher envía el programa en HDMI al encoder; solo el encoder va a internet." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor numa saída do switcher para acompanhar sala, experimento e slides.", en: "Connect a monitor to an output on the switcher to follow room, experiment and slides.", es: "Conecta un monitor a una salida del switcher para seguir sala, experimento y diapositivas." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "Switcher, encoder, 2 câmeras, computador de projeção, distribuidor, monitor, mesa e amplificador pedem energia.", en: "Switcher, encoder, 2 cameras, projection computer, distributor, monitor, mixer and amp need power.", es: "Switcher, encoder, 2 cámaras, computadora de proyección, distribuidor, monitor, mesa y amplificador necesitan energía." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Duas câmeras, dois tripés.", en: "Two cameras, two tripods.", es: "Dos cámaras, dos trípodes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa cortar entre a câmera da sala, a POV e os slides.", en: "Someone must cut between the room camera, the POV and the slides.", es: "Alguien debe cortar entre la cámara de la sala, la POV y las diapositivas." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Professor, turma, retorno e slides com áudio pedem alguém dedicado ao som.", en: "Teacher, class, return and slides with audio need a dedicated sound person.", es: "Profesor, clase, retorno y diapositivas con audio necesitan una persona dedicada al sonido." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O computador de projeção e a POV pesam; a mesa analógica de 8 canais basta para os dois microfones.", en: "The projection computer and POV are pricey; the 8-channel analog mixer is enough for the two mics.", es: "La computadora de proyección y la POV pesan; la mesa analógica de 8 canales basta para los dos micrófonos." } }
    ]
  },
  {
    id: "c21-leilao-arte",
    title: { pt: "C21 · Leilão de arte com dois destinos", en: "C21 · Art auction with two destinations", es: "C21 · Subasta de arte con dos destinos" },
    chapter: { pt: "Eventos sociais e corporativos", en: "Social and corporate events", es: "Eventos sociales y corporativos" },
    client: { pt: "Casa de leilões · pregão de arte contemporânea", en: "Auction house · contemporary art sale", es: "Casa de subastas · remate de arte contemporáneo" },
    minLevel: 34,
    requires: ["c20-aula-remota"],
    budget: 7000,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-tomada-palco","local-internet"],
    summary: { pt: "Leilão de arte de 3 horas com público na sala e lances pela internet. Duas câmeras mostram o leiloeiro e o detalhe da obra, o GC entra com lote e lance, e o programa tem dois destinos: o painel de LED atrás do púlpito e a transmissão. Um servidor de playback roda as fichas das obras.", en: "A three-hour art auction with an audience in the room and online bids. Two cameras show the auctioneer and the detail of the work, the CG brings the lot and bid, and the program has two destinations: the LED wall behind the podium and the stream. A playback server runs the work cards.", es: "Subasta de arte de 3 horas con público en la sala y pujas por internet. Dos cámaras muestran al subastador y el detalle de la obra, el GC entra con lote y puja, y el programa tiene dos destinos: el panel LED detrás del atril y la transmisión. Un servidor de playback pasa las fichas de las obras." },
    rundown: [
      ["19:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela da casa de leilões no painel de LED e na transmissão.", en: "Auction house slate on the LED wall and the stream.", es: "Placa de la casa de subastas en el panel LED y en la transmisión." }],
      ["19:05", { pt: "Primeiro lote", en: "First lot", es: "Primer lote" }, { pt: "O leiloeiro apresenta a obra; a PTZ fecha no detalhe e o GC entra com o número do lote.", en: "The auctioneer presents the work; the PTZ closes in on the detail and the CG shows the lot number.", es: "El subastador presenta la obra; la PTZ cierra en el detalle y el GC entra con el número de lote." }],
      ["19:40", { pt: "Lances", en: "Bids", es: "Pujas" }, { pt: "O público na sala e os lances remotos aparecem no GC; o playback mostra a ficha da obra.", en: "The audience in the room and remote bids appear on the CG; playback shows the work card.", es: "El público en la sala y las pujas remotas aparecen en el GC; el playback muestra la ficha de la obra." }],
      ["20:50", { pt: "Intervalo", en: "Intermission", es: "Intervalo" }, { pt: "Vídeo de apresentação da próxima coleção no painel.", en: "Intro video for the next collection on the panel.", es: "Vídeo de presentación de la próxima colección en el panel." }],
      ["21:30", { pt: "Lote final", en: "Final lot", es: "Lote final" }, { pt: "O leiloeiro bate o martelo, o GC fecha o valor e a transmissão é encerrada.", en: "The auctioneer drops the gavel, the CG shows the final price and the stream ends.", es: "El subastador bate el martillo, el GC cierra el valor y termina la transmisión." }]
    ],
    notes: [
      { pt: "O painel de LED é uma tela do programa: recebe uma saída HDMI do switcher. Ele não é destino dos lances nem recebe câmera solta.", en: "The LED wall is a program screen: it receives an HDMI output from the switcher. It is not a destination for bids and does not take a loose camera.", es: "El panel LED es una pantalla del programa: recibe una salida HDMI del switcher. No es destino de las pujas ni recibe una cámara suelta." },
      { pt: "A transmissão é o segundo destino. O switcher manda o programa em HDMI para o encoder, e só o encoder vai para a internet.", en: "The stream is the second destination. The switcher sends the program over HDMI to the encoder, and only the encoder goes to the internet.", es: "La transmisión es el segundo destino. El switcher envía el programa por HDMI al encoder y solo el encoder va a internet." },
      { pt: "A câmera broadcast fica no fundo da sala e trabalha em SDI; a PTZ cobre o detalhe da obra em HDMI. O switcher desta fase é híbrido.", en: "The broadcast camera stays at the back of the room and works over SDI; the PTZ covers the work detail over HDMI. The switcher in this phase is hybrid.", es: "La cámara de broadcast queda al fondo de la sala y trabaja por SDI; la PTZ cubre el detalle de la obra por HDMI. El switcher de esta fase es híbrido." },
      { pt: "O GC é uma fonte de vídeo a mais: a saída HDMI dele entra no switcher e mostra lote, valor e nome da obra.", en: "The CG is one more video source: its HDMI output enters the switcher and shows the lot, price and artwork name.", es: "El GC es una fuente de vídeo más: su salida HDMI entra en el switcher y muestra lote, valor y nombre de la obra." },
      { pt: "O servidor de playback roda as fichas e o vídeo de intervalo. Também é uma fonte HDMI do switcher.", en: "The playback server runs the work cards and the intermission video. It is also an HDMI source for the switcher.", es: "El servidor de playback pasa las fichas y el vídeo del intervalo. También es una fuente HDMI del switcher." },
      { pt: "Três microfones: lapela no leiloeiro, shotgun para o martelo e as perguntas, e ambiente para a sala. Cada um num canal da mesa digital.", en: "Three microphones: a lav mic on the auctioneer, a shotgun for the gavel and questions, and an ambient mic for the room. Each on a channel of the digital console.", es: "Tres micrófonos: lapela en el subastador, shotgun para el martillo y las preguntas, y ambiente para la sala. Cada uno en un canal de la mesa digital." },
      { pt: "São 9 equipamentos na energia. O palco libera 4 tomadas e a house mix 3: duas réguas na house mix e tomadas diretas no palco dão conta.", en: "Nine devices need power. The stage provides 4 outlets and the house mix 3: two power strips at the house mix and direct outlets on the stage are enough.", es: "Nueve equipos necesitan energía. El escenario ofrece 4 tomas y el house mix 3: dos regletas en el house mix y tomas directas en el escenario bastan." },
      { pt: "A casa reservou 7.000 para o pregão. LED, GC e equipe pesam no orçamento.", en: "The auction house set aside 7,000 for the sale. The LED wall, CG and crew weigh on the budget.", es: "La casa de subastas reservó 7.000 para el remate. El panel LED, el GC y el equipo pesan en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("2 câmeras chegando no ar", "2 cameras on air", "2 cámaras en el aire"), check: {"type":"reach","role":"camera","min":2},
        hint: { pt: "Uma câmera broadcast no fundo da sala e uma PTZ no detalhe da obra; as duas entram no switcher.", en: "A broadcast camera at the back of the room and a PTZ on the artwork detail; both enter the switcher.", es: "Una cámara de broadcast al fondo de la sala y una PTZ en el detalle de la obra; ambas entran en el switcher." } },
      { id: "broadcast", label: L("Câmera broadcast no pregão", "Broadcast camera at the auction", "Cámara de broadcast en la subasta"), check: {"type":"reach","role":"camera-broadcast","min":1},
        hint: { pt: "A câmera de ombro aguenta o leilão inteiro e tem saída SDI para a distância.", en: "The shoulder camera lasts the whole auction and has SDI output for distance.", es: "La cámara de hombro aguanta toda la subasta y tiene salida SDI para la distancia." } },
      { id: "sdi", label: L("Câmera longe chegando por SDI", "Distant camera arriving via SDI", "Cámara lejana que llega por SDI"), check: {"type":"via","role":"camera","cable":"sdi","min":1},
        hint: { pt: "A câmera broadcast fica longe da house mix: leve a saída SDI até uma entrada SDI do switcher híbrido.", en: "The broadcast camera is far from the house mix: run its SDI output to an SDI input on the hybrid switcher.", es: "La cámara de broadcast está lejos de la house mix: lleva su salida SDI a una entrada SDI del switcher híbrido." } },
      { id: "playback", label: L("Fichas das obras no ar", "Auction lot cards on air", "Fichas de los lotes en el aire"), check: {"type":"reach","role":"playback","min":1},
        hint: { pt: "A saída HDMI do servidor de playback entra numa entrada do switcher.", en: "The playback server's HDMI output goes into an input on the switcher.", es: "La salida HDMI del servidor de playback entra en una entrada del switcher." } },
      { id: "gc", label: L("GC de lote e lance no ar", "Lot and bid GC on air", "GC de lote y oferta en el aire"), check: {"type":"reach","role":"graphics","min":1},
        hint: { pt: "O gerador de caracteres é uma fonte HDMI: ligue a saída dele no switcher.", en: "The character generator is an HDMI source: connect its output to the switcher.", es: "El generador de caracteres es una fuente HDMI: conecta su salida al switcher." } },
      { id: "led", label: L("Programa no painel de LED", "Program on the LED wall", "Programa en la pantalla LED"), check: {"type":"shows","role":"screen","source":"mixer","min":1},
        hint: { pt: "O painel mostra o programa do corte. Ligue uma saída HDMI do switcher nele.", en: "The screen shows the switcher program. Connect an HDMI output from the switcher to it.", es: "La pantalla muestra el programa del corte. Conecta una salida HDMI del switcher en ella." } },
      { id: "mics", label: L("3 microfones no ar", "3 microphones on air", "3 micrófonos en el aire"), check: {"type":"reach","role":"mic","min":3},
        hint: { pt: "Leiloeiro, martelo/perguntas e ambiente da sala, cada um num canal da mesa.", en: "Auctioneer, gavel/questions and room ambience, each on a mixer channel.", es: "Subastador, martillo/preguntas y ambiente de la sala, cada uno en un canal de la mesa." } },
      { id: "lapel", label: L("Lapela do leiloeiro no ar", "Auctioneer's lav mic on air", "Micro de lapela del subastador en el aire"), check: {"type":"reach","role":"mic-lapel","min":1},
        hint: { pt: "O leiloeiro anda e gesticula: a lapela deixa as mãos livres.", en: "The auctioneer walks and gestures: the lav mic leaves hands free.", es: "El subastador camina y gesticula: la lapela deja las manos libres." } },
      { id: "shotgun", label: L("Shotgun no martelo e nas perguntas", "Shotgun on the gavel and questions", "Shotgun en el martillo y las preguntas"), check: {"type":"reach","role":"mic-shotgun","min":1},
        hint: { pt: "O shotgun capta uma fonte específica sem trazer o ruído da sala inteira.", en: "The shotgun picks a specific source without bringing in the noise of the whole room.", es: "El shotgun capta una fuente concreta sin traer el ruido de toda la sala." } },
      { id: "amb", label: L("Ambiente da sala no ar", "Room ambience on air", "Ambiente de la sala en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para o público, para os lances presenciais entrarem na live.", en: "Ambient mic pointed at the crowd so live reactions enter the stream.", es: "Micrófono ambiental apuntado al público para que las reacciones en vivo entren en la transmisión." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher híbrido junta as câmeras, o playback, o GC e o áudio da mesa.", en: "The hybrid switcher combines cameras, playback, GC and mixer audio.", es: "El switcher híbrido junta cámaras, playback, GC y audio de la mesa." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.", en: "The switcher sends the program over HDMI to the encoder; only the encoder goes to the internet.", es: "El switcher envía el programa en HDMI al encoder; solo el encoder va a internet." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor SDI numa saída SDI do switcher para acompanhar as fontes.", en: "Connect an SDI monitor to an SDI output on the switcher to follow the sources.", es: "Conecta un monitor SDI a una salida SDI del switcher para seguir las fuentes." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "Switcher, encoder, 2 câmeras, LED, playback, GC, monitor e mesa pedem energia. Palco e house mix têm tomadas separadas.", en: "Switcher, encoder, 2 cameras, LED, playback, GC, monitor and mixer need power. Stage and house mix have separate outlets.", es: "Switcher, encoder, 2 cámaras, pantalla LED, playback, GC, monitor y mesa necesitan energía. Escenario y house mix tienen enchufes separados." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Duas câmeras, dois tripés.", en: "Two cameras, two tripods.", es: "Dos cámaras, dos trípodes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa alternar leiloeiro, detalhe da obra, playback e GC.", en: "Someone must switch between auctioneer, lot detail, playback and GC.", es: "Alguien debe alternar subastador, detalle de la obra, playback y GC." } },
      { id: "gc-op", label: L("Operador de GC contratado", "GC operator hired", "Operador de GC externo"), check: {"type":"count","role":"operator-gc","min":1},
        hint: { pt: "Lote, valor e nome da obra mudam a cada martelada: alguém precisa digitar ao vivo.", en: "Lot, price and artwork name change with every gavel: someone must type live.", es: "Lote, valor y nombre de la obra cambian con cada martillazo: alguien debe escribir en vivo." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Três microfones e a mesa do pregão pedem alguém dedicado ao áudio.", en: "Three mics and the auction mixer need a dedicated audio person.", es: "Tres micrófonos y la mesa de la subasta necesitan una persona dedicada al audio." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O LED e o GC são os itens caros; a mesa digital de 16 canais cobre os três microfones sem distribuidor extra.", en: "The LED wall and GC are the pricey items; the 16-channel digital console covers the three mics with no extra distributor.", es: "La pantalla LED y el GC son los artículos caros; la mesa digital de 16 canales cubre los tres micrófonos sin distribuidor extra." } }
    ]
  }
];


// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C19_C21 = {
  "c19-telemedicina": {
    "cams": "C19 · ",
    "mics": "C19 · ",
    "mixer": "C19 · ",
    "encoder": "C19 · ",
    "mv": "C19 · ",
    "power": "C19 · ",
    "tripe": "C19 · ",
    "op": "C19 · ",
    "audio": "C19 · ",
    "budget": "C19 · "
  },
  "c20-aula-remota": {
    "cams": "C20 · ",
    "mixer": "C20 · ",
    "encoder": "C20 · ",
    "mv": "C20 · ",
    "power": "C20 · ",
    "tripe": "C20 · ",
    "op": "C20 · ",
    "audio": "C20 · ",
    "budget": "C20 · "
  },
  "c21-leilao-arte": {
    "cams": "C21 · ",
    "sdi": "C21 · ",
    "led": "C21 · ",
    "mics": "C21 · ",
    "mixer": "C21 · ",
    "encoder": "C21 · ",
    "mv": "C21 · ",
    "power": "C21 · ",
    "tripe": "C21 · ",
    "op": "C21 · ",
    "gc-op": "C21 · ",
    "audio": "C21 · ",
    "budget": "C21 · "
  }
};
for (const phase of CAMPAIGN_C19_C21) {
  const prefixes = LABEL_PREFIXES_C19_C21[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
