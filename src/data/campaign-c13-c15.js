// Campanha C13–C15 isolada: derivada de eddy/homologacao-expansao (campaign4.js).
// Módulo autônomo: NÃO registra em BRIEFINGS nem altera fases existentes; o coordenador integra depois.
// Títulos, cliente, resumo, capítulo e rótulos/dicas vêm dos dicionários oficiais phases-en/es e
// requirements-en/es; roteiro e notas seguem a mesma edição das três línguas. Valores de verba ficam
// só em budget (nunca no texto). Nenhuma especificação nova foi inventada.
export const CAMPAIGN_C13_C15 = [
  {
    id: 'c13-documentario-campo',
    title: { pt: 'C13 · Documentário e entrevista em externa', en: 'C13 · Documentary and field interview', es: 'C13 · Documental y entrevista de campo' },
    chapter: { pt: 'Televisão', en: 'Television', es: 'Televisión' },
    client: { pt: 'Produtora Olhar Nômade · documentário de campo', en: 'Olhar Nômade production company · field documentary', es: 'Productora Olhar Nômade · documental de campo' },
    minLevel: 20,
    requires: [
      'c12-podcast-ifb'
    ],
    budget: 4200,
    stars: {
      efficiency: 1.05,
      mistakes: 0
    },
    venue: [
      'local-tomada',
      'local-internet'
    ],
    summary: { pt: 'Diária de documentário numa comunidade rural: entrevista sentada e caminhadas com a personagem. Duas câmeras pequenas, sendo uma mirrorless presa no gimbal, microfone shotgun na varanda, monitor de campo e uma gravação de backup da câmera principal. A equipe vai leve: o corte e a transmissão saem de um notebook de produção.', en: 'A documentary shoot day in a rural community: a seated interview and walks with the subject. Two small cameras, one mirrorless on a gimbal, a shotgun microphone on the porch, a field monitor and a backup recording from the main camera. The crew travels light: switching and streaming come from a production laptop.', es: 'Jornada de documental en una comunidad rural: entrevista sentada y caminatas con la protagonista. Dos cámaras pequeñas, una mirrorless montada en el gimbal, micrófono shotgun en la terraza, monitor de campo y una grabación de respaldo de la cámara principal. El equipo viaja ligero: el corte y la transmisión salen de una notebook de producción.' },
    rundown: [
      [
        '08:00',
        { pt: 'Chegada', en: 'Arrival', es: 'Llegada' },
        { pt: 'Equipe monta o set na varanda, confere baterias e o monitor de campo.', en: 'The crew sets up on the porch and checks batteries and the field monitor.', es: 'El equipo monta el set en la terraza y revisa las baterías y el monitor de campo.' }
      ],
      [
        '08:30',
        { pt: 'Entrevista', en: 'Interview', es: 'Entrevista' },
        { pt: 'A personagem fala sentada; o shotgun pega a voz e a mirrorless mantém o plano médio.', en: 'The subject speaks sitting down; the shotgun picks up the voice and the mirrorless holds the medium shot.', es: 'La protagonista habla sentada; el shotgun capta la voz y la mirrorless mantiene el plano medio.' }
      ],
      [
        '09:30',
        { pt: 'Caminhada', en: 'Walk', es: 'Caminata' },
        { pt: 'A câmera vai no gimbal acompanhando a personagem pelo terreno.', en: 'The camera rides on the gimbal following the subject across the terrain.', es: 'La cámara va en el gimbal siguiendo a la protagonista por el terreno.' }
      ],
      [
        '10:30',
        { pt: 'Cenas de apoio', en: 'Cutaway shots', es: 'Planos de apoyo' },
        { pt: 'Detalhes das mãos e do ambiente, com a segunda câmera em plano fechado.', en: 'Details of the hands and the surroundings, with the second camera on a close-up.', es: 'Detalles de las manos y del entorno, con la segunda cámara en primer plano.' }
      ],
      [
        '11:00',
        { pt: 'Saída do ar', en: 'Wrap', es: 'Fin de la transmisión' },
        { pt: 'Entrevista encerrada, backup conferido e equipamento guardado.', en: 'Interview finished, backup checked and gear packed away.', es: 'Entrevista terminada, respaldo revisado y equipo guardado.' }
      ]
    ],
    notes: [
      { pt: 'A câmera mirrorless profissional sai em SDI. Uma captura SDI→USB leva a imagem até o notebook de produção sem placa PCIe.', en: 'The professional mirrorless camera outputs SDI. An SDI→USB capture device brings the image to the production laptop without a PCIe card.', es: 'La cámara mirrorless profesional sale por SDI. Una capturadora SDI→USB lleva la imagen a la notebook de producción sin tarjeta PCIe.' },
      { pt: 'A mesma câmera tem saída HDMI livre: use no gravador SDI/HDMI como backup da entrevista, fora do caminho da live.', en: 'The same camera has a free HDMI output: use it on the SDI/HDMI recorder as a backup of the interview, off the stream path.', es: 'La misma cámara tiene una salida HDMI libre: úsala en el grabador SDI/HDMI como respaldo de la entrevista, fuera de la ruta del directo.' },
      { pt: 'O shotgun não transmite sozinho: entra numa interface de áudio de 2 canais, que manda o áudio por USB para o notebook.', en: 'The shotgun does not stream on its own: it goes into a 2-channel audio interface, which sends audio over USB to the laptop.', es: 'El shotgun no transmite por sí solo: entra en una interfaz de audio de 2 canales, que envía el audio por USB a la notebook.' },
      { pt: 'O monitor de campo funciona a pilha e recebe uma cópia do programa pelo distribuidor HDMI. Ele não precisa de tomada.', en: 'The field monitor runs on battery and receives a copy of the program from the HDMI distributor. It does not need an outlet.', es: 'El monitor de campo funciona con pila y recibe una copia del programa por el distribuidor HDMI. No necesita enchufe.' },
      { pt: 'O notebook de produção já tem encoder integrado e sai em RJ45 para a internet do local. Não compre um encoder separado para esta diária.', en: 'The production laptop already has a built-in encoder and outputs RJ45 to the venue internet. Do not buy a separate encoder for this shoot day.', es: 'La notebook de producción ya tiene encoder integrado y sale por RJ45 a internet del lugar. No compres un encoder separado para esta jornada.' },
      { pt: 'São 6 equipamentos na energia e o local libera 3 tomadas: uma régua resolve os três equipamentos extras.', en: 'Six devices need power and the venue provides 3 outlets: one power strip covers the three extra devices.', es: 'Seis equipos necesitan energía y el local ofrece 3 enchufes: una regleta cubre los tres equipos extra.' },
      { pt: 'A produtora reservou verba para a diária. Cabos, equipamentos e equipe precisam caber na verba.', en: 'The production company set aside a budget for the shoot day. Cables, equipment and crew must fit within it.', es: 'La productora reservó un presupuesto para la jornada. Los cables, equipos y el personal deben caber en él.' }
    ],
    requirements: [
      {
        id: 'cams',
        label: { pt: '2 câmeras chegando no ar', en: '2 cameras on air', es: '2 cámaras en el aire' },
        check: {
          type: 'reach',
          role: 'camera',
          min: 2
        },
        hint: { pt: 'A mirrorless é a câmera principal do documentário. Leve o SDI dela até a captura e o USB até o notebook.', en: 'The mirrorless is the documentary\'s main camera. Run its SDI to the capture device and USB to the laptop.', es: 'La mirrorless es la cámara principal del documental. Lleva su SDI a la captura y el USB a la notebook.' }
      },
      {
        id: 'mirrorless',
        label: { pt: 'Câmera mirrorless na entrevista', en: 'Mirrorless camera on the interview', es: 'Cámara mirrorless en la entrevista' },
        check: {
          type: 'reach',
          role: 'camera-mirrorless',
          min: 1
        },
        hint: { pt: 'A mirrorless profissional aceita lente e tem saída SDI para a captura. Não esqueça de encaixar a lente.', en: 'The professional mirrorless takes a lens and has SDI output for capture. Don\'t forget to attach the lens.', es: 'La mirrorless profesional acepta lente y tiene salida SDI para la captura. No olvides colocar la lente.' }
      },
      {
        id: 'sdi',
        label: { pt: 'Câmera chegando por SDI', en: 'Camera arriving via SDI', es: 'Cámara que llega por SDI' },
        check: {
          type: 'via',
          role: 'camera',
          cable: 'sdi',
          min: 1
        },
        hint: { pt: 'Use a saída SDI da mirrorless para a captura SDI→USB. HDMI direto no notebook não teria entrada.', en: 'Use the mirrorless\'s SDI output for the SDI→USB capture. HDMI straight to the laptop wouldn\'t have an input.', es: 'Usa la salida SDI de la mirrorless para la captura SDI→USB. HDMI directo a la notebook no tendría entrada.' }
      },
      {
        id: 'shotgun',
        label: { pt: 'Shotgun da entrevista no ar', en: 'Interview shotgun on air', es: 'Shotgun de la entrevista en el aire' },
        check: {
          type: 'reach',
          role: 'mic-shotgun',
          min: 1
        },
        hint: { pt: 'O shotgun vai num canal da interface de áudio; a interface entra por USB no notebook.', en: 'The shotgun goes into a channel on the audio interface; the interface connects over USB to the laptop.', es: 'El shotgun entra en un canal de la interfaz de audio; la interfaz entra por USB a la notebook.' }
      },
      {
        id: 'mics',
        label: { pt: 'Microfone no ar', en: 'Microphone on air', es: 'Micrófono en el aire' },
        check: {
          type: 'reach',
          role: 'mic',
          min: 1
        },
        hint: { pt: 'A voz da personagem precisa chegar ao notebook e seguir para a transmissão.', en: 'The character\'s voice must reach the laptop and then the stream.', es: 'La voz del personaje debe llegar a la notebook y seguir hacia la transmisión.' }
      },
      {
        id: 'backup',
        label: { pt: 'Backup da câmera no gravador', en: 'Camera backup on the recorder', es: 'Respaldo de la cámara en el grabador' },
        check: {
          type: 'shows',
          role: 'recorder',
          source: 'camera',
          min: 1
        },
        hint: { pt: 'Ligue a saída HDMI livre da mirrorless no gravador SDI/HDMI. A gravação fica fora do caminho da live.', en: 'Connect the mirrorless\'s free HDMI output to the SDI/HDMI recorder. The recording sits off the stream path.', es: 'Conecta la salida HDMI libre de la mirrorless al grabador SDI/HDMI. La grabación queda fuera de la ruta de la transmisión.' }
      },
      {
        id: 'monitor',
        label: { pt: 'Monitor de campo com o programa', en: 'Field monitor showing the program', es: 'Monitor de campo que muestra el programa' },
        check: {
          type: 'shows',
          role: 'monitor',
          source: 'mixer',
          min: 1
        },
        hint: { pt: 'O notebook manda o programa para o distribuidor HDMI, que alimenta o monitor de campo. Ligue a pilha no monitor.', en: 'The laptop sends the program to the HDMI distributor, which feeds the field monitor. Attach the battery to the monitor.', es: 'La notebook envía el programa al distribuidor HDMI, que alimenta el monitor de campo. Coloca la pila en el monitor.' }
      },
      {
        id: 'mixer',
        label: { pt: 'Corte no notebook de produção', en: 'Switching on the production laptop', es: 'Corte en la notebook de producción' },
        check: {
          type: 'reach',
          role: 'mixer',
          min: 1
        },
        hint: { pt: 'O notebook junta a câmera e o áudio e transmite pela rede.', en: 'The laptop combines the camera and audio and streams over the network.', es: 'La notebook junta la cámara y el audio y transmite por la red.' }
      },
      {
        id: 'encoder',
        label: { pt: 'Programa saindo pelo encoder', en: 'Program output through the encoder', es: 'Programa que sale por el encoder' },
        check: {
          type: 'through',
          role: 'mixer',
          via: 'encoder',
          min: 1
        },
        hint: { pt: 'O notebook entrega o programa ao encoder HDMI, e só o encoder vai para a internet. Nada de rede saindo do notebook.', en: 'The laptop hands the program to the HDMI encoder, and only the encoder goes to the internet. No network cable from the laptop.', es: 'La notebook entrega el programa al encoder HDMI, y solo el encoder va a internet. Nada de red saliendo de la notebook.' }
      },
      {
        id: 'power',
        label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' },
        check: {
          type: 'allActive'
        },
        hint: { pt: 'Notebook, câmera, gravador, interface, distribuidor e encoder pedem energia; o monitor de campo pede pilha.', en: 'Laptop, camera, recorder, interface, distributor and encoder need power; the field monitor needs a battery.', es: 'Notebook, cámara, grabador, interfaz, distribuidor y encoder necesitan energía; el monitor de campo necesita pila.' }
      },
      {
        id: 'tripe',
        label: { pt: 'Um apoio por câmera', en: 'One support per camera', es: 'Un soporte por cámara' },
        check: {
          type: 'perRole',
          role: 'tripod',
          per: 'camera'
        },
        hint: { pt: 'A câmera passa boa parte da diária no gimbal, que conta como apoio de câmera.', en: 'The camera spends much of the day on a gimbal, which counts as camera support.', es: 'La cámara pasa gran parte del día en un gimbal, que cuenta como soporte de cámara.' }
      },
      {
        id: 'op',
        label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de switcher externo' },
        check: {
          type: 'count',
          role: 'operator',
          min: 1
        },
        hint: { pt: 'Alguém precisa acompanhar a entrevista e cortar para a caminhada.', en: 'Someone must follow the interview and cut to the walk.', es: 'Alguien debe seguir la entrevista y cortar a la caminata.' }
      },
      {
        id: 'camera-op',
        label: { pt: 'Cinegrafista contratado', en: 'Camera operator hired', es: 'Camarógrafo contratado' },
        check: {
          type: 'count',
          role: 'camera-operator',
          min: 1
        },
        hint: { pt: 'O gimbal precisa de alguém operando, não fica sozinho.', en: 'The gimbal needs someone operating it; it doesn\'t run itself.', es: 'El gimbal necesita alguien que lo opere; no funciona solo.' }
      },
      {
        id: 'audio',
        label: { pt: 'Técnico de áudio contratado', en: 'Audio technician hired', es: 'Técnico de audio contratado' },
        check: {
          type: 'count',
          role: 'audio-tech',
          min: 1
        },
        hint: { pt: 'Shotgun, interface e backup de áudio: alguém precisa conferir o ganho em externa.', en: 'Shotgun, interface and audio backup: someone must check gain on location.', es: 'Shotgun, interfaz y respaldo de audio: alguien debe comprobar la ganancia en exteriores.' }
      },
      {
        id: 'budget',
        label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' },
        check: {
          type: 'budget'
        },
        hint: { pt: 'A diária é pequena: use o notebook com encoder integrado e uma captura USB em vez de placas PCIe.', en: 'The day rate is tight: use the laptop with a built-in encoder and a USB capture instead of PCIe cards.', es: 'La tarifa diaria es ajustada: usa la notebook con encoder integrado y una captura USB en lugar de tarjetas PCIe.' }
      }
    ]
  },
  {
    id: 'c14-cozinha-ao-vivo',
    title: { pt: 'C14 · Cozinha ao vivo com câmera suspensa', en: 'C14 · Live cooking with an overhead camera', es: 'C14 · Cocina en vivo con cámara suspendida' },
    chapter: { pt: 'Televisão', en: 'Television', es: 'Televisión' },
    client: { pt: 'Canal Sabor em Casa · programa ao vivo', en: 'Sabor em Casa channel · live show', es: 'Canal Sabor em Casa · programa en vivo' },
    minLevel: 21,
    requires: [
      'c13-documentario-campo'
    ],
    budget: 7000,
    stars: {
      efficiency: 1.05,
      mistakes: 0
    },
    venue: [
      'local-tomada',
      'local-tomada-palco',
      'local-internet'
    ],
    summary: { pt: 'Programa de culinária de 1h30, ao vivo do estúdio-cozinha. Uma câmera PTZ no plano geral, uma mirrorless no close do prato e uma POV suspensa no slider olhando a bancada. O chef e a convidada usam lapela e headset, o shotgun pega o som da panela, e o programa roda receitas do servidor de playback com o GC mostrando o nome do prato.', en: 'A 1h30 cooking show, live from the studio kitchen. A PTZ camera on the wide shot, a mirrorless on the plated dish and a suspended POV on the slider looking at the counter. The chef and the guest wear lavalier and headset, the shotgun picks up the pan, and the show runs recipes from the playback server with the CG showing the dish name.', es: 'Programa de cocina de 1h30, en vivo desde el estudio-cocina. Una cámara PTZ en el plano general, una mirrorless en el primer plano del plato y una POV suspendida en el slider mirando la mesada. El chef y la invitada usan solapa y headset, el shotgun capta el sonido de la olla y el programa pasa recetas del servidor de playback con el GC mostrando el nombre del plato.' },
    rundown: [
      [
        '18:00',
        { pt: 'Abertura', en: 'Opening', es: 'Apertura' },
        { pt: 'Vinheta de receita do servidor de playback e o nome do prato no GC.', en: 'Recipe stinger from the playback server and the dish name on the CG.', es: 'Cortinilla de receta desde el servidor de playback y el nombre del plato en el GC.' }
      ],
      [
        '18:05',
        { pt: 'Mise en place', en: 'Mise en place', es: 'Mise en place' },
        { pt: 'A PTZ abre o plano da cozinha e a POV suspensa mostra os ingredientes na bancada.', en: 'The PTZ opens on the kitchen and the suspended POV shows the ingredients on the counter.', es: 'La PTZ abre el plano de la cocina y la POV suspendida muestra los ingredientes en la mesada.' }
      ],
      [
        '18:25',
        { pt: 'Preparo', en: 'Preparation', es: 'Preparación' },
        { pt: 'O chef narra e a convidada responde; o operador alterna close e plano geral.', en: 'The chef narrates and the guest replies; the operator cuts between close-up and wide shot.', es: 'El chef narra y la invitada responde; el operador alterna primer plano y plano general.' }
      ],
      [
        '19:10',
        { pt: 'Finalização', en: 'Finishing', es: 'Finalización' },
        { pt: 'O prato pronto entra em close; o GC troca o nome da receita.', en: 'The finished dish goes to close-up; the CG changes the recipe name.', es: 'El plato terminado pasa a primer plano; el GC cambia el nombre de la receta.' }
      ],
      [
        '19:30',
        { pt: 'Despedida', en: 'Sign-off', es: 'Despedida' },
        { pt: 'Degustação, cartela final e saída do ar.', en: 'Tasting, end card and off air.', es: 'Degustación, placa final y fin de la transmisión.' }
      ]
    ],
    notes: [
      { pt: 'A POV fica suspensa no slider sobre a bancada: é ela que mostra a panela e o prato por cima, sem ocupar o plano do chef.', en: 'The POV hangs from the slider over the counter: it shows the pot and the dish from above without taking up the chef’s shot.', es: 'La POV cuelga del slider sobre la mesada: muestra la olla y el plato desde arriba sin ocupar el plano del chef.' },
      { pt: 'São três fontes HDMI no corte: PTZ, mirrorless e POV. A mesa de 12 entradas HDMI sobra para o playback e o GC.', en: 'There are three HDMI sources at the switcher: PTZ, mirrorless and POV. The 12-input HDMI switcher has room left for playback and the CG.', es: 'Hay tres fuentes HDMI en el corte: PTZ, mirrorless y POV. El switcher HDMI de 12 entradas deja espacio para el playback y el GC.' },
      { pt: 'O servidor de playback roda as vinhetas de receita; o GC gera o nome do prato e a lista de ingredientes. Os dois entram como fontes HDMI.', en: 'The playback server runs the recipe stingers; the CG creates the dish name and the ingredient list. Both come in as HDMI sources.', es: 'El servidor de playback reproduce las cortinillas de recetas; el GC genera el nombre del plato y la lista de ingredientes. Ambos entran como fuentes HDMI.' },
      { pt: 'O áudio tem quatro canais: lapela do chef, headset da convidada, shotgun para o som da panela e ambiente para a cozinha. Todos vão para a mesa digital de 12 canais.', en: 'Audio has four channels: the chef’s lav, the guest’s headset, a shotgun for the pan and an ambient mic for the kitchen. All go to the 12-channel digital console.', es: 'El audio tiene cuatro canales: la lapela del chef, el headset de la invitada, un shotgun para la olla y un micrófono ambiental para la cocina. Todos van a la mesa digital de 12 canales.' },
      { pt: 'A saída master da mesa vai para o corte; o programa sai do switcher em HDMI para o encoder separado e só ele vai para a internet.', en: 'The console’s master output goes to the switcher; the program leaves the switcher over HDMI to the separate encoder, and only the encoder goes to the internet.', es: 'La salida master de la mesa va al corte; el programa sale del switcher por HDMI al encoder separado, y solo este va a internet.' },
      { pt: 'O estúdio libera 3 tomadas e a cozinha do palco libera 4. São 9 equipamentos na energia: duas réguas dão conta.', en: 'The studio provides 3 outlets and the stage kitchen 4. Nine devices need power: two power strips cover them.', es: 'El estudio ofrece 3 enchufes y la cocina del escenario 4. Nueve equipos necesitan energía: dos regletas los cubren.' },
      { pt: 'O canal paga verba pelo programa. Equipamentos, cabos e equipe precisam caber na verba.', en: 'The channel set aside a budget for the show. Equipment, cables and crew must fit within it.', es: 'El canal reservó un presupuesto para el programa. Los equipos, cables y el personal deben caber en él.' }
    ],
    requirements: [
      {
        id: 'cams',
        label: { pt: '3 câmeras chegando no ar', en: '3 cameras on air', es: '3 cámaras en el aire' },
        check: {
          type: 'reach',
          role: 'camera',
          min: 3
        },
        hint: { pt: 'PTZ no plano geral, mirrorless no close e POV suspensa na bancada: três fontes no corte.', en: 'PTZ on the wide shot, mirrorless on the close-up and suspended POV on the workbench: three sources into the switcher.', es: 'PTZ en el plano general, mirrorless en el primer plano y POV suspendida en la bancada: tres fuentes en el corte.' }
      },
      {
        id: 'ptz',
        label: { pt: 'PTZ no plano geral', en: 'PTZ on the wide shot', es: 'PTZ en el plano general' },
        check: {
          type: 'reach',
          role: 'camera-ptz',
          min: 1
        },
        hint: { pt: 'A PTZ cobre a cozinha inteira sem cinegrafista no meio do set.', en: 'The PTZ covers the whole kitchen without an operator in the middle of the set.', es: 'La PTZ cubre toda la cocina sin camarógrafo en medio del set.' }
      },
      {
        id: 'pov',
        label: { pt: 'POV suspensa na bancada', en: 'Suspended POV on the workbench', es: 'POV suspendida en la bancada de trabajo' },
        check: {
          type: 'reach',
          role: 'camera-pov',
          min: 1
        },
        hint: { pt: 'A POV olha a panela por cima. Ela sai em HDMI e precisa de um apoio no slider.', en: 'The POV looks down into the pot. It outputs HDMI and needs support on the slider.', es: 'La POV mira la olla desde arriba. Sale en HDMI y necesita un soporte en el slider.' }
      },
      {
        id: 'playback',
        label: { pt: 'Receitas no ar', en: 'Recipes on air', es: 'Recetas en el aire' },
        check: {
          type: 'reach',
          role: 'playback',
          min: 1
        },
        hint: { pt: 'O servidor de playback entra numa entrada HDMI do corte.', en: 'The playback server goes into an HDMI input on the switcher.', es: 'El servidor de playback entra en una entrada HDMI del corte.' }
      },
      {
        id: 'gc',
        label: { pt: 'GC com o nome do prato', en: 'GC with the dish name', es: 'GC con el nombre del plato' },
        check: {
          type: 'reach',
          role: 'graphics',
          min: 1
        },
        hint: { pt: 'O gerador de caracteres é uma fonte HDMI: ligue a saída dele no corte.', en: 'The character generator is an HDMI source: connect its output to the switcher.', es: 'El generador de caracteres es una fuente HDMI: conecta su salida al corte.' }
      },
      {
        id: 'mics',
        label: { pt: '4 microfones no ar', en: '4 microphones on air', es: '4 micrófonos en el aire' },
        check: {
          type: 'reach',
          role: 'mic',
          min: 4
        },
        hint: { pt: 'Chef, convidada, panela e ambiente: quatro canais chegando na transmissão.', en: 'Chef, guest, pot and ambience: four channels reaching the stream.', es: 'Chef, invitada, olla y ambiente: cuatro canales que llegan a la transmisión.' }
      },
      {
        id: 'lapel',
        label: { pt: 'Lapela do chef no ar', en: 'Chef\'s lav mic on air', es: 'Micro de lapela del chef en el aire' },
        check: {
          type: 'reach',
          role: 'mic-lapel',
          min: 1
        },
        hint: { pt: 'A lapela deixa o chef com as mãos livres para cozinhar.', en: 'The lav mic leaves the chef\'s hands free to cook.', es: 'La lapela deja al chef las manos libres para cocinar.' }
      },
      {
        id: 'headset',
        label: { pt: 'Headset da convidada no ar', en: 'Guest\'s headset on air', es: 'Headset de la invitada en el aire' },
        check: {
          type: 'reach',
          role: 'mic-headset',
          min: 1
        },
        hint: { pt: 'O headset da convidada entra em outro canal da mesa digital.', en: 'The guest\'s headset goes into another channel on the digital console.', es: 'El headset de la invitada entra en otro canal de la mesa digital.' }
      },
      {
        id: 'mixer',
        label: { pt: 'Corte no switcher', en: 'Switching on the switcher', es: 'Corte en el switcher' },
        check: {
          type: 'reach',
          role: 'mixer',
          min: 1
        },
        hint: { pt: 'O switcher junta as três câmeras, o playback, o GC e o áudio da mesa.', en: 'The switcher combines the three cameras, playback, GC and mixer audio.', es: 'El switcher junta las tres cámaras, el playback, el GC y el audio de la mesa.' }
      },
      {
        id: 'encoder',
        label: { pt: 'Programa indo pelo encoder separado', en: 'Program going out through the separate encoder', es: 'Programa que sale por el encoder separado' },
        check: {
          type: 'through',
          role: 'mixer',
          via: 'encoder',
          min: 1
        },
        hint: { pt: 'O switcher manda o programa em HDMI para o encoder; só o encoder vai para a internet.', en: 'The switcher sends the program over HDMI to the encoder; only the encoder goes to the internet.', es: 'El switcher envía el programa en HDMI al encoder; solo el encoder va a internet.' }
      },
      {
        id: 'mv',
        label: { pt: 'Monitor com o programa', en: 'Monitor showing the program', es: 'Monitor que muestra el programa' },
        check: {
          type: 'monitor'
        },
        hint: { pt: 'Ligue o monitor 4K numa saída HDMI do switcher para acompanhar o plano e o GC.', en: 'Connect the 4K monitor to an HDMI output on the switcher to follow the shot and GC.', es: 'Conecta el monitor 4K a una salida HDMI del switcher para seguir el plano y el GC.' }
      },
      {
        id: 'power',
        label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' },
        check: {
          type: 'allActive'
        },
        hint: { pt: 'Switcher, encoder, 3 câmeras, playback, GC, monitor e mesa pedem energia; duas réguas cobrem as tomadas.', en: 'Switcher, encoder, 3 cameras, playback, GC, monitor and mixer need power; two power strips cover the outlets.', es: 'Switcher, encoder, 3 cámaras, playback, GC, monitor y mesa necesitan energía; dos regletas cubren los enchufes.' }
      },
      {
        id: 'tripe',
        label: { pt: 'Um apoio por câmera', en: 'One support per camera', es: 'Un soporte por cámara' },
        check: {
          type: 'perRole',
          role: 'tripod',
          per: 'camera'
        },
        hint: { pt: 'São três câmeras: dois tripés e o slider da POV contam como apoio.', en: 'There are three cameras: two tripods and the POV slider count as support.', es: 'Hay tres cámaras: dos trípodes y el slider de la POV cuentan como soporte.' }
      },
      {
        id: 'op',
        label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de switcher externo' },
        check: {
          type: 'count',
          role: 'operator',
          min: 1
        },
        hint: { pt: 'Alguém precisa alternar plano geral, close e câmera suspensa durante o preparo.', en: 'Someone must switch between wide, close-up and suspended camera during prep.', es: 'Alguien debe alternar plano general, primer plano y cámara suspendida durante la preparación.' }
      },
      {
        id: 'ptz-op',
        label: { pt: 'Operador de PTZ contratado', en: 'PTZ operator hired', es: 'Operador de PTZ externo' },
        check: {
          type: 'count',
          role: 'ptz-operator',
          min: 1
        },
        hint: { pt: 'A PTZ muda de enquadramento ao vivo: alguém precisa controlar os presets.', en: 'The PTZ changes framing live: someone must control the presets.', es: 'La PTZ cambia de encuadre en vivo: alguien debe controlar los presets.' }
      },
      {
        id: 'audio',
        label: { pt: 'Técnico de áudio contratado', en: 'Audio technician hired', es: 'Técnico de audio contratado' },
        check: {
          type: 'count',
          role: 'audio-tech',
          min: 1
        },
        hint: { pt: 'Quatro microfones e a mesa digital: o áudio da cozinha precisa de alguém dedicado.', en: 'Four mics and the digital console: the kitchen audio needs a dedicated person.', es: 'Cuatro micrófonos y la mesa digital: el audio de la cocina necesita una persona dedicada.' }
      },
      {
        id: 'video',
        label: { pt: 'Técnico de vídeo contratado', en: 'Video technician hired', es: 'Técnico de vídeo externo' },
        check: {
          type: 'count',
          role: 'video-tech',
          min: 1
        },
        hint: { pt: 'Playback, GC, encoder e monitor: alguém confere o vídeo antes de ir ao ar.', en: 'Playback, GC, encoder and monitor: someone checks the video before going on air.', es: 'Playback, GC, encoder y monitor: alguien revisa el vídeo antes de salir al aire.' }
      },
      {
        id: 'budget',
        label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' },
        check: {
          type: 'budget'
        },
        hint: { pt: 'O switcher HDMI de 12 entradas resolve tudo sem placa de captura; o dinheiro vai para câmeras, playback e equipe.', en: 'The 12-input HDMI switcher handles everything without a capture card; the money goes to cameras, playback and crew.', es: 'El switcher HDMI de 12 entradas resuelve todo sin tarjeta de captura; el dinero va a cámaras, playback y equipo.' }
      }
    ]
  },
  {
    id: 'c15-arena-esports-2',
    title: { pt: 'C15 · Arena de e-sports com replay e telão', en: 'C15 · Esports arena with replay and big screen', es: 'C15 · Arena de e-sports con replay y pantalla' },
    chapter: { pt: 'Esportes', en: 'Sports', es: 'Deportes' },
    client: { pt: 'Liga Nexus · final presencial', en: 'Nexus League · in-person final', es: 'Liga Nexus · final presencial' },
    minLevel: 22,
    requires: [
      'c14-cozinha-ao-vivo'
    ],
    budget: 12500,
    stars: {
      efficiency: 1.05,
      mistakes: 0
    },
    venue: [
      'local-tomada',
      'local-tomada-palco',
      'local-internet'
    ],
    summary: { pt: 'Final presencial de e-sports em arena, com quatro computadores de jogo na mesa dos jogadores, dois casters e uma câmera POV no telão da plateia. O corte recebe os game feeds por HDMI e as câmeras por SDI, grava o lance no servidor de replay, mostra o placar no GC e leva o programa para o painel de LED e para a live. A equipe usa intercom e tally.', en: 'An in-person esports final in an arena, with four gaming computers at the players’ desk, two casters and a POV camera on the crowd screen. The switcher takes the game feeds over HDMI and the cameras over SDI, records the play on the replay server, shows the score in the CG and sends the program to the LED wall and the stream. The crew uses intercom and tally.', es: 'Final presencial de e-sports en una arena, con cuatro computadoras de juego en la mesa de los jugadores, dos casters y una cámara POV en la pantalla del público. El corte recibe los game feeds por HDMI y las cámaras por SDI, graba la jugada en el servidor de replay, muestra el marcador en el GC y lleva el programa al panel LED y al directo. El equipo usa intercom y tally.' },
    rundown: [
      [
        '14:00',
        { pt: 'Abertura', en: 'Opening', es: 'Apertura' },
        { pt: 'Cartela da liga no painel de LED e escalação dos times no GC.', en: 'League card on the LED wall and team line-ups on the CG.', es: 'Placa de la liga en el panel LED y alineaciones de los equipos en el GC.' }
      ],
      [
        '14:10',
        { pt: 'Série 1', en: 'Series 1', es: 'Serie 1' },
        { pt: 'Os quatro game feeds entram no corte; a câmera POV pega a reação dos jogadores.', en: 'The four game feeds enter the switcher; the POV camera catches the players’ reaction.', es: 'Los cuatro game feeds entran en el corte; la cámara POV capta la reacción de los jugadores.' }
      ],
      [
        '15:00',
        { pt: 'Replay do lance', en: 'Play replay', es: 'Repetición de la jugada' },
        { pt: 'O servidor de replay devolve o melhor momento para o corte e para o telão.', en: 'The replay server returns the best moment to the switcher and the big screen.', es: 'El servidor de replay devuelve el mejor momento al corte y a la pantalla grande.' }
      ],
      [
        '16:30',
        { pt: 'Série 2', en: 'Series 2', es: 'Serie 2' },
        { pt: 'O operador alterna game feed, câmera dos casters e replay; o placar muda no GC.', en: 'The operator cuts between game feed, caster camera and replay; the score changes on the CG.', es: 'El operador alterna game feed, cámara de los casters y repetición; el marcador cambia en el GC.' }
      ],
      [
        '18:00',
        { pt: 'Premiação', en: 'Awards', es: 'Premiación' },
        { pt: 'Discurso dos vencedores, GC final e saída do ar.', en: 'Winners’ speeches, final CG and off air.', es: 'Discursos de los ganadores, GC final y fin de la transmisión.' }
      ]
    ],
    notes: [
      { pt: 'São quatro computadores de jogo: cada um entra numa entrada HDMI da placa de captura de 8 canais dentro do computador de corte.', en: 'There are four gaming computers: each goes into an HDMI input on the 8-channel capture card inside the switcher computer.', es: 'Hay cuatro computadoras de juego: cada una entra en una entrada HDMI de la tarjeta de captura de 8 canales dentro de la computadora de corte.' },
      { pt: 'A câmera broadcast tem duas saídas SDI: uma vai para a placa SDI do corte e a outra para o servidor de replay gravar o lance.', en: 'The broadcast camera has two SDI outputs: one goes to the switcher’s SDI card and the other to the replay server to record the play.', es: 'La cámara de broadcast tiene dos salidas SDI: una va a la tarjeta SDI del corte y la otra al servidor de replay para grabar la jugada.' },
      { pt: 'O servidor de replay devolve o lance em SDI para o corte. O GC de dois canais entra por HDMI com o placar.', en: 'The replay server returns the play over SDI to the switcher. The 2-channel CG comes in over HDMI with the score.', es: 'El servidor de replay devuelve la jugada por SDI al corte. El GC de dos canales entra por HDMI con el marcador.' },
      { pt: 'O computador de corte tem duas saídas HDMI: uma passa por um distribuidor e alimenta o encoder e o painel de LED; a outra vai direto no monitor multiview.', en: 'The switcher computer has two HDMI outputs: one goes through a distributor to feed the encoder and the LED wall; the other goes straight to the multiview monitor.', es: 'La computadora de corte tiene dos salidas HDMI: una pasa por un distribuidor y alimenta el encoder y el panel LED; la otra va directo al monitor multiview.' },
      { pt: 'O áudio tem dois headsets dos casters, um shotgun para a narração de arena e um microfone ambiente para a plateia. A mesa digital manda a mixagem por USB.', en: 'Audio has two caster headsets, a shotgun for arena narration and an ambient mic for the crowd. The digital console sends the mix over USB.', es: 'El audio tiene dos headsets de los casters, un shotgun para la narración de la arena y un micrófono ambiental para el público. La mesa digital envía la mezcla por USB.' },
      { pt: 'O retorno dos casters é in-ear: a segunda saída XLR da mesa alimenta o transmissor de 2 canais, e cada receptor de cinto usa uma pilha.', en: 'The casters’ return is in-ear: the console’s second XLR output feeds the 2-channel transmitter, and each beltpack uses a battery.', es: 'El retorno de los casters es in-ear: la segunda salida XLR de la mesa alimenta el transmisor de 2 canales, y cada receptor de cinturón usa una pila.' },
      { pt: 'A comunicação da equipe não entra no programa: intercom para a house mix e tally para acender a câmera que está no ar.', en: 'Crew communication does not enter the program: intercom for the house mix and tally to light the on-air camera.', es: 'La comunicación del equipo no entra en el programa: intercom para el house mix y tally para encender la cámara en el aire.' },
      { pt: 'A arena libera 3 tomadas na house mix e 4 no palco, além da internet. São 18 equipamentos na energia: quatro réguas e as tomadas diretas dão conta.', en: 'The arena provides 3 outlets at the house mix and 4 on stage, plus internet. Eighteen devices need power: four power strips and the direct outlets cover them.', es: 'La arena ofrece 3 enchufes en el house mix y 4 en el escenario, además de internet. Dieciocho equipos necesitan energía: cuatro regletas y los enchufes directos los cubren.' },
      { pt: 'A liga reservou verba para a final. Equipamentos, cabos e equipe precisam caber na verba.', en: 'The league set aside a budget for the final. Equipment, cables and crew must fit within it.', es: 'La liga reservó un presupuesto para la final. Los equipos, cables y el personal deben caber en él.' }
    ],
    requirements: [
      {
        id: 'cams',
        label: { pt: '3 câmeras chegando no ar', en: '3 cameras on air', es: '3 cámaras en el aire' },
        check: {
          type: 'reach',
          role: 'camera',
          min: 3
        },
        hint: { pt: 'Broadcast nos casters, PTZ na mesa e POV na reação dos jogadores.', en: 'Broadcast on the casters, PTZ on the panel and POV on the players\' reaction.', es: 'Broadcast en los casters, PTZ en la mesa y POV en la reacción de los jugadores.' }
      },
      {
        id: 'broadcast',
        label: { pt: 'Câmera broadcast na arena', en: 'Broadcast camera in the arena', es: 'Cámara de broadcast en la arena' },
        check: {
          type: 'reach',
          role: 'camera-broadcast',
          min: 1
        },
        hint: { pt: 'A câmera de ombro tem duas saídas SDI e aguenta a final inteira.', en: 'The shoulder camera has two SDI outputs and lasts the whole final.', es: 'La cámara de hombro tiene dos salidas SDI y aguanta toda la final.' }
      },
      {
        id: 'replay',
        label: { pt: 'Replay no ar', en: 'Replay on air', es: 'Replay en el aire' },
        check: {
          type: 'reach',
          role: 'replay',
          min: 1
        },
        hint: { pt: 'A saída SDI do servidor de replay entra na placa SDI do computador de corte.', en: 'The replay server\'s SDI output goes into the SDI card of the switcher computer.', es: 'La salida SDI del servidor de replay entra en la tarjeta SDI de la computadora de corte.' }
      },
      {
        id: 'replay-in',
        label: { pt: 'Replay recebendo câmera', en: 'Replay receiving a camera signal', es: 'Replay que recibe señal de cámara' },
        check: {
          type: 'shows',
          role: 'replay',
          source: 'camera',
          min: 1
        },
        hint: { pt: 'Use a segunda saída SDI da câmera broadcast no servidor de replay. Sem câmera nele, não há lance gravado.', en: 'Use the broadcast camera\'s second SDI output on the replay server. Without a camera in it, there\'s no recorded play.', es: 'Usa la segunda salida SDI de la cámara de broadcast en el servidor de replay. Sin cámara en él, no hay jugada grabada.' }
      },
      {
        id: 'gc',
        label: { pt: 'GC de placar no ar', en: 'Score GC on air', es: 'GC de marcador en el aire' },
        check: {
          type: 'reach',
          role: 'graphics',
          min: 1
        },
        hint: { pt: 'O GC de dois canais é uma fonte HDMI do corte.', en: 'The 2-channel GC is an HDMI source for the switcher.', es: 'El GC de dos canales es una fuente HDMI del corte.' }
      },
      {
        id: 'led',
        label: { pt: 'Programa no painel de LED', en: 'Program on the LED wall', es: 'Programa en la pantalla LED' },
        check: {
          type: 'shows',
          role: 'screen',
          source: 'mixer',
          min: 1
        },
        hint: { pt: 'O painel de LED mostra o programa que sai do distribuidor HDMI do computador de corte.', en: 'The LED wall shows the program coming from the switcher computer\'s HDMI distributor.', es: 'La pantalla LED muestra el programa que sale del distribuidor HDMI de la computadora de corte.' }
      },
      {
        id: 'mics',
        label: { pt: '4 microfones no ar', en: '4 microphones on air', es: '4 micrófonos en el aire' },
        check: {
          type: 'reach',
          role: 'mic',
          min: 4
        },
        hint: { pt: 'Dois casters, narração de arena e plateia: quatro canais na mesa digital.', en: 'Two casters, arena narration and audience: four channels on the digital console.', es: 'Dos casters, narración de arena y público: cuatro canales en la mesa digital.' }
      },
      {
        id: 'casters',
        label: { pt: '2 headsets dos casters no ar', en: '2 casters\' headsets on air', es: '2 headsets de los casters en el aire' },
        check: {
          type: 'reach',
          role: 'mic-headset',
          min: 2
        },
        hint: { pt: 'Cada caster usa um headset, cada um num canal da mesa.', en: 'Each caster uses a headset, each on its own mixer channel.', es: 'Cada caster usa un headset, cada uno en su canal de la mesa.' }
      },
      {
        id: 'amb',
        label: { pt: 'Plateia no ar', en: 'Audience on air', es: 'Público en el aire' },
        check: {
          type: 'reach',
          role: 'mic-ambient',
          min: 1
        },
        hint: { pt: 'O microfone ambiente pega a reação da arena e entra na mesa.', en: 'The ambient mic picks up the arena reaction and feeds the mixer.', es: 'El micrófono ambiental capta la reacción de la arena y entra en la mesa.' }
      },
      {
        id: 'returns',
        label: { pt: 'Retorno nos 2 in-ears', en: 'Return in the 2 in-ears', es: 'Retorno en los 2 in-ears' },
        check: {
          type: 'fed',
          role: 'headphone',
          min: 2
        },
        hint: { pt: 'A mesa manda a segunda saída XLR para o transmissor in-ear de 2 canais; cada receptor de cinto precisa de pilha.', en: 'The mixer sends the second XLR output to the 2-channel in-ear transmitter; each beltpack needs a battery.', es: 'La mesa envía la segunda salida XLR al transmisor in-ear de 2 canales; cada receptor de cinturón necesita pila.' }
      },
      {
        id: 'comm',
        label: { pt: 'Intercom da equipe', en: 'Crew intercom', es: 'Intercom de la equipo' },
        check: {
          type: 'count',
          role: 'intercom',
          min: 1
        },
        hint: { pt: 'A central de intercom fala com a house mix sem passar pelo programa.', en: 'The intercom hub talks to the house mix without going through the program.', es: 'La central de intercom habla con la house mix sin pasar por el programa.' }
      },
      {
        id: 'tally',
        label: { pt: 'Tally das câmeras', en: 'Camera tally lights', es: 'Tally de las cámaras' },
        check: {
          type: 'count',
          role: 'tally',
          min: 1
        },
        hint: { pt: 'A central de tally acende a luz da câmera que está no ar.', en: 'The tally controller lights the on-air camera.', es: 'La central de tally enciende la luz de la cámara que está en el aire.' }
      },
      {
        id: 'mixer',
        label: { pt: 'Corte no computador', en: 'Switching on the computer', es: 'Corte en la computadora' },
        check: {
          type: 'reach',
          role: 'mixer',
          min: 1
        },
        hint: { pt: 'O computador de corte recebe game feeds e câmeras e entrega o programa ao encoder.', en: 'The switcher computer receives game feeds and cameras and hands the program to the encoder.', es: 'La computadora de corte recibe game feeds y cámaras y entrega el programa al encoder.' }
      },
      {
        id: 'encoder',
        label: { pt: 'Programa indo pelo encoder separado', en: 'Program going out through the separate encoder', es: 'Programa que sale por el encoder separado' },
        check: {
          type: 'through',
          role: 'mixer',
          via: 'encoder',
          min: 1
        },
        hint: { pt: 'O computador manda o programa em HDMI para o encoder; só o encoder vai para a internet.', en: 'The computer sends the program over HDMI to the encoder; only the encoder goes to the internet.', es: 'La computadora envía el programa en HDMI al encoder; solo el encoder va a internet.' }
      },
      {
        id: 'mv',
        label: { pt: 'Multiview para o operador', en: 'Multiview for the operator', es: 'Multiview para el operador' },
        check: {
          type: 'monitor'
        },
        hint: { pt: 'Ligue o monitor multiview na segunda saída HDMI do computador de corte.', en: 'Connect the multiview monitor to the second HDMI output of the switcher computer.', es: 'Conecta el monitor multiview a la segunda salida HDMI de la computadora de corte.' }
      },
      {
        id: 'power',
        label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' },
        check: {
          type: 'allActive'
        },
        hint: { pt: 'House mix e palco somam 18 equipamentos na energia: use quatro réguas e as tomadas diretas.', en: 'house mix and stage total 18 powered devices: use four power strips and direct outlets.', es: 'house mix y escenario suman 18 equipos: usa cuatro regletas y los enchufes directos.' }
      },
      {
        id: 'tripe',
        label: { pt: 'Um apoio por câmera', en: 'One support per camera', es: 'Un soporte por cámara' },
        check: {
          type: 'perRole',
          role: 'tripod',
          per: 'camera'
        },
        hint: { pt: 'Broadcast, PTZ e POV: três câmeras, três tripés.', en: 'Broadcast, PTZ and POV: three cameras, three tripods.', es: 'Broadcast, PTZ y POV: tres cámaras, tres trípodes.' }
      },
      {
        id: 'op',
        label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de switcher externo' },
        check: {
          type: 'count',
          role: 'operator',
          min: 1
        },
        hint: { pt: 'Alguém alterna game feed, câmeras e replay durante as séries.', en: 'Someone switches between game feed, cameras and replay during the series.', es: 'Alguien alterna game feed, cámaras y replay durante las series.' }
      },
      {
        id: 'replay-op',
        label: { pt: 'Operador de replay contratado', en: 'Replay operator hired', es: 'Operador de replay externo' },
        check: {
          type: 'count',
          role: 'operator-replay',
          min: 1
        },
        hint: { pt: 'O replay precisa de alguém escolhendo e executando o lance.', en: 'The replay needs someone picking and playing the shot.', es: 'El replay necesita alguien que elija y ejecute la jugada.' }
      },
      {
        id: 'gc-op',
        label: { pt: 'Operador de GC contratado', en: 'GC operator hired', es: 'Operador de GC externo' },
        check: {
          type: 'count',
          role: 'operator-gc',
          min: 1
        },
        hint: { pt: 'Placar e nome dos jogadores mudam ao vivo.', en: 'Score and player names change live.', es: 'Marcador y nombres de los jugadores cambian en vivo.' }
      },
      {
        id: 'audio',
        label: { pt: 'Técnico de áudio contratado', en: 'Audio technician hired', es: 'Técnico de audio contratado' },
        check: {
          type: 'count',
          role: 'audio-tech',
          min: 1
        },
        hint: { pt: 'Quatro microfones, in-ear e mesa digital: o áudio precisa de alguém dedicado.', en: 'Four mics, in-ear and digital console: audio needs a dedicated person.', es: 'Cuatro micrófonos, in-ear y mesa digital: el audio necesita una persona dedicada.' }
      },
      {
        id: 'video',
        label: { pt: 'Técnico de vídeo contratado', en: 'Video technician hired', es: 'Técnico de vídeo externo' },
        check: {
          type: 'count',
          role: 'video-tech',
          min: 1
        },
        hint: { pt: 'Placas, SDI, LED e tally: alguém confere a infraestrutura de vídeo.', en: 'Capture cards, SDI, LED wall and tally: someone checks the video infrastructure.', es: 'Tarjetas, SDI, pantalla LED y tally: alguien revisa la infraestructura de vídeo.' }
      },
      {
        id: 'coord',
        label: { pt: 'Coordenador técnico contratado', en: 'Technical coordinator hired', es: 'Coordinador técnico contratado' },
        check: {
          type: 'count',
          role: 'coordinator',
          min: 1
        },
        hint: { pt: 'Arena, palco e house mix em pontos diferentes pedem alguém comandando a equipe.', en: 'Arena, stage and house mix in different spots need someone leading the crew.', es: 'Arena, escenario y house mix en puntos distintos necesitan alguien que dirija al equipo.' }
      },
      {
        id: 'game-feeds',
        label: { pt: 'Quatro computadores de jogo no corte', en: 'Four gaming computers on the switcher', es: 'Cuatro computadoras de juego en el corte' },
        check: {
          type: 'reach',
          role: 'game-pc',
          min: 4
        },
        hint: { pt: 'São quatro computadores de jogo, um para cada jogador: cada um entra numa entrada HDMI da placa de captura de 8 canais do corte.', en: 'There are four gaming computers, one per player: each one goes into an HDMI input on the switcher card with 8 channels.', es: 'Son cuatro computadoras de juego, una por jugador: cada una entra en una entrada HDMI de la tarjeta de captura de 8 canales del corte.' }
      },
      {
        id: 'budget',
        label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' },
        check: {
          type: 'budget'
        },
        hint: { pt: 'As placas de captura substituem switchers caros; o dinheiro vai para replay, LED, áudio e equipe.', en: 'Capture cards replace expensive switchers; the money goes to replay, LED, audio and crew.', es: 'Las tarjetas de captura sustituyen switchers caros; el dinero va a replay, LED, audio y equipo.' }
      }
    ]
  }
];

// Ponte com o motor (mesma convenção de briefings.js): findProblem/detalhes montam frases com
// ${label}; um toString não enumerável devolve o texto pt sem alterar os campos { pt, en, es }.
const ptText = function () { return this.pt; };
for (const b of CAMPAIGN_C13_C15) for (const r of b.requirements) {
  if (r.label && typeof r.label === 'object' && !Object.prototype.hasOwnProperty.call(r.label, 'toString')) {
    Object.defineProperty(r.label, 'toString', { value: ptText });
  }
}

// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C13_C15 = {
  "c13-documentario-campo": {
    "cams": "C13 · ",
    "power": "C13 · ",
    "op": "C13 · ",
    "audio": "C13 · ",
    "budget": "C13 · "
  },
  "c14-cozinha-ao-vivo": {
    "cams": "C14 · ",
    "mics": "C14 · ",
    "mixer": "C14 · ",
    "encoder": "C14 · ",
    "power": "C14 · ",
    "tripe": "C14 · ",
    "op": "C14 · ",
    "audio": "C14 · ",
    "video": "C14 · ",
    "budget": "C14 · "
  },
  "c15-arena-esports-2": {
    "cams": "C15 · ",
    "mics": "C15 · ",
    "amb": "C15 · ",
    "encoder": "C15 · ",
    "mv": "C15 · ",
    "power": "C15 · ",
    "tripe": "C15 · ",
    "op": "C15 · ",
    "replay-op": "C15 · ",
    "gc-op": "C15 · ",
    "audio": "C15 · ",
    "video": "C15 · ",
    "coord": "C15 · ",
    "budget": "C15 · "
  }
};
for (const phase of CAMPAIGN_C13_C15) {
  const prefixes = LABEL_PREFIXES_C13_C15[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
