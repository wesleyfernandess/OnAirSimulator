// Campanha C4–C6 extraída de eddy/homologacao-expansao (campaign2.js + solutions.js).
// Textos visíveis em { pt, en, es }: títulos, cliente, resumo e capítulo vêm dos
// dicionários oficiais phases-en/es; rótulos e dicas dos requisitos vêm de
// requirements-en/es; notas e roteiro em en/es seguem a mesma edição. Valores de
// verba ficam só no campo budget (nunca no texto traduzido) e "house mix" mantém
// a forma original nas três línguas. Nenhuma especificação nova foi inventada.
export const CAMPAIGN_C4_C6 = [
  {
    id: 'c4-show-acustico',
    title: { pt: 'C4 · Show acústico com PA e gravador', en: 'C4 · Acoustic show with PA and recorder', es: 'C4 · Concierto acústico con PA y grabadora' },
    chapter: { pt: 'Música e entretenimento', en: 'Music and entertainment', es: 'Música y entretenimiento' },
    client: { pt: 'Casa de shows Villa Acústica · noite de voz e violão', en: 'Villa Acústica venue · voice and guitar night', es: 'Sala de conciertos Villa Acústica · noche de voz y guitarra' },
    minLevel: 9,
    requires: ['c3-feira-negocios'],
    budget: 4700,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet'],
    summary: { pt: 'Show acústico de 2 horas numa casa pequena: dois vocalistas, um violão, plateia e retorno de palco. A mesa entrega o programa para a live, o PA para a plateia, dois monitores para os músicos e uma gravação em áudio separada da transmissão.', en: 'A two-hour acoustic show in a small venue: two vocalists, one acoustic guitar, an audience and stage monitors. The console sends the program to the stream, the PA to the audience, two monitors to the musicians and an audio recording separate from the broadcast.', es: 'Concierto acústico de 2 horas en una sala pequeña: dos vocalistas, una guitarra, público y retorno de escenario. La mesa entrega el programa al directo, el PA al público, dos monitores a los músicos y una grabación de audio separada de la transmisión.' },
    rundown: [
      ['21:00', { pt: 'Abertura', en: 'Opening', es: 'Apertura' }, { pt: 'Cartela da casa e contagem regressiva; os músicos já estão no palco.', en: 'Venue slate and countdown; the musicians are already on stage.', es: 'Placa de la sala y cuenta atrás; los músicos ya están en el escenario.' }],
      ['21:05', { pt: 'Primeiro bloco', en: 'First set', es: 'Primer bloque' }, { pt: 'Dois vocalistas e o violão; a plateia canta junto e o retorno de palco ajuda os músicos.', en: 'Two vocalists and the guitar; the audience sings along and the stage monitors help the musicians.', es: 'Dos vocalistas y la guitarra; el público canta con ellos y los monitores de piso ayudan a los músicos.' }],
      ['21:50', { pt: 'Intervalo', en: 'Intermission', es: 'Intervalo' }, { pt: 'Música ambiente no PA e cartela de patrocinadores.', en: 'Background music over the PA and sponsor slate.', es: 'Música ambiente por el PA y placa de patrocinadores.' }],
      ['22:05', { pt: 'Segundo bloco', en: 'Second set', es: 'Segundo bloque' }, { pt: 'Vozes e violão de novo, com o gravador rodando a mixagem da noite.', en: 'Voices and guitar again, with the recorder capturing the night\'s mix.', es: 'Voces y guitarra de nuevo, con la grabadora registrando la mezcla de la noche.' }],
      ['23:00', { pt: 'Encerramento', en: 'Closing', es: 'Cierre' }, { pt: 'Agradecimento, bis e saída do ar.', en: 'Thanks, encore and end of the stream.', es: 'Agradecimiento, bis y fin de la transmisión.' }],
    ],
    notes: [
       { pt: 'O show tem mixagem própria: dois microfones com fio para as vozes, um microfone shotgun para o violão e um microfone ambiente para a plateia.', en: 'The show has its own mix: two wired microphones for the voices, a shotgun mic for the guitar and an ambient mic for the audience.', es: 'El show tiene su propia mezcla: dos micrófonos con cable para las voces, un micrófono cañón para la guitarra y un micrófono de ambiente para el público.' },
       { pt: 'A mesa digital tem quatro saídas: a master vai para o distribuidor, que alimenta a live, o PA e o subwoofer; as auxiliares alimentam os dois monitores de palco e o gravador.', en: 'The digital console has four outputs: the master goes to the distributor, which feeds the stream, the PA and the subwoofer; the aux outputs feed the two stage monitors and the recorder.', es: 'La mesa digital tiene cuatro salidas: la master va al distribuidor, que alimenta el directo, el PA y el subwoofer; las auxiliares alimentan los dos monitores de piso y la grabadora.' },
       { pt: 'Retorno não é PA: os monitores virados para os músicos servem para eles se ouvirem; a plateia ouve pela caixa ativa e pelo subwoofer.', en: 'Stage return is not the PA: the monitors facing the musicians let them hear themselves; the audience hears through the powered speaker and the subwoofer.', es: 'El retorno no es el PA: los monitores orientados a los músicos sirven para que se escuchen; el público oye por la caja activa y el subwoofer.' },
       { pt: 'A gravação em áudio é separada da live. Se a transmissão cair, o áudio da noite continua salvo para conferência.', en: 'The audio recording is separate from the stream. If the broadcast drops, the night\'s audio is still saved for review.', es: 'La grabación de audio es independiente del directo. Si la emisión cae, el audio de la noche queda guardado para revisión.' },
       { pt: 'As duas câmeras ficam no palco e vão de HDMI até a house mix. A casa libera 3 tomadas na house mix e 4 no palco.', en: 'Both cameras stay on stage and reach the house mix over HDMI. The venue provides 3 outlets at the house mix and 4 on stage.', es: 'Las dos cámaras están en el escenario y llegan por HDMI hasta el house mix. El local ofrece 3 tomas en el house mix y 4 en el escenario.' },
       { pt: 'A casa reservou 4.700 para a noite. Equipamentos, cabos e equipe precisam caber na verba.', en: 'The venue set aside 4,700 for the night. Equipment, cables and crew must fit within that budget.', es: 'El local reservó 4.700 para la noche. Equipos, cables y personal deben caber en el presupuesto.' },
    ],
    requirements: [
      { id: 'cams', label: { pt: '2 câmeras chegando no ar', en: '2 cameras on air', es: '2 cámaras en el aire' }, check: { type: 'reach', role: 'camera', min: 2 },
        hint: { pt: 'Uma câmera aberta no palco e uma POV no violão; as duas entram no corte.', en: 'A standard camera on the stage and a POV on the guitar; both enter the switcher.', es: 'Una cámara estándar en el escenario y una POV en la guitarra; ambas entran en el corte.' } },
      { id: 'mirrorless', label: { pt: 'Câmera mirrorless no palco', en: 'Mirrorless camera on the stage', es: 'Cámara mirrorless en el escenario' }, check: { type: 'reach', role: 'camera-mirrorless', min: 1 },
        hint: { pt: 'A mirrorless profissional aceita lente e dá o close do show. Não esqueça a lente.', en: 'The professional mirrorless takes a lens and gives the show close-up. Don\'t forget the lens.', es: 'La mirrorless profesional acepta lente y da el primer plano del show. No olvides la lente.' } },
      { id: 'mics', label: { pt: '4 fontes de áudio no ar', en: '4 audio sources on air', es: '4 fuentes de audio en el aire' }, check: { type: 'reach', role: 'mic', min: 4 },
        hint: { pt: 'Duas vozes, o violão e a plateia: quatro microfones chegando na mesa.', en: 'Two voices, the guitar and the audience: four mics reaching the mixer.', es: 'Dos voces, la guitarra y el público: cuatro micrófonos que llegan a la mesa.' } },
      { id: 'shotgun', label: { pt: 'Violão captado pelo shotgun', en: 'Guitar captured by the shotgun', es: 'Guitarra captada por el shotgun' }, check: { type: 'reach', role: 'mic-shotgun', min: 1 },
        hint: { pt: 'O shotgun pega o violão num feixe estreito e rejeita parte do barulho da casa.', en: 'The shotgun picks the guitar in a narrow beam and rejects part of the room noise.', es: 'El shotgun capta la guitarra en un haz estrecho y rechaza parte del ruido del local.' } },
      { id: 'amb', label: { pt: 'Plateia no ar', en: 'Audience on air', es: 'Público en el aire' }, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone ambiente apontado para o público, entrando na mesa.', en: 'Ambient mic pointed at the crowd, feeding the mixer.', es: 'Micrófono ambiental apuntado al público, que entra en la mesa.' } },
      { id: 'pa', label: { pt: 'PA e subwoofer no ar', en: 'PA and subwoofer on air', es: 'PA y subwoofer en el aire' }, check: { type: 'fed', role: 'pa-speaker', min: 2 },
        hint: { pt: 'O distribuidor de áudio copia a master da mesa para o corte, a caixa ativa e o subwoofer. As duas caixas do PA precisam receber som de microfone.', en: 'The audio distributor copies the mixer master to the switcher, the powered speaker and the subwoofer. Both PA speakers must receive mic audio.', es: 'El distribuidor de audio copia la master de la mesa al corte, el altavoz activo y el subwoofer. Ambos altavoces del PA deben recibir audio de micrófono.' } },
      { id: 'returns', label: { pt: '2 monitores de palco no ar', en: '2 stage monitors on air', es: '2 monitores de escenario en el aire' }, check: { type: 'fed', role: 'stage-monitor', min: 2 },
        hint: { pt: 'As saídas auxiliares da mesa alimentam os dois monitores virados para os músicos.', en: 'The mixer\'s aux outputs feed the two monitors facing the musicians.', es: 'Las salidas auxiliares de la mesa alimentan los dos monitores mirando a los músicos.' } },
      { id: 'rec-audio', label: { pt: 'Gravação em áudio do show', en: 'Audio recording of the show', es: 'Grabación de audio del show' }, check: { type: 'fed', role: 'audio-recorder', min: 1 },
        hint: { pt: 'O gravador de áudio recebe uma saída auxiliar da mesa, fora do caminho da live.', en: 'The audio recorder gets an aux output from the mixer, off the stream path.', es: 'El grabador de audio recibe una salida auxiliar de la mesa, fuera de la ruta de la transmisión.' } },
      { id: 'mixer', label: { pt: 'Corte no computador ou mesa', en: 'Switching on a computer or switcher', es: 'Corte en computadora o switcher' }, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'O corte recebe as câmeras e o áudio da mesa e manda o programa para a internet.', en: 'The switcher receives cameras and mixer audio and sends the program to the internet.', es: 'El corte recibe las cámaras y el audio de la mesa y envía el programa a internet.' } },
      { id: 'mv', label: { pt: 'Multiview para o operador', en: 'Multiview for the operator', es: 'Multiview para el operador' }, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor numa saída do corte para acompanhar o palco.', en: 'Connect a monitor to a switcher output to follow the stage.', es: 'Conecta un monitor a una salida del corte para seguir el escenario.' } },
      { id: 'power', label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' }, check: { type: 'allActive' },
        hint: { pt: 'House mix: corte, mesa, distribuidor, PA, sub, gravador e monitor. Palco: 2 câmeras e 2 monitores.', en: 'House mix: switcher, console, distributor, PA, sub, recorder and monitor. Stage: 2 cameras and 2 monitors.', es: 'House mix: corte, mesa, distribuidor, PA, sub, grabadora y monitor. Escenario: 2 cámaras y 2 monitores.' } },
      { id: 'tripe', label: { pt: 'Um tripé por câmera', en: 'One tripod per camera', es: 'Un trípode por cámara' }, check: { type: 'perRole', role: 'tripod', per: 'camera' },
        hint: { pt: 'A noite é longa: nenhuma câmera fica na mão.', en: 'The night is long: no camera stays handheld.', es: 'La noche es larga: ninguna cámara queda en la mano.' } },
      { id: 'op', label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de corte contratado' }, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa cortar entre o palco e o violão durante o show.', en: 'Someone must cut between the stage and the guitar during the show.', es: 'Alguien debe cortar entre el escenario y la guitarra durante el show.' } },
      { id: 'audio', label: { pt: 'Técnico de áudio contratado', en: 'Audio technician hired', es: 'Técnico de audio contratado' }, check: { type: 'count', role: 'audio-tech', min: 1 },
        hint: { pt: 'Quatro microfones, PA, retorno e gravação: o áudio da noite precisa de alguém dedicado.', en: 'Four mics, PA, return and recording: the night\'s audio needs a dedicated person.', es: 'Cuatro micrófonos, PA, retorno y grabación: el audio de la noche necesita una persona dedicada.' } },
      { id: 'budget', label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' }, check: { type: 'budget' },
        hint: { pt: 'A mesa digital de 16 canais já dá conta de quatro microfones e quatro saídas; o dinheiro vai para os monitores, o PA e a equipe.', en: 'The 16-channel digital console handles four mics and four outputs; the money goes to monitors, PA and crew.', es: 'La mesa digital de 16 canales basta para cuatro micrófonos y cuatro salidas; el dinero va a monitores, PA y equipo.' } },
    ]
  },
  {
    id: 'c5-podcast-plateia',
    title: { pt: 'C5 · Podcast ao vivo com plateia', en: 'C5 · Live podcast with an audience', es: 'C5 · Podcast en vivo con público' },
    chapter: { pt: 'Pequenas produções', en: 'Small productions', es: 'Producciones pequeñas' },
    client: { pt: 'Rede PodCasters · episódio gravado com público', en: 'PodCasters Network · episode recorded with a live audience', es: 'Red PodCasters · episodio grabado con público' },
    minLevel: 12,
    requires: ['c4-show-acustico'],
    budget: 4600,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: { pt: 'Episódio de podcast ao vivo, de 2 horas, com três apresentadores e um convidado na frente de 40 pessoas. Cada participante tem microfone e retorno de fone, a plateia ouve pelo PA e o áudio do episódio é gravado separado da live.', en: 'A two-hour live podcast episode with three hosts and a guest in front of 40 people. Each participant has a microphone and a headphone feed, the audience listens through the PA and the episode audio is recorded separately from the stream.', es: 'Episodio de podcast en vivo, de 2 horas, con tres presentadores y un invitado frente a 40 personas. Cada participante tiene micrófono y retorno de auricular, el público oye por el PA y el audio del episodio se graba aparte del directo.' },
    rundown: [
      ['19:00', { pt: 'Abertura', en: 'Opening', es: 'Apertura' }, { pt: 'Vinheta do programa rodando do corte; a plateia se acomoda.', en: 'Show ident running from the switcher; the audience settles in.', es: 'Vineta del programa saliendo del corte; el público se acomoda.' }],
      ['19:05', { pt: 'Apresentação', en: 'Introductions', es: 'Presentación' }, { pt: 'Os três apresentadores e o convidado se apresentam, cada um no seu microfone.', en: 'The three hosts and the guest introduce themselves, each on their own mic.', es: 'Los tres presentadores y el invitado se presentan, cada uno en su micrófono.' }],
      ['19:15', { pt: 'Bloco principal', en: 'Main segment', es: 'Bloque principal' }, { pt: 'Conversa de uma hora com quatro canais abertos e retorno nos quatro fones.', en: 'One hour of conversation with four open channels and return in all four earpieces.', es: 'Una hora de conversación con cuatro canales abiertos y retorno en los cuatro auriculares.' }],
      ['20:10', { pt: 'Perguntas da plateia', en: 'Audience questions', es: 'Preguntas del público' }, { pt: 'O microfone ambiente capta as perguntas e as risadas do público.', en: 'The ambient mic picks up the audience\'s questions and laughter.', es: 'El micrófono de ambiente capta las preguntas y las risas del público.' }],
      ['20:50', { pt: 'Encerramento', en: 'Closing', es: 'Cierre' }, { pt: 'Despedida, cartela final e fim da live; a gravação de áudio é encerrada.', en: 'Goodbyes, end card and end of the stream; the audio recording is stopped.', es: 'Despedida, placa final y fin de la transmisión; se detiene la grabación de audio.' }],
    ],
    notes: [
       { pt: 'São quatro pessoas falando: três microfones com fio e um de lapela para o convidado. Cada um ocupa um canal da mesa.', en: 'Four people are speaking: three wired microphones and one lav mic for the guest. Each takes a console channel.', es: 'Cuatro personas hablan: tres micrófonos con cable y uno de solapa para el invitado. Cada uno ocupa un canal de la mesa.' },
       { pt: 'O retorno tem que chegar nos quatro fones. A mesa manda uma saída auxiliar para o amplificador de fones de rack, que alimenta os quatro.', en: 'The return must reach all four earpieces. The console sends an aux output to the rack headphone amp, which feeds all four.', es: 'El retorno debe llegar a los cuatro auriculares. La mesa envía una salida auxiliar al amplificador de auriculares de rack, que alimenta los cuatro.' },
       { pt: 'A plateia ouve o programa pela caixa ativa; o distribuidor de áudio copia a master da mesa para o corte e para o PA.', en: 'The audience listens to the program through the powered speaker; the audio distributor copies the console master to the switcher and the PA.', es: 'El público escucha el programa por la caja activa; el distribuidor de audio copia la master de la mesa al corte y al PA.' },
       { pt: 'O episódio é gravado em áudio separado da live: outra saída auxiliar da mesa alimenta o gravador.', en: 'The episode is recorded as audio separate from the stream: another aux output of the console feeds the recorder.', es: 'El episodio se graba en audio separado del directo: otra salida auxiliar de la mesa alimenta la grabadora.' },
       { pt: 'O estúdio libera 3 tomadas e um ponto de internet. São 9 equipamentos na energia: duas réguas e uma tomada direta resolvem.', en: 'The studio provides 3 outlets and one internet drop. Nine devices need power: two power strips and one direct outlet are enough.', es: 'El estudio ofrece 3 tomas y un punto de internet. Nueve equipos necesitan energía: dos regletas y una toma directa bastan.' },
       { pt: 'A rede paga 4.600 pelo episódio ao vivo. Equipamentos, cabos e equipe precisam caber na verba.', en: 'The network pays 4,600 for the live episode. Equipment, cables and crew must fit within that budget.', es: 'La red paga 4.600 por el episodio en vivo. Equipos, cables y personal deben caber en el presupuesto.' },
    ],
    requirements: [
      { id: 'cams', label: { pt: '2 câmeras chegando no ar', en: '2 cameras on air', es: '2 cámaras en el aire' }, check: { type: 'reach', role: 'camera', min: 2 },
        hint: { pt: 'Uma PTZ no plano geral da mesa e uma POV no close de quem fala.', en: 'A PTZ on the panel wide shot and a POV on the speaker\'s close-up.', es: 'Una PTZ en el plano general de la mesa y una POV en el primer plano de quien habla.' } },
      { id: 'ptz', label: { pt: 'Câmera PTZ na mesa', en: 'PTZ camera on the panel', es: 'Cámara PTZ en la mesa' }, check: { type: 'reach', role: 'camera-ptz', min: 1 },
        hint: { pt: 'A PTZ cobre o plano geral sem ocupar um cinegrafista.', en: 'The PTZ covers the wide shot without tying up an operator.', es: 'La PTZ cubre el plano general sin ocupar un camarógrafo.' } },
      { id: 'mics', label: { pt: '4 microfones no ar', en: '4 microphones on air', es: '4 micrófonos en el aire' }, check: { type: 'reach', role: 'mic', min: 4 },
        hint: { pt: 'Três apresentadores e um convidado: quatro microfones chegando na transmissão.', en: 'Three presenters and a guest: four microphones reaching the stream.', es: 'Tres presentadores y un invitado: cuatro micrófonos que llegan a la transmisión.' } },
      { id: 'lapel', label: { pt: 'Lapela do convidado no ar', en: 'Guest\'s lav mic on air', es: 'Micro de lapela del invitado en el aire' }, check: { type: 'reach', role: 'mic-lapel', min: 1 },
        hint: { pt: 'O convidado senta no meio da mesa; a lapela com fio deixa as mãos livres.', en: 'The guest sits in the middle of the panel; the wired lav mic leaves hands free.', es: 'El invitado se sienta en medio de la mesa; la lapela con cable deja las manos libres.' } },
      { id: 'amb', label: { pt: 'Plateia no ar', en: 'Audience on air', es: 'Público en el aire' }, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone ambiente apontado para o público: as perguntas e risadas precisam entrar na live.', en: 'Ambient mic pointed at the crowd: questions and laughter must enter the stream.', es: 'Micrófono ambiental apuntado al público: las preguntas y risas deben entrar en la transmisión.' } },
      { id: 'returns', label: { pt: 'Retorno nos 4 fones', en: 'Return in the 4 earpieces', es: 'Retorno en los 4 auriculares' }, check: { type: 'fed', role: 'headphone', min: 4 },
        hint: { pt: 'A saída auxiliar da mesa vai para o amplificador de fones de rack; um fone por participante.', en: 'The mixer\'s aux output goes to the rack headphone amp; one earpiece per participant.', es: 'La salida auxiliar de la mesa va al amplificador de auriculares de rack; un auricular por participante.' } },
      { id: 'pa', label: { pt: 'Plateia ouvindo pelo PA', en: 'Audience listening through the PA', es: 'Público escuchando por el PA' }, check: { type: 'fed', role: 'pa-speaker', min: 1 },
        hint: { pt: 'A caixa ativa recebe uma cópia da master da mesa. Sem ela, o público não ouve os apresentadores.', en: 'The powered speaker gets a copy of the mixer master. Without it, the audience can\'t hear the hosts.', es: 'El altavoz activo recibe una copia de la master de la mesa. Sin él, el público no oye a los presentadores.' } },
      { id: 'rec-audio', label: { pt: 'Gravação em áudio do episódio', en: 'Audio recording of the episode', es: 'Grabación de audio del episodio' }, check: { type: 'fed', role: 'audio-recorder', min: 1 },
        hint: { pt: 'O gravador recebe uma saída auxiliar da mesa, fora do caminho da live.', en: 'The recorder gets an aux output from the mixer, off the stream path.', es: 'El grabador recibe una salida auxiliar de la mesa, fuera de la ruta de la transmisión.' } },
      { id: 'mixer', label: { pt: 'Corte no computador ou mesa', en: 'Switching on a computer or switcher', es: 'Corte en computadora o switcher' }, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'O corte junta as câmeras e o áudio da mesa e manda o programa para a internet.', en: 'The switcher combines the cameras and mixer audio and sends the program to the internet.', es: 'El corte junta las cámaras y el audio de la mesa y envía el programa a internet.' } },
      { id: 'mv', label: { pt: 'Multiview para o operador', en: 'Multiview for the operator', es: 'Multiview para el operador' }, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor numa saída do corte para acompanhar quem está falando.', en: 'Connect a monitor to a switcher output to see who\'s speaking.', es: 'Conecta un monitor a una salida del corte para ver quién habla.' } },
      { id: 'power', label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' }, check: { type: 'allActive' },
        hint: { pt: 'Corte, 2 câmeras, mesa, amplificador, PA, distribuidor, gravador e monitor pedem energia.', en: 'Switcher, 2 cameras, mixer, amp, PA, distributor, recorder and monitor need power.', es: 'Corte, 2 cámaras, mesa, amplificador, PA, distribuidor, grabador y monitor necesitan energía.' } },
      { id: 'tripe', label: { pt: 'Um tripé por câmera', en: 'One tripod per camera', es: 'Un trípode por cámara' }, check: { type: 'perRole', role: 'tripod', per: 'camera' },
        hint: { pt: 'Duas câmeras, dois tripés.', en: 'Two cameras, two tripods.', es: 'Dos cámaras, dos trípodes.' } },
      { id: 'op', label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de corte contratado' }, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Com quatro pessoas na mesa, alguém precisa escolher quem está no ar.', en: 'With four people at the panel, someone must pick who is on air.', es: 'Con cuatro personas en la mesa, alguien debe elegir quién está en el aire.' } },
      { id: 'audio', label: { pt: 'Técnico de áudio contratado', en: 'Audio technician hired', es: 'Técnico de audio contratado' }, check: { type: 'count', role: 'audio-tech', min: 1 },
        hint: { pt: 'Quatro microfones, quatro retornos, PA e gravação: o áudio precisa de alguém dedicado.', en: 'Four mics, four returns, PA and recording: audio needs a dedicated person.', es: 'Cuatro micrófonos, cuatro retornos, PA y grabación: el audio necesita una persona dedicada.' } },
      { id: 'budget', label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' }, check: { type: 'budget' },
        hint: { pt: 'O estúdio é pequeno: HDMI resolve o vídeo. O dinheiro vai para os microfones, os retornos e a gravação.', en: 'The studio is small: HDMI handles video. The money goes to mics, returns and recording.', es: 'El estudio es pequeño: HDMI resuelve el vídeo. El dinero va a micrófonos, los retornos y la grabación.' } },
    ]
  },
  {
    id: 'c6-treinamento-encoder',
    title: { pt: 'C6 · Treinamento corporativo com encoder separado', en: 'C6 · Corporate training with a separate encoder', es: 'C6 · Capacitación corporativa con encoder separado' },
    chapter: { pt: 'Eventos sociais e corporativos', en: 'Social and corporate events', es: 'Eventos sociales y corporativos' },
    client: { pt: 'Grupo Andrade · treinamento de liderança', en: 'Andrade Group · leadership training', es: 'Grupo Andrade · capacitación de liderazgo' },
    minLevel: 15,
    requires: ['c5-podcast-plateia'],
    budget: 5400,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: { pt: 'Treinamento de 3 horas para 60 gestores, com dois instrutores no palco e um painel de convidados. O programa vai para a internet por um encoder separado do corte, a apresentação entra em SDI e o áudio do treinamento é gravado para o RH.', en: 'A three-hour training session for 60 managers, with two instructors on stage and a guest panel. The program reaches the internet through an encoder separate from the switcher, the presentation comes in over SDI and the training audio is recorded for HR.', es: 'Capacitación de 3 horas para 60 gerentes, con dos instructores en el escenario y un panel de invitados. El programa va a internet por un encoder separado del corte, la presentación entra por SDI y el audio de la capacitación se graba para RR. HH.' },
    rundown: [
      ['08:30', { pt: 'Abertura', en: 'Opening', es: 'Apertura' }, { pt: 'Cartela do treinamento e apresentação da pauta no telão.', en: 'Training slate and agenda on the big screen.', es: 'Placa de la capacitación y presentación de la agenda en la pantalla grande.' }],
      ['08:40', { pt: 'Módulo 1', en: 'Module 1', es: 'Módulo 1' }, { pt: 'A instrutora fala no headset e caminha pelo palco; a câmera broadcast acompanha.', en: 'The instructor speaks on a headset and walks the stage; the broadcast camera follows her.', es: 'La instructora habla por headset y camina por el escenario; la cámara broadcast la sigue.' }],
      ['10:00', { pt: 'Painel', en: 'Panel', es: 'Panel' }, { pt: 'Dois convidados sentados com lapela; a PTZ fecha no painel.', en: 'Two guests seated with lav mics; the PTZ closes in on the panel.', es: 'Dos invitados sentados con micrófonos de solapa; la PTZ enfoca el panel.' }],
      ['11:00', { pt: 'Encerramento', en: 'Closing', es: 'Cierre' }, { pt: 'Perguntas da plateia, agradecimento e cartela final.', en: 'Audience questions, thank-yous and end card.', es: 'Preguntas del público, agradecimiento y placa final.' }],
      ['11:30', { pt: 'Fim da live', en: 'End of stream', es: 'Fin de la transmisión' }, { pt: 'A transmissão é encerrada e a gravação de áudio é finalizada para o RH.', en: 'The broadcast ends and the audio recording for HR is finalized.', es: 'Termina la emisión y se finaliza la grabación de audio para RR. HH.' }],
    ],
    notes: [
       { pt: 'O treinamento tem dois blocos de vídeo: as câmeras entram em SDI no switcher, e o notebook da apresentação entra por um conversor HDMI → SDI.', en: 'The training has two video paths: cameras feed the switcher over SDI, and the presenter\'s laptop goes in through an HDMI-to-SDI converter.', es: 'La capacitación tiene dos bloques de vídeo: las cámaras entran por SDI al corte y la notebook de la presentación entra por un conversor HDMI → SDI.' },
       { pt: 'O corte não vai direto para a internet: ele manda o programa em SDI para o encoder, e só o encoder transmite. Se o corte reiniciar, a live continua.', en: 'The switcher doesn\'t go straight to the internet: it sends the program over SDI to the encoder, and only the encoder transmits. If the switcher restarts, the stream continues.', es: 'El corte no va directo a internet: envía el programa por SDI al encoder, y solo el encoder transmite. Si el corte se reinicia, la emisión continúa.' },
       { pt: 'A apresentação é uma fonte do corte. A saída HDMI do notebook precisa passar pelo conversor antes de entrar no switcher SDI.', en: 'The presentation is a switcher source. The laptop\'s HDMI output must pass through the converter before entering the SDI switcher.', es: 'La presentación es una fuente del corte. La salida HDMI de la notebook debe pasar por el conversor antes de entrar al corte SDI.' },
       { pt: 'O áudio tem headset da instrutora e duas lapelas para o painel, todos na mesa. Uma saída auxiliar da mesa alimenta o gravador de áudio do RH.', en: 'Audio is the instructor\'s headset and two panel lav mics, all on the console. An aux output of the console feeds the HR audio recorder.', es: 'El audio es el headset de la instructora y dos micrófonos de solapa del panel, todos en la mesa. Una salida auxiliar de la mesa alimenta la grabadora de audio de RR. HH.' },
       { pt: 'A sala libera 3 tomadas e um ponto de internet. São 9 equipamentos na energia: duas réguas e uma tomada direta resolvem.', en: 'The room provides 3 outlets and one internet drop. Nine devices need power: two power strips and one direct outlet are enough.', es: 'La sala ofrece 3 tomas y un punto de internet. Nueve equipos necesitan energía: dos regletas y una toma directa bastan.' },
       { pt: 'O grupo reservou 5.400 para o treinamento. Equipamentos, cabos e equipe precisam caber na verba.', en: 'The group set aside 5,400 for the training. Equipment, cables and crew must fit within that budget.', es: 'El grupo reservó 5.400 para la capacitación. Equipos, cables y personal deben caber en el presupuesto.' },
    ],
    requirements: [
      { id: 'cams', label: { pt: '2 câmeras chegando no ar', en: '2 cameras on air', es: '2 cámaras en el aire' }, check: { type: 'reach', role: 'camera', min: 2 },
        hint: { pt: 'Uma câmera broadcast no palco e uma PTZ no painel; as duas entram no corte.', en: 'A broadcast camera on the stage and a PTZ on the LED wall; both enter the switcher.', es: 'Una cámara de broadcast en el escenario y una PTZ en la pantalla; ambas entran en el corte.' } },
      { id: 'broadcast', label: { pt: 'Câmera broadcast no palco', en: 'Broadcast camera on the stage', es: 'Cámara de broadcast en el escenario' }, check: { type: 'reach', role: 'camera-broadcast', min: 1 },
        hint: { pt: 'A câmera de ombro tem saídas SDI e aguenta o treinamento longo.', en: 'The shoulder camera has SDI outputs and lasts the long training.', es: 'La cámara de hombro tiene salidas SDI y aguanta la capacitación larga.' } },
      { id: 'sdi', label: { pt: '2 câmeras chegando por SDI', en: '2 cameras arriving via SDI', es: '2 cámaras que llegan por SDI' }, check: { type: 'via', role: 'camera', cable: 'sdi', min: 2 },
        hint: { pt: 'O switcher desta fase é SDI: leve as duas câmeras por SDI até ele.', en: 'This phase\'s switcher is SDI: run both cameras to it over SDI.', es: 'El switcher de esta fase es SDI: lleva las dos cámaras por SDI hasta él.' } },
      { id: 'slides', label: { pt: 'Apresentação no ar', en: 'Presentation on air', es: 'Presentación en el aire' }, check: { type: 'reach', role: 'slides', min: 1 },
        hint: { pt: 'O notebook da apresentação é uma fonte do corte: HDMI → conversor → SDI.', en: 'The presentation laptop is a switcher source: HDMI → converter → SDI.', es: 'La notebook de la presentación es una fuente del corte: HDMI → conversor → SDI.' } },
      { id: 'mics', label: { pt: '3 fontes de voz no ar', en: '3 voice sources on air', es: '3 fuentes de voz en el aire' }, check: { type: 'reach', role: 'mic', min: 3 },
        hint: { pt: 'Headset da instrutora e duas lapelas do painel: três microfones na mesa.', en: 'Instructor\'s headset and two panel lav mics: three mics on the mixer.', es: 'Headset de la instructora y dos lapelas del panel: tres micrófonos en la mesa.' } },
      { id: 'headset', label: { pt: 'Headset da instrutora no ar', en: 'Instructor\'s headset on air', es: 'Headset de la instructora en el aire' }, check: { type: 'reach', role: 'mic-headset', min: 1 },
        hint: { pt: 'O headset deixa a instrutora com as mãos livres para escrever no quadro.', en: 'The headset leaves the instructor\'s hands free to write on the board.', es: 'El headset deja a la instructora las manos libres para escribir en la pizarra.' } },
      { id: 'lapel', label: { pt: '2 lapelas do painel no ar', en: '2 panel lav mics on air', es: '2 micros de lapela del panel en el aire' }, check: { type: 'reach', role: 'mic-lapel', min: 2 },
        hint: { pt: 'Cada convidado do painel usa uma lapela com fio, num canal da mesa.', en: 'Each panel guest uses a wired lav mic, on a mixer channel.', es: 'Cada invitado del panel usa una lapela con cable, en un canal de la mesa.' } },
      { id: 'encoder', label: { pt: 'Programa indo pelo encoder separado', en: 'Program going out through the separate encoder', es: 'Programa que sale por el encoder separado' }, check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 },
        hint: { pt: 'O corte manda o programa para o encoder, e só o encoder vai para a internet. Não ligue o switcher direto na rede.', en: 'The switcher sends the program to the encoder, and only the encoder goes to the internet. Don\'t connect the switcher straight to the network.', es: 'El corte envía el programa al encoder, y solo el encoder va a internet. No conectes el switcher directo a la red.' } },
      { id: 'mv', label: { pt: 'Multiview para o operador', en: 'Multiview for the operator', es: 'Multiview para el operador' }, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor numa saída do switcher para acompanhar câmeras e apresentação.', en: 'Connect a monitor to an output on the switcher to follow cameras and presentation.', es: 'Conecta un monitor a una salida del switcher para seguir cámaras y presentación.' } },
      { id: 'rec-audio', label: { pt: 'Gravação em áudio do treinamento', en: 'Audio recording of the training', es: 'Grabación de audio de la capacitación' }, check: { type: 'fed', role: 'audio-recorder', min: 1 },
        hint: { pt: 'O gravador recebe uma saída auxiliar da mesa, fora do caminho da live.', en: 'The recorder gets an aux output from the mixer, off the stream path.', es: 'El grabador recibe una salida auxiliar de la mesa, fuera de la ruta de la transmisión.' } },
      { id: 'power', label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' }, check: { type: 'allActive' },
        hint: { pt: 'Switcher, encoder, 2 câmeras, notebook, conversor, mesa, gravador e monitor pedem energia.', en: 'Switcher, encoder, 2 cameras, laptop, converter, mixer, recorder and monitor need power.', es: 'Switcher, encoder, 2 cámaras, notebook, conversor, mesa, grabador y monitor necesitan energía.' } },
      { id: 'tripe', label: { pt: 'Um tripé por câmera', en: 'One tripod per camera', es: 'Un trípode por cámara' }, check: { type: 'perRole', role: 'tripod', per: 'camera' },
        hint: { pt: 'O treinamento é longo: um tripé por câmera.', en: 'The training is long: one tripod per camera.', es: 'La capacitación es larga: un trípode por cámara.' } },
      { id: 'op', label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de corte contratado' }, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa cortar entre palco, painel e apresentação durante o treinamento.', en: 'Someone must cut between stage, LED wall and presentation during the training.', es: 'Alguien debe cortar entre escenario, pantalla LED y presentación durante la capacitación.' } },
      { id: 'video', label: { pt: 'Técnico de vídeo contratado', en: 'Video technician hired', es: 'Técnico de vídeo externo' }, check: { type: 'count', role: 'video-tech', min: 1 },
        hint: { pt: 'SDI, conversor, encoder e monitoração: alguém precisa cuidar da infraestrutura de vídeo.', en: 'SDI, converter, encoder and monitoring: someone must handle the video infrastructure.', es: 'SDI, conversor, encoder y monitorización: alguien debe cuidar la infraestructura de vídeo.' } },
      { id: 'audio', label: { pt: 'Técnico de áudio contratado', en: 'Audio technician hired', es: 'Técnico de audio contratado' }, check: { type: 'count', role: 'audio-tech', min: 1 },
        hint: { pt: 'Headset, duas lapelas e gravação: o áudio do treinamento precisa de alguém dedicado.', en: 'Headset, two lav mics and recording: the training audio needs a dedicated person.', es: 'Headset, dos lapelas y grabación: el audio de la capacitación necesita una persona dedicada.' } },
      { id: 'budget', label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' }, check: { type: 'budget' },
        hint: { pt: 'O encoder separado e a câmera broadcast pesam; a mesa analógica de 8 canais já cobre os três microfones.', en: 'The separate encoder and broadcast camera are pricey; the 8-channel analog mixer already covers the three mics.', es: 'El encoder separado y la cámara de broadcast pesan; la mesa analógica de 8 canales ya cubre los tres micrófonos.' } },
    ]
  },
];

// O motor (engine/graph.js) monta avisos com `${label}`; o rótulo em pt é devolvido
// por toString não enumerável, sem alterar as chaves { pt, en, es } usadas por tx().
const ptText = function () { return this.pt; };
for (const b of CAMPAIGN_C4_C6) for (const r of b.requirements) {
  Object.defineProperty(r.label, 'toString', { value: ptText });
}

// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C4_C6 = {
  "c4-show-acustico": {
    "cams": "C4 · ",
    "mixer": "C4 · ",
    "mv": "C4 · ",
    "power": "C4 · ",
    "tripe": "C4 · ",
    "op": "C4 · ",
    "audio": "C4 · ",
    "budget": "C4 · "
  },
  "c5-podcast-plateia": {
    "cams": "C5 · ",
    "mics": "C5 · ",
    "amb": "C5 · ",
    "returns": "C5 · ",
    "pa": "C5 · ",
    "mixer": "C5 · ",
    "mv": "C5 · ",
    "power": "C5 · ",
    "tripe": "C5 · ",
    "op": "C5 · ",
    "audio": "C5 · ",
    "budget": "C5 · "
  },
  "c6-treinamento-encoder": {
    "cams": "C6 · ",
    "encoder": "C6 · ",
    "mv": "C6 · ",
    "power": "C6 · ",
    "tripe": "C6 · ",
    "op": "C6 · ",
    "audio": "C6 · ",
    "budget": "C6 · "
  }
};
for (const phase of CAMPAIGN_C4_C6) {
  const prefixes = LABEL_PREFIXES_C4_C6[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
