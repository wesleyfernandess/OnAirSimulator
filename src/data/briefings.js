// Briefings (fases). Os requisitos usam um mini-DSL avaliado em engine/graph.js:
//  reach   { role, min }      -> N equipamentos com essa função com sinal chegando na internet
//  monitor { role? }          -> um equipamento com esse role (padrão 'monitor') ligado e recebendo cabo de
//                                sinal direto de um mixer que está no ar. Ex.: { type: 'monitor' } = multiview;
//                                { type: 'monitor', role: 'screen' } = programa no telão do local
//  allActive {}               -> todo equipamento no tabuleiro está funcionando (energia, pilha, lente)
//  count   { role, min }      -> N itens com essa função no tabuleiro (ex.: operador)
//  perRole { role, per }      -> pelo menos um "role" para cada "per" (ex.: tripé por câmera)
//  fed     { role, min }      -> N equipamentos com essa função, ligados, recebendo som que saiu de
//                                um microfone (ex.: retorno nos fones: mic -> mesa de som -> amplificador -> fone)
//  via     { role, cable, min } -> N equipamentos com essa função no ar cujo sinal chega na internet passando
//                                por pelo menos um cabo do tipo `cable`. Ex.: { role:'camera', cable:'sdi', min:3 }:
//                                câmera HDMI -> conversor HDMI→SDI -> cabo SDI -> captura conta; HDMI direto não conta
//  shows   { role, source, min } -> N telas (role `role`, ligadas) mostrando um equipamento com role `source`.
//                                O que a tela mostra é o primeiro equipamento com role subindo pelo cabo de sinal
//                                que entra nela, atravessando itens sem role (distribuidor, conversor, captura).
//                                Ex.: { role:'return-tv', source:'projection', min:1 }: TV ← distribuidor ← PC de
//                                projeção conta; TV ← PC de corte mostra 'mixer', não a projeção
//  through { role, via, min }   -> N equipamentos com essa função no ar que só chegam na internet passando por um
//                                equipamento ligado com role `via`. Ex.: { role:'mixer', via:'encoder', min:1 }:
//                                corte → captura → PC encoder → internet conta; corte direto na internet não conta
//                                (nem se houver os dois caminhos ao mesmo tempo)
//  bypass  { role, skip, min } -> N equipamentos com essa função que continuam no ar com os equipamentos de role `skip`
//                                desligados (o contrário do through). Ex.: { role:'camera', skip:'replay', min:3 }:
//                                câmera → placa de captura do corte conta; câmera → replay → corte não conta, porque o
//                                corte perde a câmera enquanto o replay roda. Sem `skip` na bancada, funciona como reach
//  operated { min?, noPtz? }  -> N posições de câmera com alguém mexendo (seguir palestrante, plateia, bola).
//                                Cada cinegrafista (role camera-operator) ligado na bancada vale 1. Sem noPtz, cada
//                                câmera PTZ ligada e controlada também vale 1: controlada = cabo de rede (rj45) até um
//                                controle de PTZ ligado, direto ou passando por switch de rede. PTZ sem controle não
//                                vale. Sem min/noPtz no check, o motor lê briefing.cameras (abaixo). O check conta
//                                posições, não qual câmera: o roteiro diz quais são as móveis.
//                                Ex.: { type: 'operated' } com cameras { moving: 1 }: 3 câmeras comuns + 1 cinegrafista
//                                passa; 2 comuns + 1 PTZ ligada ao controle também passa
//  budget  {}                 -> custo total do setup (equipamentos, cabos e equipe) <= briefing.budget
//
// Campo de câmeras (contrato docs/contratos/cameras-operadas.md):
//  cameras { moving, noPtz? } -> moving = quantas posições de câmera o roteiro pede com alguém operando (0 = todas
//                                fixas no tripé, ex. podcast). O jogador escolhe: cinegrafista na câmera comum OU câmera
//                                PTZ com o controle na mão do operador do corte. noPtz: true só quando o texto do cliente
//                                recusa PTZ (ex. futsal: a bola muda de lado rápido demais); aí só cinegrafista conta.
//                                O roteiro sempre diz em texto quantas posições são móveis e por quê.
//
// Campos do briefing ligados ao orçamento (v0.3):
//  budget                     -> verba/cachê fixo que o cliente paga pelo evento, em $ (moeda neutra do jogo)
//  stars.efficiency           -> 3ª estrela pede custo <= custo da referência × efficiency
//  stars.mistakes             -> encaixes recusados tolerados para a 3ª estrela (F1 3, F2 2, F3 1, F4 em diante 0)
//  minLevel                   -> nível da Carreira que libera a fase (v0.2)
//
// Campo do local:
//  venue                      -> ids de equipamentos fixos do local (fixed: true) que já começam na bancada.
//                                Padrão, sem venue: ['local-tomada', 'local-internet'].
//                                Ex.: Fase 3 acrescenta 'local-mesa-pa' (mesa do PA da igreja) e 'local-telao'.
//
// Roles novos da Fase 4: encoder (PC encoder), projection (PC de projeção), return-tv (TV de retorno do palco),
// mic-wired (microfone com fio), mic-stand (pedestal de microfone).
//
// Dificuldades: a mesma fase jogada com regras de pontuação diferentes, sem duplicar briefings.
// O motor aplica o perfil com applyDifficulty(briefing, perfil) (engine/graph.js). A escolha fica salva junto
// com a bancada da fase (`onair-bancada-<id>`, campo `difficulty`); save antigo sem o campo continua Normal
// (savedDifficulty). Os requisitos e a montagem não mudam: só verba, 3ª estrela e dicas.
// Campos de cada perfil:
//  id              -> identificador salvo no save ('facil' | 'normal' | 'profissional')
//  name            -> nome mostrado no seletor
//  summary         -> uma frase didática dizendo o que muda em relação à fase Normal
//  budgetFactor    -> multiplica a verba da fase (resultado arredondado a $ 10)
//  efficiencyDelta -> soma ao stars.efficiency da fase (3ª estrela: custo <= referência × fator)
//  mistakesDelta   -> soma à tolerância de encaixes recusados da fase (stars.mistakes)
//  zeroMistakes    -> ignora a tolerância da fase: nenhum encaixe recusado para a 3ª estrela
//  hints           -> true mostra a dica de cada requisito que falha no teste de transmissão
//
// Idiomas (docs/contratos/i18n.md, Etapa 2): todo texto visível é { pt, en, es } e a UI lê com tx().
// Campos traduzidos: title, client, summary, rundown (2º e 3º itens; o horário não), notes, label e hint dos
// requisitos, name e summary das dificuldades, title de UPCOMING. Vocabulário: docs/contratos/i18n-vocabulario.md.
// O motor (engine/graph.js) monta avisos com `${label}`: por isso o label de cada requisito ganha, no fim do
// arquivo, um toString não enumerável que devolve o pt. O motor continua escrevendo em pt e a UI traduz pelos
// moldes eng.* (o rótulo do requisito em si é trocado pelo tx(label) na UI).
export const DEFAULT_DIFFICULTY = 'normal';
export const DIFFICULTIES = [
  {
    id: 'facil',
    name: { pt: 'Fácil', en: 'Easy', es: 'Fácil' },
    summary: {
      pt: 'Para aprender sem pressão: verba 5% maior, 3ª estrela com 10% a mais de folga no custo e 2 encaixes errados a mais tolerados. Dicas ligadas.',
      en: 'To learn without pressure: 5% bigger budget, 10% more cost slack for the 3rd star and 2 more wrong plugs tolerated. Hints on.',
      es: 'Para aprender sin presión: presupuesto 5% mayor, 10% más de margen de costo para la 3.ª estrella y 2 conexiones incorrectas más toleradas. Pistas activadas.'
    },
    budgetFactor: 1.05,
    efficiencyDelta: 0.10,
    mistakesDelta: 2,
    hints: true
  },
  {
    id: 'normal',
    name: { pt: 'Normal', en: 'Normal', es: 'Normal' },
    summary: {
      pt: 'A fase como o cliente pediu: verba, folga de custo e encaixes errados tolerados do próprio briefing. Dicas ligadas.',
      en: 'The phase as the client asked: budget, cost slack and tolerated wrong plugs from the briefing itself. Hints on.',
      es: 'La fase tal como la pidió el cliente: presupuesto, margen de costo y conexiones incorrectas toleradas del propio briefing. Pistas activadas.'
    },
    budgetFactor: 1,
    efficiencyDelta: 0,
    mistakesDelta: 0,
    hints: true
  },
  {
    id: 'profissional',
    name: { pt: 'Profissional', en: 'Professional', es: 'Profesional' },
    summary: {
      pt: 'Como num evento de verdade: verba 3% menor, 3ª estrela só com custo até o do setup enxuto de referência e nenhum encaixe errado. Sem dicas no teste de transmissão.',
      en: 'Like a real event: 3% smaller budget, 3rd star only with a cost up to the lean reference setup and no wrong plugs. No hints in the stream test.',
      es: 'Como en un evento real: presupuesto 3% menor, 3.ª estrella solo con un costo hasta el del setup de referencia ajustado y ninguna conexión incorrecta. Sin pistas en la prueba de transmisión.'
    },
    budgetFactor: 0.97,
    efficiencyDelta: -0.05,
    zeroMistakes: true,
    hints: false
  }
];

// Rótulos que se repetem em várias fases (mesmo texto nas três línguas).
const L = {
  mixer: { pt: 'Corte num computador ou mesa de corte', en: 'Switching on a computer or hardware switcher', es: 'Corte en una computadora o mezclador' },
  mv: { pt: 'Multiview para o operador', en: 'Multiview for the operator', es: 'Multivista para el operador' },
  power: { pt: 'Tudo ligado e funcionando', en: 'Everything powered and working', es: 'Todo encendido y funcionando' },
  tripe: { pt: 'Um tripé por câmera', en: 'One tripod per camera', es: 'Un trípode por cámara' },
  op: { pt: 'Operador contratado', en: 'Operator hired', es: 'Operador contratado' },
  budget: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' },
  sdi: { pt: 'Câmeras longe chegando por SDI', en: 'Far cameras arriving over SDI', es: 'Cámaras lejanas llegando por SDI' },
  pa: { pt: 'Áudio da mesa do PA no ar', en: 'PA console audio on air', es: 'Audio de la consola del PA al aire' },
  amb: { pt: 'Congregação (ambiente) no ar', en: 'Congregation (ambient) on air', es: 'Congregación (ambiente) al aire' },
  moving: { pt: 'Câmera móvel com alguém operando', en: 'Moving camera with someone operating it', es: 'Cámara móvil con alguien operándola' }
};
// Dicas repetidas.
const H = {
  tripods: { pt: 'Adicione tripés do catálogo.', en: 'Add tripods from the catalog.', es: 'Agrega trípodes desde el catálogo.' },
  videoTripods: { pt: 'Adicione tripés de vídeo do catálogo.', en: 'Add video tripods from the catalog.', es: 'Agrega trípodes de video desde el catálogo.' },
  opDay: { pt: 'Alguém precisa operar o corte no dia.', en: 'Someone has to run the switcher on the day.', es: 'Alguien tiene que operar el corte el día del evento.' },
  mvDirect: { pt: 'O monitor do operador liga direto numa saída do corte.', en: 'The operator’s monitor connects straight to a switcher output.', es: 'El monitor del operador se conecta directo a una salida del corte.' },
  mvNothing: { pt: 'O monitor do operador liga direto numa saída do corte, sem nada no meio.', en: 'The operator’s monitor connects straight to a switcher output, with nothing in between.', es: 'El monitor del operador se conecta directo a una salida del corte, sin nada en el medio.' }
};

export const BRIEFINGS = [
  {
    id: 'f1-forum',
    title: { pt: 'Fase 1 · Fórum com palestra', en: 'Phase 1 · Forum with a talk', es: 'Fase 1 · Foro con conferencia' },
    client: { pt: 'Associação Comercial da cidade', en: 'The city’s Chamber of Commerce', es: 'Cámara de Comercio de la ciudad' },
    minLevel: 1,
    budget: 3850,
    stars: { efficiency: 1.06, mistakes: 3 },
    cameras: { moving: 1 },
    summary: {
      pt: 'Evento de 3 horas num auditório, transmitido ao vivo pela internet. Você monta toda a produção do zero.',
      en: 'A 3-hour event in an auditorium, streamed live on the internet. You build the whole production from scratch.',
      es: 'Evento de 3 horas en un auditorio, transmitido en vivo por internet. Armas toda la producción desde cero.'
    },
    rundown: [
      ['00:00',
        { pt: 'Cartela de abertura', en: 'Opening title card', es: 'Placa de apertura' },
        { pt: 'Arte parada com o nome do evento, rodando do computador.', en: 'Still graphic with the event name, playing from the computer.', es: 'Arte fija con el nombre del evento, reproducida desde la computadora.' }],
      ['00:01',
        { pt: 'Apresentador entra', en: 'Host walks on', es: 'Entra el presentador' },
        { pt: 'Abre o evento andando pelo palco, com microfone sem fio.', en: 'Opens the event walking across the stage, with a wireless mic.', es: 'Abre el evento caminando por el escenario, con micrófono inalámbrico.' }],
      ['00:05',
        { pt: 'Vídeo introdutório', en: 'Intro video', es: 'Video introductorio' },
        { pt: 'Vídeo institucional de 2 minutos.', en: '2-minute corporate video.', es: 'Video institucional de 2 minutos.' }],
      ['00:08',
        { pt: 'Palestra', en: 'Talk', es: 'Conferencia' },
        { pt: 'Palestrante fala no púlpito, com microfone, e passa slides de PowerPoint no notebook dele.', en: 'The speaker talks at the lectern, with a mic, and advances PowerPoint slides on his own laptop.', es: 'El conferencista habla en el atril, con micrófono, y pasa diapositivas de PowerPoint en su notebook.' }],
      ['00:08',
        { pt: '3 câmeras, 1 móvel', en: '3 cameras, 1 moving', es: '3 cámaras, 1 móvil' },
        { pt: 'Plano geral e close do palco ficam parados no tripé. A terceira é móvel: segue o palestrante quando ele sai do púlpito e vira para a plateia nas perguntas. Corte ao vivo entre as três.', en: 'The wide shot and the stage close-up stay locked off on their tripods. The third one moves: it follows the speaker when he leaves the lectern and turns to the audience during questions. Switched live between the three.', es: 'El plano general y el primer plano del escenario quedan fijos en el trípode. La tercera es móvil: sigue al conferencista cuando sale del atril y gira hacia el público en las preguntas. Corte en vivo entre las tres.' }],
      ['02:50',
        { pt: 'Vídeo de encerramento', en: 'Closing video', es: 'Video de cierre' },
        { pt: 'Vídeo dos patrocinadores e fim da transmissão.', en: 'Sponsors video and end of the stream.', es: 'Video de los patrocinadores y fin de la transmisión.' }]
    ],
    notes: [
      { pt: 'Áudio ambiente da plateia (palmas, perguntas) tem que estar na transmissão.', en: 'Ambient sound from the audience (applause, questions) has to be in the stream.', es: 'El sonido ambiente del público (aplausos, preguntas) tiene que estar en la transmisión.' },
      { pt: 'O local só tem 3 tomadas e um ponto de internet cabeada perto da house mix.', en: 'The venue only has 3 outlets and one wired internet drop near the house mix.', es: 'El lugar solo tiene 3 tomas y un punto de internet por cable cerca del house mix.' },
      { pt: 'O cliente paga um valor fechado pelo evento (a verba do briefing). O custo do setup soma equipamentos, cabos e equipe; o que sobrar é o lucro da produtora.', en: 'The client pays a fixed fee for the event (the briefing budget). The setup cost adds up equipment, cables and crew; whatever is left is the production company’s profit.', es: 'El cliente paga un monto cerrado por el evento (el presupuesto del briefing). El costo del setup suma equipos, cables y personal; lo que sobre es la ganancia de la productora.' }
    ],
    requirements: [
      { id: 'cams', label: { pt: '3 câmeras chegando no ar', en: '3 cameras on air', es: '3 cámaras llegando al aire' }, check: { type: 'reach', role: 'camera', min: 3 },
        hint: { pt: 'Câmera → (conversor) → captura ou mesa de corte → computador → internet.', en: 'Camera → (converter) → capture card or switcher → computer → internet.', es: 'Cámara → (conversor) → capturadora o mezclador → computadora → internet.' } },
      { id: 'mixer', label: L.mixer, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'Alguém precisa juntar as fontes e mandar para a internet.', en: 'Something has to gather the sources and send them to the internet.', es: 'Algo tiene que juntar las fuentes y mandarlas a internet.' } },
      { id: 'slides', label: { pt: 'Slides do palestrante no ar', en: 'Speaker’s slides on air', es: 'Diapositivas del conferencista al aire' }, check: { type: 'reach', role: 'slides', min: 1 },
        hint: { pt: 'Saída HDMI do notebook precisa entrar numa captura ou na mesa de corte.', en: 'The laptop’s HDMI output has to go into a capture card or the switcher.', es: 'La salida HDMI de la notebook tiene que entrar en una capturadora o en el mezclador.' } },
      { id: 'playback', label: { pt: 'Cartela e vídeos rodando', en: 'Title card and videos playing', es: 'Placa y videos reproduciéndose' }, check: { type: 'reach', role: 'playback', min: 1 },
        hint: { pt: 'Um computador ou notebook no fluxo roda os vídeos.', en: 'A computer or laptop in the chain plays the videos.', es: 'Una computadora o notebook en el flujo reproduce los videos.' } },
      { id: 'mic-sf', label: { pt: 'Microfone sem fio do apresentador no ar', en: 'Host’s wireless mic on air', es: 'Micrófono inalámbrico del presentador al aire' }, check: { type: 'reach', role: 'mic-wireless', min: 1 },
        hint: { pt: 'Microfone sem fio precisa de pilhas, receptor e uma entrada XLR.', en: 'A wireless mic needs batteries, a receiver and an XLR input.', es: 'El micrófono inalámbrico necesita pilas, receptor y una entrada XLR.' } },
      { id: 'mics', label: { pt: '3 microfones no ar (2 vozes + ambiente)', en: '3 mics on air (2 voices + ambient)', es: '3 micrófonos al aire (2 voces + ambiente)' }, check: { type: 'reach', role: 'mic', min: 3 },
        hint: { pt: 'Apresentador + palestrante + ambiente = 3 microfones chegando no ar.', en: 'Host + speaker + ambient = 3 mics reaching air.', es: 'Presentador + conferencista + ambiente = 3 micrófonos llegando al aire.' } },
      { id: 'amb', label: { pt: 'Áudio ambiente no ar', en: 'Ambient sound on air', es: 'Sonido ambiente al aire' }, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone condensador apontado para a plateia.', en: 'Condenser mic pointed at the audience.', es: 'Micrófono de condensador apuntando al público.' } },
      { id: 'mv', label: L.mv, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor na saída do computador ou da mesa de corte.', en: 'Connect a monitor to the output of the computer or switcher.', es: 'Conecta un monitor a la salida de la computadora o del mezclador.' } },
      { id: 'power', label: L.power, check: { type: 'allActive' },
        hint: { pt: 'Confira energia, pilhas e lentes.', en: 'Check power, batteries and lenses.', es: 'Revisa energía, pilas y lentes.' } },
      { id: 'tripe', label: L.tripe, check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: H.tripods },
      { id: 'moving', label: L.moving, check: { type: 'operated' },
        hint: { pt: 'O palestrante saiu do púlpito e andou até a beira do palco. Quem reenquadra a câmera móvel agora? Câmera no tripé não se mexe sozinha. Existe quem mexa nela ao lado dela, e existe câmera que se mexe de longe, desde que alguém na house mix tenha o comando dela.', en: 'The speaker left the lectern and walked to the edge of the stage. Who reframes the moving camera now? A camera on a tripod doesn’t move by itself. Someone can move it standing next to it, and some cameras move from far away, as long as someone in the house mix has their controls.', es: 'El conferencista salió del atril y caminó hasta el borde del escenario. ¿Quién reencuadra ahora la cámara móvil? Una cámara en el trípode no se mueve sola. Alguien puede moverla a su lado, y hay cámaras que se mueven desde lejos, siempre que alguien en el house mix tenga su control.' } },
      { id: 'op', label: L.op, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa operar no dia.', en: 'Someone has to operate on the day.', es: 'Alguien tiene que operar el día del evento.' } },
      { id: 'budget', label: L.budget, check: { type: 'budget' },
        hint: { pt: 'Some equipamentos, cabos e equipe e tire o que sobra.', en: 'Add up equipment, cables and crew, and cut what is extra.', es: 'Suma equipos, cables y personal, y quita lo que sobra.' } }
    ]
  },
  {
    id: 'f2-podcast',
    title: { pt: 'Fase 2 · Podcast com 2 câmeras', en: 'Phase 2 · Podcast with 2 cameras', es: 'Fase 2 · Podcast con 2 cámaras' },
    client: { pt: 'Canal de entrevistas (podcast semanal)', en: 'Interview channel (weekly podcast)', es: 'Canal de entrevistas (podcast semanal)' },
    minLevel: 2,
    budget: 2700,
    stars: { efficiency: 1.05, mistakes: 2 },
    cameras: { moving: 0 },
    summary: {
      pt: 'Gravação e live de 1h30 num estúdio pequeno. Dois apresentadores e um convidado conversam sentados à mesa, e o episódio vai ao vivo para a internet enquanto grava.',
      en: 'A 1h30 recording and live stream in a small studio. Two hosts and a guest talk seated at a table, and the episode goes live on the internet while it records.',
      es: 'Grabación y transmisión en vivo de 1h30 en un estudio pequeño. Dos presentadores y un invitado conversan sentados a la mesa, y el episodio sale en vivo por internet mientras se graba.'
    },
    rundown: [
      ['00:00',
        { pt: 'Vinheta de abertura', en: 'Opening bumper', es: 'Cortinilla de apertura' },
        { pt: 'Vídeo curto com a marca do canal, rodando de um computador.', en: 'Short video with the channel’s brand, playing from a computer.', es: 'Video corto con la marca del canal, reproducido desde una computadora.' }],
      ['00:01',
        { pt: 'Boas-vindas', en: 'Welcome', es: 'Bienvenida' },
        { pt: 'Os 2 apresentadores abrem o episódio e chamam o convidado.', en: 'The 2 hosts open the episode and bring in the guest.', es: 'Los 2 presentadores abren el episodio y presentan al invitado.' }],
      ['00:05',
        { pt: 'Conversa', en: 'Conversation', es: 'Conversación' },
        { pt: 'Três pessoas falando à mesa, cada uma com o seu microfone.', en: 'Three people talking at the table, each with their own mic.', es: 'Tres personas hablando a la mesa, cada una con su micrófono.' }],
      ['00:05',
        { pt: '2 câmeras', en: '2 cameras', es: '2 cámaras' },
        { pt: 'Uma no plano geral da mesa e outra no convidado. O operador corta entre elas conforme quem fala.', en: 'One on the wide shot of the table and the other on the guest. The operator switches between them depending on who is talking.', es: 'Una en el plano general de la mesa y otra en el invitado. El operador corta entre ellas según quién hable.' }],
      ['01:25',
        { pt: 'Encerramento', en: 'Wrap-up', es: 'Cierre' },
        { pt: 'Agradecimentos e cartela final com as redes do canal.', en: 'Thanks and closing title card with the channel’s social media.', es: 'Agradecimientos y placa final con las redes del canal.' }],
      ['01:30',
        { pt: 'Fim da live', en: 'End of the live stream', es: 'Fin del vivo' },
        { pt: 'Sai do ar e a gravação é encerrada.', en: 'Goes off air and the recording stops.', es: 'Sale del aire y se termina la grabación.' }]
    ],
    notes: [
      { pt: 'Estúdio pequeno: câmeras, mesa e house mix ficam a poucos metros. Cabo HDMI dá conta.', en: 'Small studio: cameras, table and house mix are a few meters apart. HDMI cable is enough.', es: 'Estudio pequeño: cámaras, mesa y house mix están a pocos metros. El cable HDMI alcanza.' },
      { pt: 'Cada participante precisa ouvir os outros no fone (retorno). Sem isso, um fala por cima do outro.', en: 'Each participant needs to hear the others in their headphones (monitor mix). Without it, people talk over each other.', es: 'Cada participante necesita escuchar a los demás en los auriculares (retorno). Sin eso, uno habla encima del otro.' },
      { pt: 'Sem microfone sem fio e sem slides: todo mundo fica sentado.', en: 'No wireless mic and no slides: everyone stays seated.', es: 'Sin micrófono inalámbrico y sin diapositivas: todos están sentados.' },
      { pt: 'O estúdio tem só 3 tomadas e um ponto de internet cabeada.', en: 'The studio has only 3 outlets and one wired internet drop.', es: 'El estudio tiene solo 3 tomas y un punto de internet por cable.' },
      { pt: 'O cliente paga um valor fechado pelo episódio (a verba do briefing). O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.', en: 'The client pays a fixed fee for the episode (the briefing budget). Whatever is left after equipment, cables and crew is the production company’s profit.', es: 'El cliente paga un monto cerrado por el episodio (el presupuesto del briefing). Lo que sobre después de equipos, cables y personal es la ganancia de la productora.' }
    ],
    requirements: [
      { id: 'cams', label: { pt: '2 câmeras chegando no ar', en: '2 cameras on air', es: '2 cámaras llegando al aire' }, check: { type: 'reach', role: 'camera', min: 2 },
        hint: { pt: 'Estúdio pequeno: câmera → cabo HDMI → mesa de corte ou captura → internet.', en: 'Small studio: camera → HDMI cable → switcher or capture card → internet.', es: 'Estudio pequeño: cámara → cable HDMI → mezclador o capturadora → internet.' } },
      { id: 'mixer', label: L.mixer, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'Alguém precisa juntar as câmeras e mandar o programa para a internet.', en: 'Something has to gather the cameras and send the program to the internet.', es: 'Algo tiene que juntar las cámaras y mandar el programa a internet.' } },
      { id: 'playback', label: { pt: 'Vinheta e cartela rodando', en: 'Bumper and title card playing', es: 'Cortinilla y placa reproduciéndose' }, check: { type: 'reach', role: 'playback', min: 1 },
        hint: { pt: 'A vinheta sai de um computador. Se o corte for numa mesa de hardware, ela não roda vídeo sozinha.', en: 'The bumper comes from a computer. If you switch on a hardware switcher, it can’t play video by itself.', es: 'La cortinilla sale de una computadora. Si el corte es en un mezclador de hardware, este no reproduce video por sí solo.' } },
      { id: 'mics', label: { pt: '3 microfones no ar', en: '3 mics on air', es: '3 micrófonos al aire' }, check: { type: 'reach', role: 'mic', min: 3 },
        hint: { pt: 'Um microfone por pessoa. Eles entram numa mesa de som, e a mesa manda o áudio para o corte.', en: 'One mic per person. They go into an audio mixer, and the mixer sends the audio to the switcher.', es: 'Un micrófono por persona. Entran en una consola de audio, y la consola manda el audio al corte.' } },
      { id: 'fones', label: { pt: 'Retorno nos 3 fones', en: 'Monitor mix in the 3 headphones', es: 'Retorno en los 3 auriculares' }, check: { type: 'fed', role: 'headphone', min: 3 },
        hint: { pt: 'Fone liga na saída de fones (Phones) da mesa ou de uma interface. Para 3 pessoas com volumes independentes, leve uma saída de linha da mesa a um amplificador de fones.', en: 'Headphones plug into the Phones output of the mixer or an interface. For 3 people with independent volumes, send a line output from the mixer to a headphone amplifier.', es: 'Los auriculares se conectan a la salida de auriculares (Phones) de la consola o de una interfaz. Para 3 personas con volúmenes independientes, lleva una salida de línea de la consola a un amplificador de auriculares.' } },
      { id: 'mv', label: L.mv, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor na saída do computador ou da mesa de corte.', en: 'Connect a monitor to the output of the computer or switcher.', es: 'Conecta un monitor a la salida de la computadora o del mezclador.' } },
      { id: 'power', label: L.power, check: { type: 'allActive' },
        hint: { pt: 'Conte quantos equipamentos pedem energia. São só 3 tomadas na parede.', en: 'Count how many devices need power. There are only 3 wall outlets.', es: 'Cuenta cuántos equipos piden energía. Solo hay 3 tomas en la pared.' } },
      { id: 'tripe', label: L.tripe, check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: H.tripods },
      { id: 'op', label: L.op, check: { type: 'count', role: 'operator', min: 1 }, hint: H.opDay },
      { id: 'budget', label: L.budget, check: { type: 'budget' },
        hint: { pt: 'A verba é menor que a do fórum. Escolha o caminho de corte mais barato que ainda cumpra tudo.', en: 'The budget is smaller than the forum’s. Pick the cheapest switching path that still covers everything.', es: 'El presupuesto es menor que el del foro. Elige el camino de corte más barato que igual cumpla todo.' } }
    ]
  },
  {
    id: 'f3-culto',
    title: { pt: 'Fase 3 · Culto com banda', en: 'Phase 3 · Church service with a band', es: 'Fase 3 · Culto con banda' },
    client: { pt: 'Igreja Batista do bairro (equipe de mídia)', en: 'Neighborhood Baptist Church (media team)', es: 'Iglesia Bautista del barrio (equipo de medios)' },
    minLevel: 3,
    budget: 3000,
    stars: { efficiency: 1.05, mistakes: 1 },
    cameras: { moving: 0 },
    venue: ['local-tomada', 'local-internet', 'local-mesa-pa', 'local-telao'],
    summary: {
      pt: 'Culto de domingo à noite, 2 horas, com banda ao vivo. A igreja quer transmitir pela internet e mostrar o mesmo programa no telão do templo.',
      en: 'Sunday evening service, 2 hours, with a live band. The church wants to stream it on the internet and show the same program on the sanctuary’s big screen.',
      es: 'Culto del domingo por la noche, 2 horas, con banda en vivo. La iglesia quiere transmitir por internet y mostrar el mismo programa en la pantalla gigante del templo.'
    },
    rundown: [
      ['19:00',
        { pt: 'Abertura', en: 'Opening', es: 'Apertura' },
        { pt: 'Cartela com o nome da igreja e contagem regressiva, rodando do computador.', en: 'Title card with the church name and a countdown, playing from the computer.', es: 'Placa con el nombre de la iglesia y cuenta regresiva, reproducida desde la computadora.' }],
      ['19:05',
        { pt: 'Louvor com a banda', en: 'Worship with the band', es: 'Alabanza con la banda' },
        { pt: 'Banda no palco e congregação cantando. Letras das músicas aparecem na tela.', en: 'Band on stage and the congregation singing. Song lyrics appear on screen.', es: 'Banda en el escenario y congregación cantando. Las letras de las canciones aparecen en pantalla.' }],
      ['19:05',
        { pt: '3 câmeras', en: '3 cameras', es: '3 cámaras' },
        { pt: 'Plano geral do fundo do templo, câmera no palco (banda) e câmera no púlpito.', en: 'Wide shot from the back of the sanctuary, a stage camera (band) and a pulpit camera.', es: 'Plano general desde el fondo del templo, cámara en el escenario (banda) y cámara en el púlpito.' }],
      ['19:35',
        { pt: 'Avisos', en: 'Announcements', es: 'Anuncios' },
        { pt: 'Arte dos avisos da semana, rodando do computador.', en: 'Graphic with the week’s announcements, playing from the computer.', es: 'Arte con los anuncios de la semana, reproducida desde la computadora.' }],
      ['19:45',
        { pt: 'Mensagem do pastor', en: 'Pastor’s message', es: 'Mensaje del pastor' },
        { pt: 'Pastor prega no púlpito por cerca de 50 minutos.', en: 'The pastor preaches at the pulpit for about 50 minutes.', es: 'El pastor predica en el púlpito durante unos 50 minutos.' }],
      ['20:35',
        { pt: 'Louvor final', en: 'Closing worship', es: 'Alabanza final' },
        { pt: 'Banda volta, congregação canta junto, com letras na tela.', en: 'The band comes back and the congregation sings along, with lyrics on screen.', es: 'La banda vuelve y la congregación canta, con las letras en pantalla.' }],
      ['20:55',
        { pt: 'Encerramento', en: 'Closing', es: 'Cierre' },
        { pt: 'Oração final, cartela com as redes da igreja e fim da transmissão.', en: 'Closing prayer, title card with the church’s social media and end of the stream.', es: 'Oración final, placa con las redes de la iglesia y fin de la transmisión.' }]
    ],
    notes: [
      { pt: 'A banda e o pastor já são microfonados pelo técnico de som da igreja. Não microfone tudo de novo: peça uma saída auxiliar (XLR) da mesa do PA.', en: 'The band and the pastor are already miked by the church’s sound tech. Don’t mic everything again: ask for an aux output (XLR) from the PA console.', es: 'La banda y el pastor ya están microfoneados por el técnico de sonido de la iglesia. No vuelvas a microfonear todo: pide una salida auxiliar (XLR) de la consola del PA.' },
      { pt: 'A mesa do PA mistura só o que está no palco. A congregação cantando precisa de um microfone ambiente próprio, senão a live soa vazia.', en: 'The PA console only mixes what is on stage. The congregation singing needs its own ambient mic, or the live stream sounds empty.', es: 'La consola del PA solo mezcla lo que está en el escenario. La congregación cantando necesita su propio micrófono ambiente; si no, la transmisión suena vacía.' },
      { pt: 'O programa (o corte) também vai para o telão do templo, que tem entrada HDMI e fica perto da house mix.', en: 'The program (the switched output) also goes to the sanctuary’s big screen, which has an HDMI input and sits near the house mix.', es: 'El programa (el corte) también va a la pantalla gigante del templo, que tiene entrada HDMI y está cerca del house mix.' },
      { pt: 'A house mix fica no fundo do templo: a câmera do plano geral está ao lado dela, mas as câmeras do palco e do púlpito ficam a uns 25 m dela. Cabo HDMI não chega com sinal a essa distância.', en: 'The house mix is at the back of the sanctuary: the wide-shot camera is right next to it, but the stage and pulpit cameras are about 25 m away. HDMI cable won’t carry a signal that far.', es: 'El house mix está al fondo del templo: la cámara del plano general está a su lado, pero las cámaras del escenario y del púlpito están a unos 25 m. El cable HDMI no llega con señal a esa distancia.' },
      { pt: 'O local libera só 3 tomadas perto da house mix e um ponto de internet cabeada.', en: 'The venue only gives you 3 outlets near the house mix and one wired internet drop.', es: 'El lugar solo libera 3 tomas cerca del house mix y un punto de internet por cable.' },
      { pt: 'A igreja paga um valor fechado pelo culto (a verba do briefing). O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.', en: 'The church pays a fixed fee for the service (the briefing budget). Whatever is left after equipment, cables and crew is the production company’s profit.', es: 'La iglesia paga un monto cerrado por el culto (el presupuesto del briefing). Lo que sobre después de equipos, cables y personal es la ganancia de la productora.' }
    ],
    requirements: [
      { id: 'cams', label: { pt: '3 câmeras chegando no ar', en: '3 cameras on air', es: '3 cámaras llegando al aire' }, check: { type: 'reach', role: 'camera', min: 3 },
        hint: { pt: 'Palco e púlpito ficam longe da house mix. Que tipo de cabo aguenta essa distância?', en: 'The stage and the pulpit are far from the house mix. What kind of cable can handle that distance?', es: 'El escenario y el púlpito están lejos del house mix. ¿Qué tipo de cable aguanta esa distancia?' } },
      { id: 'sdi', label: L.sdi, check: { type: 'via', role: 'camera', cable: 'sdi', min: 3 },
        hint: { pt: 'HDMI não aguenta 25 m: a imagem falha bem antes disso. SDI aguenta. Use câmera com saída SDI ou um conversor HDMI → SDI ao lado da câmera, e leve o cabo SDI até a house mix.', en: 'HDMI can’t handle 25 m: the picture breaks up well before that. SDI can. Use a camera with an SDI output or an HDMI → SDI converter next to the camera, and run the SDI cable to the house mix.', es: 'HDMI no aguanta 25 m: la imagen falla mucho antes. SDI sí. Usa una cámara con salida SDI o un conversor HDMI → SDI al lado de la cámara, y lleva el cable SDI hasta el house mix.' } },
      { id: 'mixer', label: L.mixer, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'Conte quantas saídas de vídeo o corte precisa: uma para o multiview e outra para o telão.', en: 'Count how many video outputs the switcher needs: one for the multiview and another for the big screen.', es: 'Cuenta cuántas salidas de video necesita el corte: una para la multivista y otra para la pantalla gigante.' } },
      { id: 'playback', label: { pt: 'Letras e avisos rodando', en: 'Lyrics and announcements playing', es: 'Letras y anuncios reproduciéndose' }, check: { type: 'reach', role: 'playback', min: 1 },
        hint: { pt: 'Letras e avisos saem de um computador. Se o corte já é um computador, ele pode rodar isso também.', en: 'Lyrics and announcements come from a computer. If your switcher is already a computer, it can play them too.', es: 'Las letras y los anuncios salen de una computadora. Si el corte ya es una computadora, también puede reproducirlos.' } },
      { id: 'pa', label: L.pa, check: { type: 'reach', role: 'pa-feed', min: 1 },
        hint: { pt: 'A mesa do PA já está na bancada. A saída auxiliar dela é XLR: onde o corte recebe XLR?', en: 'The PA console is already on the bench. Its aux output is XLR: where does the switcher take XLR?', es: 'La consola del PA ya está en la mesa. Su salida auxiliar es XLR: ¿dónde recibe XLR el corte?' } },
      { id: 'amb', label: L.amb, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone condensador apontado para a congregação. Ele entra junto com a mesa do PA no mesmo caminho de áudio.', en: 'Condenser mic pointed at the congregation. It goes in together with the PA console on the same audio path.', es: 'Micrófono de condensador apuntando a la congregación. Entra junto con la consola del PA en el mismo camino de audio.' } },
      { id: 'telao', label: { pt: 'Programa no telão', en: 'Program on the big screen', es: 'Programa en la pantalla gigante' }, check: { type: 'monitor', role: 'screen' },
        hint: { pt: 'O telão mostra o corte, não uma câmera solta. Ligue uma saída do corte na entrada HDMI dele.', en: 'The big screen shows the program, not a loose camera. Connect a switcher output to its HDMI input.', es: 'La pantalla gigante muestra el programa, no una cámara suelta. Conecta una salida del corte a su entrada HDMI.' } },
      { id: 'mv', label: L.mv, check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor numa saída do computador ou da mesa de corte.', en: 'Connect a monitor to an output of the computer or switcher.', es: 'Conecta un monitor a una salida de la computadora o del mezclador.' } },
      { id: 'power', label: L.power, check: { type: 'allActive' },
        hint: { pt: 'A mesa do PA e o telão são da igreja. Conte só o que você trouxe e precisa de tomada.', en: 'The PA console and the big screen belong to the church. Count only what you brought that needs an outlet.', es: 'La consola del PA y la pantalla gigante son de la iglesia. Cuenta solo lo que trajiste y necesita toma.' } },
      { id: 'tripe', label: L.tripe, check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: H.tripods },
      { id: 'op', label: L.op, check: { type: 'count', role: 'operator', min: 1 }, hint: H.opDay },
      { id: 'budget', label: L.budget, check: { type: 'budget' },
        hint: { pt: 'Você não precisa pagar microfones para a banda: a mesa do PA já entrega tudo.', en: 'You don’t need to pay for mics for the band: the PA console already delivers everything.', es: 'No necesitas pagar micrófonos para la banda: la consola del PA ya entrega todo.' } }
    ]
  },
  {
    id: 'f4-culto-completo',
    title: { pt: 'Fase 4 · Culto com estrutura completa', en: 'Phase 4 · Church service with the full setup', es: 'Fase 4 · Culto con estructura completa' },
    client: { pt: 'Igreja Batista do bairro (a própria equipe de mídia)', en: 'Neighborhood Baptist Church (its own media team)', es: 'Iglesia Bautista del barrio (su propio equipo de medios)' },
    minLevel: 4,
    budget: 5070,
    stars: { efficiency: 1.05, mistakes: 0 },
    cameras: { moving: 1 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-telao'],
    summary: {
      pt: 'A igreja montou a própria equipe de mídia e quer a estrutura completa: corte num computador, transmissão num computador separado, 4 câmeras, mesa de som própria, projeção de letras no telão e TVs de retorno no palco. Culto de domingo à noite, 2 horas.',
      en: 'The church built its own media team and wants the full setup: switching on one computer, streaming on a separate computer, 4 cameras, its own audio mixer, lyrics projected on the big screen and confidence monitors (TVs) on stage. Sunday evening service, 2 hours.',
      es: 'La iglesia armó su propio equipo de medios y quiere la estructura completa: corte en una computadora, transmisión en otra computadora aparte, 4 cámaras, consola de audio propia, proyección de letras en la pantalla gigante y TVs de retorno en el escenario. Culto del domingo por la noche, 2 horas.'
    },
    rundown: [
      ['18:50',
        { pt: 'Contagem regressiva', en: 'Countdown', es: 'Cuenta regresiva' },
        { pt: 'Cartela com o nome da igreja rodando no computador de corte. A live já está no ar.', en: 'Title card with the church name playing on the switching computer. The live stream is already on air.', es: 'Placa con el nombre de la iglesia reproducida en la computadora de corte. La transmisión ya está al aire.' }],
      ['19:00',
        { pt: 'Louvor', en: 'Worship', es: 'Alabanza' },
        { pt: 'Duas vozes conduzem o louvor no palco, cada uma com microfone no pedestal. A letra aparece no telão para a congregação e também na live.', en: 'Two vocalists lead worship on stage, each with a mic on a stand. The lyrics appear on the big screen for the congregation and also in the live stream.', es: 'Dos voces conducen la alabanza en el escenario, cada una con micrófono en pie. La letra aparece en la pantalla gigante para la congregación y también en la transmisión.' }],
      ['19:00',
        { pt: '4 câmeras, 1 móvel', en: '4 cameras, 1 moving', es: '4 cámaras, 1 móvil' },
        { pt: 'Plano geral do fundo do templo, palco (banda), púlpito e uma lateral pegando a congregação. Três ficam paradas no tripé; a do púlpito é móvel: na mensagem, segue o pastor enquanto ele anda pelo palco.', en: 'Wide shot from the back of the sanctuary, stage (band), pulpit and a side camera on the congregation. Three stay locked off on their tripods; the pulpit camera moves: during the message it follows the pastor as he walks across the stage.', es: 'Plano general desde el fondo del templo, escenario (banda), púlpito y una lateral tomando a la congregación. Tres quedan fijas en el trípode; la del púlpito es móvil: en el mensaje sigue al pastor mientras camina por el escenario.' }],
      ['19:30',
        { pt: 'Avisos', en: 'Announcements', es: 'Anuncios' },
        { pt: 'Slides dos avisos da semana, passados pelo computador de projeção.', en: 'Slides with the week’s announcements, run from the projection computer.', es: 'Diapositivas con los anuncios de la semana, pasadas desde la computadora de proyección.' }],
      ['19:40',
        { pt: 'Mensagem', en: 'Message', es: 'Mensaje' },
        { pt: 'Pastor prega com microfone sem fio, andando pelo palco. Os textos bíblicos aparecem no telão.', en: 'The pastor preaches with a wireless mic, walking across the stage. Bible passages appear on the big screen.', es: 'El pastor predica con micrófono inalámbrico, caminando por el escenario. Los textos bíblicos aparecen en la pantalla gigante.' }],
      ['20:35',
        { pt: 'Louvor final', en: 'Closing worship', es: 'Alabanza final' },
        { pt: 'Vozes voltam ao palco, congregação canta junto com a letra no telão.', en: 'The vocalists return to the stage and the congregation sings along with the lyrics on the big screen.', es: 'Las voces vuelven al escenario y la congregación canta junto con la letra en la pantalla gigante.' }],
      ['20:55',
        { pt: 'Bênção e encerramento', en: 'Blessing and closing', es: 'Bendición y cierre' },
        { pt: 'Oração final, cartela com as redes da igreja e fim da transmissão.', en: 'Closing prayer, title card with the church’s social media and end of the stream.', es: 'Oración final, placa con las redes de la iglesia y fin de la transmisión.' }]
    ],
    notes: [
      { pt: 'Separar funções: um computador faz o corte e outro (o encoder) só transmite. O programa sai pela saída de vídeo do computador de corte e entra numa captura no encoder. Só o encoder vai para a internet: se o corte travar e precisar reiniciar, a live não cai junto.', en: 'Split the jobs: one computer does the switching and another one (the encoder) only streams. The program leaves through the switching computer’s video output and goes into a capture card on the encoder. Only the encoder goes to the internet: if the switcher freezes and has to restart, the live stream doesn’t drop with it.', es: 'Separar funciones: una computadora hace el corte y otra (el encoder) solo transmite. El programa sale por la salida de video de la computadora de corte y entra en una capturadora en el encoder. Solo el encoder va a internet: si el corte se cuelga y hay que reiniciarlo, la transmisión no se cae con él.' },
      { pt: 'A equipe de projeção roda letras, avisos e textos bíblicos num computador próprio. Essa imagem vai direto para o telão do templo e também entra no corte como fonte, para a live mostrar a letra.', en: 'The projection team runs lyrics, announcements and Bible passages on its own computer. That picture goes straight to the sanctuary’s big screen and also enters the switcher as a source, so the live stream can show the lyrics.', es: 'El equipo de proyección pasa letras, anuncios y textos bíblicos en su propia computadora. Esa imagen va directo a la pantalla gigante del templo y también entra en el corte como fuente, para que la transmisión muestre la letra.' },
      { pt: 'No chão do palco ficam 2 TVs de retorno viradas para quem está no altar: uma com as letras (para pastor e vozes acompanharem) e outra com o programa (o que está indo ao ar). A igreja já tem a passagem de cabo até a frente do palco: ligue as TVs como HDMI comum.', en: 'On the stage floor there are 2 confidence monitors (TVs) facing the people up front: one with the lyrics (so the pastor and vocalists can follow along) and another with the program (what is going on air). The church already has a cable run to the front of the stage: connect the TVs as regular HDMI.', es: 'En el piso del escenario hay 2 TVs de retorno mirando hacia quienes están en el altar: una con las letras (para que el pastor y las voces las sigan) y otra con el programa (lo que está saliendo al aire). La iglesia ya tiene el paso de cable hasta el frente del escenario: conecta las TVs como HDMI común.' },
      { pt: 'A transmissão tem mixagem própria: uma mesa de som da mídia recebe o microfone sem fio do pastor, os 2 microfones com fio das vozes (cada um no seu pedestal) e um microfone ambiente para a congregação.', en: 'The stream has its own mix: a media audio mixer takes the pastor’s wireless mic, the 2 vocalists’ wired mics (each on its own stand) and an ambient mic for the congregation.', es: 'La transmisión tiene mezcla propia: una consola de audio de medios recibe el micrófono inalámbrico del pastor, los 2 micrófonos con cable de las voces (cada uno en su pie) y un micrófono ambiente para la congregación.' },
      { pt: 'A house mix fica no fundo do templo, perto do telão. As 4 câmeras ficam a mais de 25 m dela: HDMI não chega com sinal a essa distância.', en: 'The house mix is at the back of the sanctuary, near the big screen. All 4 cameras are more than 25 m from it: HDMI won’t carry a signal that far.', es: 'El house mix está al fondo del templo, cerca de la pantalla gigante. Las 4 cámaras están a más de 25 m: HDMI no llega con señal a esa distancia.' },
      { pt: 'Energia: 3 tomadas perto da house mix e 4 tomadas na frente do palco, além de um ponto de internet cabeada. Ligue cada equipamento na tomada mais perto dele: o que fica no palco ou no templo (câmeras, TVs de retorno) pega energia no palco, sem puxar extensão de 25 m. Muita coisa pede energia: conte antes de montar.', en: 'Power: 3 outlets near the house mix and 4 outlets at the front of the stage, plus one wired internet drop. Plug each device into the outlet closest to it: whatever sits on the stage or in the sanctuary (cameras, confidence monitors) takes power from the stage, with no 25 m extension cord. Lots of things need power: count before you build.', es: 'Energía: 3 tomas cerca del house mix y 4 tomas al frente del escenario, además de un punto de internet por cable. Conecta cada equipo en la toma más cercana: lo que está en el escenario o en el templo (cámaras, TVs de retorno) toma energía del escenario, sin tirar una extensión de 25 m. Muchas cosas piden energía: cuenta antes de armar.' },
      { pt: 'A igreja reservou uma verba para o culto (a verba do briefing). O que sobrar depois de equipamentos, cabos e equipe é a economia da equipe de mídia.', en: 'The church set aside money for the service (the briefing budget). Whatever is left after equipment, cables and crew is the media team’s savings.', es: 'La iglesia reservó un presupuesto para el culto (el presupuesto del briefing). Lo que sobre después de equipos, cables y personal es el ahorro del equipo de medios.' }
    ],
    requirements: [
      { id: 'cams', label: { pt: '4 câmeras chegando no ar', en: '4 cameras on air', es: '4 cámaras llegando al aire' }, check: { type: 'reach', role: 'camera', min: 4 },
        hint: { pt: 'Quantas entradas de vídeo o computador de corte precisa só para as câmeras? Uma placa com 4 entradas resolve.', en: 'How many video inputs does the switching computer need just for the cameras? A capture card with 4 inputs does the job.', es: '¿Cuántas entradas de video necesita la computadora de corte solo para las cámaras? Una capturadora de 4 entradas lo resuelve.' } },
      { id: 'sdi', label: L.sdi, check: { type: 'via', role: 'camera', cable: 'sdi', min: 4 },
        hint: { pt: 'Todas as câmeras estão a mais de 25 m da house mix. Leve cabo SDI até lá: câmera com saída SDI ou conversor HDMI → SDI ao lado dela.', en: 'Every camera is more than 25 m from the house mix. Run SDI cable there: a camera with an SDI output or an HDMI → SDI converter next to it.', es: 'Todas las cámaras están a más de 25 m del house mix. Lleva cable SDI hasta allí: cámara con salida SDI o conversor HDMI → SDI a su lado.' } },
      { id: 'encoder', label: { pt: 'Programa indo para a internet pelo encoder', en: 'Program going to the internet through the encoder', es: 'Programa yendo a internet por el encoder' }, check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 },
        hint: { pt: 'O encoder não tem entrada HDMI: ele recebe vídeo por uma captura (placa ou USB). E o cabo de rede do corte não vai na internet, senão o encoder não serve para nada.', en: 'The encoder has no HDMI input: it takes video through a capture card (internal or USB). And the switcher’s network cable doesn’t go to the internet, or the encoder is pointless.', es: 'El encoder no tiene entrada HDMI: recibe video por una capturadora (interna o USB). Y el cable de red del corte no va a internet; si no, el encoder no sirve de nada.' } },
      { id: 'proj', label: { pt: 'Letras da projeção na live', en: 'Projection lyrics in the live stream', es: 'Letras de la proyección en la transmisión' }, check: { type: 'reach', role: 'projection', min: 1 },
        hint: { pt: 'O computador de projeção é mais uma fonte de vídeo: a saída HDMI dele precisa entrar numa captura do computador de corte.', en: 'The projection computer is one more video source: its HDMI output has to go into a capture card on the switching computer.', es: 'La computadora de proyección es una fuente de video más: su salida HDMI tiene que entrar en una capturadora de la computadora de corte.' } },
      { id: 'telao', label: { pt: 'Letras no telão', en: 'Lyrics on the big screen', es: 'Letras en la pantalla gigante' }, check: { type: 'shows', role: 'screen', source: 'projection', min: 1 },
        hint: { pt: 'Nesta igreja o telão mostra a projeção, não o programa. Ligue o telão numa saída que venha do computador de projeção.', en: 'In this church the big screen shows the projection, not the program. Connect the big screen to an output that comes from the projection computer.', es: 'En esta iglesia la pantalla gigante muestra la proyección, no el programa. Conecta la pantalla gigante a una salida que venga de la computadora de proyección.' } },
      { id: 'tv-letras', label: { pt: 'TV de retorno com as letras', en: 'Confidence monitor with the lyrics', es: 'TV de retorno con las letras' }, check: { type: 'shows', role: 'return-tv', source: 'projection', min: 1 },
        hint: { pt: 'Se a TV estiver no corte, ela mostra o programa, e o pastor vê câmera em vez da letra. A imagem da projeção vai para 3 lugares: telão, TV e corte. Cada saída liga num lugar só; quando faltam saídas, distribua.', en: 'If the TV is on the switcher, it shows the program, and the pastor sees a camera instead of the lyrics. The projection picture goes to 3 places: big screen, TV and switcher. Each output connects to one place only; when you run out of outputs, distribute.', es: 'Si la TV está en el corte, muestra el programa, y el pastor ve una cámara en lugar de la letra. La imagen de la proyección va a 3 lugares: pantalla gigante, TV y corte. Cada salida se conecta a un solo lugar; cuando faltan salidas, distribuye.' } },
      { id: 'tv-pgm', label: { pt: 'TV de retorno com o programa', en: 'Confidence monitor with the program', es: 'TV de retorno con el programa' }, check: { type: 'shows', role: 'return-tv', source: 'mixer', min: 1 },
        hint: { pt: 'O programa do corte já tem destino: o encoder. Conte as saídas de vídeo do computador de corte e veja se sobra uma para a TV, ou se o mesmo truque da projeção resolve.', en: 'The switcher’s program already has a destination: the encoder. Count the switching computer’s video outputs and see whether one is left for the TV, or whether the same trick as the projection works.', es: 'El programa del corte ya tiene destino: el encoder. Cuenta las salidas de video de la computadora de corte y mira si sobra una para la TV, o si el mismo truco de la proyección lo resuelve.' } },
      { id: 'mv', label: L.mv, check: { type: 'monitor' },
        hint: { pt: 'O monitor do operador liga direto numa saída do computador de corte, sem nada no meio.', en: 'The operator’s monitor connects straight to an output of the switching computer, with nothing in between.', es: 'El monitor del operador se conecta directo a una salida de la computadora de corte, sin nada en el medio.' } },
      { id: 'mesa', label: { pt: 'Mesa de som da igreja no ar', en: 'Church audio mixer on air', es: 'Consola de audio de la iglesia al aire' }, check: { type: 'reach', role: 'audio-mixer', min: 1 },
        hint: { pt: 'A mixagem da live é feita numa mesa de som: ela junta os microfones e ajusta o volume de cada um antes de o áudio chegar no corte. Uma interface de áudio só digitaliza os canais, não mistura.', en: 'The live mix is done on an audio mixer: it combines the mics and sets each one’s level before the audio reaches the switcher. An audio interface only digitizes the channels, it doesn’t mix.', es: 'La mezcla de la transmisión se hace en una consola de audio: junta los micrófonos y ajusta el volumen de cada uno antes de que el audio llegue al corte. Una interfaz de audio solo digitaliza los canales, no mezcla.' } },
      { id: 'mic-sf', label: { pt: 'Microfone sem fio do pastor no ar', en: 'Pastor’s wireless mic on air', es: 'Micrófono inalámbrico del pastor al aire' }, check: { type: 'reach', role: 'mic-wireless', min: 1 },
        hint: { pt: 'Sem fio = transmissor com pilhas + receptor na tomada. O receptor entrega XLR para a mesa de som.', en: 'Wireless = transmitter with batteries + receiver on an outlet. The receiver delivers XLR to the audio mixer.', es: 'Inalámbrico = transmisor con pilas + receptor en la toma. El receptor entrega XLR a la consola de audio.' } },
      { id: 'mic-fio', label: { pt: '2 vozes com microfone com fio no ar', en: '2 vocalists with wired mics on air', es: '2 voces con micrófono con cable al aire' }, check: { type: 'reach', role: 'mic-wired', min: 2 },
        hint: { pt: 'Microfones com fio entram em canais da mesa de som. Como a mixagem da mesa chega no computador de corte?', en: 'Wired mics go into audio mixer channels. How does the mixer’s mix reach the switching computer?', es: 'Los micrófonos con cable entran en canales de la consola de audio. ¿Cómo llega la mezcla de la consola a la computadora de corte?' } },
      { id: 'amb', label: L.amb, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone condensador apontado para a congregação, em mais um canal da mesa.', en: 'Condenser mic pointed at the congregation, on one more mixer channel.', es: 'Micrófono de condensador apuntando a la congregación, en un canal más de la consola.' } },
      { id: 'pedestal', label: { pt: 'Um pedestal por microfone com fio', en: 'One stand per wired mic', es: 'Un pie por micrófono con cable' }, check: { type: 'perRole', role: 'mic-stand', per: 'mic-wired' },
        hint: { pt: 'Quem canta e toca precisa das mãos livres: tripé de microfone para cada microfone com fio.', en: 'Whoever sings and plays needs free hands: a mic stand for each wired mic.', es: 'Quien canta y toca necesita las manos libres: un pie de micrófono para cada micrófono con cable.' } },
      { id: 'power', label: L.power, check: { type: 'allActive' },
        hint: { pt: 'Conte separado o que fica na house mix (computadores, monitor, distribuidores, mesa, receptor) e o que fica no palco (câmeras, TVs). Cada grupo usa as suas tomadas: quantas réguas cada lado pede?', en: 'Count separately what stays at the house mix (computers, monitor, splitters, mixer, receiver) and what stays on stage (cameras, TVs). Each group uses its own outlets: how many power strips does each side need?', es: 'Cuenta por separado lo que queda en el house mix (computadoras, monitor, distribuidores, consola, receptor) y lo que queda en el escenario (cámaras, TVs). Cada grupo usa sus propias tomas: ¿cuántas regletas pide cada lado?' } },
      { id: 'tripe', label: L.tripe, check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: H.videoTripods },
      { id: 'moving', label: L.moving, check: { type: 'operated' },
        hint: { pt: 'O pastor anda pelo palco a mensagem inteira, a mais de 25 m da house mix. Alguém ao lado da câmera, ou um controle na house mix: o cabo de rede vai longe sem perder sinal. Compare o preço dos dois caminhos.', en: 'The pastor walks across the stage the whole message, more than 25 m from the house mix. Someone next to the camera, or a controller at the house mix: a network cable runs a long way without losing signal. Compare the price of both paths.', es: 'El pastor camina por el escenario todo el mensaje, a más de 25 m del house mix. Alguien al lado de la cámara, o un control en el house mix: el cable de red llega lejos sin perder señal. Compara el precio de los dos caminos.' } },
      { id: 'op', label: L.op, check: { type: 'count', role: 'operator', min: 1 }, hint: H.opDay },
      { id: 'budget', label: L.budget, check: { type: 'budget' },
        hint: { pt: 'Captura não precisa ser placa cara: para uma fonte HDMI só, uma captura USB simples resolve.', en: 'Capture doesn’t have to mean an expensive card: for a single HDMI source, a simple USB capture does the job.', es: 'La captura no tiene que ser una placa cara: para una sola fuente HDMI, una capturadora USB simple alcanza.' } }
    ]
  },
  {
    id: 'f5-show',
    title: { pt: 'Fase 5 · Show com câmeras longe da house mix', en: 'Phase 5 · Concert with cameras far from the house mix', es: 'Fase 5 · Show con cámaras lejos del house mix' },
    client: { pt: 'Produtora do festival (palco principal)', en: 'Festival production company (main stage)', es: 'Productora del festival (escenario principal)' },
    minLevel: 5,
    budget: 5500,
    stars: { efficiency: 1.05, mistakes: 0 },
    cameras: { moving: 2 },
    venue: ['local-tomada', 'local-tomada-palco', 'local-internet', 'local-mesa-pa'],
    summary: {
      pt: 'Show de 3 horas num palco aberto de festival, com 4 câmeras espalhadas e o som da banda vindo da mesa do PA. A house mix da transmissão fica a 30 m do palco e o programa vai para a internet e para duas TVs no palco.',
      en: 'A 3-hour concert on an open-air festival stage, with 4 cameras spread out and the band’s sound coming from the PA console. The stream’s house mix is 30 m from the stage, and the program goes to the internet and to two TVs on stage.',
      es: 'Show de 3 horas en un escenario abierto de festival, con 4 cámaras repartidas y el sonido de la banda viniendo de la consola del PA. El house mix de la transmisión está a 30 m del escenario y el programa va a internet y a dos TVs en el escenario.'
    },
    rundown: [
      ['19:00',
        { pt: 'Abertura', en: 'Opening', es: 'Apertura' },
        { pt: 'Cartela do festival com contagem regressiva, rodando do computador. A live já está no ar.', en: 'Festival title card with a countdown, playing from the computer. The live stream is already on air.', es: 'Placa del festival con cuenta regresiva, reproducida desde la computadora. La transmisión ya está al aire.' }],
      ['19:10',
        { pt: 'Banda de abertura', en: 'Opening band', es: 'Banda de apertura' },
        { pt: 'Banda toca por 1h30. O técnico do PA já mixa a banda; a transmissão pega uma saída auxiliar da mesa dele.', en: 'The band plays for 1h30. The PA tech already mixes the band; the stream takes an aux output from their console.', es: 'La banda toca durante 1h30. El técnico del PA ya mezcla la banda; la transmisión toma una salida auxiliar de su consola.' }],
      ['19:10',
        { pt: '4 câmeras, 2 móveis', en: '4 cameras, 2 moving', es: '4 cámaras, 2 móviles' },
        { pt: 'Plano geral do palco, câmera na passarela, câmera no público e um plano de detalhe com cara de cinema (fundo desfocado nos músicos). O plano geral e o detalhe ficam parados no tripé; a da passarela segue o vocalista e a do público varre a plateia: 2 posições móveis.', en: 'Wide shot of the stage, a camera on the runway, a camera on the crowd and a cinematic detail shot (blurred background behind the musicians). The wide shot and the detail stay locked off on their tripods; the runway camera follows the singer and the crowd camera sweeps the audience: 2 moving positions.', es: 'Plano general del escenario, cámara en la pasarela, cámara en el público y un plano de detalle con look de cine (fondo desenfocado en los músicos). El plano general y el detalle quedan fijos en el trípode; la de la pasarela sigue al cantante y la del público recorre la platea: 2 posiciones móviles.' }],
      ['20:40',
        { pt: 'Troca de palco', en: 'Changeover', es: 'Cambio de escenario' },
        { pt: 'Intervalo de 20 minutos com o vídeo dos patrocinadores rodando do computador.', en: '20-minute break with the sponsors video playing from the computer.', es: 'Intervalo de 20 minutos con el video de los patrocinadores reproducido desde la computadora.' }],
      ['21:00',
        { pt: 'Atração principal', en: 'Headliner', es: 'Artista principal' },
        { pt: 'Segunda banda, 1 hora de show, mesma estrutura de câmeras e áudio.', en: 'Second band, a 1-hour show, same camera and audio setup.', es: 'Segunda banda, 1 hora de show, la misma estructura de cámaras y audio.' }],
      ['22:00',
        { pt: 'Encerramento', en: 'Closing', es: 'Cierre' },
        { pt: 'Agradecimento, cartela final e fim da transmissão.', en: 'Thanks, closing title card and end of the stream.', es: 'Agradecimiento, placa final y fin de la transmisión.' }]
    ],
    notes: [
      { pt: 'A house mix da transmissão fica numa tenda a 30 m do palco. As 4 câmeras ficam no palco e em volta dele: HDMI não chega com sinal a essa distância.', en: 'The stream’s house mix is in a tent 30 m from the stage. The 4 cameras are on and around the stage: HDMI won’t carry a signal that far.', es: 'El house mix de la transmisión está en una carpa a 30 m del escenario. Las 4 cámaras están en el escenario y alrededor: HDMI no llega con señal a esa distancia.' },
      { pt: 'Energia: 3 tomadas na house mix e 4 tomadas no palco, além de um ponto de internet cabeada. Cada equipamento pega energia do lado onde ele fica: nada de cabo de força atravessando 30 m de público. Faltou tomada num lado? Uma régua naquele mesmo lado resolve.', en: 'Power: 3 outlets at the house mix and 4 outlets on stage, plus one wired internet drop. Each device takes power from the side where it sits: no power cable crossing 30 m of crowd. Short of outlets on one side? A power strip on that same side solves it.', es: 'Energía: 3 tomas en el house mix y 4 tomas en el escenario, además de un punto de internet por cable. Cada equipo toma energía del lado donde está: nada de cable de energía cruzando 30 m de público. ¿Faltó toma de un lado? Una regleta en ese mismo lado lo resuelve.' },
      { pt: 'O som da banda já sai mixado da mesa do PA. Peça uma saída auxiliar (XLR) em vez de microfonar a banda de novo. O público cantando precisa de um microfone ambiente próprio.', en: 'The band’s sound already comes out mixed from the PA console. Ask for an aux output (XLR) instead of miking the band again. The crowd singing needs its own ambient mic.', es: 'El sonido de la banda ya sale mezclado de la consola del PA. Pide una salida auxiliar (XLR) en lugar de microfonear la banda otra vez. El público cantando necesita su propio micrófono ambiente.' },
      { pt: 'Na tenda, o som das caixas do PA chega atrasado e abafado. O operador e o coordenador precisam ouvir no fone a mesma mixagem que vai para a live.', en: 'In the tent, the sound from the PA speakers arrives late and muffled. The operator and the coordinator need to hear in their headphones the same mix that goes to the live stream.', es: 'En la carpa, el sonido de los parlantes del PA llega atrasado y apagado. El operador y el coordinador necesitan escuchar en los auriculares la misma mezcla que va a la transmisión.' },
      { pt: 'Duas TVs no chão do palco mostram para a banda o que está indo ao ar. As duas precisam receber o corte, não uma câmera solta.', en: 'Two TVs on the stage floor show the band what is going on air. Both need to get the program, not a loose camera.', es: 'Dos TVs en el piso del escenario le muestran a la banda lo que está saliendo al aire. Las dos tienen que recibir el programa, no una cámara suelta.' },
      { pt: 'Produção grande, com palco e house mix longe um do outro: o cliente exige um coordenador técnico que comande a equipe e fale com a produção do festival.', en: 'A big production, with the stage and the house mix far apart: the client requires a technical coordinator to lead the crew and talk to the festival production.', es: 'Producción grande, con escenario y house mix lejos uno del otro: el cliente exige un coordinador técnico que dirija al personal y hable con la producción del festival.' },
      { pt: 'A produtora do festival paga um valor fechado pelo show (a verba do briefing). O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.', en: 'The festival production company pays a fixed fee for the show (the briefing budget). Whatever is left after equipment, cables and crew is the production company’s profit.', es: 'La productora del festival paga un monto cerrado por el show (el presupuesto del briefing). Lo que sobre después de equipos, cables y personal es la ganancia de la productora.' }
    ],
    requirements: [
      { id: 'cams', label: { pt: '4 câmeras chegando no ar', en: '4 cameras on air', es: '4 cámaras llegando al aire' }, check: { type: 'reach', role: 'camera', min: 4 },
        hint: { pt: 'Quatro câmeras de vídeo no corte: quantas entradas o seu corte tem, e de que tipo?', en: 'Four video cameras on the switcher: how many inputs does your switcher have, and of what type?', es: 'Cuatro cámaras de video en el corte: ¿cuántas entradas tiene tu corte, y de qué tipo?' } },
      { id: 'sdi', label: L.sdi, check: { type: 'via', role: 'camera', cable: 'sdi', min: 4 },
        hint: { pt: 'São 30 m até a house mix. Qual cabo aguenta essa distância, e o que fazer se a câmera só tiver HDMI?', en: 'It’s 30 m to the house mix. Which cable handles that distance, and what do you do if the camera only has HDMI?', es: 'Son 30 m hasta el house mix. ¿Qué cable aguanta esa distancia, y qué hacer si la cámara solo tiene HDMI?' } },
      { id: 'cine', label: { pt: 'Plano de detalhe com câmera de cinema', en: 'Detail shot with a cinema camera', es: 'Plano de detalle con cámara de cine' }, check: { type: 'reach', role: 'camera-cinema', min: 1 },
        hint: { pt: 'Fundo desfocado pede câmera de cinema. Lente intercambiável quer dizer que ela vem sem lente: sem lente, não liga.', en: 'A blurred background calls for a cinema camera. Interchangeable lens means it comes without one: no lens, no picture.', es: 'El fondo desenfocado pide cámara de cine. Lente intercambiable quiere decir que viene sin lente: sin lente, no enciende.' } },
      { id: 'mixer', label: L.mixer, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'O corte precisa estar ligado e mandar o programa até a internet. Siga o caminho do cabo de rede: de onde ele sai e onde chega?', en: 'The switcher has to be on and send the program all the way to the internet. Follow the network cable: where does it come from and where does it go?', es: 'El corte tiene que estar encendido y mandar el programa hasta internet. Sigue el camino del cable de red: ¿de dónde sale y adónde llega?' } },
      { id: 'playback', label: { pt: 'Cartela e vídeo dos patrocinadores rodando', en: 'Title card and sponsors video playing', es: 'Placa y video de los patrocinadores reproduciéndose' }, check: { type: 'reach', role: 'playback', min: 1 },
        hint: { pt: 'Quem roda vídeo na sua montagem? Mesa de corte de hardware não roda vídeo sozinha.', en: 'What plays video in your setup? A hardware switcher can’t play video by itself.', es: '¿Qué reproduce video en tu montaje? Un mezclador de hardware no reproduce video por sí solo.' } },
      { id: 'pa', label: L.pa, check: { type: 'reach', role: 'pa-feed', min: 1 },
        hint: { pt: 'A mesa do PA já está na bancada. A saída auxiliar dela é XLR: onde ela entra na sua montagem?', en: 'The PA console is already on the bench. Its aux output is XLR: where does it go into your setup?', es: 'La consola del PA ya está en la mesa. Su salida auxiliar es XLR: ¿dónde entra en tu montaje?' } },
      { id: 'amb', label: { pt: 'Público (ambiente) no ar', en: 'Crowd (ambient) on air', es: 'Público (ambiente) al aire' }, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone condensador apontado para a plateia. Ele e a mesa do PA precisam se juntar no mesmo caminho de áudio.', en: 'Condenser mic pointed at the crowd. It and the PA console have to come together on the same audio path.', es: 'Micrófono de condensador apuntando al público. Él y la consola del PA tienen que juntarse en el mismo camino de audio.' } },
      { id: 'fones', label: { pt: '2 fones na house mix com o som da live', en: '2 headphones at the house mix with the stream audio', es: '2 auriculares en el house mix con el sonido de la transmisión' }, check: { type: 'fed', role: 'headphone', min: 2 },
        hint: { pt: 'Fone liga na saída de fones (Phones) da mesa, da interface, do PC ou do switcher. Para o operador e o coordenador com volumes independentes, use um amplificador de fones. O retorno da live, quando existe, chega atrasado: o fone da mesa ouve a mixagem antes.', en: 'Headphones plug into the Phones output of the mixer, interface, computer or switcher. For the operator and the coordinator with independent volumes, use a headphone amplifier. The stream return, when there is one, arrives late: the mixer phones hear the mix before it.', es: 'Los auriculares se conectan a la salida de auriculares (Phones) de la consola, la interfaz, el PC o el mezclador. Para el operador y el coordinador con volúmenes independientes, usa un amplificador de auriculares. El retorno de la transmisión, cuando existe, llega con retraso: los auriculares de la consola escuchan la mezcla antes.' } },
      { id: 'tv', label: { pt: '2 TVs de retorno mostrando o programa', en: '2 confidence monitors showing the program', es: '2 TVs de retorno mostrando el programa' }, check: { type: 'shows', role: 'return-tv', source: 'mixer', min: 2 },
        hint: { pt: 'Duas TVs, mais o multiview, e o corte com poucas saídas. Lembra o que resolveu isso no culto completo?', en: 'Two TVs, plus the multiview, and a switcher with few outputs. Remember what solved this in the full church service?', es: 'Dos TVs, más la multivista, y el corte con pocas salidas. ¿Recuerdas qué resolvió esto en el culto completo?' } },
      { id: 'mv', label: L.mv, check: { type: 'monitor' }, hint: H.mvNothing },
      { id: 'power', label: L.power, check: { type: 'allActive' },
        hint: { pt: 'Separe em duas listas: o que fica na tenda e o que fica no palco. Cada lado usa as suas tomadas.', en: 'Make two lists: what stays in the tent and what stays on stage. Each side uses its own outlets.', es: 'Separa en dos listas: lo que queda en la carpa y lo que queda en el escenario. Cada lado usa sus propias tomas.' } },
      { id: 'tripe', label: L.tripe, check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: H.videoTripods },
      { id: 'moving', label: { pt: '2 câmeras móveis com alguém operando', en: '2 moving cameras with someone operating them', es: '2 cámaras móviles con alguien operándolas' }, check: { type: 'operated' },
        hint: { pt: 'Passarela e público mudam o tempo todo. São duas posições: pague duas pessoas ou coloque as duas na mão do operador do corte, por um controle na tenda. Quantas câmeras um controle comanda?', en: 'The runway and the crowd change all the time. That’s two positions: pay two people or put both in the switcher operator’s hands, through a controller in the tent. How many cameras does one controller drive?', es: 'La pasarela y el público cambian todo el tiempo. Son dos posiciones: paga a dos personas o ponlas en manos del operador del corte, con un control en la carpa. ¿Cuántas cámaras maneja un control?' } },
      { id: 'op', label: L.op, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa operar o corte durante o show.', en: 'Someone has to run the switcher during the show.', es: 'Alguien tiene que operar el corte durante el show.' } },
      { id: 'coord', label: { pt: 'Coordenador técnico contratado', en: 'Technical coordinator hired', es: 'Coordinador técnico contratado' }, check: { type: 'count', role: 'coordinator', min: 1 },
        hint: { pt: 'Procure na aba Equipe quem comanda a produção no dia.', en: 'Look in the Crew tab for who leads the production on the day.', es: 'Busca en la pestaña Personal a quien dirige la producción el día del evento.' } },
      { id: 'budget', label: L.budget, check: { type: 'budget' },
        hint: { pt: 'A banda já está microfonada pelo PA. Gaste com o que só a transmissão precisa.', en: 'The band is already miked by the PA. Spend on what only the stream needs.', es: 'La banda ya está microfoneada por el PA. Gasta en lo que solo la transmisión necesita.' } }
    ]
  },
  {
    id: 'f6-futsal',
    title: { pt: 'Fase 6 · Final de futsal no ginásio', en: 'Phase 6 · Futsal final at the sports hall', es: 'Fase 6 · Final de futsal en el gimnasio' },
    client: { pt: 'Liga regional de futsal', en: 'Regional futsal league', es: 'Liga regional de futsal' },
    minLevel: 6,
    budget: 5550,
    stars: { efficiency: 1.05, mistakes: 0 },
    cameras: { moving: 2, noPtz: true },
    venue: ['local-tomada', 'local-tomada-remota', 'local-internet'],
    summary: {
      pt: 'Final do campeonato regional de futsal, ao vivo para a internet: 3 câmeras, narração, som da torcida e replay dos gols. A house mix fica na lateral da quadra, ao lado da mesa de arbitragem.',
      en: 'The regional futsal championship final, live on the internet: 3 cameras, play-by-play commentary, crowd sound and goal replays. The house mix sits on the side of the court, next to the scorer’s table.',
      es: 'Final del campeonato regional de futsal, en vivo por internet: 3 cámaras, relato, sonido de la hinchada y replay de los goles. El house mix está al costado de la cancha, junto a la mesa de anotación.'
    },
    rundown: [
      ['19:00',
        { pt: 'Abertura', en: 'Opening', es: 'Apertura' },
        { pt: 'Cartela da liga e escalação das equipes, rodando do computador.', en: 'League title card and team line-ups, playing from the computer.', es: 'Placa de la liga y alineaciones de los equipos, reproducidas desde la computadora.' }],
      ['19:10',
        { pt: 'Primeiro tempo', en: 'First half', es: 'Primer tiempo' },
        { pt: 'Jogo corrido com narração e som da torcida. O operador corta entre o plano geral, a câmera de acompanhamento e a câmera do gol.', en: 'Continuous play with commentary and crowd sound. The operator switches between the wide shot, the follow camera and the goal camera.', es: 'Juego corrido con relato y sonido de la hinchada. El operador corta entre el plano general, la cámara de seguimiento y la cámara del arco.' }],
      ['19:35',
        { pt: 'Intervalo', en: 'Half-time', es: 'Entretiempo' },
        { pt: 'Replay dos melhores lances e o narrador comentando, com o mesmo microfone sem fio.', en: 'Replays of the best plays with the commentator talking over them, on the same wireless mic.', es: 'Replay de las mejores jugadas con el relator comentando, con el mismo micrófono inalámbrico.' }],
      ['19:50',
        { pt: 'Segundo tempo', en: 'Second half', es: 'Segundo tiempo' },
        { pt: 'Mesma estrutura, com replay logo depois de cada gol.', en: 'Same setup, with a replay right after each goal.', es: 'La misma estructura, con replay justo después de cada gol.' }],
      ['20:30',
        { pt: 'Premiação', en: 'Awards', es: 'Premiación' },
        { pt: 'Entrega da taça na quadra, cartela final e fim da transmissão.', en: 'Trophy presentation on the court, closing title card and end of the stream.', es: 'Entrega de la copa en la cancha, placa final y fin de la transmisión.' }]
    ],
    notes: [
      { pt: 'O plano geral fica no alto da arquibancada, a uns 15 m da house mix. A câmera de acompanhamento e a câmera do gol ficam do outro lado da quadra, a mais de 25 m. HDMI começa a falhar acima de uns 10 m.', en: 'The wide shot sits high up in the stands, about 15 m from the house mix. The follow camera and the goal camera are on the other side of the court, more than 25 m away. HDMI starts to fail above about 10 m.', es: 'El plano general está en lo alto de la tribuna, a unos 15 m del house mix. La cámara de seguimiento y la cámara del arco están del otro lado de la cancha, a más de 25 m. HDMI empieza a fallar por encima de unos 10 m.' },
      { pt: 'Replay: o servidor de replay grava uma câmera e devolve o lance em câmera lenta como mais uma fonte do corte. A câmera que o replay grava continua entrando ao vivo no corte: enquanto o replay roda, o operador não pode perder a imagem dela.', en: 'Replay: the replay server records a camera and plays the action back in slow motion as one more switcher source. The camera the replay records still goes live into the switcher: while the replay rolls, the operator can’t lose its picture.', es: 'Replay: el servidor de replay graba una cámara y devuelve la jugada en cámara lenta como una fuente más del corte. La cámara que graba el replay sigue entrando en vivo al corte: mientras corre el replay, el operador no puede perder su imagen.' },
      { pt: 'O narrador usa microfone sem fio, porque desce para a beira da quadra no intervalo. O som da torcida faz parte do jogo: sem microfone ambiente, a final parece um treino.', en: 'The commentator uses a wireless mic, because they go down to courtside at half-time. Crowd sound is part of the game: without an ambient mic, the final sounds like a practice.', es: 'El relator usa micrófono inalámbrico, porque baja al borde de la cancha en el entretiempo. El sonido de la hinchada es parte del partido: sin micrófono ambiente, la final parece un entrenamiento.' },
      { pt: 'O ginásio libera 3 tomadas na house mix e 4 tomadas do outro lado da quadra, além de um ponto de internet cabeada perto da mesa de arbitragem.', en: 'The sports hall gives you 3 outlets at the house mix and 4 outlets on the other side of the court, plus one wired internet drop near the scorer’s table.', es: 'El gimnasio libera 3 tomas en el house mix y 4 tomas del otro lado de la cancha, además de un punto de internet por cable cerca de la mesa de anotación.' },
      { pt: 'Equipe: operador de corte, operador de replay e cinegrafistas na câmera de acompanhamento e no plano geral, que seguem a bola. A câmera do gol fica fixa no tripé.', en: 'Crew: switcher operator, replay operator and camera operators on the follow camera and the wide shot, which track the ball. The goal camera stays locked off on its tripod.', es: 'Personal: operador de corte, operador de replay y camarógrafos en la cámara de seguimiento y en el plano general, que siguen la pelota. La cámara del arco queda fija en el trípode.' },
      { pt: 'A liga avisou: não quer câmera PTZ nas posições que seguem a bola. No futsal a bola troca de lado em um segundo, e o joystick do operador do corte não acompanha; um cinegrafista atrás da câmera reage na hora.', en: 'The league made it clear: no PTZ cameras on the positions that follow the ball. In futsal the ball switches sides in a second, and the switcher operator’s joystick can’t keep up; a camera operator behind the camera reacts instantly.', es: 'La liga avisó: no quiere cámara PTZ en las posiciones que siguen la pelota. En el futsal la pelota cambia de lado en un segundo, y el joystick del operador del corte no la acompaña; un camarógrafo detrás de la cámara reacciona al instante.' },
      { pt: 'A liga paga um valor fechado pela transmissão (a verba do briefing). O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.', en: 'The league pays a fixed fee for the broadcast (the briefing budget). Whatever is left after equipment, cables and crew is the production company’s profit.', es: 'La liga paga un monto cerrado por la transmisión (el presupuesto del briefing). Lo que sobre después de equipos, cables y personal es la ganancia de la productora.' }
    ],
    requirements: [
      { id: 'cams', label: { pt: '3 câmeras chegando no ar', en: '3 cameras on air', es: '3 cámaras llegando al aire' }, check: { type: 'reach', role: 'camera', min: 3 },
        hint: { pt: 'Plano geral, acompanhamento e gol: três fontes ao vivo no corte, cada uma na sua entrada.', en: 'Wide shot, follow and goal: three live sources on the switcher, each on its own input.', es: 'Plano general, seguimiento y arco: tres fuentes en vivo en el corte, cada una en su entrada.' } },
      { id: 'sdi', label: { pt: '3 câmeras chegando por SDI', en: '3 cameras arriving over SDI', es: '3 cámaras llegando por SDI' }, check: { type: 'via', role: 'camera', cable: 'sdi', min: 3 },
        hint: { pt: 'Nenhuma câmera está a menos de 10 m da house mix. Que cabo aguenta essa distância, e onde ele entra no corte?', en: 'No camera is less than 10 m from the house mix. Which cable handles that distance, and where does it go into the switcher?', es: 'Ninguna cámara está a menos de 10 m del house mix. ¿Qué cable aguanta esa distancia, y dónde entra en el corte?' } },
      { id: 'mixer', label: L.mixer, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'Conte as fontes de vídeo do corte: as câmeras e o replay. Quantas entradas sobram?', en: 'Count the switcher’s video sources: the cameras and the replay. How many inputs are left?', es: 'Cuenta las fuentes de video del corte: las cámaras y el replay. ¿Cuántas entradas sobran?' } },
      { id: 'ao-vivo', label: { pt: '3 câmeras ao vivo direto no corte (sem depender do replay)', en: '3 cameras live straight into the switcher (not depending on the replay)', es: '3 cámaras en vivo directo al corte (sin depender del replay)' }, check: { type: 'bypass', role: 'camera', skip: 'replay', min: 3 },
        hint: { pt: 'Imagine o replay rodando um lance: se uma câmera só chega ao corte passando por ele, o que o operador vê dela nesse momento?', en: 'Picture the replay rolling a play: if a camera only reaches the switcher through it, what does the operator see from that camera at that moment?', es: 'Imagina el replay pasando una jugada: si una cámara solo llega al corte pasando por él, ¿qué ve el operador de ella en ese momento?' } },
      { id: 'replay', label: { pt: 'Replay chegando no ar', en: 'Replay on air', es: 'Replay llegando al aire' }, check: { type: 'reach', role: 'replay', min: 1 },
        hint: { pt: 'O replay é mais uma fonte do corte. Por onde a imagem dele sai, e onde ela entra?', en: 'The replay is one more switcher source. Where does its picture come out, and where does it go in?', es: 'El replay es una fuente más del corte. ¿Por dónde sale su imagen, y dónde entra?' } },
      { id: 'replay-in', label: { pt: 'Replay gravando uma câmera', en: 'Replay recording a camera', es: 'Replay grabando una cámara' }, check: { type: 'shows', role: 'replay', source: 'camera', min: 1 },
        hint: { pt: 'Sem câmera na entrada, o replay não tem lance para repetir. Como a mesma câmera pode alimentar o corte e o replay ao mesmo tempo?', en: 'With no camera on its input, the replay has no play to repeat. How can the same camera feed the switcher and the replay at the same time?', es: 'Sin cámara en la entrada, el replay no tiene jugada para repetir. ¿Cómo puede la misma cámara alimentar el corte y el replay al mismo tiempo?' } },
      { id: 'narra', label: { pt: 'Narração no ar', en: 'Commentary on air', es: 'Relato al aire' }, check: { type: 'reach', role: 'mic-wireless', min: 1 },
        hint: { pt: 'Sem fio = transmissor com pilhas + receptor na tomada. Onde o receptor entrega o áudio?', en: 'Wireless = transmitter with batteries + receiver on an outlet. Where does the receiver deliver the audio?', es: 'Inalámbrico = transmisor con pilas + receptor en la toma. ¿Dónde entrega el audio el receptor?' } },
      { id: 'torcida', label: { pt: 'Som da torcida no ar', en: 'Crowd sound on air', es: 'Sonido de la hinchada al aire' }, check: { type: 'reach', role: 'mic-ambient', min: 1 },
        hint: { pt: 'Microfone condensador apontado para a arquibancada, no mesmo caminho de áudio da narração.', en: 'Condenser mic pointed at the stands, on the same audio path as the commentary.', es: 'Micrófono de condensador apuntando a la tribuna, en el mismo camino de audio del relato.' } },
      { id: 'mv', label: L.mv, check: { type: 'monitor' }, hint: H.mvDirect },
      { id: 'power', label: L.power, check: { type: 'allActive' },
        hint: { pt: 'Separe em dois lados: house mix (com o plano geral da arquibancada, que fica perto dela) e o outro lado da quadra. Cada lado usa as suas tomadas.', en: 'Split it into two sides: the house mix (with the wide shot in the stands, which is close to it) and the other side of the court. Each side uses its own outlets.', es: 'Separa en dos lados: el house mix (con el plano general de la tribuna, que está cerca) y el otro lado de la cancha. Cada lado usa sus propias tomas.' } },
      { id: 'tripe', label: L.tripe, check: { type: 'perRole', role: 'tripod', per: 'camera' }, hint: H.videoTripods },
      { id: 'op', label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de corte contratado' }, check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa cortar o jogo.', en: 'Someone has to switch the game.', es: 'Alguien tiene que cortar el partido.' } },
      { id: 'replay-op', label: { pt: 'Operador de replay contratado', en: 'Replay operator hired', es: 'Operador de replay contratado' }, check: { type: 'count', role: 'operator-replay', min: 1 },
        hint: { pt: 'O operador de corte não tem mãos para marcar e soltar o lance. Procure na aba Equipe.', en: 'The switcher operator has no hands free to mark and roll the play. Look in the Crew tab.', es: 'El operador de corte no tiene manos libres para marcar y lanzar la jugada. Busca en la pestaña Personal.' } },
      { id: 'crew', label: { pt: '2 cinegrafistas nas câmeras que seguem a bola', en: '2 camera operators on the cameras that follow the ball', es: '2 camarógrafos en las cámaras que siguen la pelota' }, check: { type: 'operated' },
        hint: { pt: 'Releia as notas: quais câmeras acompanham a bola e qual fica parada? E o que a liga disse sobre PTZ?', en: 'Reread the notes: which cameras follow the ball and which one stays still? And what did the league say about PTZ?', es: 'Relee las notas: ¿qué cámaras siguen la pelota y cuál queda quieta? ¿Y qué dijo la liga sobre las PTZ?' } },
      { id: 'budget', label: L.budget, check: { type: 'budget' },
        hint: { pt: 'Equipe e replay pesam na conta. Para cada item caro, pergunte: existe um jeito mais barato de cumprir o mesmo requisito?', en: 'Crew and replay weigh on the bill. For each expensive item, ask: is there a cheaper way to meet the same requirement?', es: 'El personal y el replay pesan en la cuenta. Para cada ítem caro, pregúntate: ¿hay una forma más barata de cumplir el mismo requisito?' } }
    ]
  },
  {
    id: 'f7-webinar',
    title: { pt: 'Fase 7 · Webinar corporativo', en: 'Phase 7 · Corporate webinar', es: 'Fase 7 · Webinar corporativo' },
    client: { pt: 'Empresa de tecnologia (área de RH)', en: 'Tech company (HR department)', es: 'Empresa de tecnología (área de RR. HH.)' },
    minLevel: 7,
    budget: 1750,
    stars: { efficiency: 1.05, mistakes: 0 },
    cameras: { moving: 0 },
    summary: {
      pt: 'Webinar de 1 hora para 300 funcionários, ao vivo pela internet, gravado numa sala de reunião. Uma apresentadora fala e passa slides, e uma câmera mostra a sala. Depois de shows e jogos, o desafio aqui é o contrário: fazer bem feito com pouco.',
      en: 'A 1-hour webinar for 300 employees, live on the internet, shot in a meeting room. A presenter talks and advances slides, and one camera shows the room. After concerts and games, the challenge here is the opposite: do it well with little.',
      es: 'Webinar de 1 hora para 300 empleados, en vivo por internet, grabado en una sala de reuniones. Una presentadora habla y pasa diapositivas, y una cámara muestra la sala. Después de shows y partidos, el desafío aquí es el contrario: hacerlo bien con poco.'
    },
    rundown: [
      ['14:00',
        { pt: 'Abertura', en: 'Opening', es: 'Apertura' },
        { pt: 'Cartela com o logo do webinar, aberta no notebook dos slides.', en: 'Title card with the webinar logo, open on the slides laptop.', es: 'Placa con el logo del webinar, abierta en la notebook de las diapositivas.' }],
      ['14:02',
        { pt: 'Apresentação', en: 'Presentation', es: 'Presentación' },
        { pt: 'A apresentadora conduz a pauta e passa os próprios slides no notebook enquanto fala.', en: 'The presenter runs the agenda and advances her own slides on the laptop while she talks.', es: 'La presentadora conduce la agenda y pasa sus propias diapositivas en la notebook mientras habla.' }],
      ['14:40',
        { pt: 'Perguntas', en: 'Q&A', es: 'Preguntas' },
        { pt: 'Ela lê as perguntas do chat no notebook e responde. O áudio é só a voz dela.', en: 'She reads the chat questions on the laptop and answers them. The audio is only her voice.', es: 'Lee las preguntas del chat en la notebook y responde. El audio es solo su voz.' }],
      ['15:00',
        { pt: 'Encerramento', en: 'Closing', es: 'Cierre' },
        { pt: 'Cartela final e fim da transmissão.', en: 'Closing title card and end of the stream.', es: 'Placa final y fin de la transmisión.' }]
    ],
    notes: [
      { pt: 'Sala de reunião pequena: câmera, notebook e house mix ficam a poucos metros. Cabo HDMI dá conta.', en: 'Small meeting room: camera, laptop and house mix are a few meters apart. HDMI cable is enough.', es: 'Sala de reuniones pequeña: cámara, notebook y house mix están a pocos metros. El cable HDMI alcanza.' },
      { pt: 'A apresentadora digita e passa slides enquanto fala: o microfone não pode ocupar as mãos dela.', en: 'The presenter types and advances slides while she talks: the mic can’t take up her hands.', es: 'La presentadora escribe y pasa diapositivas mientras habla: el micrófono no puede ocuparle las manos.' },
      { pt: 'Os slides não vão direto para a internet: o público vê o programa cortado, alternando câmera e slides.', en: 'The slides don’t go straight to the internet: the audience sees the switched program, alternating camera and slides.', es: 'Las diapositivas no van directo a internet: el público ve el programa con corte, alternando cámara y diapositivas.' },
      { pt: 'A sala tem 3 tomadas e um ponto de internet cabeada.', en: 'The room has 3 outlets and one wired internet drop.', es: 'La sala tiene 3 tomas y un punto de internet por cable.' },
      { pt: 'A empresa paga um valor fechado pelo webinar (a verba do briefing), bem menor que a dos eventos anteriores. Cada equipamento que não serve ao roteiro sai do lucro.', en: 'The company pays a fixed fee for the webinar (the briefing budget), much smaller than for the previous events. Every piece of equipment that doesn’t serve the rundown comes out of the profit.', es: 'La empresa paga un monto cerrado por el webinar (el presupuesto del briefing), mucho menor que el de los eventos anteriores. Cada equipo que no sirve al guion sale de la ganancia.' }
    ],
    requirements: [
      { id: 'cam', label: { pt: 'Câmera chegando no ar', en: 'Camera on air', es: 'Cámara llegando al aire' }, check: { type: 'reach', role: 'camera', min: 1 },
        hint: { pt: 'Uma câmera basta. A sala é pequena: que cabo chega?', en: 'One camera is enough. The room is small: which cable reaches?', es: 'Una cámara alcanza. La sala es pequeña: ¿qué cable llega?' } },
      { id: 'slides', label: { pt: 'Slides do notebook no ar', en: 'Laptop slides on air', es: 'Diapositivas de la notebook al aire' }, check: { type: 'reach', role: 'slides', min: 1 },
        hint: { pt: 'O notebook tem saída de vídeo. Onde ela entra no corte?', en: 'The laptop has a video output. Where does it go into the switcher?', es: 'La notebook tiene salida de video. ¿Dónde entra en el corte?' } },
      { id: 'slides-corte', label: { pt: 'Slides passando pelo corte', en: 'Slides going through the switcher', es: 'Diapositivas pasando por el corte' }, check: { type: 'through', role: 'slides', via: 'mixer', min: 1 },
        hint: { pt: 'Se o notebook tiver o próprio caminho para a internet, os slides não passam pelo corte. Só o corte vai para a internet.', en: 'If the laptop has its own path to the internet, the slides don’t go through the switcher. Only the switcher goes to the internet.', es: 'Si la notebook tiene su propio camino a internet, las diapositivas no pasan por el corte. Solo el corte va a internet.' } },
      { id: 'headset', label: { pt: 'Microfone headset da apresentadora no ar', en: 'Presenter’s headset mic on air', es: 'Micrófono de diadema de la presentadora al aire' }, check: { type: 'reach', role: 'mic-headset', min: 1 },
        hint: { pt: 'Mãos livres pedem um microfone preso na cabeça. Ele sai em XLR: quem na sua montagem recebe XLR?', en: 'Free hands call for a mic worn on the head. It outputs XLR: what in your setup takes XLR?', es: 'Manos libres piden un micrófono sujeto a la cabeza. Sale en XLR: ¿qué en tu montaje recibe XLR?' } },
      { id: 'mixer', label: { pt: 'Corte e transmissão funcionando', en: 'Switching and streaming working', es: 'Corte y transmisión funcionando' }, check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'Alguém precisa juntar câmera e slides e mandar o programa para a internet.', en: 'Something has to gather camera and slides and send the program to the internet.', es: 'Algo tiene que juntar cámara y diapositivas y mandar el programa a internet.' } },
      { id: 'mv', label: L.mv, check: { type: 'monitor' }, hint: H.mvDirect },
      { id: 'power', label: L.power, check: { type: 'allActive' },
        hint: { pt: 'Conte quantos equipamentos pedem energia e compare com as tomadas da sala.', en: 'Count how many devices need power and compare with the room’s outlets.', es: 'Cuenta cuántos equipos piden energía y compara con las tomas de la sala.' } },
      { id: 'tripe', label: { pt: 'Tripé para a câmera', en: 'Tripod for the camera', es: 'Trípode para la cámara' }, check: { type: 'perRole', role: 'tripod', per: 'camera' },
        hint: { pt: 'Câmera na mão por 1 hora cansa e treme.', en: 'A handheld camera for 1 hour gets tiring and shaky.', es: 'Cámara en mano durante 1 hora cansa y tiembla.' } },
      { id: 'op', label: L.op, check: { type: 'count', role: 'operator', min: 1 }, hint: H.opDay },
      { id: 'budget', label: L.budget, check: { type: 'budget' },
        hint: { pt: 'Nesta sala, quem precisa rodar vídeo? Compare no catálogo os caminhos de corte e escolha o mais simples que cumpre o roteiro.', en: 'In this room, what needs to play video? Compare the switching paths in the catalog and pick the simplest one that covers the rundown.', es: 'En esta sala, ¿qué necesita reproducir video? Compara en el catálogo los caminos de corte y elige el más simple que cumpla el guion.' } }
    ]
  }
];

// Campanha consolidada: F1-F16 e C1-C31 são todas jogáveis. O aviso de "próxima fase"
// só existe para conteúdo ainda não implementado; anunciar uma fase já selecionável
// (como o antigo f17-volei) contradiz a tela de fases. Lista vazia por decisão documentada
// em docs/entrega/campanha-consolidada.md.
export const UPCOMING = [];

// Ponte com o motor: graph.js monta avisos com `${label}` (findProblem, detalhes). Um toString não enumerável
// faz o rótulo virar o texto pt nessas frases; os campos { pt, en, es } continuam iguais para tx() e testes.
const ptText = function () { return this.pt; };
for (const b of BRIEFINGS) for (const r of b.requirements) {
  if (r.label && typeof r.label === 'object' && !Object.prototype.hasOwnProperty.call(r.label, 'toString')) {
    Object.defineProperty(r.label, 'toString', { value: ptText });
  }
}


// F8-F10: módulo autônomo, acrescentado ao catálogo de fases sem reescrever a lista official.
import { PHASES_F8_F10 } from './phases-f8-f10.js';
BRIEFINGS.push(...PHASES_F8_F10);
import { PHASES_F11_F13 } from './phases-f11-f13.js';
BRIEFINGS.push(...PHASES_F11_F13);

// F14-F16: módulo autônomo, acrescentado ao catálogo de fases sem reescrever a lista oficial.
import { PHASES_F14_F16 } from './phases-f14-f16.js';
BRIEFINGS.push(...PHASES_F14_F16);

// ---- Campanha consolidada C1-C31 (um único PR de funcionalidade) ----
// Catálogo necessário para a C31 (NDI/PoE/controle PTZ) entra antes das fases.
import './campaign-catalog-c31.js';
import { CAMPAIGN_C1_C3 } from './campaign-c1-c3.js';
BRIEFINGS.push(...CAMPAIGN_C1_C3);
import { CAMPAIGN_C4_C6 } from './campaign-c4-c6.js';
BRIEFINGS.push(...CAMPAIGN_C4_C6);
import { CAMPAIGN_C7_C9 } from './campaign-c7-c9.js';
BRIEFINGS.push(...CAMPAIGN_C7_C9);
import { CAMPAIGN_C10_C12 } from './campaign-c10-c12.js';
BRIEFINGS.push(...CAMPAIGN_C10_C12);
import { CAMPAIGN_C13_C15 } from './campaign-c13-c15.js';
BRIEFINGS.push(...CAMPAIGN_C13_C15);
import { CAMPAIGN_C16_C18 } from './campaign-c16-c18.js';
BRIEFINGS.push(...CAMPAIGN_C16_C18);
import { CAMPAIGN_C19_C21 } from './campaign-c19-c21.js';
BRIEFINGS.push(...CAMPAIGN_C19_C21);
import { CAMPAIGN_C22_C24 } from './campaign-c22-c24.js';
BRIEFINGS.push(...CAMPAIGN_C22_C24);
import { CAMPAIGN_C25_C27 } from './campaign-c25-c27.js';
BRIEFINGS.push(...CAMPAIGN_C25_C27);
import { CAMPAIGN_C28_C30 } from './campaign-c28-c30.js';
BRIEFINGS.push(...CAMPAIGN_C28_C30);
import { CAMPAIGN_C31 } from './campaign-c31.js';
BRIEFINGS.push(...CAMPAIGN_C31);
// O laço de toString acima rodou antes destes apêndices; aplicá-lo também às C.
const ptTextC = function () { return this.pt; };
for (const b of BRIEFINGS) for (const r of b.requirements) {
  if (r.label && typeof r.label === 'object' && !Object.prototype.hasOwnProperty.call(r.label, 'toString')) {
    Object.defineProperty(r.label, 'toString', { value: ptTextC });
  }
}
// Contrato de câmeras (docs/contratos/cameras-operadas.md): toda fase declara quantas posições
// móveis o roteiro pede. As campanhas C não pedem câmera operada; 0 mantém o contrato sem
// inventar requisito. Fase que ganhar um check `operated` declara o número no próprio briefing.
for (const b of BRIEFINGS) b.cameras ??= { moving: 0 };
