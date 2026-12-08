// Campanha C28–C30 (apuração eleitoral, formatura militar, grande final esportiva)
// extraída de eddy/homologacao-expansao (campaign6.js), como MÓDULO ISOLADO: não
// altera briefings.js, solutions.js, UPCOMING nem fases existentes. IDs, níveis,
// verba, venue, encadeamento, checagens e textos PT vêm da fonte; título/cliente/
// resumo/capítulo e rótulo/dica dos requisitos em EN/ES vêm dos dicionários
// oficiais phases-en/es e requirements-en/es. Roteiro e notas em EN/ES seguem a
// mesma edição, sem especificação nova. Valores de verba ficam só em budget
// (nunca com $ + dígito no texto). O primeiro elo mantém o id da fonte verbatim.
// Rótulos têm toString próprio e não enumerável para os avisos do motor.
const ptText = function () { return this.pt; };
const L = (pt, en, es) => {
  const t = { pt, en, es };
  Object.defineProperty(t, 'toString', { value: ptText });
  return t;
};

export const CAMPAIGN_C28_C30 = [
  {
    id: "c28-apuracao-eleitoral",
    title: { pt: "C28 · Apuração eleitoral com GC e dados", en: "C28 · Election results night with CG and data", es: "C28 · Escrutinio electoral con GC y datos" },
    chapter: { pt: "Televisão", en: "Television", es: "Televisión" },
    client: { pt: "Rede pública · noite de apuração", en: "Public broadcaster · results night", es: "Red pública · noche de escrutinio" },
    minLevel: 46,
    requires: ["c27-opera-legendas"],
    budget: 9000,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-tomada-palco","local-internet"],
    summary: { pt: "Noite de apuração de 6 horas num estúdio de TV. Três câmeras, GC de dados com placar por estado, playback de mapas e matérias, quatro fontes de voz, dois monitores de house mix, tally, intercom, genlock e gravação do programa em backup.", en: "A six-hour election results night in a TV studio. Three cameras, a data CG with state-by-state results, playback of maps and packages, four voice sources, two house mix monitors, tally, intercom, genlock and a backup recording of the program.", es: "Noche de escrutinio de 6 horas en un estudio de TV. Tres cámaras, GC de datos con resultados por estado, playback de mapas y notas, cuatro fuentes de voz, dos monitores de house mix, tally, intercom, genlock y grabación del programa como respaldo." },
    rundown: [
      ["17:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela da rede e mapa do país no GC; os âncoras se apresentam.", en: "Network slate and a map of the country on the CG; the anchors introduce themselves.", es: "Placa de la cadena y mapa del país en el GC; los presentadores se presentan." }],
      ["18:00", { pt: "Primeiros resultados", en: "First results", es: "Primeros resultados" }, { pt: "O GC atualiza os números por estado e o playback roda os mapas.", en: "The CG updates the numbers by state and playback runs the maps.", es: "El GC actualiza los números por estado y el playback reproduce los mapas." }],
      ["20:00", { pt: "Entrevistas", en: "Interviews", es: "Entrevistas" }, { pt: "Analistas no sofá; a PTZ vira para o convidado e a câmera fixa mantém o plano de dois.", en: "Analysts on the couch; the PTZ turns to the guest and the fixed camera holds the two-shot.", es: "Analistas en el sofá; la PTZ gira hacia el invitado y la cámara fija mantiene el plano de dos." }],
      ["22:00", { pt: "Boletim", en: "Bulletin", es: "Boletín" }, { pt: "Playback com matérias gravadas e GC com a apuração parcial.", en: "Playback with recorded packages and the CG with partial results.", es: "Playback con notas grabadas y GC con el recuento parcial." }],
      ["23:00", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Resultado final, créditos e saída do ar.", en: "Final result, credits and end of the stream.", es: "Resultado final, créditos y fin de la transmisión." }]
    ],
    notes: [
      { pt: "O GC de dois canais é a fonte dos números e das tarjas. Ele recebe o vídeo base em HDMI? Nesta fase ele é usado como gerador autônomo: a saída HDMI vai ao switcher e o operador digita os dados.", en: "The 2-channel CG is the source of the numbers and lower thirds. It receives base video over HDMI? In this phase it is used as a standalone generator: the HDMI output goes to the switcher and the operator types the data.", es: "El GC de dos canales es la fuente de los números y las tarjas. ¿Recibe el vídeo base por HDMI? En esta fase se usa como generador autónomo: la salida HDMI va al switcher y el operador escribe los datos." },
      { pt: "O servidor de playback de quatro saídas roda mapas, matérias e vinhetas. Cada saída pode ir para um destino diferente; aqui usamos uma no switcher.", en: "The four-output playback server runs maps, packages and bumpers. Each output can go to a different destination; here we use one into the switcher.", es: "El servidor de playback de cuatro salidas reproduce mapas, notas y cortinillas. Cada salida puede ir a un destino diferente; aquí usamos una en el switcher." },
      { pt: "São quatro fontes de voz: dois headsets para os âncoras, uma lapela para o analista e um microfone ambiente para a plateia do estúdio.", en: "There are four voice sources: two headsets for the anchors, a lav mic for the analyst and an ambient mic for the studio audience.", es: "Hay cuatro fuentes de voz: dos headsets para los presentadores, una lapela para el analista y un micrófono ambiental para el público del estudio." },
      { pt: "O estúdio tem tally, intercom e genlock. São sinais de controle e sincronismo: não entram no programa, mas precisam estar ligados e a equipe precisa deles.", en: "The studio has tally, intercom and genlock. These are control and sync signals: they don't enter the program, but they must be powered and the crew needs them.", es: "El estudio tiene tally, intercom y genlock. Son señales de control y sincronismo: no entran en el programa, pero deben estar encendidos y el equipo los necesita." },
      { pt: "O programa é gravado em backup por um gravador de dois canais. Uma cópia do programa sai do distribuidor para o gravador, fora do caminho da live.", en: "The program is recorded as backup by a 2-channel recorder. A copy of the program leaves the distributor for the recorder, off the stream path.", es: "El programa se graba como respaldo con un grabador de dos canales. Una copia del programa sale del distribuidor hacia el grabador, fuera de la ruta de la transmisión." },
      { pt: "O switcher tem duas saídas HDMI: uma passa pelo distribuidor e alimenta encoder e gravador; a outra vai direto ao monitor principal. O monitor de estúdio recebe a segunda cópia do distribuidor.", en: "The switcher has two HDMI outputs: one goes through the distributor and feeds the encoder and recorder; the other goes straight to the main monitor. The studio monitor gets the second copy from the distributor.", es: "El switcher tiene dos salidas HDMI: una pasa por el distribuidor y alimenta el encoder y el grabador; la otra va directo al monitor principal. El monitor del estudio recibe la segunda copia del distribuidor." },
      { pt: "O estúdio libera 3 tomadas na house mix e 4 no palco, além do ponto de internet. São 16 equipamentos na energia: três réguas e as tomadas do palco.", en: "The studio provides 3 outlets at the house mix and 4 on stage, plus the internet point. Sixteen devices need power: three power strips and the stage outlets.", es: "El estudio ofrece 3 enchufes en la house mix y 4 en el escenario, además del punto de internet. Dieciséis equipos necesitan energía: tres regletas y los enchufes del escenario." },
      { pt: "A rede reservou 9.000 para a noite. GC, playback, monitores e equipe pesam na verba.", en: "The broadcaster set aside 9,000 for the night. CG, playback, monitors and crew weigh on the budget.", es: "La cadena reservó 9.000 para la noche. GC, playback, monitores y personal pesan en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("3 câmeras chegando no ar", "3 cameras on air", "3 cámaras en el aire"), check: {"type":"reach","role":"camera","min":3},
        hint: { pt: "Plano de dois, close do âncora e PTZ para o convidado.", en: "Two-shot, anchor close-up and PTZ on the guest.", es: "Plano de dos, primer plano del presentador y PTZ en el invitado." } },
      { id: "ptz", label: L("Câmera PTZ no convidado", "PTZ camera on the guest", "Cámara PTZ en el invitado"), check: {"type":"reach","role":"camera-ptz","min":1},
        hint: { pt: "A PTZ vira para o sofá sem ninguém trocar a câmera de lugar.", en: "The PTZ turns to the couch without anyone moving the camera.", es: "La PTZ gira hacia el sofá sin que nadie mueva la cámara." } },
      { id: "gc", label: L("GC de apuração no ar", "Results GC on air", "GC de resultados en el aire"), check: {"type":"reach","role":"graphics","min":1},
        hint: { pt: "O GC de dois canais entrega os números e as tarjas ao switcher.", en: "The 2-channel GC delivers the numbers and lower thirds to the switcher.", es: "El GC de dos canales entrega los números y las tarjas al switcher." } },
      { id: "data", label: L("Playback de mapas no ar", "Map playback on air", "Reproducción de mapas en el aire"), check: {"type":"reach","role":"playback","min":1},
        hint: { pt: "O servidor de playback é uma fonte HDMI do switcher.", en: "The playback server is an HDMI source for the switcher.", es: "El servidor de playback es una fuente HDMI del switcher." } },
      { id: "mics", label: L("4 fontes de voz no ar", "4 voice sources on air", "4 fuentes de voz en el aire"), check: {"type":"reach","role":"mic","min":4},
        hint: { pt: "Dois headsets, uma lapela e o ambiente da plateia, cada um num canal da mesa.", en: "Two headsets, one lav mic and audience ambience, each on a mixer channel.", es: "Dos headsets, una lapela y el ambiente del público, cada uno en un canal de la mesa." } },
      { id: "headsets", label: L("2 headsets dos âncoras", "2 anchors' headsets", "2 headsets de los presentadores"), check: {"type":"reach","role":"mic-headset","min":2},
        hint: { pt: "Os âncoras falam muito e precisam das mãos livres para os papéis.", en: "The anchors talk a lot and need their hands free for papers.", es: "Los presentadores hablan mucho y necesitan las manos libres para los papeles." } },
      { id: "amb", label: L("Plateia do estúdio no ar", "Studio audience on air", "Público del estudio en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para a plateia.", en: "Ambient mic pointed at the audience.", es: "Micrófono ambiental apuntado al público." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as câmeras, GC, playback e áudio.", en: "The switcher combines cameras, GC, playback and audio.", es: "El switcher junta cámaras, GC, playback y audio." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher entrega o programa ao distribuidor, que manda uma cópia ao encoder. Só o encoder vai para a internet.", en: "The switcher hands the program to the distributor, which sends a copy to the encoder. Only the encoder goes to the internet.", es: "El switcher entrega el programa al distribuidor, que envía una copia al encoder. Solo el encoder va a internet." } },
      { id: "mv", label: L("Monitor principal para o operador", "Main monitor for the operator", "Monitor principal para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor direto numa saída do switcher para acompanhar as fontes.", en: "Connect a monitor straight to an output on the switcher to follow the sources.", es: "Conecta un monitor directo a una salida del switcher para seguir las fuentes." } },
      { id: "tally", label: L("Central de tally no estúdio", "Tally controller in the studio", "Central de tally en el estudio"), check: {"type":"count","role":"tally","min":1},
        hint: { pt: "A central de tally acende a luz da câmera que está no ar. É controle, não programa.", en: "The tally controller lights the on-air camera. It's control, not program.", es: "La central de tally enciende la luz de la cámara que está en el aire. Es control, no programa." } },
      { id: "intercom", label: L("Intercom da equipe", "Crew intercom", "Intercom de la equipo"), check: {"type":"count","role":"intercom","min":1},
        hint: { pt: "A central de intercom liga house mix, câmeras e direção durante a noite inteira.", en: "The intercom hub links house mix, cameras and direction all night.", es: "La central de intercom conecta house mix, cámaras y dirección toda la noche." } },
      { id: "sync", label: L("Genlock no estúdio", "Genlock in the studio", "Genlock en el estudio"), check: {"type":"count","role":"sync","min":1},
        hint: { pt: "O gerador de genlock sincroniza as fontes para o corte não piscar.", en: "The genlock generator syncs the sources so the switcher doesn't flicker.", es: "El generador de genlock sincroniza las fuentes para que el corte no parpadee." } },
      { id: "rec", label: L("Gravação do programa em backup", "Program recorded as backup", "Programa grabado como respaldo"), check: {"type":"count","role":"recorder","min":1},
        hint: { pt: "O gravador de dois canais recebe uma cópia do programa e fica fora do caminho da live.", en: "The 2-channel recorder gets a copy of the program and sits off the stream path.", es: "El grabador de dos canales recibe una copia del programa y queda fuera de la ruta de la transmisión." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "House mix: switcher, encoder, distribuidor, monitores, GC, playback, notebook, gravador, mesa, tally, intercom e genlock. Palco: três câmeras.", en: "house mix: switcher, encoder, distributor, monitors, GC, playback, laptop, recorder, mixer, tally, intercom and genlock. Stage: three cameras.", es: "house mix: switcher, encoder, distribuidor, monitores, GC, playback, portátil, grabador, mesa, tally, intercom y genlock. Escenario: tres cámaras." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Três câmeras, três apoios.", en: "Three cameras, three supports.", es: "Tres cámaras, tres soportes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa cortar âncoras, convidado, GC e playback durante a apuração.", en: "Someone must cut between anchors, guest, GC and playback during the results show.", es: "Alguien debe cortar entre presentadores, invitado, GC y playback durante el recuento." } },
      { id: "gc-op", label: L("Operador de GC contratado", "GC operator hired", "Operador de GC externo"), check: {"type":"count","role":"operator-gc","min":1},
        hint: { pt: "Os números mudam a cada boletim: alguém precisa digitar e conferir.", en: "The numbers change with each bulletin: someone must type and check.", es: "Los números cambian con cada boletín: alguien debe escribir y comprobar." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Quatro fontes de voz e um programa de seis horas pedem alguém no áudio.", en: "Four voice sources and a six-hour program need someone on audio.", es: "Cuatro fuentes de voz y un programa de seis horas necesitan alguien en el audio." } },
      { id: "video", label: L("Técnico de vídeo contratado", "Video technician hired", "Técnico de vídeo externo"), check: {"type":"count","role":"video-tech","min":1},
        hint: { pt: "GC, playback, distribuidor, monitores e gravação: alguém cuida da infraestrutura de vídeo.", en: "GC, playback, distributor, monitors and recording: someone handles the video infrastructure.", es: "GC, playback, distribuidor, monitores y grabación: alguien cuida la infraestructura de vídeo." } },
      { id: "network", label: L("Técnico de rede contratado", "Network technician hired", "Técnico de red contratado"), check: {"type":"count","role":"network-tech","min":1},
        hint: { pt: "Encoder, internet e publicação da live precisam de alguém de rede na noite de apuração.", en: "Encoder, internet and publishing the stream need a network person on results night.", es: "Encoder, internet y publicación de la transmisión necesitan alguien de red en la noche del recuento." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O switcher HDMI de 12 entradas cobre as câmeras, GC e playback; não superdimensione o restante.", en: "The 12-input HDMI switcher covers cameras, GC and playback; don't oversize the rest.", es: "El switcher HDMI de 12 entradas cubre cámaras, GC y playback; no sobredimensiones lo demás." } }
    ]
  },
  {
    id: "c29-formatura-militar",
    title: { pt: "C29 · Formatura militar ao ar livre", en: "C29 · Outdoor military graduation", es: "C29 · Graduación militar al aire libre" },
    chapter: { pt: "Eventos sociais e corporativos", en: "Social and corporate events", es: "Eventos sociales y corporativos" },
    client: { pt: "Academia Militar · cerimônia de formatura", en: "Military Academy · graduation ceremony", es: "Academia Militar · ceremonia de graduación" },
    minLevel: 48,
    requires: ["c28-apuracao-eleitoral"],
    budget: 8000,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-internet"],
    summary: { pt: "Cerimônia de formatura de 3 horas no pátio da academia, sem tomadas no local. Um gerador alimenta toda a produção. Duas câmeras SDI, projetor para as famílias, áudio do púlpito, do comandante e da banda, PA para o pátio e gravação do programa.", en: "A three-hour graduation ceremony in the academy courtyard, with no outlets on site. A generator powers the entire production. Two SDI cameras, a projector for the families, audio from the podium, the commander and the band, PA for the courtyard and a recording of the program.", es: "Ceremonia de graduación de 3 horas en el patio de la academia, sin tomacorrientes en el lugar. Un generador alimenta toda la producción. Dos cámaras SDI, proyector para las familias, audio del atril, del comandante y de la banda, PA para el patio y grabación del programa." },
    rundown: [
      ["08:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Autoridades entram no pátio; a banda toca o hino e o projetor mostra a cartela da academia.", en: "Authorities enter the courtyard; the band plays the anthem and the projector shows the academy slate.", es: "Las autoridades entran en el patio; la banda toca el himno y el proyector muestra la placa de la academia." }],
      ["08:20", { pt: "Discurso", en: "Speech", es: "Discurso" }, { pt: "O comandante fala no púlpito; o shotgun pega a voz na beira da formatura.", en: "The commander speaks at the podium; the shotgun picks up the voice at the edge of the ceremony.", es: "El comandante habla en el atril; el shotgun capta la voz en el borde de la ceremonia." }],
      ["09:00", { pt: "Entrega de espadins", en: "Sword presentation", es: "Entrega de espadines" }, { pt: "A câmera broadcast acompanha a fila e a mirrorless fecha nos formandos.", en: "The broadcast camera follows the queue and the mirrorless closes in on the graduates.", es: "La cámara de broadcast sigue la fila y la mirrorless cierra en los graduados." }],
      ["10:30", { pt: "Desfile", en: "Parade", es: "Desfile" }, { pt: "A banda e as tropas passam; o microfone ambiente capta a marcha e os aplausos.", en: "The band and the troops march past; the ambient mic picks up the marching and the applause.", es: "La banda y las tropas desfilan; el micrófono ambiental capta la marcha y los aplausos." }],
      ["11:00", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Hino final, agradecimento e saída do ar.", en: "Final anthem, thanks and end of the stream.", es: "Himno final, agradecimiento y fin de la transmisión." }]
    ],
    notes: [
      { pt: "O pátio não tem tomada. O gerador de 8 tomadas é a única fonte de energia; as réguas multiplicam as saídas para a house mix e para o projetor.", en: "The courtyard has no outlets. The 8-outlet generator is the only power source; power strips multiply the outputs for the house mix and the projector.", es: "El patio no tiene enchufes. El generador de 8 enchufes es la única fuente de energía; las regletas multiplican las salidas para la house mix y el proyector." },
      { pt: "As câmeras ficam longe da house mix e trabalham em SDI. A broadcast e a mirrorless profissional têm saída SDI; nada de HDMI atravessando o pátio.", en: "The cameras are far from the house mix and work over SDI. The broadcast and professional mirrorless cameras have SDI outputs; no HDMI runs across the courtyard.", es: "Las cámaras están lejos de la house mix y trabajan en SDI. La de broadcast y la mirrorless profesional tienen salida SDI; nada de HDMI cruzando el patio." },
      { pt: "O projetor mostra o programa do corte para as famílias. Ele recebe HDMI, então o programa SDI passa por um conversor SDI → HDMI.", en: "The projector shows the switcher program to the families. It takes HDMI, so the SDI program goes through an SDI → HDMI converter.", es: "El proyector muestra el programa del corte a las familias. Recibe HDMI, así que el programa SDI pasa por un conversor SDI → HDMI." },
      { pt: "O púlpito tem microfone próprio; o comandante é pego por um shotgun e a banda e os aplausos pelo microfone ambiente. A mesa manda o áudio para o switcher e para o PA.", en: "The podium has its own mic; the commander is picked up by a shotgun and the band and applause by the ambient mic. The mixer sends audio to the switcher and to the PA.", es: "El atril tiene su propio micrófono; el comandante se capta con un shotgun y la banda y los aplausos con el micrófono ambiental. La mesa envía el audio al switcher y al PA." },
      { pt: "O PA do pátio usa duas caixas ativas: a mesa alimenta a primeira e a saída de link leva o mesmo áudio à segunda.", en: "The courtyard PA uses two powered speakers: the mixer feeds the first and the link output carries the same audio to the second.", es: "El PA del patio usa dos altavoces activos: la mesa alimenta el primero y la salida de link lleva el mismo audio al segundo." },
      { pt: "A cerimônia é gravada em backup. O gravador de dois canais recebe uma cópia do programa pelo distribuidor SDI.", en: "The ceremony is recorded as backup. The 2-channel recorder gets a copy of the program through the SDI distributor.", es: "La ceremonia se graba como respaldo. El grabador de dos canales recibe una copia del programa por el distribuidor SDI." },
      { pt: "O programa vai para a internet por um encoder SDI separado. O switcher não se liga direto na rede.", en: "The program goes to the internet through a separate SDI encoder. The switcher does not connect directly to the network.", es: "El programa va a internet por un encoder SDI separado. El switcher no se conecta directamente a la red." },
      { pt: "A academia reservou 8.000 para a cerimônia. Gerador, projetor e equipe pesam no orçamento.", en: "The academy set aside 8,000 for the ceremony. Generator, projector and crew weigh on the budget.", es: "La academia reservó 8.000 para la ceremonia. Generador, proyector y personal pesan en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("2 câmeras chegando no ar", "2 cameras on air", "2 cámaras en el aire"), check: {"type":"reach","role":"camera","min":2},
        hint: { pt: "Broadcast na fila dos formandos e mirrorless no plano geral.", en: "Broadcast on the graduates' queue and mirrorless on the wide shot.", es: "Broadcast en la fila de los graduados y mirrorless en el plano general." } },
      { id: "bcast", label: L("Câmera broadcast na cerimônia", "Broadcast camera at the ceremony", "Cámara de broadcast en la ceremonia"), check: {"type":"reach","role":"camera-broadcast","min":1},
        hint: { pt: "A câmera de ombro aguenta o pátio e tem duas saídas SDI.", en: "The shoulder camera handles the yard and has two SDI outputs.", es: "La cámara de hombro aguanta el patio y tiene dos salidas SDI." } },
      { id: "sdi", label: L("2 câmeras longe chegando por SDI", "2 distant cameras arriving via SDI", "2 cámaras lejanas que llegan por SDI"), check: {"type":"via","role":"camera","cable":"sdi","min":2},
        hint: { pt: "Broadcast e mirrorless profissional saem em SDI até o switcher.", en: "Broadcast and professional mirrorless output SDI to the switcher.", es: "La cámara de broadcast y la mirrorless profesional salen en SDI hasta el switcher." } },
      { id: "telao", label: L("Programa no projetor", "Program on the projector", "Programa en el proyector"), check: {"type":"shows","role":"screen","source":"mixer","min":1},
        hint: { pt: "O projetor mostra o programa do corte. O programa SDI precisa de um conversor SDI → HDMI antes dele.", en: "The projector shows the switcher program. The SDI program needs an SDI → HDMI converter before it.", es: "El proyector muestra el programa del corte. El programa SDI necesita un conversor SDI → HDMI antes de él." } },
      { id: "mics", label: L("3 fontes de voz no ar", "3 voice sources on air", "3 fuentes de voz en el aire"), check: {"type":"reach","role":"mic","min":3},
        hint: { pt: "Púlpito, shotgun do comandante e ambiente da banda precisam chegar na transmissão.", en: "Podium, commander's shotgun and band ambience must reach the stream.", es: "Púlpito, shotgun del comandante y ambiente de la banda deben llegar a la transmisión." } },
      { id: "podium", label: L("Púlpito no ar", "Podium on air", "Púlpito en el aire"), check: {"type":"reach","role":"mic-podium","min":1},
        hint: { pt: "O microfone de púlpito fica fixo e não depende de pilha.", en: "The podium mic stays fixed and doesn't need a battery.", es: "El micrófono de podio queda fijo y no depende de pila." } },
      { id: "commander", label: L("Comandante no shotgun", "Commander on the shotgun", "Comandante en el shotgun"), check: {"type":"reach","role":"mic-shotgun","min":1},
        hint: { pt: "O shotgun pega a voz do comandante na beira da formatura sem abrir o pátio inteiro.", en: "The shotgun picks the commander's voice at the edge of the ceremony without opening the whole yard.", es: "El shotgun capta la voz del comandante en el borde de la ceremonia sin abrir todo el patio." } },
      { id: "band", label: L("Banda e aplausos no ar", "Band and applause on air", "Banda y aplausos en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para a banda e para as famílias.", en: "Ambient mic pointed at the band and the families.", es: "Micrófono ambiental apuntado a la banda y a las familias." } },
      { id: "pa", label: L("PA do pátio com duas caixas", "Yard PA with two speakers", "PA del patio con dos altavoces"), check: {"type":"fed","role":"pa-speaker","min":2},
        hint: { pt: "A mesa alimenta a primeira caixa ativa; a saída de link leva o mesmo áudio à segunda.", en: "The mixer feeds the first powered speaker; the link output carries the same audio to the second.", es: "La mesa alimenta el primer altavoz activo; la salida de link lleva el mismo audio al segundo." } },
      { id: "rec", label: L("Gravação do programa em backup", "Program recorded as backup", "Programa grabado como respaldo"), check: {"type":"count","role":"recorder","min":1},
        hint: { pt: "O gravador de dois canais recebe uma cópia do programa pelo distribuidor SDI.", en: "The 2-channel recorder gets a copy of the program through the SDI distributor.", es: "El grabador de dos canales recibe una copia del programa por el distribuidor SDI." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as duas câmeras, o áudio e o programa que vai ao projetor e ao encoder.", en: "The switcher combines the two cameras, audio and the program going to the projector and encoder.", es: "El switcher junta las dos cámaras, el audio y el programa que va al proyector y al encoder." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher entrega o programa ao distribuidor SDI, que manda uma cópia ao encoder SDI. Só o encoder vai para a internet.", en: "The switcher hands the program to the SDI distributor, which sends a copy to the SDI encoder. Only the encoder goes to the internet.", es: "El switcher entrega el programa al distribuidor SDI, que envía una copia al encoder SDI. Solo el encoder va a internet." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor SDI direto numa saída do switcher.", en: "Connect an SDI monitor straight to an output on the switcher.", es: "Conecta un monitor SDI directo a una salida del switcher." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "O gerador é a única fonte: switcher, encoder, distribuidor, conversor, duas câmeras, projetor, monitor, gravador, mesa e duas caixas precisam estar ligados nele.", en: "The generator is the only source: switcher, encoder, distributor, converter, two cameras, projector, monitor, recorder, mixer and two speakers must be plugged into it.", es: "El generador es la única fuente: switcher, encoder, distribuidor, conversor, dos cámaras, proyector, monitor, grabador, mesa y dos altavoces deben estar conectados a él." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Duas câmeras, dois apoios.", en: "Two cameras, two supports.", es: "Dos cámaras, dos soportes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa alternar formandos, discurso e desfile.", en: "Someone must switch between graduates, speech and parade.", es: "Alguien debe alternar graduados, discurso y desfile." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Púlpito, shotgun, ambiente, PA e gravação: o áudio precisa de alguém dedicado.", en: "Podium, shotgun, ambience, PA and recording: audio needs a dedicated person.", es: "Púlpito, shotgun, ambiente, PA y grabación: el audio necesita una persona dedicada." } },
      { id: "video", label: L("Técnico de vídeo contratado", "Video technician hired", "Técnico de vídeo externo"), check: {"type":"count","role":"video-tech","min":1},
        hint: { pt: "SDI, conversor, distribuidor, projetor e encoder: alguém cuida da infraestrutura.", en: "SDI, converter, distributor, projector and encoder: someone handles the infrastructure.", es: "SDI, conversor, distribuidor, proyector y encoder: alguien cuida la infraestructura." } },
      { id: "crew", label: L("Cinegrafista na câmera broadcast", "Camera operator on the broadcast camera", "Camarógrafo en la cámara de broadcast"), check: {"type":"count","role":"camera-operator","min":1},
        hint: { pt: "A câmera de ombro acompanha a fila; alguém precisa operá-la.", en: "The shoulder camera follows the queue; someone must operate it.", es: "La cámara de hombro sigue la fila; alguien debe operarla." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O gerador de 8 tomadas evita puxar energia do pátio; o resto é uma produção enxuta de duas câmeras.", en: "The 8-outlet generator avoids pulling power from the yard; the rest is a lean two-camera production.", es: "El generador de 8 enchufes evita sacar energía del patio; el resto es una producción austera de dos cámaras." } }
    ]
  },
  {
    id: "c30-final-esportiva",
    title: { pt: "C30 · Grande final esportiva com link redundante", en: "C30 · Grand sports final with redundant link", es: "C30 · Gran final deportiva con enlace redundante" },
    chapter: { pt: "Esportes", en: "Sports", es: "Deportes" },
    client: { pt: "Liga Nacional · grande final na arena", en: "National League · grand final at the arena", es: "Liga Nacional · gran final en la arena" },
    minLevel: 50,
    requires: ["c29-formatura-militar"],
    budget: 16000,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-tomada-palco","local-internet"],
    summary: { pt: "A grande final da temporada, com 3 horas de jogo na arena. Quatro câmeras, replay de quatro canais, GC de placar e estatísticas, cinco fontes de áudio, retorno para o comentarista, tally, intercom, genlock e link de internet redundante com bonding.", en: "The season's grand final, with three hours of play in the arena. Four cameras, four-channel replay, score and stats CG, five audio sources, a return feed for the commentator, tally, intercom, genlock and a redundant internet link with bonding.", es: "La gran final de la temporada, con 3 horas de juego en la arena. Cuatro cámaras, replay de cuatro canales, GC de marcador y estadísticas, cinco fuentes de audio, retorno para el comentarista, tally, intercom, genlock y enlace de internet redundante con bonding." },
    rundown: [
      ["16:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela da liga, escalações no GC e replay já gravando os quatro ângulos.", en: "League slate, lineups on the CG and replay already recording the four angles.", es: "Placa de la liga, alineaciones en el GC y replay ya grabando los cuatro ángulos." }],
      ["16:15", { pt: "Primeiro tempo", en: "First half", es: "Primer tiempo" }, { pt: "O operador alterna os planos; o replay registra cada lance e o GC atualiza o placar.", en: "The operator cuts between shots; replay records each play and the CG updates the score.", es: "El operador alterna los planos; el replay registra cada jugada y el GC actualiza el marcador." }],
      ["17:00", { pt: "Intervalo", en: "Halftime", es: "Descanso" }, { pt: "Melhores momentos no replay, estatísticas no GC e entrevista na beira da quadra.", en: "Highlights on replay, stats on the CG and an interview courtside.", es: "Mejores momentos en el replay, estadísticas en el GC y entrevista en el borde de la cancha." }],
      ["17:20", { pt: "Segundo tempo", en: "Second half", es: "Segundo tiempo" }, { pt: "Mesma estrutura, com replay imediato e controle do link redundante.", en: "Same structure, with instant replay and control of the redundant link.", es: "La misma estructura, con replay inmediato y control del enlace redundante." }],
      ["18:30", { pt: "Premiação", en: "Awards", es: "Premiación" }, { pt: "Entrega da taça, discurso curto, cartela final e saída do ar.", en: "Trophy presentation, short speech, end card and end of the stream.", es: "Entrega del trofeo, discurso breve, placa final y fin de la transmisión." }]
    ],
    notes: [
      { pt: "A arena é grande: as quatro câmeras ficam longe da house mix. Broadcast, cinema e PTZ saem em SDI; a POV entra por um conversor HDMI → SDI.", en: "The arena is large: the four cameras are far from the house mix. Broadcast, cinema and PTZ output SDI; the POV enters through an HDMI → SDI converter.", es: "La arena es grande: las cuatro cámaras están lejos de la house mix. Broadcast, cine y PTZ salen en SDI; la POV entra por un conversor HDMI → SDI." },
      { pt: "O replay de quatro canais recebe as câmeras pelas segundas saídas SDI. A saída de replay volta ao switcher como mais uma fonte.", en: "The four-channel replay takes the cameras from their second SDI outputs. The replay output returns to the switcher as another source.", es: "El replay de cuatro canales recibe las cámaras por las segundas salidas SDI. La salida del replay vuelve al switcher como otra fuente." },
      { pt: "O GC de dois canais entrega placar e estatísticas. Ele não substitui o replay nem o playback: são fontes diferentes.", en: "The 2-channel CG delivers the score and stats. It does not replace replay or playback: they are different sources.", es: "El GC de dos canales entrega el marcador y las estadísticas. No sustituye al replay ni al playback: son fuentes distintas." },
      { pt: "O link é redundante: o encoder SDI entrega o programa ao roteador de bonding, que soma dois links. O ponto de internet do local continua na bancada como referência.", en: "The link is redundant: the SDI encoder hands the program to the bonding router, which combines two links. The venue internet point stays on the bench as a reference.", es: "El enlace es redundante: el encoder SDI entrega el programa al router de bonding, que suma dos enlaces. El punto de internet del local sigue en la mesa como referencia." },
      { pt: "O comentarista ouve o retorno por IFB: a mesa manda uma auxiliar para a estação IFB, que transmite ao receptor de cinto. O fone só liga na saída do receptor.", en: "The commentator hears the return through IFB: the mixer sends an aux to the IFB station, which transmits to the beltpack. The earpiece plugs only into the receiver output.", es: "El comentarista escucha el retorno por IFB: la mesa envía una auxiliar a la estación IFB, que transmite al receptor de cinturón. El auricular se conecta solo a la salida del receptor." },
      { pt: "Tally, intercom e genlock são sinais de controle e sincronismo. Não entram no programa, mas a equipe depende deles durante a final.", en: "Tally, intercom and genlock are control and sync signals. They don't enter the program, but the crew depends on them during the final.", es: "Tally, intercom y genlock son señales de control y sincronismo. No entran en el programa, pero el equipo depende de ellos durante la final." },
      { pt: "O programa é gravado em backup por um gravador de dois canais, alimentado por uma cópia do distribuidor SDI.", en: "The program is recorded as backup by a 2-channel recorder fed by a copy from the SDI distributor.", es: "El programa se graba como respaldo con un grabador de dos canales alimentado por una copia del distribuidor SDI." },
      { pt: "A arena libera 3 tomadas na house mix e 4 no palco. São 21 equipamentos na energia: duas réguas de 8 tomadas, uma tomada direta e as tomadas do palco.", en: "The arena provides 3 outlets at the house mix and 4 on stage. Twenty-one devices need power: two 8-outlet strips, one direct outlet and the stage outlets.", es: "La arena ofrece 3 enchufes en la house mix y 4 en el escenario. Veintiún equipos necesitan energía: dos regletas de 8 enchufes, un enchufe directo y los enchufes del escenario." },
      { pt: "A liga reservou 16.000 para a final. Quatro câmeras, replay, GC, link redundante e equipe completa pesam no orçamento.", en: "The league set aside 16,000 for the final. Four cameras, replay, CG, redundant link and a full crew weigh on the budget.", es: "La liga reservó 16.000 para la final. Cuatro cámaras, replay, GC, enlace redundante y equipo completo pesan en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("4 câmeras chegando no ar", "4 cameras on air", "4 cámaras en el aire"), check: {"type":"reach","role":"camera","min":4},
        hint: { pt: "Broadcast, cinema, PTZ e POV: quatro fontes no switcher.", en: "Broadcast, cinema, PTZ and POV: four sources into the switcher.", es: "Broadcast, cine, PTZ y POV: cuatro fuentes en el switcher." } },
      { id: "bcast", label: L("Câmera broadcast na final", "Broadcast camera at the final", "Cámara de broadcast en la final"), check: {"type":"reach","role":"camera-broadcast","min":1},
        hint: { pt: "A câmera de ombro cobre a beira da quadra e tem duas saídas SDI.", en: "The shoulder camera covers courtside and has two SDI outputs.", es: "La cámara de hombro cubre el borde de la cancha y tiene dos salidas SDI." } },
      { id: "cine", label: L("Câmera cinema no detalhe", "Cinema camera on the detail shot", "Cámara de cine en el detalle"), check: {"type":"reach","role":"camera-cinema","min":1},
        hint: { pt: "A câmera cinematográfica precisa de lente e entrega SDI ao switcher e ao replay.", en: "The cinema camera needs a lens and feeds SDI to the switcher and the replay.", es: "La cámara de cine necesita lente y entrega SDI al switcher y al replay." } },
      { id: "sdi", label: L("3 câmeras longe chegando por SDI", "3 distant cameras arriving via SDI", "3 cámaras lejanas que llegan por SDI"), check: {"type":"via","role":"camera","cable":"sdi","min":3},
        hint: { pt: "Broadcast, cinema e PTZ saem em SDI. A POV precisa de conversor HDMI → SDI.", en: "Broadcast, cinema and PTZ output SDI. The POV needs an HDMI → SDI converter.", es: "Broadcast, cine y PTZ salen en SDI. La POV necesita un conversor HDMI → SDI." } },
      { id: "replay", label: L("Replay de quatro canais no ar", "Four-channel replay on air", "Replay de cuatro canales en el aire"), check: {"type":"reach","role":"replay","min":1},
        hint: { pt: "A saída SDI do servidor de replay entra numa entrada do switcher.", en: "The replay server's SDI output goes into an input on the switcher.", es: "La salida SDI del servidor de replay entra en una entrada del switcher." } },
      { id: "replay-in", label: L("Replay gravando as câmeras", "Replay recording the cameras", "Replay grabando las cámaras"), check: {"type":"shows","role":"replay","source":"camera","min":1},
        hint: { pt: "As segundas saídas SDI das câmeras alimentam o replay. Sem entrada de câmera, não há lance para reprisar.", en: "The cameras' second SDI outputs feed the replay. Without a camera input, there's no play to replay.", es: "Las segundas salidas SDI de las cámaras alimentan el replay. Sin entrada de cámara, no hay jugada que repetir." } },
      { id: "gc", label: L("GC de placar e estatísticas no ar", "Score and stats GC on air", "GC de marcador y estadísticas en el aire"), check: {"type":"reach","role":"graphics","min":1},
        hint: { pt: "O GC de dois canais é uma fonte do switcher: ligue a saída SDI dele.", en: "The 2-channel GC is a source for the switcher: connect its SDI output.", es: "El GC de dos canales es una fuente del switcher: conecta su salida SDI." } },
      { id: "mics", label: L("4 fontes de áudio no ar", "4 audio sources on air", "4 fuentes de audio en el aire"), check: {"type":"reach","role":"mic","min":4},
        hint: { pt: "Dois sem fio da narração, ambiente da torcida e shotgun da beira da quadra.", en: "Two wireless narration mics, crowd ambience and courtside shotgun.", es: "Dos inalámbricos de narración, ambiente del público y shotgun del borde de la cancha." } },
      { id: "narra", label: L("2 narradores sem fio no ar", "2 wireless narrators on air", "2 narradores inalámbricos en el aire"), check: {"type":"reach","role":"mic-wireless","min":2},
        hint: { pt: "Cada transmissor precisa de pilha e de um canal no receptor de 4 canais.", en: "Each transmitter needs a battery and a channel on the 4-channel receiver.", es: "Cada transmisor necesita pila y un canal en el receptor de 4 canales." } },
      { id: "torcida", label: L("Som da torcida no ar", "Crowd noise on air", "Ruido del público en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para a arquibancada.", en: "Ambient mic pointed at the stands.", es: "Micrófono ambiental apuntado a la grada." } },
      { id: "beira", label: L("Beira de quadra no ar", "Courtside on air", "Borde de la cancha en el aire"), check: {"type":"reach","role":"mic-shotgun","min":1},
        hint: { pt: "O shotgun pega o técnico e o árbitro sem abrir o som da arena inteira.", en: "The shotgun picks the coach and referee without opening up the whole arena.", es: "El shotgun capta al técnico y al árbitro sin abrir el sonido de toda la arena." } },
      { id: "return", label: L("Retorno no fone do comentarista", "Return in the commentator's earpiece", "Retorno en el auricular del comentarista"), check: {"type":"fed","role":"headphone","min":1},
        hint: { pt: "A mesa manda uma auxiliar para a estação IFB; o receptor de cinto precisa de pilha e o fone liga na saída dele.", en: "The mixer sends an aux to the IFB station; the beltpack needs a battery and the earpiece plugs into its output.", es: "La mesa envía una auxiliar a la estación IFB; el receptor de cinturón necesita pila y el auricular se conecta a su salida." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as quatro câmeras, replay, GC e áudio.", en: "The switcher combines the four cameras, replay, GC and audio.", es: "El switcher junta las cuatro cámaras, replay, GC y audio." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher entrega o programa ao distribuidor, que manda uma cópia ao encoder. Só o encoder vai para o link.", en: "The switcher hands the program to the distributor, which sends a copy to the encoder. Only the encoder goes to the link.", es: "El switcher entrega el programa al distribuidor, que envía una copia al encoder. Solo el encoder va al enlace." } },
      { id: "mv", label: L("Multiview para o operador", "Multiview for the operator", "Multiview para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue o monitor multiview direto numa saída SDI do switcher.", en: "Connect the multiview monitor straight to an SDI output on the switcher.", es: "Conecta el monitor multiview directo a una salida SDI del switcher." } },
      { id: "rec", label: L("Gravação do programa em backup", "Program recorded as backup", "Programa grabado como respaldo"), check: {"type":"count","role":"recorder","min":1},
        hint: { pt: "O gravador de dois canais recebe uma cópia do programa pelo distribuidor.", en: "The 2-channel recorder gets a copy of the program through the distributor.", es: "El grabador de dos canales recibe una copia del programa por el distribuidor." } },
      { id: "tally", label: L("Central de tally na arena", "Tally controller in the arena", "Central de tally en la arena"), check: {"type":"count","role":"tally","min":1},
        hint: { pt: "A central de tally acende a luz da câmera que está no ar. É controle, não programa.", en: "The tally controller lights the on-air camera. It's control, not program.", es: "La central de tally enciende la luz de la cámara que está en el aire. Es control, no programa." } },
      { id: "intercom", label: L("Intercom da equipe", "Crew intercom", "Intercom de la equipo"), check: {"type":"count","role":"intercom","min":1},
        hint: { pt: "A central de intercom liga house mix, câmeras e direção durante a final.", en: "The intercom hub links house mix, cameras and direction during the final.", es: "La central de intercom conecta house mix, cámaras y dirección durante la final." } },
      { id: "sync", label: L("Genlock na house mix", "Genlock in the house mix", "Genlock en la house mix"), check: {"type":"count","role":"sync","min":1},
        hint: { pt: "O gerador de genlock sincroniza as fontes para o corte não piscar.", en: "The genlock generator syncs the sources so the switcher doesn't flicker.", es: "El generador de genlock sincroniza las fuentes para que el corte no parpadee." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "House mix: switcher, encoder, distribuidores, conversor, replay, GC, monitores, gravador, mesa, receptor, in-ear/IFB, modem, tally, intercom e genlock. Palco: quatro câmeras.", en: "house mix: switcher, encoder, distributors, converter, replay, GC, monitors, recorder, mixer, receiver, in-ear/IFB, modem, tally, intercom and genlock. Stage: four cameras.", es: "house mix: switcher, encoder, distribuidores, conversor, replay, GC, monitores, grabador, mesa, receptor, in-ear/IFB, módem, tally, intercom y genlock. Escenario: cuatro cámaras." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Quatro câmeras, quatro apoios.", en: "Four cameras, four supports.", es: "Cuatro cámaras, cuatro soportes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa cortar a final e chamar replay e GC no ritmo do lance.", en: "Someone must cut the final and call replay and GC in sync with the play.", es: "Alguien debe cortar la final y llamar replay y GC al ritmo de la jugada." } },
      { id: "replay-op", label: L("Operador de replay contratado", "Replay operator hired", "Operador de replay externo"), check: {"type":"count","role":"operator-replay","min":1},
        hint: { pt: "O replay de quatro canais precisa de alguém escolhendo o ângulo e executando o lance.", en: "The 4-channel replay needs someone picking the angle and playing the shot.", es: "El replay de cuatro canales necesita alguien que elija el ángulo y ejecute la jugada." } },
      { id: "gc-op", label: L("Operador de GC contratado", "GC operator hired", "Operador de GC externo"), check: {"type":"count","role":"operator-gc","min":1},
        hint: { pt: "Placar e estatísticas mudam ao vivo: alguém precisa digitar.", en: "Score and stats change live: someone must type.", es: "Marcador y estadísticas cambian en vivo: alguien debe escribir." } },
      { id: "crew", label: L("2 cinegrafistas nas câmeras", "2 camera operators on the cameras", "2 camarógrafos en las cámaras"), check: {"type":"count","role":"camera-operator","min":2},
        hint: { pt: "Com quatro câmeras e jogo corrido, dois cinegrafistas acompanham a ação.", en: "With four cameras and a fast game, two camera operators follow the action.", es: "Con cuatro cámaras y un partido rápido, dos camarógrafos siguen la acción." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Dois sem fio, ambiente, shotgun, retorno e gravação: o áudio precisa de alguém dedicado.", en: "Two wireless, ambience, shotgun, return and recording: audio needs a dedicated person.", es: "Dos inalámbricos, ambiente, shotgun, retorno y grabación: el audio necesita una persona dedicada." } },
      { id: "video", label: L("Técnico de vídeo contratado", "Video technician hired", "Técnico de vídeo externo"), check: {"type":"count","role":"video-tech","min":1},
        hint: { pt: "SDI, conversor, distribuidores, encoder e monitoração: alguém cuida da infraestrutura.", en: "SDI, converter, distributors, encoder and monitoring: someone handles the infrastructure.", es: "SDI, conversor, distribuidores, encoder y monitorización: alguien cuida la infraestructura." } },
      { id: "network", label: L("Técnico de rede contratado", "Network technician hired", "Técnico de red contratado"), check: {"type":"count","role":"network-tech","min":1},
        hint: { pt: "O link redundante e o bonding precisam de alguém acompanhando a transmissão.", en: "The redundant link and bonding need someone watching the stream.", es: "El enlace redundante y el bonding necesitan alguien que vigile la transmisión." } },
      { id: "coord", label: L("Coordenador técnico contratado", "Technical coordinator hired", "Coordinador técnico contratado"), check: {"type":"count","role":"coordinator","min":1},
        hint: { pt: "Na grande final, alguém precisa comandar a equipe e falar com a liga.", en: "At the grand final, someone must lead the crew and talk to the league.", es: "En la gran final, alguien debe dirigir al equipo y hablar con la liga." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O switcher SDI de 24 entradas e o replay de quatro canais pesam; não duplique equipamento que o distribuidor resolve.", en: "The 24-input SDI switcher and 4-channel replay are pricey; don't duplicate gear the distributor handles.", es: "El switcher SDI de 24 entradas y el replay de cuatro canales pesan; no dupliques equipo que el distribuidor resuelve." } }
    ]
  }
];

// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C28_C30 = {
  "c28-apuracao-eleitoral": {
    "cams": "C28 · ",
    "mixer": "C28 · ",
    "encoder": "C28 · ",
    "intercom": "C28 · ",
    "power": "C28 · ",
    "tripe": "C28 · ",
    "op": "C28 · ",
    "gc-op": "C28 · ",
    "audio": "C28 · ",
    "video": "C28 · ",
    "budget": "C28 · "
  },
  "c29-formatura-militar": {
    "cams": "C29 · ",
    "mics": "C29 · ",
    "rec": "C29 · ",
    "mixer": "C29 · ",
    "encoder": "C29 · ",
    "mv": "C29 · ",
    "power": "C29 · ",
    "tripe": "C29 · ",
    "op": "C29 · ",
    "audio": "C29 · ",
    "video": "C29 · ",
    "budget": "C29 · "
  },
  "c30-final-esportiva": {
    "cams": "C30 · ",
    "sdi": "C30 · ",
    "replay-in": "C30 · ",
    "mics": "C30 · ",
    "narra": "C30 · ",
    "torcida": "C30 · ",
    "beira": "C30 · ",
    "mixer": "C30 · ",
    "encoder": "C30 · ",
    "mv": "C30 · ",
    "rec": "C30 · ",
    "intercom": "C30 · ",
    "power": "C30 · ",
    "tripe": "C30 · ",
    "op": "C30 · ",
    "replay-op": "C30 · ",
    "gc-op": "C30 · ",
    "crew": "C30 · ",
    "audio": "C30 · ",
    "video": "C30 · ",
    "network": "C30 · ",
    "coord": "C30 · ",
    "budget": "C30 · "
  }
};
for (const phase of CAMPAIGN_C28_C30) {
  const prefixes = LABEL_PREFIXES_C28_C30[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
