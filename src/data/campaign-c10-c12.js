// Campanha C10–C12 extraída de eddy/homologacao-expansao (campaign3.js + i18n oficiais).
// Módulo isolado: não altera BRIEFINGS, UPCOMING nem solutions.js. Títulos, cliente, resumo,
// capítulo, rótulos e dicas vêm dos dicionários phases-en/es e requirements-en/es da fonte;
// roteiro e notas seguem a mesma edição trilíngue. Valores de verba ficam só no campo budget
// (nunca precedidos de $ no texto). Nenhuma especificação nova foi inventada.
export const CAMPAIGN_C10_C12 = [
  {
    id: 'c10-externa-4g',
    title: { pt: 'C10 · Live externa com transmissão por 4G', en: 'C10 · Outdoor live stream over 4G', es: 'C10 · Directo exterior con transmisión por 4G' },
    chapter: { pt: 'Pequenas produções', en: 'Small productions', es: 'Producciones pequeñas' },
    client: { pt: 'Marca esportiva · ativação ao ar livre', en: 'Sports brand · outdoor activation', es: 'Marca deportiva · activación al aire libre' },
    minLevel: 16,
    requires: ['c9-movel-esportiva'],
    budget: 4200,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada'],
    summary: { pt: 'Ativação de 2 horas numa praça, sem ponto de rede do local. A produção leva um gerador para a energia e transmite só pelo modem 4G. Duas câmeras, um notebook com a cartela da marca, apresentadora de lapela e o público no ambiente.', en: 'A two-hour brand activation in a public square, with no venue network. The production brings a generator for power and streams only over the 4G modem. Two cameras, a laptop with the brand slate, a presenter on lavalier and the crowd in ambience.', es: 'Activación de 2 horas en una plaza, sin punto de red del local. La producción lleva un generador para la energía y transmite solo por el módem 4G. Dos cámaras, una notebook con la cortinilla de la marca, presentadora con solapa y el público en el ambiente.' },
    rundown: [
      ['10:00', { pt: 'Abertura', en: 'Opening', es: 'Apertura' }, { pt: 'Cartela da marca rodando do notebook, com o gerador já ligado.', en: 'Brand slate running from the laptop, with the generator already on.', es: 'Cortinilla de la marca saliendo de la notebook, con el generador ya encendido.' }],
      ['10:05', { pt: 'Apresentação', en: 'Introductions', es: 'Presentación' }, { pt: 'A apresentadora fala de lapela e caminha pela ativação; a PTZ acompanha e a POV pega o detalhe.', en: 'The presenter speaks on a lav mic and walks the activation; the PTZ follows and the POV catches the detail.', es: 'La presentadora habla por lapela y recorre la activación; la PTZ la sigue y la POV capta el detalle.' }],
      ['10:40', { pt: 'Demonstração', en: 'Demonstration', es: 'Demostración' }, { pt: 'Convidados testam o produto; o microfone ambiente capta as reações do público.', en: 'Guests try the product; the ambient mic picks up the crowd’s reactions.', es: 'Los invitados prueban el producto; el micrófono ambiental capta las reacciones del público.' }],
      ['11:30', { pt: 'Sorteio', en: 'Giveaway', es: 'Sorteo' }, { pt: 'Cartela do sorteio no notebook e encerramento.', en: 'Giveaway slate on the laptop and closing.', es: 'Cortinilla del sorteo en la notebook y cierre.' }],
      ['12:00', { pt: 'Saída do ar', en: 'End of stream', es: 'Fin de la transmisión' }, { pt: 'A live é encerrada e o gerador é desligado.', en: 'The stream ends and the generator is switched off.', es: 'Termina la transmisión y se apaga el generador.' }]
    ],
    notes: [
      { pt: 'A praça não tem tomada nem ponto de rede. O gerador entrega quatro tomadas, e as réguas multiplicam para os equipamentos.', en: 'The square has no power outlets or network drop. The generator supplies four outlets, and power strips multiply them for the equipment.', es: 'La plaza no tiene tomas ni punto de red. El generador ofrece cuatro tomas y las regletas las multiplican para los equipos.' },
      { pt: 'Não existe internet cabeada do local: o único caminho para o ar é o modem 4G. O encoder manda o programa em RJ45 para o modem.', en: 'There is no wired internet from the venue: the only path to air is the 4G modem. The encoder sends the program over RJ45 to the modem.', es: 'No hay internet cableada del local: el único camino al aire es el módem 4G. El encoder envía el programa en RJ45 al módem.' },
      { pt: 'O notebook roda a cartela da marca e entra no switcher por HDMI, como qualquer outra fonte.', en: 'The laptop runs the brand slate and enters the switcher over HDMI, like any other source.', es: 'La notebook reproduce la cortinilla de la marca y entra al switcher por HDMI, como cualquier otra fuente.' },
      { pt: 'A apresentadora usa lapela com fio, e o público reage: o microfone ambiente precisa estar na transmissão.', en: 'The presenter wears a wired lav mic and the crowd reacts: the ambient mic must be in the stream.', es: 'La presentadora lleva una lapela con cable y el público reacciona: el micrófono ambiental debe estar en la transmisión.' },
      { pt: 'O programa não pode sair do switcher direto para o modem: ele passa pelo encoder, que é quem transmite.', en: 'The program cannot leave the switcher straight for the modem: it goes through the encoder, which does the transmitting.', es: 'El programa no puede salir del switcher directo al módem: pasa por el encoder, que es quien transmite.' },
      { pt: 'São 8 equipamentos na energia, todos no gerador. Duas réguas dão conta das quatro tomadas dele.', en: 'Eight devices need power, all of them on the generator. Two power strips cover its four outlets.', es: 'Ocho equipos necesitan energía, todos en el generador. Dos regletas bastan para sus cuatro tomas.' },
      { pt: 'A marca reservou 4.200 para a ativação. Equipamentos, cabos e equipe precisam caber na verba.', en: 'The brand set aside 4,200 for the activation. Equipment, cables and crew must fit within that budget.', es: 'La marca reservó 4.200 para la activación. Equipos, cables y personal deben caber en el presupuesto.' },
    ],
    requirements: [
      { id: 'cams', label: { pt: '2 câmeras chegando no ar', en: '2 cameras on air', es: '2 cámaras en el aire' }, check: { type: 'reach', role: 'camera', min: 2 },
        hint: { pt: 'Uma PTZ no plano da ativação e uma POV no detalhe do produto.', en: 'A PTZ on the activation shot and a POV on the product detail.', es: 'Una PTZ en el plano de la activación y una POV en el detalle del producto.' } },
      { id: 'ptz', label: { pt: 'Câmera PTZ na ativação', en: 'PTZ camera at the activation', es: 'Cámara PTZ en la activación' }, check: { type: 'reach', role: 'camera-ptz', min: 1 },
        hint: { pt: 'A PTZ reposiciona o enquadramento sem ninguém trocar a câmera de lugar.', en: 'The PTZ repositions the framing without anyone moving the camera.', es: 'La PTZ reposiciona el encuadre sin que nadie mueva la cámara.' } },
      { id: 'playback', label: { pt: 'Cartela da marca no ar', en: 'Brand slate on air', es: 'Cartela de la marca en el aire' }, check: { type: 'reach', role: 'playback', min: 1 },
        hint: { pt: 'O notebook é uma fonte HDMI do switcher.', en: 'The laptop is an HDMI source for the switcher.', es: 'La notebook es una fuente HDMI del switcher.' } },
      { id: 'mics', label: { pt: 'Apresentadora e público no ar', en: 'Host and crowd on air', es: 'Presentadora y público en el aire' }, check: { type: 'reach', role: 'mic', min: 2 },
        hint: { pt: 'Lapela da apresentadora e microfone ambiente do público, cada um num canal da mesa.', en: 'Host’s lav mic and crowd ambient mic, each on a mixer channel.', es: 'Lapela de la presentadora y micrófono ambiental de la gente, cada uno en un canal de la mesa.' } },
      { id: 'amb', label: { pt: 'Reação do público no ar', en: 'Crowd reaction on air', es: 'Reacción de la gente en el aire' }, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone ambiente apontado para quem assiste à ativação.', en: 'Ambient mic pointed at the people watching the activation.', es: 'Micrófono ambiental apuntado a quienes miran la activación.' } },
      { id: 'mixer', label: { pt: 'Corte no switcher', en: 'Switching on the switcher', es: 'Corte en el switcher' }, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'O switcher junta as câmeras, a cartela e o áudio e entrega o programa ao encoder.', en: 'The switcher combines cameras, slate and audio and hands the program to the encoder.', es: 'El switcher junta cámaras, cartela y audio y entrega el programa al encoder.' } },
      { id: 'encoder', label: { pt: 'Programa indo pelo encoder separado', en: 'Program going out through the separate encoder', es: 'Programa que sale por el encoder separado' }, check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 },
        hint: { pt: 'O switcher manda o programa em HDMI para o encoder; ele sai em RJ45 para o modem 4G. Nada de rede saindo do switcher.', en: 'The switcher sends the program over HDMI to the encoder; it outputs RJ45 to the 4G modem. No network cable leaving the switcher.', es: 'El switcher envía el programa en HDMI al encoder; él sale en RJ45 al módem 4G. Nada de red saliendo del switcher.' } },
      { id: 'net4g', label: { pt: 'Transmissão saindo pelo modem 4G', en: 'Stream going out through the 4G modem', es: 'Transmisión que sale por el módem 4G' }, check: { type: 'reach', role: 'internet', min: 1 },
        hint: { pt: 'A praça não tem rede do local: o modem 4G precisa estar ligado e recebendo o cabo do encoder.', en: 'The square has no venue network: the 4G modem must be on and receiving the encoder cable.', es: 'La plaza no tiene red del local: el módem 4G debe estar encendido y recibiendo el cable del encoder.' } },
      { id: 'mv', label: { pt: 'Multiview para o operador', en: 'Multiview for the operator', es: 'Multiview para el operador' }, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor numa saída do switcher.', en: 'Connect a monitor to an output on the switcher.', es: 'Conecta un monitor a una salida del switcher.' } },
      { id: 'power', label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' }, check: { type: 'allActive' },
        hint: { pt: 'O gerador é a única fonte de energia: switcher, encoder, modem, 2 câmeras, notebook, monitor e mesa precisam estar ligados nele.', en: 'The generator is the only power source: switcher, encoder, modem, 2 cameras, laptop, monitor and mixer must be plugged into it.', es: 'El generador es la única fuente de energía: switcher, encoder, módem, 2 cámaras, notebook, monitor y mesa deben estar conectados a él.' } },
      { id: 'tripe', label: { pt: 'Um tripé por câmera', en: 'One tripod per camera', es: 'Un trípode por cámara' }, check: { type: 'perRole', role: 'tripod', per: 'camera' },
        hint: { pt: 'Duas câmeras, dois tripés.', en: 'Two cameras, two tripods.', es: 'Dos cámaras, dos trípodes.' } },
      { id: 'op', label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de switcher externo' }, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa cortar entre PTZ, POV e cartela durante a ativação.', en: 'Someone must cut between PTZ, POV and slate during the activation.', es: 'Alguien debe cortar entre PTZ, POV y cartela durante la activación.' } },
      { id: 'stream', label: { pt: 'Operador de streaming contratado', en: 'Streaming operator hired', es: 'Operador de transmisión contratado' }, check: { type: 'count', role: 'streaming-operator', min: 1 },
        hint: { pt: 'Com 4G e link instável, alguém precisa acompanhar o encoder e o bitrate.', en: 'With 4G and an unstable link, someone must watch the encoder and bitrate.', es: 'Con 4G y un enlace inestable, alguien debe vigilar el encoder y el bitrate.' } },
      { id: 'budget', label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' }, check: { type: 'budget' },
        hint: { pt: 'O gerador e o modem 4G pesam; o resto da produção é pequeno. Corte o que não entra no checklist.', en: 'The generator and 4G modem are pricey; the rest of the production is small. Cut what isn’t on the checklist.', es: 'El generador y el módem 4G pesan; el resto de la producción es pequeño. Corta lo que no está en el checklist.' } },
    ]
  },
  {
    id: 'c11-formatura-telao',
    title: { pt: 'C11 · Formatura com telão e câmera longe', en: 'C11 · Graduation with screen and remote camera', es: 'C11 · Graduación con pantalla y cámara remota' },
    chapter: { pt: 'Eventos sociais e corporativos', en: 'Social and corporate events', es: 'Eventos sociales y corporativos' },
    client: { pt: 'Faculdade São Rafael · colação de grau no teatro', en: 'São Rafael College · commencement at the theater', es: 'Facultad São Rafael · graduación en el teatro' },
    minLevel: 18,
    requires: ['c10-externa-4g'],
    budget: 5400,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-mesa-pa'],
    summary: { pt: 'Colação de grau de 2h30 no teatro, com a família na plateia. O cerimonial do teatro já mixa as falas na mesa do PA; a produtora leva três câmeras, sendo uma longe por SDI, um projetor para o telão com o programa e uma gravação em áudio separada da live.', en: 'A 2h30 graduation at the theater, with families in the audience. The theater’s crew already mixes the speeches on the PA console; the production company brings three cameras, one of them far away on SDI, a projector for the screen with the program and an audio recording separate from the stream.', es: 'Graduación de 2h30 en el teatro, con la familia en la platea. El equipo del teatro ya mezcla los discursos en la mesa del PA; la productora lleva tres cámaras, una de ellas lejos por SDI, un proyector para la pantalla con el programa y una grabación de audio separada del directo.' },
    rundown: [
      ['19:00', { pt: 'Abertura', en: 'Opening', es: 'Apertura' }, { pt: 'Hino e fala do mestre de cerimônias, com o áudio saindo do PA do teatro.', en: 'Anthem and master of ceremonies speech, with audio coming from the theatre PA.', es: 'Himno y discurso del maestro de ceremonias, con el audio saliendo del PA del teatro.' }],
      ['19:15', { pt: 'Entrada dos formandos', en: 'Graduates entering', es: 'Entrada de los graduados' }, { pt: 'A câmera POV pega o corredor da plateia; a fixa acompanha o palco.', en: 'The POV camera catches the aisle; the fixed camera follows the stage.', es: 'La POV capta el pasillo; la cámara fija sigue el escenario.' }],
      ['19:40', { pt: 'Entrega dos diplomas', en: 'Diplomas handed out', es: 'Entrega de diplomas' }, { pt: 'O operador alterna palco e plateia; o telão mostra o programa para quem está no fundo.', en: 'The operator cuts between stage and audience; the big screen shows the program to those at the back.', es: 'El operador alterna escenario y público; la pantalla grande muestra el programa a quienes están al fondo.' }],
      ['20:30', { pt: 'Discurso do orador', en: 'Guest speech', es: 'Discurso del orador' }, { pt: 'A câmera do fundo fecha no púlpito por SDI.', en: 'The camera at the back closes in on the podium over SDI.', es: 'La cámara del fondo enfoca el podio por SDI.' }],
      ['21:30', { pt: 'Saída do ar', en: 'End of stream', es: 'Fin de la transmisión' }, { pt: 'A transmissão termina e a gravação de áudio é encerrada.', en: 'The broadcast ends and the audio recording is stopped.', es: 'Termina la emisión y se detiene la grabación de audio.' }]
    ],
    notes: [
      { pt: 'O telão do teatro é um projetor: ele recebe o programa em HDMI, como uma TV de retorno, e mostra o que está no ar.', en: 'The theatre screen is a projector: it receives the program over HDMI, like a return TV, and shows what is on air.', es: 'La pantalla del teatro es un proyector: recibe el programa por HDMI, como una TV de retorno, y muestra lo que está en el aire.' },
      { pt: 'A câmera do fundo do teatro fica longe da house mix. Use a câmera mirrorless profissional com lente e leve SDI até o switcher híbrido.', en: 'The camera at the back of the theatre is far from the house mix. Use the professional mirrorless with a lens and run SDI to the hybrid switcher.', es: 'La cámara del fondo del teatro está lejos del house mix. Usa la mirrorless profesional con lente y lleva SDI al switcher híbrido.' },
      { pt: 'As falas e o hino já saem mixados da mesa do PA do teatro. Peça a saída auxiliar em XLR em vez de microfonear o palco de novo.', en: 'The speeches and anthem already leave the theatre PA console mixed. Ask for the XLR aux output instead of miking the stage again.', es: 'Los discursos y el himno salen ya mezclados de la mesa del PA del teatro. Pide la salida auxiliar en XLR en lugar de microfonear de nuevo el escenario.' },
      { pt: 'Aplausos e reações das famílias precisam entrar na live: microfone ambiente apontado para a plateia.', en: 'Applause and the families’ reactions must enter the stream: an ambient mic pointed at the audience.', es: 'Los aplausos y las reacciones de las familias deben entrar en el directo: un micrófono ambiental apuntado al público.' },
      { pt: 'A faculdade quer uma gravação em áudio da leitura dos nomes. O gravador recebe uma saída auxiliar da mesa, fora do caminho da transmissão.', en: 'The college wants an audio recording of the roll call. The recorder gets an aux output from the mixer, off the stream path.', es: 'La facultad quiere una grabación de audio de la lectura de los nombres. El grabador recibe una salida auxiliar de la mesa, fuera de la ruta de la transmisión.' },
      { pt: 'O programa vai para a internet por um encoder separado. O switcher não se liga direto na rede.', en: 'The program goes to the internet through a separate encoder. The switcher does not connect straight to the network.', es: 'El programa va a internet por un encoder separado. El switcher no se conecta directo a la red.' },
      { pt: 'Energia: 3 tomadas na house mix e 4 no palco, além do ponto de internet. Cada equipamento pega energia do lado mais próximo.', en: 'Power: 3 outlets at the house mix and 4 on stage, plus the internet drop. Each device draws power from the nearest side.', es: 'Energía: 3 tomas en el house mix y 4 en el escenario, además del punto de internet. Cada equipo toma energía del lado más cercano.' },
      { pt: 'A faculdade reservou 5.400 para a colação. Equipamentos, cabos e equipe precisam caber na verba.', en: 'The college set aside 5,400 for the commencement. Equipment, cables and crew must fit within that budget.', es: 'La facultad reservó 5.400 para la graduación. Equipos, cables y personal deben caber en el presupuesto.' },
    ],
    requirements: [
      { id: 'cams', label: { pt: '3 câmeras chegando no ar', en: '3 cameras on air', es: '3 cámaras en el aire' }, check: { type: 'reach', role: 'camera', min: 3 },
        hint: { pt: 'Uma câmera no fundo do teatro, uma fixa no palco e uma POV na plateia.', en: 'A camera at the back of the theatre, a fixed one on stage and a POV in the audience.', es: 'Una cámara al fondo del teatro, una fija en el escenario y una POV en el público.' } },
      { id: 'sdi', label: { pt: 'Câmera longe chegando por SDI', en: 'Distant camera arriving via SDI', es: 'Cámara lejana que llega por SDI' }, check: { type: 'via', role: 'camera', cable: 'sdi', min: 1 },
        hint: { pt: 'A câmera do fundo está longe da house mix: use a saída SDI da mirrorless profissional direto no switcher híbrido.', en: 'The rear camera is far from the house mix: use the professional mirrorless SDI output straight into the hybrid switcher.', es: 'La cámara del fondo está lejos de la house mix: usa la salida SDI de la mirrorless profesional directo al switcher híbrido.' } },
      { id: 'pov', label: { pt: 'Câmera POV no corredor', en: 'POV camera in the aisle', es: 'Cámara POV en el pasillo' }, check: { type: 'reach', role: 'camera-pov', min: 1 },
        hint: { pt: 'A POV compacta pega a entrada dos formandos pelo corredor da plateia.', en: 'The compact POV captures graduates entering through the audience aisle.', es: 'La POV compacta capta la entrada de los graduados por el pasillo del público.' } },
      { id: 'telao', label: { pt: 'Programa no telão do teatro', en: 'Program on the theatre screen', es: 'Programa en la pantalla del teatro' }, check: { type: 'shows', role: 'screen', source: 'mixer', min: 1 },
        hint: { pt: 'O projetor mostra o programa do corte. Ligue uma saída HDMI do switcher nele.', en: 'The projector shows the switcher program. Connect an HDMI output from the switcher to it.', es: 'El proyector muestra el programa del corte. Conecta una salida HDMI del switcher en él.' } },
      { id: 'pa', label: { pt: 'Áudio do PA do teatro no ar', en: 'Theatre PA audio on air', es: 'Audio del PA del teatro en el aire' }, check: { type: 'reach', role: 'pa-feed', min: 1 },
        hint: { pt: 'A mesa do PA já está na bancada. Leve a saída auxiliar XLR dela até a sua mesa de som.', en: 'The PA console is already on the workbench. Run its XLR aux output to your audio mixer.', es: 'La mesa del PA ya está en la bancada. Lleva su salida auxiliar XLR a tu mesa de sonido.' } },
      { id: 'amb', label: { pt: 'Aplausos da plateia no ar', en: 'Audience applause on air', es: 'Aplausos del público en el aire' }, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone condensador apontado para a plateia, entrando na sua mesa de som.', en: 'Condenser mic pointed at the audience, feeding your audio mixer.', es: 'Micrófono de condensador apuntado al público, que entra en tu mesa de sonido.' } },
      { id: 'rec-audio', label: { pt: 'Gravação em áudio da cerimônia', en: 'Audio recording of the ceremony', es: 'Grabación de audio de la ceremonia' }, check: { type: 'fed', role: 'audio-recorder', min: 1 },
        hint: { pt: 'O gravador recebe som que saiu de um microfone passando pela sua mesa. Grave a mixagem, não uma entrada isolada.', en: 'The recorder receives sound from a microphone through your mixer. Record the mix, not an isolated input.', es: 'El grabador recibe sonido que salió de un micrófono pasando por tu mesa. Graba la mezcla, no una entrada aislada.' } },
      { id: 'mixer', label: { pt: 'Corte no switcher', en: 'Switching on the switcher', es: 'Corte en el switcher' }, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'O switcher junta as três câmeras e o áudio da mesa e manda o programa para o telão e o encoder.', en: 'The switcher combines the three cameras and mixer audio and sends the program to the big screen and encoder.', es: 'El switcher junta las tres cámaras y el audio de la mesa y envía el programa a la pantalla grande y al encoder.' } },
      { id: 'encoder', label: { pt: 'Programa indo pelo encoder separado', en: 'Program going out through the separate encoder', es: 'Programa que sale por el encoder separado' }, check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 },
        hint: { pt: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.', en: 'The switcher sends the program over HDMI to the encoder; only the encoder goes to the internet.', es: 'El switcher envía el programa en HDMI al encoder; solo el encoder va a internet.' } },
      { id: 'mv', label: { pt: 'Multiview para o operador', en: 'Multiview for the operator', es: 'Multiview para el operador' }, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor numa saída do switcher para acompanhar palco, plateia e fundo.', en: 'Connect a monitor to an output on the switcher to follow stage, audience and rear.', es: 'Conecta un monitor a una salida del switcher para seguir escenario, público y fondo.' } },
      { id: 'power', label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' }, check: { type: 'allActive' },
        hint: { pt: 'House mix: switcher, encoder, monitor, mesa e gravador. Palco: 3 câmeras e o projetor.', en: 'house mix: switcher, encoder, monitor, mixer and recorder. Stage: 3 cameras and the projector.', es: 'house mix: switcher, encoder, monitor, mesa y grabador. Escenario: 3 cámaras y el proyector.' } },
      { id: 'tripe', label: { pt: 'Um tripé por câmera', en: 'One tripod per camera', es: 'Un trípode por cámara' }, check: { type: 'perRole', role: 'tripod', per: 'camera' },
        hint: { pt: 'A cerimônia é longa: um apoio por câmera.', en: 'The ceremony is long: one support per camera.', es: 'La ceremonia es larga: un soporte por cámara.' } },
      { id: 'op', label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de switcher externo' }, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa alternar palco, plateia e fundo durante a chamada dos nomes.', en: 'Someone must switch between stage, audience and rear camera during the roll call.', es: 'Alguien debe alternar escenario, público y fondo durante la lectura de los nombres.' } },
      { id: 'audio', label: { pt: 'Técnico de áudio contratado', en: 'Audio technician hired', es: 'Técnico de audio contratado' }, check: { type: 'count', role: 'audio-tech', min: 1 },
        hint: { pt: 'PA, ambiente, gravação e retorno: alguém precisa cuidar do áudio e conferir se a gravação está rodando.', en: 'PA, ambience, recording and return: someone must handle audio and check the recording is running.', es: 'PA, ambiente, grabación y retorno: alguien debe cuidar el audio y comprobar que la grabación esté en marcha.' } },
      { id: 'budget', label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' }, check: { type: 'budget' },
        hint: { pt: 'Você não paga pelos microfones do palco (o PA do teatro entrega). Gaste em câmeras, telão e gravação.', en: 'You don’t pay for stage mics (the theatre PA provides them). Spend on cameras, big screen and recording.', es: 'No pagas los micrófonos del escenario (los da el PA del teatro). Gasta en cámaras, pantalla grande y grabación.' } },
    ]
  },
  {
    id: 'c12-podcast-ifb',
    title: { pt: 'C12 · Podcast de estúdio com IFB e gravação', en: 'C12 · Studio podcast with IFB and recording', es: 'C12 · Podcast de estudio con IFB y grabación' },
    chapter: { pt: 'Pequenas produções', en: 'Small productions', es: 'Producciones pequeñas' },
    client: { pt: 'Canal PodCasters · episódio com convidado', en: 'PodCasters Channel · episode with a guest', es: 'Canal PodCasters · episodio con invitado' },
    minLevel: 20,
    requires: ['c11-formatura-telao'],
    budget: 4400,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: { pt: 'Episódio de podcast de 1h30 com apresentador, convidado e um produtor na mesa. Duas câmeras, três microfones, retorno IFB no ouvido do apresentador, fones para os outros dois e gravação em áudio separada da live.', en: 'A 1h30 podcast episode with a host, a guest and a producer at the table. Two cameras, three microphones, an IFB return in the host’s ear, headphones for the other two and an audio recording separate from the stream.', es: 'Episodio de podcast de 1h30 con presentador, invitado y un productor en la mesa. Dos cámaras, tres micrófonos, retorno IFB en el oído del presentador, auriculares para los otros dos y grabación de audio separada del directo.' },
    rundown: [
      ['19:00', { pt: 'Abertura', en: 'Opening', es: 'Apertura' }, { pt: 'Vinheta do programa rodando do próprio switcher com encoder integrado.', en: 'Show ident running from the switcher with a built-in encoder.', es: 'Vineta del programa saliendo del switcher con encoder integrado.' }],
      ['19:02', { pt: 'Apresentação', en: 'Introductions', es: 'Presentación' }, { pt: 'O apresentador e o convidado se apresentam; a PTZ fecha em quem fala e a POV pega o plano da mesa.', en: 'The host and the guest introduce themselves; the PTZ closes in on whoever speaks and the POV takes the panel shot.', es: 'El presentador y el invitado se presentan; la PTZ enfoca a quien habla y la POV toma el plano de la mesa.' }],
      ['19:10', { pt: 'Bloco principal', en: 'Main segment', es: 'Bloque principal' }, { pt: 'Conversa de 1 hora com três canais abertos e retorno nos fones.', en: 'One hour of conversation with three open channels and return in the earpieces.', es: 'Una hora de conversación con tres canales abiertos y retorno en los auriculares.' }],
      ['20:10', { pt: 'Perguntas', en: 'Questions', es: 'Preguntas' }, { pt: 'O produtor lê as perguntas do chat e o convidado responde.', en: 'The producer reads chat questions and the guest answers.', es: 'El productor lee las preguntas del chat y el invitado responde.' }],
      ['20:25', { pt: 'Encerramento', en: 'Closing', es: 'Cierre' }, { pt: 'Despedida, cartela final e fim da live; a gravação de áudio é encerrada.', en: 'Goodbyes, end card and end of the stream; the audio recording is stopped.', es: 'Despedida, placa final y fin de la transmisión; se detiene la grabación de audio.' }]
    ],
    notes: [
      { pt: 'O apresentador acompanha o programa pelo IFB: a mesa manda uma saída auxiliar para a estação, que transmite por RF para o receptor de cinto. Assim ele ouve o programa sem tirar o olho da câmera.', en: 'The host follows the program through the IFB: the console sends an aux output to the station, which transmits over RF to the beltpack receiver. That way he hears the program without taking his eyes off the camera.', es: 'El presentador sigue el programa por el IFB: la mesa envía una salida auxiliar a la estación, que transmite por RF al receptor de cinturón. Así oye el programa sin quitar la vista de la cámara.' },
      { pt: 'O convidado e o produtor usam fones com fio ligados no amplificador de rack. O retorno sai de outra saída auxiliar da mesa.', en: 'The guest and the producer use wired headphones connected to the rack amp. The return comes from another aux output of the console.', es: 'El invitado y el productor usan auriculares con cable conectados al amplificador de rack. El retorno sale de otra salida auxiliar de la mesa.' },
      { pt: 'São três microfones: lapela no apresentador, lapela no convidado e headset no produtor. Cada um num canal da mesa digital.', en: 'There are three microphones: a lav on the host, a lav on the guest and a headset on the producer. Each takes a channel on the digital console.', es: 'Hay tres micrófonos: una lapela en el presentador, otra en el invitado y un headset en el productor. Cada uno en un canal de la mesa digital.' },
      { pt: 'O episódio é gravado em áudio separado da live: mais uma saída da mesa alimenta o gravador.', en: 'The episode is recorded as audio separate from the stream: one more console output feeds the recorder.', es: 'El episodio se graba en audio separado del directo: otra salida de la mesa alimenta la grabadora.' },
      { pt: 'O switcher desta fase já tem encoder integrado e vai direto para a internet. Para um episódio pequeno, isso evita um equipamento a mais.', en: 'This phase’s switcher has a built-in encoder and goes straight to the internet. For a small episode, that avoids an extra device.', es: 'El switcher de esta fase ya tiene encoder integrado y va directo a internet. Para un episodio pequeño, evita un equipo más.' },
      { pt: 'O estúdio libera 3 tomadas e um ponto de internet. São 8 equipamentos na energia: duas réguas e uma tomada direta resolvem.', en: 'The studio provides 3 outlets and one internet drop. Eight devices need power: two power strips and one direct outlet are enough.', es: 'El estudio ofrece 3 tomas y un punto de internet. Ocho equipos necesitan energía: dos regletas y una toma directa bastan.' },
      { pt: 'A rede paga 4.400 pelo episódio. Equipamentos, cabos e equipe precisam caber na verba.', en: 'The network pays 4,400 for the episode. Equipment, cables and crew must fit within that budget.', es: 'La red paga 4.400 por el episodio. Equipos, cables y personal deben caber en el presupuesto.' },
    ],
    requirements: [
      { id: 'cams', label: { pt: '2 câmeras chegando no ar', en: '2 cameras on air', es: '2 cámaras en el aire' }, check: { type: 'reach', role: 'camera', min: 2 },
        hint: { pt: 'Uma PTZ no close de quem fala e uma POV no plano da mesa; as duas entram no switcher.', en: 'A PTZ on the speaker’s close-up and a POV on the panel shot; both enter the switcher.', es: 'Una PTZ en el primer plano de quien habla y una POV en el plano de la mesa; ambas entran en el switcher.' } },
      { id: 'ptz', label: { pt: 'Câmera PTZ na mesa', en: 'PTZ camera on the panel', es: 'Cámara PTZ en la mesa' }, check: { type: 'reach', role: 'camera-ptz', min: 1 },
        hint: { pt: 'A PTZ cobre o close sem ocupar um cinegrafista.', en: 'The PTZ covers the close-up without tying up an operator.', es: 'La PTZ cubre el primer plano sin ocupar un camarógrafo.' } },
      { id: 'mics', label: { pt: '3 microfones no ar', en: '3 microphones on air', es: '3 micrófonos en el aire' }, check: { type: 'reach', role: 'mic', min: 3 },
        hint: { pt: 'Apresentador, convidado e produtor: três microfones chegando na transmissão.', en: 'Host, guest and producer: three microphones reaching the stream.', es: 'Presentador, invitado y productor: tres micrófonos que llegan a la transmisión.' } },
      { id: 'lapel', label: { pt: '2 lapelas no ar', en: '2 lav mics on air', es: '2 micros de lapela en el aire' }, check: { type: 'reach', role: 'mic-lapel', min: 2 },
        hint: { pt: 'Uma lapela no apresentador e outra no convidado, cada uma num canal da mesa.', en: 'A lav mic on the presenter and another on the guest, each on a mixer channel.', es: 'Una lapela en el presentador y otra en el invitado, cada una en un canal de la mesa.' } },
      { id: 'mic-headset', label: { pt: 'Headset do produtor no ar', en: 'Producer’s headset on air', es: 'Headset del productor en el aire' }, check: { type: 'reach', role: 'mic-headset', min: 1 },
        hint: { pt: 'O produtor digita e fala ao mesmo tempo: headset deixa as mãos livres.', en: 'The producer types and talks at once: the headset leaves hands free.', es: 'El productor escribe y habla a la vez: el headset deja las manos libres.' } },
      { id: 'returns', label: { pt: 'Retorno nos 3 fones', en: 'Return in the 3 earpieces', es: 'Retorno en los 3 auriculares' }, check: { type: 'fed', role: 'headphone', min: 3 },
        hint: { pt: 'O IFB leva o programa ao ouvido do apresentador; o amplificador de rack alimenta os outros dois fones. Todos precisam receber som de microfone.', en: 'The IFB carries the program to the presenter’s ear; the rack amp feeds the other two earpieces. All must receive mic audio.', es: 'El IFB lleva el programa al oído del presentador; el amplificador de rack alimenta los otros dos auriculares. Todos deben recibir audio de micrófono.' } },
      { id: 'rec-audio', label: { pt: 'Gravação em áudio do episódio', en: 'Audio recording of the episode', es: 'Grabación de audio del episodio' }, check: { type: 'fed', role: 'audio-recorder', min: 1 },
        hint: { pt: 'O gravador recebe uma saída da mesa, fora do caminho da live. Gravar a mixagem, não uma câmera isolada.', en: 'The recorder gets an output from the mixer, off the stream path. Record the mix, not an isolated camera.', es: 'El grabador recibe una salida de la mesa, fuera de la ruta de la transmisión. Graba la mezcla, no una cámara aislada.' } },
      { id: 'mixer', label: { pt: 'Corte no switcher', en: 'Switching on the switcher', es: 'Corte en el switcher' }, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'O switcher com encoder integrado junta as câmeras e o áudio e transmite pela rede.', en: 'The switcher with a built-in encoder combines cameras and audio and streams over the network.', es: 'El switcher con encoder integrado junta cámaras y audio y transmite por la red.' } },
      { id: 'mv', label: { pt: 'Monitor para o operador', en: 'Monitor for the operator', es: 'Monitor para el operador' }, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor na saída HDMI do switcher.', en: 'Connect a monitor to the switcher’s HDMI output.', es: 'Conecta un monitor a la salida HDMI del switcher.' } },
      { id: 'power', label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' }, check: { type: 'allActive' },
        hint: { pt: 'Switcher, 2 câmeras, monitor, mesa, IFB, amplificador e gravador pedem energia.', en: 'Switcher, 2 cameras, monitor, mixer, IFB, amp and recorder need power.', es: 'Switcher, 2 cámaras, monitor, mesa, IFB, amplificador y grabador necesitan energía.' } },
      { id: 'tripe', label: { pt: 'Um tripé por câmera', en: 'One tripod per camera', es: 'Un trípode por cámara' }, check: { type: 'perRole', role: 'tripod', per: 'camera' },
        hint: { pt: 'Duas câmeras, dois tripés.', en: 'Two cameras, two tripods.', es: 'Dos cámaras, dos trípodes.' } },
      { id: 'op', label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de switcher externo' }, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa escolher quem está no ar durante a conversa.', en: 'Someone must choose who is on air during the conversation.', es: 'Alguien debe elegir quién está en el aire durante la conversación.' } },
      { id: 'audio', label: { pt: 'Técnico de áudio contratado', en: 'Audio technician hired', es: 'Técnico de audio contratado' }, check: { type: 'count', role: 'audio-tech', min: 1 },
        hint: { pt: 'Três microfones, IFB, dois fones e gravação: o áudio precisa de alguém dedicado.', en: 'Three mics, IFB, two earpieces and recording: audio needs a dedicated person.', es: 'Tres micrófonos, IFB, dos auriculares y grabación: el audio necesita una persona dedicada.' } },
      { id: 'budget', label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' }, check: { type: 'budget' },
        hint: { pt: 'A mesa digital de 16 canais resolve os três microfones e as quatro saídas sem distribuidor extra.', en: 'The 16-channel digital console handles the three mics and four outputs without an extra distributor.', es: 'La mesa digital de 16 canales resuelve los tres micrófonos y las cuatro salidas sin distribuidor extra.' } },
    ]
  },
];

// O motor (engine/graph.js) monta avisos com `${label}`; o rótulo em pt é devolvido
// por toString não enumerável, sem alterar as chaves { pt, en, es } usadas por tx().
const ptText = function () { return this.pt; };
for (const b of CAMPAIGN_C10_C12) for (const r of b.requirements) {
  Object.defineProperty(r.label, 'toString', { value: ptText });
}

// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C10_C12 = {
  "c10-externa-4g": {
    "cams": "C10 · ",
    "encoder": "C10 · ",
    "mv": "C10 · ",
    "power": "C10 · ",
    "tripe": "C10 · ",
    "op": "C10 · ",
    "budget": "C10 · "
  },
  "c11-formatura-telao": {
    "cams": "C11 · ",
    "pa": "C11 · ",
    "amb": "C11 · ",
    "rec-audio": "C11 · ",
    "mixer": "C11 · ",
    "encoder": "C11 · ",
    "mv": "C11 · ",
    "power": "C11 · ",
    "tripe": "C11 · ",
    "op": "C11 · ",
    "audio": "C11 · ",
    "budget": "C11 · "
  },
  "c12-podcast-ifb": {
    "cams": "C12 · ",
    "ptz": "C12 · ",
    "mics": "C12 · ",
    "returns": "C12 · ",
    "rec-audio": "C12 · ",
    "mixer": "C12 · ",
    "mv": "C12 · ",
    "power": "C12 · ",
    "tripe": "C12 · ",
    "op": "C12 · ",
    "audio": "C12 · ",
    "budget": "C12 · "
  }
};
for (const phase of CAMPAIGN_C10_C12) {
  const prefixes = LABEL_PREFIXES_C10_C12[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
