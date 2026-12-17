// Campanha C22–C24 (desfile de moda, feira agro, culto de Natal) extraída de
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

export const CAMPAIGN_C22_C24 = [
  {
    id: "c22-desfile-moda",
    title: { pt: "C22 · Desfile de moda com LED e playback", en: "C22 · Fashion show with LED and playback", es: "C22 · Desfile de moda con LED y playback" },
    chapter: { pt: "Música e entretenimento", en: "Music and entertainment", es: "Música y entretenimiento" },
    client: { pt: "Semana de moda · desfile da coleção verão", en: "Fashion week · summer collection show", es: "Semana de la moda · desfile de la colección verano" },
    minLevel: 36,
    requires: ["c21-leilao-arte"],
    budget: 7800,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-tomada-palco","local-internet"],
    summary: { pt: "Desfile de 2 horas numa passarela com painel de LED ao fundo. A câmera cinema pega o detalhe das roupas e a PTZ acompanha a passarela; o servidor de playback roda as vinhetas dos patrocinadores no LED. A plateia ouve por duas caixas ativas e um subwoofer, e a apresentadora usa lapela.", en: "A two-hour runway show with an LED wall in the background. The cinema camera catches the clothing detail and the PTZ follows the runway; the playback server runs the sponsor idents on the LED. The audience hears through two active speakers and a subwoofer, and the presenter wears a lavalier.", es: "Desfile de 2 horas en una pasarela con panel LED al fondo. La cámara cinema capta el detalle de la ropa y la PTZ sigue la pasarela; el servidor de playback pasa las cortinillas de los patrocinadores en el LED. El público oye por dos cajas activas y un subwoofer, y la presentadora usa solapa." },
    rundown: [
      ["20:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Vinheta da semana de moda no painel de LED e na transmissão.", en: "Fashion week ident on the LED wall and the stream.", es: "Cortinilla de la semana de la moda en la pantalla LED y en la transmisión." }],
      ["20:05", { pt: "Primeiro look", en: "First look", es: "Primer look" }, { pt: "A modelo entra na passarela; a PTZ acompanha o corpo inteiro e a câmera cinema fecha no tecido.", en: "The model walks the runway; the PTZ follows the full body and the cinema camera closes in on the fabric.", es: "La modelo entra en la pasarela; la PTZ sigue el cuerpo completo y la cámara de cine cierra en la tela." }],
      ["20:30", { pt: "Coleção principal", en: "Main collection", es: "Colección principal" }, { pt: "Sequência de looks; o playback entra com a cartela de cada patrocinador no LED.", en: "A sequence of looks; playback brings each sponsor’s card to the LED.", es: "Secuencia de looks; el playback entra con la placa de cada patrocinador en la LED." }],
      ["21:20", { pt: "Final", en: "Finale", es: "Final" }, { pt: "Todas as modelos voltam à passarela e a apresentadora agradece de lapela.", en: "All models return to the runway and the presenter thanks the audience on lav mic.", es: "Todas las modelos vuelven a la pasarela y la presentadora agradece con solapa." }],
      ["22:00", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Cartela final, créditos e saída do ar.", en: "End card, credits and end of stream.", es: "Placa final, créditos y fin de la transmisión." }]
    ],
    notes: [
      { pt: "O painel de LED é o fundo do palco e mostra o programa do corte. Também recebe as vinhetas do playback, mas sempre pelo switcher.", en: "The LED wall is the stage background and shows the switcher program. It also carries the playback idents, but always through the switcher.", es: "La pantalla LED es el fondo del escenario y muestra el programa del corte. También recibe las cortinillas del playback, pero siempre por el switcher." },
      { pt: "O playback dos patrocinadores é uma fonte HDMI do switcher. Ele não vai direto no LED: quem escolhe o que aparece é o corte.", en: "The sponsor playback is an HDMI source for the switcher. It does not go straight to the LED: the switcher decides what appears.", es: "El playback de los patrocinadores es una fuente HDMI del switcher. No va directo a la LED: el corte decide qué aparece." },
      { pt: "A câmera cinema tem duas saídas SDI. Use a SDI no switcher híbrido; a segunda saída fica livre para o making of ou para uma gravação.", en: "The cinema camera has two SDI outputs. Use one SDI into the hybrid switcher; the second stays free for a making-of or a recording.", es: "La cámara de cine tiene dos salidas SDI. Usa una SDI en el switcher híbrido; la segunda queda libre para el making-of o una grabación." },
      { pt: "A PTZ acompanha a passarela e a câmera cinema pega o detalhe do tecido. As duas entram no switcher.", en: "The PTZ follows the runway and the cinema camera catches the fabric detail. Both enter the switcher.", es: "La PTZ sigue la pasarela y la cámara de cine capta el detalle de la tela. Ambas entran en el switcher." },
      { pt: "O áudio da passarela é a voz da apresentadora e o som da plateia. A mesa digital manda o programa para o switcher e a mixagem para o PA.", en: "Runway audio is the presenter’s voice and the audience. The digital console sends the program to the switcher and the mix to the PA.", es: "El audio de la pasarela es la voz de la presentadora y el sonido del público. La mesa digital envía el programa al switcher y la mezcla al PA." },
      { pt: "O PA tem duas caixas ativas e um subwoofer. A saída auxiliar da mesa passa por um distribuidor de áudio para alimentar os três.", en: "The PA has two powered speakers and a subwoofer. The console’s aux output goes through an audio distributor to feed all three.", es: "El PA tiene dos altavoces activos y un subwoofer. La salida auxiliar de la mesa pasa por un distribuidor de audio para alimentar los tres." },
      { pt: "São 12 equipamentos na energia. O palco libera 4 tomadas e a house mix 3: três réguas e tomadas diretas do palco atendem a montagem.", en: "Twelve devices need power. The stage has 4 outlets and the house mix 3: three power strips and direct stage outlets cover the setup.", es: "Doce equipos necesitan energía. El escenario ofrece 4 tomas y el house mix 3: tres regletas y tomas directas del escenario cubren la montaña." },
      { pt: "A produção reservou 7.800 para o desfile. LED, PA e câmera cinema pesam no orçamento.", en: "The production set aside 7,800 for the show. The LED wall, PA and cinema camera weigh on the budget.", es: "La producción reservó 7.800 para el desfile. La pantalla LED, el PA y la cámara de cine pesan en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("2 câmeras chegando no ar", "2 cameras on air", "2 cámaras en el aire"), check: {"type":"reach","role":"camera","min":2},
        hint: { pt: "Uma câmera cinema no detalhe e uma PTZ acompanhando a passarela; as duas entram no switcher.", en: "A cinema camera on the detail and a PTZ following the runway; both enter the switcher.", es: "Una cámara de cine en el detalle y una PTZ siguiendo la pasarela; ambas entran en el switcher." } },
      { id: "cinema", label: L("Câmera cinema na passarela", "Cinema camera on the runway", "Cámara de cine en la pasarela"), check: {"type":"reach","role":"camera-cinema","min":1},
        hint: { pt: "A câmera cinematográfica tem duas saídas SDI e fundo desfocado para o detalhe do tecido.", en: "The cinema camera has two SDI outputs and a soft background for the fabric detail.", es: "La cámara de cine tiene dos salidas SDI y fondo desenfocado para el detalle de la tela." } },
      { id: "playback", label: L("Vinhetas dos patrocinadores no ar", "Sponsor stings on air", "Vinetas de los patrocinadores en el aire"), check: {"type":"reach","role":"playback","min":1},
        hint: { pt: "O servidor de playback é uma fonte HDMI do switcher; sem ele, o LED fica só com o programa.", en: "The playback server is an HDMI source for the switcher; without it, the LED shows only the program.", es: "El servidor de playback es una fuente HDMI del switcher; sin él, la LED queda solo con el programa." } },
      { id: "led", label: L("Programa no painel de LED", "Program on the LED wall", "Programa en la pantalla LED"), check: {"type":"shows","role":"screen","source":"mixer","min":1},
        hint: { pt: "O LED mostra o programa do corte. Ligue uma saída HDMI do switcher nele.", en: "The LED wall shows the switcher program. Connect an HDMI output from the switcher to it.", es: "La pantalla LED muestra el programa del corte. Conecta una salida HDMI del switcher en ella." } },
      { id: "pa", label: L("PA com caixas e subwoofer no ar", "PA with speakers and subwoofer on air", "PA con altavoces y subwoofer en el aire"), check: {"type":"fed","role":"pa-speaker","min":3},
        hint: { pt: "A mesa manda o áudio para um distribuidor, que alimenta as duas caixas ativas e o subwoofer. Os três precisam receber som de microfone.", en: "The mixer sends audio to a distributor, which feeds the two powered speakers and the subwoofer. All three must receive mic audio.", es: "La mesa envía audio a un distribuidor, que alimenta los dos altavoces activos y el subwoofer. Los tres deben recibir audio de micrófono." } },
      { id: "mics", label: L("Apresentadora e plateia no ar", "Host and audience on air", "Presentadora y audiencia en el aire"), check: {"type":"reach","role":"mic","min":2},
        hint: { pt: "Lapela da apresentadora e microfone ambiente da plateia, cada um num canal da mesa.", en: "Host's lav mic and audience ambient mic, each on a mixer channel.", es: "Lapela de la presentadora y micrófono ambiental del público, cada uno en un canal de la mesa." } },
      { id: "lapel", label: L("Lapela da apresentadora no ar", "Host's lav mic on air", "Micro de lapela de la presentadora en el aire"), check: {"type":"reach","role":"mic-lapel","min":1},
        hint: { pt: "A apresentadora anda pela passarela: a lapela deixa as mãos livres.", en: "The host walks the runway: the lav mic keeps her hands free.", es: "La presentadora camina por la pasarela: la lapela deja las manos libres." } },
      { id: "amb", label: L("Reação da plateia no ar", "Audience reaction on air", "Reacción del público en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para o público, para os aplausos entrarem na live.", en: "Ambient mic pointed at the crowd so applause enters the stream.", es: "Micrófono ambiental apuntado al público para que los aplausos entren en la transmisión." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher junta as câmeras, o playback e o áudio e manda o programa para o LED e o encoder.", en: "The switcher combines cameras, playback and audio and sends the program to the LED wall and encoder.", es: "El switcher junta cámaras, playback y audio y envía el programa a la pantalla LED y al encoder." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.", en: "The switcher sends the program over HDMI to the encoder; only the encoder goes to the internet.", es: "El switcher envía el programa en HDMI al encoder; solo el encoder va a internet." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor SDI numa saída SDI do switcher para acompanhar a passarela.", en: "Connect an SDI monitor to an SDI output on the switcher to follow the runway.", es: "Conecta un monitor SDI a una salida SDI del switcher para seguir la pasarela." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "House mix: switcher, encoder, playback, mesa, distribuidor, monitor. Palco: 2 câmeras, LED, 2 caixas e subwoofer.", en: "house mix: switcher, encoder, playback, mixer, distributor, monitor. Stage: 2 cameras, LED wall, 2 speakers and subwoofer.", es: "house mix: switcher, encoder, playback, mesa, distribuidor, monitor. Escenario: 2 cámaras, pantalla LED, 2 altavoces y subwoofer." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "A passarela é longa: nenhuma câmera fica na mão.", en: "The runway is long: no camera stays handheld.", es: "La pasarela es larga: ninguna cámara queda en la mano." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa alternar a PTZ, a câmera cinema e o playback durante o desfile.", en: "Someone must switch between the PTZ, the cinema camera and playback during the parade.", es: "Alguien debe alternar la PTZ, la cámara de cine y el playback durante el desfile." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Lapela, ambiente, PA e subwoofer pedem alguém dedicado ao áudio.", en: "Lav mic, ambience, PA and subwoofer need a dedicated audio person.", es: "Lapela, ambiente, PA y subwoofer necesitan una persona dedicada al audio." } },
      { id: "video", label: L("Técnico de vídeo contratado", "Video technician hired", "Técnico de vídeo externo"), check: {"type":"count","role":"video-tech","min":1},
        hint: { pt: "SDI, LED, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.", en: "SDI, LED wall, encoder and monitoring: someone must handle the video infrastructure.", es: "SDI, pantalla LED, encoder y monitorización: alguien debe cuidar la infraestructura de vídeo." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O LED e o PA pesam; a mesa digital de 16 canais resolve o áudio sem mesa extra.", en: "The LED wall and PA are pricey; the 16-channel digital console handles audio with no extra mixer.", es: "La pantalla LED y el PA pesan; la mesa digital de 16 canales resuelve el audio sin mesa extra." } }
    ]
  },
  {
    id: "c23-feira-agro",
    title: { pt: "C23 · Feira agro com PA e externa", en: "C23 · Agricultural fair with PA and outdoor feed", es: "C23 · Feria agropecuaria con PA y exterior" },
    chapter: { pt: "Eventos sociais e corporativos", en: "Social and corporate events", es: "Eventos sociales y corporativos" },
    client: { pt: "Feira agropecuária regional · palco externo do pavilhão", en: "Regional agricultural fair · outdoor pavilion stage", es: "Feria agropecuaria regional · escenario exterior del pabellón" },
    minLevel: 38,
    requires: ["c22-desfile-moda"],
    budget: 8200,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: [],
    summary: { pt: "Abertura da feira agropecuária ao ar livre, com 3 horas de palco e transmissão. O local não tem tomada nem rede: a produção leva gerador e modem 4G. Uma câmera broadcast fica longe, no alto do pavilhão, e vai de SDI; uma PTZ cobre o palco. O PA tem duas caixas e um subwoofer, e o painel de LED mostra o programa.", en: "The opening of the agricultural fair outdoors, with three hours of stage and streaming. The venue has no outlets or network: the production brings a generator and a 4G modem. A broadcast camera stands far away at the top of the pavilion and runs on SDI; a PTZ covers the stage. The PA has two speakers and a subwoofer, and the LED wall shows the program.", es: "Apertura de la feria agropecuaria al aire libre, con 3 horas de escenario y transmisión. El local no tiene tomacorrientes ni red: la producción lleva generador y módem 4G. Una cámara broadcast queda lejos, en lo alto del pabellón, y va por SDI; una PTZ cubre el escenario. El PA tiene dos cajas y un subwoofer, y el panel LED muestra el programa." },
    rundown: [
      ["09:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela da feira no painel de LED, com o gerador e o modem 4G já ligados.", en: "Fair slate on the LED wall, with the generator and 4G modem already on.", es: "Placa de la feria en la pantalla LED, con el generador y el módem 4G ya encendidos." }],
      ["09:10", { pt: "Palco", en: "Stage", es: "Escenario" }, { pt: "Apresentador fala no microfone sem fio; a PTZ cobre o palco e a broadcast pega o pavilhão.", en: "The presenter speaks on a wireless mic; the PTZ covers the stage and the broadcast camera takes in the pavilion.", es: "El presentador habla por micrófono inalámbrico; la PTZ cubre el escenario y la cámara de broadcast capta el pabellón." }],
      ["10:30", { pt: "Leilão de animais", en: "Livestock auction", es: "Subasta de animales" }, { pt: "O leiloeiro apresenta os lotes; o painel mostra o programa e o público acompanha pelo PA.", en: "The auctioneer presents the lots; the panel shows the program and the audience follows over the PA.", es: "El subastador presenta los lotes; el panel muestra el programa y el público lo sigue por el PA." }],
      ["11:30", { pt: "Palestra técnica", en: "Technical talk", es: "Charla técnica" }, { pt: "Especialista fala no palco; o microfone ambiente capta as reações da praça.", en: "A specialist speaks on stage; the ambient mic picks up reactions from the square.", es: "Un especialista habla en el escenario; el micrófono ambiental capta las reacciones de la plaza." }],
      ["12:00", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Agradecimento, cartela final e desligamento do gerador.", en: "Thanks, end card and shutdown of the generator.", es: "Agradecimiento, placa final y apagado del generador." }]
    ],
    notes: [
      { pt: "A praça não tem tomada: o gerador é a única fonte de energia. Ele entrega quatro tomadas e as réguas multiplicam para os equipamentos.", en: "The square has no outlets: the generator is the only power source. It provides four outlets and power strips multiply them for the equipment.", es: "La plaza no tiene tomacorrientes: el generador es la única fuente de energía. Ofrece cuatro tomas y las regletas las multiplican para los equipos." },
      { pt: "Também não existe internet cabeada no local. O único caminho para o ar é o modem 4G, que recebe o cabo do encoder.", en: "There is no wired internet on site either. The only path to air is the 4G modem, which receives the encoder cable.", es: "Tampoco hay internet cableada en el lugar. El único camino al aire es el módem 4G, que recibe el cable del encoder." },
      { pt: "A câmera broadcast fica no alto do pavilhão, longe da house mix. Ela sai em SDI; a PTZ do palco pode ir em HDMI.", en: "The broadcast camera sits high in the pavilion, far from the house mix. It outputs SDI; the stage PTZ can use HDMI.", es: "La cámara de broadcast está en lo alto del pabellón, lejos del house mix. Sale por SDI; la PTZ del escenario puede ir por HDMI." },
      { pt: "O programa não sai do switcher direto para o modem: ele passa pelo encoder, que é quem transmite.", en: "The program does not go from the switcher straight to the modem: it passes through the encoder, which does the transmitting.", es: "El programa no sale del switcher directo al módem: pasa por el encoder, que es quien transmite." },
      { pt: "O painel de LED mostra o programa do corte. Ele recebe uma saída HDMI do switcher, não uma câmera solta.", en: "The LED wall shows the switcher program. It receives an HDMI output from the switcher, not a loose camera.", es: "La pantalla LED muestra el programa del corte. Recibe una salida HDMI del switcher, no una cámara suelta." },
      { pt: "O PA tem duas caixas ativas e um subwoofer. Outra saída da mesa passa por um distribuidor de áudio e alimenta os três.", en: "The PA has two powered speakers and a subwoofer. Another console output goes through an audio distributor and feeds all three.", es: "El PA tiene dos altavoces activos y un subwoofer. Otra salida de la mesa pasa por un distribuidor de audio y alimenta los tres." },
      { pt: "O apresentador usa microfone sem fio com pilha e receptor de 4 canais. A praça entra pelo microfone ambiente.", en: "The presenter uses a wireless mic with battery and a 4-channel receiver. The square comes in through the ambient mic.", es: "El presentador usa un micrófono inalámbrico con pila y un receptor de 4 canales. La plaza entra por el micrófono ambiental." },
      { pt: "São 12 equipamentos na energia. Três réguas no gerador e tomadas diretas atendem a montagem sem puxar extensão de um lado para o outro.", en: "Twelve devices need power. Three power strips on the generator and direct outlets cover the setup without running cable across the site.", es: "Doce equipos necesitan energía. Tres regletas en el generador y tomas directas cubren la montaña sin tirar cables de un lado a otro." },
      { pt: "A feira reservou 8.200 para a transmissão. Gerador, modem 4G, LED e PA pesam no orçamento.", en: "The fair set aside 8,200 for the stream. The generator, 4G modem, LED wall and PA weigh on the budget.", es: "La feria reservó 8.200 para la transmisión. El generador, el módem 4G, la pantalla LED y el PA pesan en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("2 câmeras chegando no ar", "2 cameras on air", "2 cámaras en el aire"), check: {"type":"reach","role":"camera","min":2},
        hint: { pt: "Uma broadcast no alto do pavilhão e uma PTZ no palco; as duas entram no switcher.", en: "A broadcast camera high in the pavilion and a PTZ on the stage; both enter the switcher.", es: "Una cámara de broadcast en lo alto del pabellón y una PTZ en el escenario; ambas entran en el switcher." } },
      { id: "broadcast", label: L("Câmera broadcast na externa", "Broadcast camera on location", "Cámara de broadcast en la exterior"), check: {"type":"reach","role":"camera-broadcast","min":1},
        hint: { pt: "A câmera de ombro aguenta sol e poeira, e tem duas saídas SDI para a distância.", en: "The shoulder camera handles sun and dust, and has two SDI outputs for distance.", es: "La cámara de hombro aguanta sol y polvo, y tiene dos salidas SDI para la distancia." } },
      { id: "sdi", label: L("Câmera longe chegando por SDI", "Distant camera arriving via SDI", "Cámara lejana que llega por SDI"), check: {"type":"via","role":"camera","cable":"sdi","min":1},
        hint: { pt: "A broadcast fica longe da house mix: leve SDI até uma entrada SDI do switcher híbrido.", en: "The broadcast camera is far from the house mix: run SDI to an SDI input on the hybrid switcher.", es: "La cámara de broadcast está lejos de la house mix: lleva SDI hasta una entrada SDI del switcher híbrido." } },
      { id: "led", label: L("Programa no painel de LED", "Program on the LED wall", "Programa en la pantalla LED"), check: {"type":"shows","role":"screen","source":"mixer","min":1},
        hint: { pt: "O painel mostra o programa do corte. Ligue uma saída HDMI do switcher nele.", en: "The screen shows the switcher program. Connect an HDMI output from the switcher to it.", es: "La pantalla muestra el programa del corte. Conecta una salida HDMI del switcher en ella." } },
      { id: "pa", label: L("PA com caixas e subwoofer no ar", "PA with speakers and subwoofer on air", "PA con altavoces y subwoofer en el aire"), check: {"type":"fed","role":"pa-speaker","min":3},
        hint: { pt: "A mesa manda o áudio para um distribuidor, que alimenta as duas caixas ativas e o subwoofer.", en: "The mixer sends audio to a distributor, which feeds the two powered speakers and the subwoofer.", es: "La mesa envía audio a un distribuidor, que alimenta los dos altavoces activos y el subwoofer." } },
      { id: "wireless", label: L("Microfone sem fio do apresentador no ar", "Presenter's wireless mic on air", "Micrófono inalámbrico del presentador en el aire"), check: {"type":"reach","role":"mic-wireless","min":1},
        hint: { pt: "Transmissor com pilha, receptor de 4 canais e um canal na mesa de som.", en: "Transmitter with battery, 4-channel receiver and a channel on the audio mixer.", es: "Transmisor con pila, receptor de 4 canales y un canal en la mesa de sonido." } },
      { id: "amb", label: L("Público da feira no ar", "Fairground crowd on air", "Público de la feria en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para a praça, para a reação do público entrar na live.", en: "Ambient mic pointed at the square so the crowd's reaction enters the stream.", es: "Micrófono ambiental apuntado a la plaza para que la reacción del público entre en la transmisión." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher híbrido junta a broadcast, a PTZ, o áudio e entrega o programa ao encoder.", en: "The hybrid switcher combines broadcast, PTZ and audio and hands the program to the encoder.", es: "El switcher híbrido junta la broadcast, la PTZ y el audio y entrega el programa al encoder." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher manda o programa em HDMI para o encoder; só o encoder vai para o modem 4G.", en: "The switcher sends the program over HDMI to the encoder; only the encoder goes to the 4G modem.", es: "El switcher envía el programa en HDMI al encoder; solo el encoder va al módem 4G." } },
      { id: "net", label: L("Transmissão saindo pelo modem 4G", "Stream going out through the 4G modem", "Transmisión que sale por el módem 4G"), check: {"type":"reach","role":"internet","min":1},
        hint: { pt: "A praça não tem rede: o modem 4G precisa estar ligado e recebendo o cabo do encoder.", en: "The square has no network: the 4G modem must be on and receiving the encoder cable.", es: "La plaza no tiene red: el módem 4G debe estar encendido y recibiendo el cable del encoder." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor SDI numa saída SDI do switcher para acompanhar as duas câmeras.", en: "Connect an SDI monitor to an SDI output on the switcher to follow both cameras.", es: "Conecta un monitor SDI a una salida SDI del switcher para seguir las dos cámaras." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "O gerador alimenta switcher, encoder, modem, 2 câmeras, LED, mesa, distribuidor, receptor, monitor, caixas e subwoofer.", en: "The generator powers switcher, encoder, modem, 2 cameras, LED, mixer, distributor, receiver, monitor, speakers and subwoofer.", es: "El generador alimenta switcher, encoder, módem, 2 cámaras, LED, mesa, distribuidor, receptor, monitor, altavoces y subwoofer." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Duas câmeras, dois tripés.", en: "Two cameras, two tripods.", es: "Dos cámaras, dos trípodes." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa cortar entre a broadcast do pavilhão e a PTZ do palco.", en: "Someone must cut between the pavilion broadcast camera and the stage PTZ.", es: "Alguien debe cortar entre la cámara de broadcast del pabellón y la PTZ del escenario." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Sem fio, ambiente, PA e subwoofer: o áudio precisa de alguém dedicado.", en: "Wireless, ambience, PA and subwoofer: audio needs a dedicated person.", es: "Inalámbrico, ambiente, PA y subwoofer: el audio necesita una persona dedicada." } },
      { id: "video", label: L("Técnico de vídeo contratado", "Video technician hired", "Técnico de vídeo externo"), check: {"type":"count","role":"video-tech","min":1},
        hint: { pt: "SDI, LED, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.", en: "SDI, LED wall, encoder and monitoring: someone must handle the video infrastructure.", es: "SDI, pantalla LED, encoder y monitorización: alguien debe cuidar la infraestructura de vídeo." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "Gerador, modem 4G e PA pesam; a mesa digital de 16 canais cobre o sem fio e o ambiente sem mesa extra.", en: "Generator, 4G modem and PA are pricey; the 16-channel digital console covers wireless and ambience with no extra mixer.", es: "Generador, módem 4G y PA pesan; la mesa digital de 16 canales cubre el inalámbrico y el ambiente sin mesa extra." } }
    ]
  },
  {
    id: "c24-culto-natal",
    title: { pt: "C24 · Culto de Natal com coral e telão", en: "C24 · Christmas service with choir and screen", es: "C24 · Culto de Navidad con coro y pantalla" },
    chapter: { pt: "Música e entretenimento", en: "Music and entertainment", es: "Música y entretenimiento" },
    client: { pt: "Paróquia São José · culto de Natal com coral", en: "São José Parish · Christmas service with choir", es: "Parroquia São José · culto de Navidad con coro" },
    minLevel: 40,
    requires: ["c23-feira-agro"],
    budget: 5600,
    stars: {"efficiency":1.05,"mistakes":0},
    venue: ["local-tomada","local-tomada-palco","local-internet","local-telao","local-mesa-pa"],
    summary: { pt: "Culto de Natal de 2 horas com coral de 30 vozes e presépio no altar. Três câmeras mostram o coral, o presépio e a nave; o telão do templo exibe o programa e o feed do PA da paróquia já chega mixado. Dois shotguns captam o coral, uma lapela fica com o solista e um ambiente pega a congregação.", en: "A two-hour Christmas service with a 30-voice choir and a nativity scene at the altar. Three cameras show the choir, the nativity and the nave; the sanctuary screen displays the program and the parish PA feed already arrives mixed. Two shotguns capture the choir, a lavalier sits with the soloist and an ambience microphone picks up the congregation.", es: "Culto de Navidad de 2 horas con coro de 30 voces y pesebre en el altar. Tres cámaras muestran el coro, el pesebre y la nave; la pantalla del templo exhibe el programa y el feed del PA de la parroquia ya llega mezclado. Dos shotguns captan el coro, una solapa queda con el solista y un micrófono ambiente recoge la congregación." },
    rundown: [
      ["19:00", { pt: "Abertura", en: "Opening", es: "Apertura" }, { pt: "Cartela de Natal no telão e na live, com a nave enchendo.", en: "Christmas slate on the big screen and the stream, as the nave fills.", es: "Placa de Navidad en la pantalla grande y en el directo, mientras se llena la nave." }],
      ["19:05", { pt: "Coral", en: "Choir", es: "Coro" }, { pt: "O coral canta; a câmera PTZ fecha nas vozes e a fixa mantém a nave.", en: "The choir sings; the PTZ closes in on the voices and the fixed camera keeps the nave.", es: "El coro canta; la PTZ cierra en las voces y la cámara fija mantiene la nave." }],
      ["19:35", { pt: "Presépio", en: "Nativity scene", es: "Pesebre" }, { pt: "As crianças encenam o presépio; a câmera POV pega o detalhe e o telão mostra o programa.", en: "The children act out the nativity; the POV catches the detail and the big screen shows the program.", es: "Los niños representan el pesebre; la POV capta el detalle y la pantalla grande muestra el programa." }],
      ["20:10", { pt: "Mensagem", en: "Message", es: "Mensaje" }, { pt: "O pároco fala no púlpito e a congregação responde; o ambiente entra na live.", en: "The priest speaks from the pulpit and the congregation responds; the ambient mic feeds the stream.", es: "El párroco habla desde el púlpito y la congregación responde; el micrófono ambiental entra en el directo." }],
      ["20:50", { pt: "Canto final", en: "Final hymn", es: "Canto final" }, { pt: "Coral e congregação cantam juntos, com o telão no programa até a bênção.", en: "Choir and congregation sing together, with the big screen on the program until the blessing.", es: "El coro y la congregación cantan juntos, con la pantalla grande en el programa hasta la bendición." }],
      ["21:00", { pt: "Encerramento", en: "Closing", es: "Cierre" }, { pt: "Bênção, cartela final e saída do ar.", en: "Blessing, end card and end of stream.", es: "Bendición, placa final y fin de la transmisión." }]
    ],
    notes: [
      { pt: "O telão do templo mostra o programa do corte. Ele recebe uma saída HDMI do switcher, como uma TV de retorno grande.", en: "The church screen shows the switcher program. It receives an HDMI output from the switcher, like a large return TV.", es: "La pantalla de la iglesia muestra el programa del corte. Recibe una salida HDMI del switcher, como una TV de retorno grande." },
      { pt: "O coral é captado por dois microfones shotgun pendurados à frente: eles pegam o conjunto sem abrir um canal por cantor.", en: "The choir is picked up by two shotguns hung in front: they capture the group without a channel per singer.", es: "El coro se capta con dos shotguns colgados delante: captan el conjunto sin abrir un canal por cantante." },
      { pt: "A lapela fica com o solista e o microfone ambiente com a congregação. O feed do PA da paróquia entra em outro canal da mesa.", en: "The lav mic goes to the soloist and the ambient mic to the congregation. The parish PA feed enters another console channel.", es: "La solapa queda con el solista y el micrófono ambiental con la congregación. El feed del PA de la parroquia entra en otro canal de la mesa." },
      { pt: "O feed do PA já vem mixado da mesa do local. Não microfonear o coral de novo pelo PA: use a saída auxiliar em XLR.", en: "The PA feed arrives already mixed from the local console. Do not mic the choir again through the PA: use the XLR aux output.", es: "El feed del PA ya llega mezclado desde la mesa del lugar. No vuelvas a micrófonar el coro por el PA: usa la salida auxiliar XLR." },
      { pt: "A câmera PTZ cobre o coral, a fixa mostra a nave e a POV compacta fecha no presépio. As três entram no switcher.", en: "The PTZ covers the choir, the fixed camera shows the nave and the compact POV closes in on the nativity. All three enter the switcher.", es: "La PTZ cubre el coro, la fija muestra la nave y la POV compacta cierra en el pesebre. Las tres entran en el switcher." },
      { pt: "O programa vai para a internet por um encoder separado. O switcher não tem cabo de rede para a internet.", en: "The program goes to the internet through a separate encoder. The switcher has no network cable to the internet.", es: "El programa va a internet por un encoder separado. El switcher no tiene cable de red a internet." },
      { pt: "São 7 equipamentos na energia. A house mix tem 3 tomadas e o palco 4: distribua as câmeras e o telão pelo lado mais próximo.", en: "Seven devices need power. The house mix has 3 outlets and the stage 4: spread the cameras and the big screen to the nearest side.", es: "Siete equipos necesitan energía. El house mix tiene 3 tomas y el escenario 4: reparte las cámaras y la pantalla grande por el lado más cercano." },
      { pt: "A paróquia reservou 5.600 para o culto. Equipamentos, cabos e equipe precisam caber na verba.", en: "The parish set aside 5,600 for the service. Equipment, cables and crew must fit within the budget.", es: "La parroquia reservó 5.600 para el culto. Equipos, cables y personal deben caber en el presupuesto." }
    ],
    requirements: [
      { id: "cams", label: L("3 câmeras chegando no ar", "3 cameras on air", "3 cámaras en el aire"), check: {"type":"reach","role":"camera","min":3},
        hint: { pt: "A fixa na nave, a PTZ no coral e a POV no presépio: três fontes no switcher.", en: "The fixed camera on the nave, the PTZ on the choir and the POV on the nativity: three sources into the switcher.", es: "La fija en la nave, la PTZ en el coro y la POV en el pesebre: tres fuentes en el switcher." } },
      { id: "ptz", label: L("Câmera PTZ no coral", "PTZ camera on the choir", "Cámara PTZ en el coro"), check: {"type":"reach","role":"camera-ptz","min":1},
        hint: { pt: "A PTZ fecha nas vozes sem ninguém trocar a câmera de lugar.", en: "The PTZ zooms on the singers without anyone moving the camera.", es: "La PTZ enfoca las voces sin que nadie mueva la cámara." } },
      { id: "pov", label: L("Câmera POV no presépio", "POV camera on the nativity scene", "Cámara POV en el pesebre"), check: {"type":"reach","role":"camera-pov","min":1},
        hint: { pt: "A POV compacta pega o detalhe das crianças e do presépio.", en: "The compact POV captures the children and the nativity detail.", es: "La POV compacta capta el detalle de los niños y del pesebre." } },
      { id: "telao", label: L("Programa no telão do templo", "Program on the church screen", "Programa en la pantalla de la iglesia"), check: {"type":"shows","role":"screen","source":"mixer","min":1},
        hint: { pt: "O telão mostra o programa do corte. Ligue uma saída HDMI do switcher nele.", en: "The big screen shows the switcher program. Connect an HDMI output from the switcher to it.", es: "La pantalla grande muestra el programa del corte. Conecta una salida HDMI del switcher en ella." } },
      { id: "pa", label: L("Feed do PA da paróquia no ar", "Parish PA feed on air", "Feed del PA de la parroquia en el aire"), check: {"type":"reach","role":"pa-feed","min":1},
        hint: { pt: "A mesa do PA já está na bancada. Leve a saída auxiliar XLR dela até a sua mesa de som.", en: "The PA console is already on the workbench. Run its XLR aux output to your audio mixer.", es: "La mesa del PA ya está en la bancada. Lleva su salida auxiliar XLR a tu mesa de sonido." } },
      { id: "mics", label: L("4 microfones no ar", "4 microphones on air", "4 micrófonos en el aire"), check: {"type":"reach","role":"mic","min":4},
        hint: { pt: "Dois shotguns do coral, a lapela do solista e o ambiente da congregação chegam à transmissão.", en: "Two choir shotguns, the soloist's lav mic and congregation ambience reach the stream.", es: "Dos shotguns del coro, la lapela del solista y el ambiente de la congregación llegan a la transmisión." } },
      { id: "shotgun", label: L("2 shotguns no coral", "2 shotguns on the choir", "2 shotguns en el coro"), check: {"type":"reach","role":"mic-shotgun","min":2},
        hint: { pt: "Dois shotguns à frente do coral captam o conjunto sem um canal por cantor.", en: "Two shotguns in front of the choir capture the group without a channel per singer.", es: "Dos shotguns delante del coro captan el conjunto sin un canal por cantante." } },
      { id: "lapel", label: L("Lapela do solista no ar", "Soloist's lav mic on air", "Micro de lapela del solista en el aire"), check: {"type":"reach","role":"mic-lapel","min":1},
        hint: { pt: "O solista se move pelo altar: a lapela deixa as mãos livres.", en: "The soloist moves around the altar: the lav mic leaves hands free.", es: "El solista se mueve por el altar: la lapela deja las manos libres." } },
      { id: "amb", label: L("Congregação no ar", "Congregation on air", "Congregación en el aire"), check: {"type":"reach","role":"mic-ambient","min":1},
        hint: { pt: "Microfone ambiente apontado para a nave, para o canto da congregação entrar na live.", en: "Ambient mic pointed at the nave so the congregation's singing enters the stream.", es: "Micrófono ambiental apuntado a la nave para que el canto de la congregación entre en la transmisión." } },
      { id: "mixer", label: L("Corte no switcher", "Switching on the switcher", "Corte en el switcher"), check: {"type":"reach","role":"mixer","min":1},
        hint: { pt: "O switcher híbrido junta as três câmeras e o áudio e manda o programa ao telão e ao encoder.", en: "The hybrid switcher combines the three cameras and audio and sends the program to the big screen and encoder.", es: "El switcher híbrido junta las tres cámaras y el audio y envía el programa a la pantalla grande y al encoder." } },
      { id: "encoder", label: L("Programa indo pelo encoder separado", "Program going out through the separate encoder", "Programa que sale por el encoder separado"), check: {"type":"through","role":"mixer","via":"encoder","min":1},
        hint: { pt: "O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.", en: "The switcher sends the program over HDMI to the encoder; only the encoder goes to the internet.", es: "El switcher envía el programa en HDMI al encoder; solo el encoder va a internet." } },
      { id: "mv", label: L("Monitor para o operador", "Monitor for the operator", "Monitor para el operador"), check: {"type":"monitor"},
        hint: { pt: "Ligue um monitor SDI numa saída SDI do switcher para acompanhar coral, nave e presépio.", en: "Connect an SDI monitor to an SDI output on the switcher to follow choir, nave and nativity.", es: "Conecta un monitor SDI a una salida SDI del switcher para seguir coro, nave y pesebre." } },
      { id: "power", label: L("Tudo ligado e funcionando", "Everything powered on and working", "Todo encendido y funcionando"), check: {"type":"allActive"},
        hint: { pt: "House mix: switcher, encoder, monitor e mesa. Palco: 3 câmeras. Use as 3 tomadas da house mix e as 4 do palco.", en: "house mix: switcher, encoder, monitor and mixer. Stage: 3 cameras. Use the 3 outlets in the house mix and 4 on stage.", es: "house mix: switcher, encoder, monitor y mesa. Escenario: 3 cámaras. Usa los 3 enchufes de la house mix y los 4 del escenario." } },
      { id: "tripe", label: L("Um tripé por câmera", "One tripod per camera", "Un trípode por cámara"), check: {"type":"perRole","role":"tripod","per":"camera"},
        hint: { pt: "Três câmeras, três tripés ou pedestais.", en: "Three cameras, three tripods or pedestals.", es: "Tres cámaras, tres trípodes o pedestales." } },
      { id: "op", label: L("Operador de corte contratado", "Switcher operator hired", "Operador de switcher externo"), check: {"type":"count","role":"operator","min":1},
        hint: { pt: "Alguém precisa cortar coral, nave e presépio durante o culto.", en: "Someone must cut between choir, nave and nativity during the service.", es: "Alguien debe cortar entre coro, nave y pesebre durante el culto." } },
      { id: "audio", label: L("Técnico de áudio contratado", "Audio technician hired", "Técnico de audio contratado"), check: {"type":"count","role":"audio-tech","min":1},
        hint: { pt: "Dois shotguns, lapela, ambiente, feed do PA e mesa pedem alguém dedicado ao áudio.", en: "Two shotguns, lav mic, ambience, PA feed and mixer need a dedicated audio person.", es: "Dos shotguns, lapela, ambiente, feed del PA y mesa necesitan una persona dedicada al audio." } },
      { id: "video", label: L("Técnico de vídeo contratado", "Video technician hired", "Técnico de vídeo externo"), check: {"type":"count","role":"video-tech","min":1},
        hint: { pt: "Três câmeras, telão, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.", en: "Three cameras, big screen, encoder and monitoring: someone must handle the video infrastructure.", es: "Tres cámaras, pantalla grande, encoder y monitorización: alguien debe cuidar la infraestructura de vídeo." } },
      { id: "budget", label: L("Custo dentro da verba", "Cost within budget", "Costo dentro del presupuesto"), check: {"type":"budget"},
        hint: { pt: "O feed do PA já entrega o coral mixado; o dinheiro fica para as câmeras, o telão e a equipe.", en: "The PA feed already delivers the mixed choir; the money stays for cameras, big screen and crew.", es: "El feed del PA ya entrega el coro mezclado; el dinero queda para cámaras, pantalla grande y equipo." } }
    ]
  }
];

// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C22_C24 = {
  "c22-desfile-moda": {
    "cams": "C22 · ",
    "led": "C22 · ",
    "amb": "C22 · ",
    "mixer": "C22 · ",
    "encoder": "C22 · ",
    "mv": "C22 · ",
    "power": "C22 · ",
    "tripe": "C22 · ",
    "op": "C22 · ",
    "audio": "C22 · ",
    "video": "C22 · ",
    "budget": "C22 · "
  },
  "c23-feira-agro": {
    "cams": "C23 · ",
    "sdi": "C23 · ",
    "led": "C23 · ",
    "pa": "C23 · ",
    "wireless": "C23 · ",
    "mixer": "C23 · ",
    "encoder": "C23 · ",
    "net": "C23 · ",
    "mv": "C23 · ",
    "power": "C23 · ",
    "tripe": "C23 · ",
    "op": "C23 · ",
    "audio": "C23 · ",
    "video": "C23 · ",
    "budget": "C23 · "
  },
  "c24-culto-natal": {
    "cams": "C24 · ",
    "mics": "C24 · ",
    "mixer": "C24 · ",
    "encoder": "C24 · ",
    "mv": "C24 · ",
    "power": "C24 · ",
    "tripe": "C24 · ",
    "op": "C24 · ",
    "audio": "C24 · ",
    "video": "C24 · ",
    "budget": "C24 · "
  }
};
for (const phase of CAMPAIGN_C22_C24) {
  const prefixes = LABEL_PREFIXES_C22_C24[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
