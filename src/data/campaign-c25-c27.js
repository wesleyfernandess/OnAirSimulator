// Campanha C25–C27 (final de campeonato, festival de inverno, ópera com legendas) extraída de
// eddy/homologacao-expansao (campaign6.js), como MÓDULO ISOLADO: não altera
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

export const CAMPAIGN_C25_C27 = [
  {
    id: "c25-final-campeonato",
    title: { pt: "C25 · Final de campeonato com replay e quatro câmeras", en: "C25 · Championship final with replay and four cameras", es: "C25 · Final de campeonato con replay y cuatro cámaras" },
    chapter: { pt: "Esportes", en: "Sports", es: "Deportes" },
    client: { pt: "Federação Nacional de Futsal · final no ginásio da capital", en: "National Futsal Federation · final in the capital’s gym", es: "Federación Nacional de Fútbol Sala · final en el gimnasio de la capital" },
    minLevel: 40,
    requires: ["c24-culto-natal"],
    budget: 12500,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-tomada-palco","local-internet"],
    summary: { pt: "Final de futsal de 2 horas no ginásio, com quatro câmeras, replay de dois ângulos, placar e estatísticas no GC, narração sem fio, som da torcida e um microfone de beira de quadra. O programa vai para a internet por um encoder separado e fica gravado em backup.", en: "A two-hour futsal final in the gym, with four cameras, two-angle replay, score and stats in the CG, wireless commentary, crowd sound and a courtside microphone. The program goes to the internet through a separate encoder and is recorded as a backup.", es: "Final de fútbol sala de 2 horas en el gimnasio, con cuatro cámaras, replay de dos ángulos, marcador y estadísticas en el GC, narración inalámbrica, sonido de la hinchada y un micrófono de borde de cancha. El programa va a internet por un encoder separado y queda grabado como respaldo." },
    rundown: [
      ["19:30", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela da federação e escalação das equipes no GC, com o replay já gravando as câmeras.", en: "Federation slate and team lineups on the CG, with the replay already recording the cameras.", es: "Placa de la federación y alineaciones en el GC, con el replay ya grabando las cámaras." }],
      ["19:40", { pt: "Primeiro tempo", en: "First half", es: "Primer tiempo" }, { pt: "O operador alterna plano geral, câmera de ombro, PTZ e POV do banco; o replay registra os lances.", en: "The operator cuts between the wide shot, shoulder camera, PTZ and bench POV; the replay records the plays.", es: "El operador alterna plano general, cámara de hombro, PTZ y POV del banco; el replay registra las jugadas." }],
      ["20:25", { pt: "Intervalo", en: "Halftime", es: "Intervalo" }, { pt: "Replay dos melhores momentos, estatísticas no GC e entrevista na beira da quadra.", en: "Replay of the best moments, stats on the CG and a courtside interview.", es: "Replay de los mejores momentos, estadísticas en el GC y entrevista en el borde de la cancha." }],
      ["20:40", { pt: "Segundo tempo", en: "Second half", es: "Segundo tiempo" }, { pt: "Mesma estrutura, com replay imediato dos gols e placar atualizado ao vivo.", en: "Same setup, with instant goal replays and the score updated live.", es: "La misma estructura, con replay inmediato de los goles y marcador actualizado en vivo." }],
      ["21:30", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Premiação, discurso curto, cartela final e saída do ar.", en: "Awards, a short speech, the end card and the end of the stream.", es: "Premiación, discurso breve, placa final y fin de la transmisión." }]
    ],
    notes: [
      { pt: "As quatro câmeras ficam longe da house mix. A broadcast e a cinema trabalham em SDI; a PTZ também tem SDI. A POV só sai em HDMI e precisa de um conversor HDMI → SDI antes do switcher.", en: "The four cameras are far from the house mix. The broadcast and cinema cameras work over SDI; the PTZ also has SDI. The POV only outputs HDMI and needs an HDMI → SDI converter before the switcher.", es: "Las cuatro cámaras están lejos de la house mix. La broadcast y la cine trabajan por SDI; la PTZ también tiene SDI. La POV solo sale en HDMI y necesita un conversor HDMI → SDI antes del switcher." },
      { pt: "A câmera broadcast e a cinema têm duas saídas SDI. Use a primeira no switcher e a segunda no servidor de replay: o mesmo lance precisa ser gravado sem tirar a câmera do ar.", en: "The broadcast and cinema cameras have two SDI outputs. Use the first on the switcher and the second on the replay server: the same play must be recorded without taking the camera off air.", es: "La cámara de broadcast y la de cine tienen dos salidas SDI. Usa la primera en el switcher y la segunda en el servidor de replay: la misma jugada debe grabarse sin sacar la cámara del aire." },
      { pt: "O GC de dois canais entrega placar e estatísticas na mesma fonte SDI. Ele não substitui o replay nem o playback de vinhetas.", en: "The 2-channel CG delivers the score and stats on the same SDI source. It does not replace the replay or the playback server.", es: "El GC de dos canales entrega marcador y estadísticas en la misma fuente SDI. No sustituye al replay ni al playback de vídeos." },
      { pt: "A narração é sem fio e a torcida entra pelo microfone ambiente. O microfone shotgun fica apontado para a beira da quadra e pega o técnico sem captar o ginásio inteiro.", en: "The commentary is wireless and the crowd comes in through the ambient mic. The shotgun is aimed at the courtside and picks up the coach without capturing the whole gym.", es: "La narración es inalámbrica y la hinchada entra por el micrófono ambiental. El shotgun apunta al borde de la cancha y capta al técnico sin captar todo el gimnasio." },
      { pt: "O árbitro usa um receptor in-ear para ouvir o retorno da mesa. A mesa manda uma saída auxiliar para o transmissor in-ear; o receptor precisa de pilha.", en: "The referee uses an in-ear receiver to hear the mixer return. The mixer sends an aux output to the in-ear transmitter; the receiver needs a battery.", es: "El árbitro usa un receptor in-ear para oír el retorno de la mesa. La mesa envía una salida auxiliar al transmisor in-ear; el receptor necesita pila." },
      { pt: "O programa sai do switcher por um distribuidor SDI: uma cópia vai ao encoder e outra ao gravador de backup. Só o encoder transmite.", en: "The program leaves the switcher through an SDI distributor: one copy goes to the encoder and another to the backup recorder. Only the encoder transmits.", es: "El programa sale del switcher por un distribuidor SDI: una copia va al encoder y otra al grabador de respaldo. Solo el encoder transmite." },
      { pt: "O ginásio libera 3 tomadas na house mix e 4 no palco. São 15 equipamentos na energia: três réguas e as tomadas do palco dão conta.", en: "The gym provides 3 outlets at the house mix and 4 on the stage. Fifteen devices need power: three power strips and the stage outlets are enough.", es: "El gimnasio ofrece 3 enchufes en la house mix y 4 en el escenario. Quince equipos necesitan energía: tres regletas y los enchufes del escenario bastan." },
      { pt: "A federação paga 12.500 pela final. Quatro câmeras, replay, GC e equipe pesam no orçamento.", en: "The federation pays 12.500 for the final. Four cameras, replay, CG and crew weigh on the budget.", es: "La federación paga 12.500 por la final. Cuatro cámaras, replay, GC y equipo pesan en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("4 câmeras chegando no ar", "4 cameras on air", "4 cámaras en el aire"), check: {"type":"reach","role":"camera","min":4},
        hint: { pt: "Plano geral, câmera de ombro, PTZ e POV do banco: quatro fontes no switcher.", en: "Wide shot, shoulder camera, PTZ and bench POV: four sources into the switcher.", es: "Plano general, cámara de hombro, PTZ y POV del banco: cuatro fuentes en el switcher." } },
      { id: "broadcast", label: L("Câmera broadcast no jogo", "Broadcast camera at the game", "Cámara de broadcast en el partido"), check: {"type":"reach","role":"camera-broadcast","min":1},
        hint: { pt: "A câmera de ombro aguenta o jogo inteiro e tem duas saídas SDI.", en: "The shoulder camera lasts the whole game and has two SDI outputs.", es: "La cámara de hombro aguanta todo el partido y tiene dos salidas SDI." } },
      { id: "sdi", label: L("3 câmeras longe chegando por SDI", "3 distant cameras arriving via SDI", "3 cámaras lejanas que llegan por SDI"), check: {"type":"via","role":"camera","cable":"sdi","min":3},
        hint: { pt: "Broadcast, cinema e PTZ saem em SDI. A POV precisa de conversor HDMI → SDI antes de entrar no switcher.", en: "Broadcast, cinema and PTZ output SDI. The POV needs an HDMI → SDI converter before entering the switcher.", es: "Broadcast, cine y PTZ salen en SDI. La POV necesita un conversor HDMI → SDI antes de entrar al switcher." } },
      { id: "replay", label: L("Replay no ar", "Replay on air", "Replay en el aire"), check: {"type":"reach","role":"replay","min":1},
        hint: { pt: "A saída SDI do servidor de replay entra numa entrada do switcher.", en: "The replay server's SDI output goes into an input on the switcher.", es: "La salida SDI del servidor de replay entra en una entrada del switcher." } },
      { id: "replay-in", label: L("Replay gravando as câmeras", "Replay recording the cameras", "Replay grabando las cámaras"), check: {"type":"shows","role":"replay","source":"camera","min":1},
        hint: { pt: "Use a segunda saída SDI de uma câmera para alimentar o replay. Sem entrada de câmera, não há lance para reprisar.", en: "Use a camera's second SDI output to feed the replay. Without a camera input, there's no play to replay.", es: "Usa la segunda salida SDI de una cámara para alimentar el replay. Sin entrada de cámara, no hay jugada que repetir." } },
      { id: "gc", label: L("GC de placar no ar", "Score GC on air", "GC de marcador en el aire"), check: {"type":"reach","role":"graphics","min":1},
        hint: { pt: "O GC de dois canais é uma fonte do switcher: ligue a saída SDI dele.", en: "The 2-channel GC is a source for the switcher: connect its SDI output.", es: "El GC de dos canales es una fuente del switcher: conecta su salida SDI." } },
      { id: "mics", label: L("4 fontes de áudio no ar", "4 audio sources on air", "4 fuentes de audio en el aire"), check: {"type":"reach","role":"mic","min":4},
        hint: { pt: "Dois microfones sem fio da narração, o ambiente da torcida e o shotgun da beira da quadra.", en: "Two wireless narration mics, crowd ambience and the courtside shotgun.", es: "Dos micrófonos inalámbricos de narración, ambiente del público y el shotgun del borde de la cancha." } },
      { id: "narra", label: L("2 narradores sem fio no ar", "2 wireless narrators on air", "2 narradores inalámbricos en el aire"), check: {"type":"reach","role":"mic-wireless","min":2},
        hint: { pt: "Cada transmissor precisa de pilha e de um canal no receptor de 4 canais.", en: "Each transmitter needs a battery and a channel on the 4-channel receiver.", es: "Cada transmisor necesita pila y un canal en el receptor de 4 canales." } },
      { id: "torcida", label: L("Som da torcida no ar", "Crowd noise on air", "Ruido del público en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para a arquibancada.", en: "Ambient mic pointed at the stands.", es: "Micrófono ambiental apuntado a la grada." } },
      { id: "beira", label: L("Beira de quadra no ar", "Courtside on air", "Borde de la cancha en el aire"), check: {"type":"reach","role":"mic-shotgun","min":1},
        hint: { pt: "O shotgun pega o técnico e o árbitro sem abrir o som do ginásio inteiro.", en: "The shotgun picks the coach and referee without opening up the whole gym.", es: "El shotgun capta al técnico y al árbitro sin abrir el sonido de todo el gimnasio." } },
      { id: "return", label: L("Retorno in-ear no árbitro", "Referee's in-ear monitor", "In-ear del árbitro"), check: {"type":"fed","role":"headphone","min":1},
        hint: { pt: "A mesa manda uma saída auxiliar para o transmissor in-ear; o receptor de cinto precisa de pilha.", en: "The mixer sends an aux output to the in-ear transmitter; the beltpack needs a battery.", es: "La mesa envía una salida auxiliar al transmisor in-ear; el receptor de cinturón necesita pila." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as quatro câmeras, o replay, o GC e o áudio.", en: "The switcher combines the four cameras, replay, GC and audio.", es: "El switcher junta las cuatro cámaras, el replay, el GC y el audio." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher entrega o programa ao distribuidor, que manda uma cópia ao encoder. Só o encoder vai para a internet.", en: "The switcher hands the program to the distributor, which sends a copy to the encoder. Only the encoder goes to the internet.", es: "El switcher entrega el programa al distribuidor, que envía una copia al encoder. Solo el encoder va a internet." } },
      { id: "mv", label: L("Multiview para o operador", "Multiview for the operator", "Multiview para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor numa saída SDI do switcher para acompanhar as quatro câmeras.", en: "Connect a monitor to an SDI output on the switcher to follow the four cameras.", es: "Conecta un monitor a una salida SDI del switcher para seguir las cuatro cámaras." } },
      { id: "rec", label: L("Gravação de backup do programa", "Backup recording of the program", "Grabación de respaldo del programa"), check: {"type":"count","role":"recorder","min":1},
        hint: { pt: "O gravador recebe uma cópia do programa pelo distribuidor e fica fora do caminho da live.", en: "The recorder gets a copy of the program through the distributor and sits off the stream path.", es: "El grabador recibe una copia del programa por el distribuidor y queda fuera de la ruta de la transmisión." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "House mix: switcher, encoder, conversor, replay, GC, monitor, gravador, distribuidor, mesa, receptor e in-ear. Palco: quatro câmeras.", en: "house mix: switcher, encoder, converter, replay, GC, monitor, recorder, distributor, mixer, receiver and in-ear. Stage: four cameras.", es: "house mix: switcher, encoder, conversor, replay, GC, monitor, grabador, distribuidor, mesa, receptor e in-ear. Escenario: cuatro cámaras." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Quatro câmeras, quatro apoios.", en: "Four cameras, four supports.", es: "Cuatro cámaras, cuatro soportes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa cortar o jogo e chamar replay e GC no ritmo do lance.", en: "Someone must cut the game and call replay and GC in sync with the play.", es: "Alguien debe cortar el partido y llamar replay y GC al ritmo de la jugada." } },
      { id: "replay-op", label: L("Operador de replay contratado", "Replay operator hired", "Operador de replay externo"), check: {"type":"count","role":"operator-replay","min":1},
        hint: { pt: "O replay precisa de alguém escolhendo o ângulo e executando o lance.", en: "The replay needs someone picking the angle and playing the shot.", es: "El replay necesita alguien que elija el ángulo y ejecute la jugada." } },
      { id: "gc-op", label: L("Operador de GC contratado", "GC operator hired", "Operador de GC externo"), check: {"type":"count","role":"operator-gc","min":1},
        hint: { pt: "Placar e estatísticas mudam ao vivo: alguém precisa digitar.", en: "Score and stats change live: someone must type.", es: "Marcador y estadísticas cambian en vivo: alguien debe escribir." } },
      { id: "crew", label: L("2 cinegrafistas nas câmeras", "2 camera operators on the cameras", "2 camarógrafos en las cámaras"), check: {"type":"count","role":"camera-operator","min":2},
        hint: { pt: "Com quatro câmeras e jogo corrido, dois cinegrafistas acompanham a ação.", en: "With four cameras and a fast game, two camera operators follow the action.", es: "Con cuatro cámaras y un partido rápido, dos camarógrafos siguen la acción." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Dois sem fio, ambiente, shotgun, retorno e gravação: o áudio precisa de alguém dedicado.", en: "Two wireless, ambience, shotgun, return and recording: audio needs a dedicated person.", es: "Dos inalámbricos, ambiente, shotgun, retorno y grabación: el audio necesita una persona dedicada." } },
      { id: "video", label: L("Técnico de vídeo contratado", "Video technician hired", "Técnico de vídeo externo"), check: {"type":"count","role":"video-tech","min":1},
        hint: { pt: "SDI, conversor, distribuidor, encoder e monitoração: alguém cuida da infraestrutura.", en: "SDI, converter, distributor, encoder and monitoring: someone handles the infrastructure.", es: "SDI, conversor, distribuidor, encoder y monitorización: alguien cuida la infraestructura." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O switcher SDI de 16 entradas cobre as quatro câmeras, replay e GC sem computador extra.", en: "The 16-input SDI switcher covers the four cameras, replay and GC with no extra computer.", es: "El switcher SDI de 16 entradas cubre las cuatro cámaras, replay y GC sin computadora extra." } }
    ]
  },
  {
    id: "c26-festival-inverno",
    title: { pt: "C26 · Festival de inverno com retorno in-ear", en: "C26 · Winter festival with in-ear monitors", es: "C26 · Festival de invierno con retorno in-ear" },
    chapter: { pt: "Música e entretenimento", en: "Music and entertainment", es: "Música y entretenimiento" },
    client: { pt: "Produtora Noite Branca · festival indoor de inverno", en: "Noite Branca production company · indoor winter festival", es: "Productora Noite Branca · festival indoor de invierno" },
    minLevel: 42,
    requires: ["c25-final-campeonato"],
    budget: 9500,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-tomada-palco","local-internet"],
    summary: { pt: "Festival indoor de 4 horas com três bandas no palco principal. O programa vai para a internet e para o painel de LED, a plateia ouve por duas caixas ativas ligadas em link e um subwoofer, e os músicos usam retorno in-ear em vez de monitores de palco.", en: "A four-hour indoor festival with three bands on the main stage. The program goes to the internet and the LED wall, the audience hears through two linked active speakers and a subwoofer, and the musicians use in-ear monitors instead of stage wedges.", es: "Festival indoor de 4 horas con tres bandas en el escenario principal. El programa va a internet y al panel LED, el público oye por dos cajas activas enlazadas y un subwoofer, y los músicos usan retorno in-ear en lugar de monitores de escenario." },
    rundown: [
      ["18:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela do festival no painel de LED e na live, com a mesa já em cena.", en: "Festival slate on the LED wall and the stream, with the mixer already on stage.", es: "Placa del festival en la pantalla LED y en el directo, con la mesa ya en escena." }],
      ["18:15", { pt: "Primeira banda", en: "First band", es: "Primera banda" }, { pt: "Banda no palco; a câmera mirrorless pega o detalhe e a PTZ cobre o plano geral.", en: "Band on stage; the mirrorless camera takes the detail and the PTZ covers the wide shot.", es: "Banda en el escenario; la mirrorless capta el detalle y la PTZ cubre el plano general." }],
      ["19:30", { pt: "Troca de palco", en: "Stage change", es: "Cambio de escenario" }, { pt: "Vídeo de patrocinadores no LED e conferência dos retornos in-ear.", en: "Sponsor video on the LED wall and a check of the in-ear returns.", es: "Vídeo de patrocinadores en el LED y comprobación de los retornos in-ear." }],
      ["20:00", { pt: "Atração principal", en: "Main act", es: "Atracción principal" }, { pt: "Segunda banda; dois mixes de in-ear e o PA em link para a plateia.", en: "Second band; two in-ear mixes and the linked PA for the audience.", es: "Segunda banda; dos mezclas in-ear y el PA en enlace para el público." }],
      ["22:00", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Agradecimento, cartela final e saída do ar.", en: "Thanks, end card and end of the stream.", es: "Agradecimiento, placa final y fin de la transmisión." }]
    ],
    notes: [
      { pt: "O painel de LED recebe uma saída HDMI do switcher. Ele não é ligado em câmera nem em notebook: mostra o programa do corte.", en: "The LED wall receives an HDMI output from the switcher. It is not fed by a camera or a laptop: it shows the switcher program.", es: "La pantalla LED recibe una salida HDMI del switcher. No se conecta a una cámara ni a una notebook: muestra el programa del corte." },
      { pt: "O PA usa duas caixas ativas de 12\" com saída de link: a mesa alimenta a primeira e a primeira repassa o mesmo áudio para a segunda. O subwoofer sai de outra saída auxiliar.", en: "The PA uses two 12\" powered speakers with a link output: the mixer feeds the first and the first passes the same audio to the second. The subwoofer comes from another aux output.", es: "El PA usa dos altavoces activos de 12\" con salida de enlace: la mesa alimenta el primero y el primero pasa el mismo audio al segundo. El subwoofer sale de otra salida auxiliar." },
      { pt: "Os músicos usam retorno in-ear. A mesa manda dois mixes para o transmissor de dois canais, e cada receptor de cinto precisa de pilha e do seu pareamento.", en: "The musicians use in-ear monitors. The mixer sends two mixes to the 2-channel transmitter, and each beltpack needs a battery and its own pairing.", es: "Los músicos usan retorno in-ear. La mesa envía dos mezclas al transmisor de dos canales, y cada receptor de cinturón necesita pila y su propio emparejamiento." },
      { pt: "As câmeras ficam perto o suficiente para HDMI: a mirrorless profissional, a PTZ e a POV entram direto no switcher HDMI de 12 entradas.", en: "The cameras are close enough for HDMI: the professional mirrorless, the PTZ and the POV enter the 12-input HDMI switcher directly.", es: "Las cámaras están lo bastante cerca para HDMI: la mirrorless profesional, la PTZ y la POV entran directo en el switcher HDMI de 12 entradas." },
      { pt: "O festival é grande: o programa sai do switcher por um distribuidor HDMI, uma cópia vai ao encoder e a outra ao painel de LED. O monitor do operador fica na segunda saída do switcher.", en: "The festival is large: the program leaves the switcher through an HDMI distributor, one copy goes to the encoder and the other to the LED wall. The operator monitor sits on the switcher's second output.", es: "El festival es grande: el programa sale del switcher por un distribuidor HDMI, una copia va al encoder y la otra a la pantalla LED. El monitor del operador queda en la segunda salida del switcher." },
      { pt: "O palco libera 4 tomadas e a house mix 3, além do ponto de internet. São 14 equipamentos na energia: duas réguas, uma tomada direta e as tomadas do palco resolvem.", en: "The stage provides 4 outlets and the house mix 3, plus the internet point. Fourteen devices need power: two power strips, one direct outlet and the stage outlets are enough.", es: "El escenario ofrece 4 enchufes y la house mix 3, además del punto de internet. Catorce equipos necesitan energía: dos regletas, un enchufe directo y los enchufes del escenario bastan." },
      { pt: "A produtora reservou 9.500 para a noite. In-ear, PA e LED pesam no orçamento.", en: "The production company set aside 9.500 for the night. In-ear, PA and LED weigh on the budget.", es: "La productora reservó 9.500 para la noche. In-ear, PA y LED pesan en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("3 câmeras chegando no ar", "3 cameras on air", "3 cámaras en el aire"), check: {"type":"reach","role":"camera","min":3},
        hint: { pt: "Mirrorless no detalhe, PTZ no plano geral e POV no palco.", en: "Mirrorless on the detail, PTZ on the wide shot and POV on the stage.", es: "Mirrorless en el detalle, PTZ en el plano general y POV en el escenario." } },
      { id: "ptz", label: L("Câmera PTZ no palco", "PTZ camera on the stage", "Cámara PTZ en el escenario"), check: {"type":"reach","role":"camera-ptz","min":1},
        hint: { pt: "A PTZ reposiciona o enquadramento sem ninguém trocar a câmera de lugar.", en: "The PTZ repositions the framing without anyone moving the camera.", es: "La PTZ reposiciona el encuadre sin que nadie mueva la cámara." } },
      { id: "wireless", label: L("2 microfones sem fio no ar", "2 wireless microphones on air", "2 micrófonos inalámbricos en el aire"), check: {"type":"reach","role":"mic-wireless","min":2},
        hint: { pt: "Cada transmissor precisa de pilha e de um canal no receptor de 4 canais.", en: "Each transmitter needs a battery and a channel on the 4-channel receiver.", es: "Cada transmisor necesita pila y un canal en el receptor de 4 canales." } },
      { id: "amb", label: L("Público no ar", "Public on air", "Público en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para a plateia.", en: "Ambient mic pointed at the audience.", es: "Micrófono ambiental apuntado al público." } },
      { id: "solo", label: L("Solo e intervenções no ar", "Solo and interjections on air", "Solos e intervenciones en el aire"), check: {"type":"reach","role":"mic-shotgun","min":1},
        hint: { pt: "O shotgun pega um solo ou uma fala específica sem abrir o som do salão.", en: "The shotgun picks a solo or a specific line without opening up the hall.", es: "El shotgun capta un solo o una intervención concreta sin abrir el salón." } },
      { id: "inear", label: L("Retorno in-ear nos 2 músicos", "In-ear monitors for the 2 musicians", "In-ears para los 2 músicos"), check: {"type":"fed","role":"headphone","min":2},
        hint: { pt: "A mesa manda dois mixes ao transmissor in-ear de dois canais; cada receptor de cinto precisa de pilha.", en: "The mixer sends two mixes to the 2-channel in-ear transmitter; each beltpack needs a battery.", es: "La mesa envía dos mezclas al transmisor in-ear de dos canales; cada receptor de cinturón necesita pila." } },
      { id: "pa", label: L("PA com duas caixas e subwoofer", "PA with two speakers and subwoofer", "PA con dos altavoces y subwoofer"), check: {"type":"fed","role":"pa-speaker","min":3},
        hint: { pt: "A mesa alimenta a primeira caixa ativa de 12\"; a saída de link leva o mesmo áudio à segunda. O subwoofer sai de outra auxiliar.", en: "The mixer feeds the first 12\" powered speaker; the link output carries the same audio to the second. The subwoofer comes from another aux.", es: "La mesa alimenta el primer altavoz activo de 12\"; la salida de link lleva el mismo audio al segundo. El subwoofer sale de otra auxiliar." } },
      { id: "led", label: L("Programa no painel de LED", "Program on the LED wall", "Programa en la pantalla LED"), check: {"type":"shows","role":"screen","source":"mixer","min":1},
        hint: { pt: "Ligue uma saída do switcher no painel de LED. A tela precisa mostrar o programa do corte.", en: "Connect an output from the switcher to the LED wall. The screen must show the switcher program.", es: "Conecta una salida del switcher a la pantalla LED. La pantalla debe mostrar el programa del corte." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as três câmeras e o áudio e manda o programa ao LED e ao encoder.", en: "The switcher combines the three cameras and audio and sends the program to the LED wall and encoder.", es: "El switcher junta las tres cámaras y el audio y envía el programa a la pantalla LED y al encoder." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher entrega o programa ao distribuidor, que manda uma cópia ao encoder. Só o encoder vai para a internet.", en: "The switcher hands the program to the distributor, which sends a copy to the encoder. Only the encoder goes to the internet.", es: "El switcher entrega el programa al distribuidor, que envía una copia al encoder. Solo el encoder va a internet." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor numa saída HDMI do switcher para acompanhar as câmeras.", en: "Connect a monitor to an HDMI output on the switcher to follow the cameras.", es: "Conecta un monitor a una salida HDMI del switcher para seguir las cámaras." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "House mix: switcher, encoder, distribuidor, monitor, mesa, receptor e transmissor in-ear. Palco: três câmeras, LED, duas caixas e subwoofer.", en: "house mix: switcher, encoder, distributor, monitor, mixer, receiver and in-ear transmitter. Stage: three cameras, LED wall, two speakers and subwoofer.", es: "house mix: switcher, encoder, distribuidor, monitor, mesa, receptor y transmisor in-ear. Escenario: tres cámaras, pantalla LED, dos altavoces y subwoofer." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Três câmeras, três apoios.", en: "Three cameras, three supports.", es: "Tres cámaras, tres soportes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa alternar os planos durante as bandas.", en: "Someone must switch shots during the bands.", es: "Alguien debe alternar los planos durante las bandas." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Dois sem fio, ambiente, shotgun, PA, sub e dois mixes de in-ear: o áudio precisa de alguém dedicado.", en: "Two wireless, ambience, shotgun, PA, sub and two in-ear mixes: audio needs a dedicated person.", es: "Dos inalámbricos, ambiente, shotgun, PA, sub y dos mezclas in-ear: el audio necesita una persona dedicada." } },
      { id: "video", label: L("Técnico de vídeo contratado", "Video technician hired", "Técnico de vídeo externo"), check: {"type":"count","role":"video-tech","min":1},
        hint: { pt: "HDMI, LED, distribuidor, encoder e monitoração: alguém cuida da infraestrutura de vídeo.", en: "HDMI, LED, distributor, encoder and monitoring: someone handles the video infrastructure.", es: "HDMI, LED, distribuidor, encoder y monitorización: alguien cuida la infraestructura de vídeo." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O switcher HDMI de 12 entradas e o transmissor in-ear de dois canais evitam equipamento redundante.", en: "The 12-input HDMI switcher and 2-channel in-ear transmitter avoid redundant gear.", es: "El switcher HDMI de 12 entradas y el transmisor in-ear de dos canales evitan equipo redundante." } }
    ]
  },
  {
    id: "c27-opera-legendas",
    title: { pt: "C27 · Ópera no teatro com legendas", en: "C27 · Opera at the theater with subtitles", es: "C27 · Ópera en el teatro con subtítulos" },
    chapter: { pt: "Música e entretenimento", en: "Music and entertainment", es: "Música y entretenimiento" },
    client: { pt: "Teatro Municipal · temporada lírica", en: "Municipal Theater · opera season", es: "Teatro Municipal · temporada lírica" },
    minLevel: 44,
    requires: ["c26-festival-inverno"],
    budget: 5200,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-tomada-palco","local-internet","local-mesa-pa","local-telao"],
    summary: { pt: "Transmissão de uma ópera de 3 horas no teatro municipal. Duas câmeras, legendas em português no telão e numa TV de palco, áudio já mixado pela mesa do PA do teatro, shotgun no solista, ambiente da plateia e gravação em áudio separada da live.", en: "A three-hour opera broadcast from the municipal theater. Two cameras, Portuguese subtitles on the screen and on a stage TV, audio already mixed by the theater’s PA console, a shotgun on the soloist, audience ambience and an audio recording separate from the stream.", es: "Transmisión de una ópera de 3 horas en el teatro municipal. Dos cámaras, subtítulos en portugués en la pantalla y en una TV de escenario, audio ya mezclado por la mesa del PA del teatro, shotgun en el solista, ambiente del público y grabación de audio separada del directo." },
    rundown: [
      ["19:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Abertura de cortina; o telão mostra a cartela da temporada enquanto a plateia se acomoda.", en: "Curtain up; the big screen shows the season slate while the audience settles.", es: "Apertura de telón; la pantalla muestra la placa de la temporada mientras el público se acomoda." }],
      ["19:10", { pt: "Primeiro ato", en: "First act", es: "Primer acto" }, { pt: "A câmera mirrorless pega o solista e a fixa mantém o plano do palco; as legendas entram no telão.", en: "The mirrorless camera takes the soloist and the fixed camera holds the stage shot; captions appear on the big screen.", es: "La mirrorless capta al solista y la fija mantiene el plano del escenario; los subtítulos entran en la pantalla." }],
      ["20:00", { pt: "Intervalo", en: "Intermission", es: "Intervalo" }, { pt: "Entrevista curta no saguão e legendas com os créditos da produção.", en: "Short interview in the lobby and captions with the production credits.", es: "Entrevista breve en el vestíbulo y subtítulos con los créditos de la producción." }],
      ["20:20", { pt: "Segundo ato", en: "Second act", es: "Segundo acto" }, { pt: "Ópera retoma; o operador alterna solista, coro e plano geral.", en: "The opera resumes; the operator cuts between soloist, choir and wide shot.", es: "La ópera se reanuda; el operador alterna solista, coro y plano general." }],
      ["22:00", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Aplausos, créditos finais e saída do ar; a gravação de áudio é encerrada.", en: "Applause, final credits and end of the stream; the audio recording is stopped.", es: "Aplausos, créditos finales y fin de la transmisión; se detiene la grabación de audio." }]
    ],
    notes: [
      { pt: "As legendas não são geradas pelo corte: um notebook roda o texto e entrega HDMI a um distribuidor. Uma cópia vai ao telão do teatro e outra à TV de palco.", en: "The captions are not generated by the switcher: a laptop runs the text and feeds HDMI to a distributor. One copy goes to the theater screen and another to the stage TV.", es: "Los subtítulos no los genera el corte: una notebook ejecuta el texto y entrega HDMI a un distribuidor. Una copia va a la pantalla del teatro y otra a la TV de escenario." },
      { pt: "O telão e a TV mostram as legendas, não o programa. Se você ligar a saída do switcher neles, o público vê a imagem do corte e perde o texto.", en: "The screen and the TV show the captions, not the program. If you feed the switcher output to them, the audience sees the switcher image and loses the text.", es: "La pantalla y la TV muestran los subtítulos, no el programa. Si conectas la salida del switcher en ellos, el público ve la imagen del corte y pierde el texto." },
      { pt: "O áudio já chega mixado da mesa do PA do teatro. Peça a saída auxiliar em XLR e não microfone o palco de novo.", en: "The audio already arrives mixed from the theater PA console. Ask for the XLR aux output and do not mic the stage again.", es: "El audio ya llega mezclado de la mesa del PA del teatro. Pide la salida auxiliar en XLR y no microponees el escenario de nuevo." },
      { pt: "O shotgun acompanha o solista nas passagens mais sutis; o ambiente condensador capta os aplausos e a respiração da plateia.", en: "The shotgun follows the soloist in the quietest passages; the condenser ambient mic captures the applause and the audience breathing.", es: "El shotgun sigue al solista en los pasajes más sutiles; el ambiente de condensador capta los aplausos y la respiración del público." },
      { pt: "A gravação em áudio é separada da live: outra saída da mesa alimenta o gravador. Se a transmissão cair, a ópera continua registrada.", en: "The audio recording is separate from the stream: another mixer output feeds the recorder. If the stream drops, the opera is still recorded.", es: "La grabación de audio es separada del directo: otra salida de la mesa alimenta el grabador. Si la transmisión se cae, la ópera sigue registrada." },
      { pt: "O programa vai para a internet por um encoder separado. O switcher não se liga direto na rede.", en: "The program goes to the internet through a separate encoder. The switcher does not connect directly to the network.", es: "El programa va a internet por un encoder separado. El switcher no se conecta directamente a la red." },
      { pt: "O teatro libera 3 tomadas na house mix e 4 no palco, além do ponto de internet, da mesa do PA e do telão. São 10 equipamentos na energia.", en: "The theater provides 3 outlets at the house mix and 4 on the stage, plus the internet point, the PA console and the big screen. Ten devices need power.", es: "El teatro ofrece 3 enchufes en la house mix y 4 en el escenario, además del punto de internet, la mesa del PA y la pantalla. Diez equipos necesitan energía." },
      { pt: "A temporada reservou 5.200 para a noite. Equipamentos, cabos e equipe precisam caber na verba.", en: "The season set aside 5.200 for the night. Equipment, cables and crew must fit within the budget.", es: "La temporada reservó 5.200 para la noche. Equipos, cables y personal deben caber en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("2 câmeras chegando no ar", "2 cameras on air", "2 cámaras en el aire"), check: {"type":"reach","role":"camera","min":2},
        hint: { pt: "Uma mirrorless no solista e uma fixa no plano do palco.", en: "A mirrorless on the soloist and a fixed camera on the stage shot.", es: "Una mirrorless en el solista y una fija en el plano del escenario." } },
      { id: "mirror", label: L("Câmera mirrorless no solista", "Mirrorless camera on the soloist", "Cámara mirrorless en el solista"), check: {"type":"reach","role":"camera-mirrorless","min":1},
        hint: { pt: "A mirrorless profissional precisa de lente e entrega HDMI ao switcher.", en: "The professional mirrorless needs a lens and feeds HDMI to the switcher.", es: "La mirrorless profesional necesita lente y entrega HDMI al switcher." } },
      { id: "legend", label: L("Legendas no telão do teatro", "Captions on the theatre screen", "Subtítulos en la pantalla del teatro"), check: {"type":"shows","role":"screen","source":"slides","min":1},
        hint: { pt: "O telão mostra o texto do notebook, não o programa. Ligue a saída HDMI do notebook num distribuidor e leve uma cópia ao telão.", en: "The big screen shows the laptop text, not the program. Feed the laptop HDMI output to a distributor and take a copy to the screen.", es: "La pantalla grande muestra el texto de la notebook, no el programa. Lleva la salida HDMI de la notebook a un distribuidor y lleva una copia a la pantalla." } },
      { id: "legend-tv", label: L("Legendas na TV de palco", "Captions on the stage monitor", "Subtítulos en el monitor de escenario"), check: {"type":"shows","role":"return-tv","source":"slides","min":1},
        hint: { pt: "A TV de palco recebe a segunda cópia do distribuidor de legendas.", en: "The stage TV gets the second copy from the caption distributor.", es: "La TV de escenario recibe la segunda copia del distribuidor de subtítulos." } },
      { id: "pa", label: L("Áudio do PA do teatro no ar", "Theatre PA audio on air", "Audio del PA del teatro en el aire"), check: {"type":"reach","role":"pa-feed","min":1},
        hint: { pt: "A mesa do PA do teatro já está na bancada: leve a saída auxiliar XLR dela até a sua mesa.", en: "The theatre PA console is already on the workbench: run its XLR aux output to your mixer.", es: "La mesa del PA del teatro ya está en la bancada: lleva su salida auxiliar XLR a tu mesa." } },
      { id: "amb", label: L("Aplausos da plateia no ar", "Audience applause on air", "Aplausos del público en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone condensador apontado para a plateia, entrando na sua mesa de som.", en: "Condenser mic pointed at the audience, feeding your audio mixer.", es: "Micrófono de condensador apuntado al público, que entra en tu mesa de sonido." } },
      { id: "mics", label: L("3 fontes de voz no ar", "3 voice sources on air", "3 fuentes de voz en el aire"), check: {"type":"reach","role":"mic","min":3},
        hint: { pt: "A mesa do PA do teatro, o shotgun do solista e o ambiente da plateia precisam chegar na transmissão.", en: "The theatre PA console, the soloist's shotgun and the audience ambience must reach the stream.", es: "La mesa del PA del teatro, el shotgun del solista y el ambiente del público deben llegar a la transmisión." } },
      { id: "solo", label: L("Solista no shotgun", "Soloist on the shotgun", "Solista en el shotgun"), check: {"type":"reach","role":"mic-shotgun","min":1},
        hint: { pt: "O shotgun pega a voz do solista sem abrir o som da orquestra inteira.", en: "The shotgun picks the soloist's voice without opening up the whole orchestra.", es: "El shotgun capta la voz del solista sin abrir el sonido de toda la orquesta." } },
      { id: "rec-audio", label: L("Gravação em áudio da ópera", "Audio recording of the opera", "Grabación de audio de la ópera"), check: {"type":"fed","role":"audio-recorder","min":1},
        hint: { pt: "O gravador recebe uma saída da mesa, fora do caminho da live. Grave a mixagem, não uma entrada isolada.", en: "The recorder gets an output from the mixer, off the stream path. Record the mix, not an isolated input.", es: "El grabador recibe una salida de la mesa, fuera de la ruta de la transmisión. Graba la mezcla, no una entrada aislada." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as duas câmeras e o áudio da mesa e entrega o programa ao encoder.", en: "The switcher combines the two cameras and mixer audio and hands the program to the encoder.", es: "El switcher junta las dos cámaras y el audio de la mesa y entrega el programa al encoder." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.", en: "The switcher sends the program over HDMI to the encoder; only the encoder goes to the internet.", es: "El switcher envía el programa en HDMI al encoder; solo el encoder va a internet." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor numa saída HDMI do switcher para acompanhar solista e palco.", en: "Connect a monitor to an HDMI output on the switcher to follow soloist and stage.", es: "Conecta un monitor a una salida HDMI del switcher para seguir solista y escenario." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "House mix: switcher, encoder, distribuidor, notebook, TV, monitor, mesa e gravador. Palco: duas câmeras.", en: "house mix: switcher, encoder, distributor, laptop, TV, monitor, mixer and recorder. Stage: two cameras.", es: "house mix: switcher, encoder, distribuidor, notebook, TV, monitor, mesa y grabador. Escenario: dos cámaras." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "A ópera é longa: um apoio por câmera.", en: "The opera is long: one support per camera.", es: "La ópera es larga: un soporte por cámara." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa alternar solista, coro e plano geral durante os atos.", en: "Someone must switch between soloist, choir and wide shot during the acts.", es: "Alguien debe alternar solista, coro y plano general durante los actos." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "PA do teatro, shotgun, ambiente e gravação: alguém precisa cuidar do áudio e conferir a gravação.", en: "Theatre PA, shotgun, ambience and recording: someone must handle audio and check the recording.", es: "PA del teatro, shotgun, ambiente y grabación: alguien debe cuidar el audio y comprobar la grabación." } },
      { id: "vt", label: L("Operador de legendas contratado", "Caption operator hired", "Operador de subtítulos externo"), check: {"type":"count","role":"vt-operator","min":1},
        hint: { pt: "As legendas precisam acompanhar o canto: alguém opera o notebook e os créditos.", en: "Captions must follow the singing: someone runs the laptop and the credits.", es: "Los subtítulos deben seguir el canto: alguien opera la notebook y los créditos." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O áudio já vem do PA do teatro; o dinheiro fica em câmeras, legendas e gravação.", en: "Audio already comes from the theatre PA; the money stays for cameras, captions and recording.", es: "El audio ya viene del PA del teatro; el dinero queda en cámaras, subtítulos y grabación." } }
    ]
  }
];

// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C25_C27 = {
  "c25-final-campeonato": {
    "cams": "C25 · ",
    "replay": "C25 · ",
    "gc": "C25 · ",
    "mics": "C25 · ",
    "torcida": "C25 · ",
    "mixer": "C25 · ",
    "encoder": "C25 · ",
    "mv": "C25 · ",
    "power": "C25 · ",
    "tripe": "C25 · ",
    "op": "C25 · ",
    "replay-op": "C25 · ",
    "gc-op": "C25 · ",
    "audio": "C25 · ",
    "video": "C25 · ",
    "budget": "C25 · "
  },
  "c26-festival-inverno": {
    "cams": "C26 · ",
    "wireless": "C26 · ",
    "led": "C26 · ",
    "mixer": "C26 · ",
    "encoder": "C26 · ",
    "mv": "C26 · ",
    "power": "C26 · ",
    "tripe": "C26 · ",
    "op": "C26 · ",
    "audio": "C26 · ",
    "video": "C26 · ",
    "budget": "C26 · "
  },
  "c27-opera-legendas": {
    "cams": "C27 · ",
    "pa": "C27 · ",
    "amb": "C27 · ",
    "mics": "C27 · ",
    "mixer": "C27 · ",
    "encoder": "C27 · ",
    "mv": "C27 · ",
    "power": "C27 · ",
    "tripe": "C27 · ",
    "op": "C27 · ",
    "audio": "C27 · ",
    "budget": "C27 · "
  }
};
for (const phase of CAMPAIGN_C25_C27) {
  const prefixes = LABEL_PREFIXES_C25_C27[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
