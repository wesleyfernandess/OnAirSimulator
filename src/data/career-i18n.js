// Dicionário isolado de formação/carreira (pt/en/es).
// Origem: títulos/resumos/capítulos e rótulos de checklist dos módulos A1-A8 da homologação
// (src/i18n/phases-*.js e requirements-*.js); os demais campos (notas, roteiro, passos do
// coach, cargos, avaliações e certificações) foram traduzidos aqui para fechar o i18n.
// Nenhuma função deste arquivo toca DOM, storage ou estado de save.
const T = (pt, en, es) => ({ pt, en, es });

export const CC_LANGS = ['pt', 'en', 'es'];
export const CERTIFICATION_SCOPE = 'internal';
export const CERTIFICATION_DISCLAIMER = T(
  'Distintivo interno do jogo: reconhece progresso no simulador, não é credencial profissional externa nem acreditação.',
  'In-game badge: it recognizes progress in the simulator, not an external professional credential or accreditation.',
  'Distintivo interno del juego: reconoce el progreso en el simulador; no es una credencial profesional externa ni una acreditación.'
);

/* ---------- cargos ---------- */
export const ROLE_I18N = {
  'Assistente de montagem': {
    name: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    desc: T(
      'Aprende portas, cabos, energia e sinal no primeiro dia.',
      'Learns ports, cables, power and signal on the first day.',
      'Aprende puertos, cables, energía y señal el primer día.'
    )
  },
  'Operador de montagem': {
    name: T('Operador de montagem', 'Assembly operator', 'Operador de montaje'),
    desc: T(
      'Monta a bancada e testa o sinal sozinho.',
      'Builds the workbench and tests the signal on their own.',
      'Arma la bancada y prueba la señal por su cuenta.'
    )
  },
  'Operador de corte': {
    name: T('Operador de corte', 'Switcher operator', 'Operador de corte'),
    desc: T(
      'Corta as fontes e mantém o programa no ar.',
      'Cuts between sources and keeps the program on air.',
      'Corta entre fuentes y mantiene el programa al aire.'
    )
  },
  'Técnico de vídeo': {
    name: T('Técnico de vídeo', 'Video technician', 'Técnico de vídeo'),
    desc: T(
      'Cuida de conversores, distribuição e monitoração.',
      'Handles converters, distribution and monitoring.',
      'Se encarga de conversores, distribución y monitorización.'
    )
  },
  'Coordenador técnico': {
    name: T('Coordenador técnico', 'Technical coordinator', 'Coordinador técnico'),
    desc: T(
      'Organiza a equipe e a estrutura da produção.',
      'Organizes the crew and the production structure.',
      'Organiza al equipo y la estructura de la producción.'
    )
  },
  'Diretor técnico': {
    name: T('Diretor técnico', 'Technical director', 'Director técnico'),
    desc: T(
      'Responde pela produção inteira e pelas decisões difíceis.',
      'Is responsible for the whole production and the tough calls.',
      'Responde por toda la producción y por las decisiones difíciles.'
    )
  }
};

/* ---------- certificações internas ---------- */
export const CERTIFICATION_I18N = {
  'montagem-basica': T('Montagem básica', 'Basic setup', 'Montaje básico'),
  'operador-montagem': T('Operador de montagem', 'Assembly operator', 'Operador de montaje'),
  'fundamentos-live': T('Fundamentos de live', 'Live fundamentals', 'Fundamentos de transmisión'),
  'audio-ao-vivo': T('Áudio ao vivo', 'Live audio', 'Audio en vivo'),
  'video-broadcast': T('Vídeo broadcast', 'Broadcast video', 'Vídeo broadcast'),
  'esportes-ao-vivo': T('Esportes ao vivo', 'Live sports', 'Deportes en vivo'),
  'redundancia-backup': T('Redundância e backup', 'Redundancy and backup', 'Redundancia y respaldo'),
  'producoes-profissionais': T(
    'Produções profissionais',
    'Professional productions',
    'Producciones profesionales'
  ),
  'broadcast-avancado': T('Broadcast avançado', 'Advanced broadcast', 'Broadcast avanzado'),
  'temporada-completa': T('Temporada completa', 'Complete season', 'Temporada completa')
};

export const CERTIFICATION_DESC_I18N = {
  'montagem-basica': T(
    'Câmera, monitor, energia, HDMI, áudio, conversor, captura e primeira transmissão.',
    'Camera, monitor, power, HDMI, audio, converter, capture and first live stream.',
    'Cámara, monitor, energía, HDMI, audio, conversor, captura y primera transmisión.'
  ),
  'operador-montagem': T(
    'Gravação local e reunião híbrida com tela, áudio e rede.',
    'Local recording and hybrid meeting with screen, audio and network.',
    'Grabación local y reunión híbrida con pantalla, audio y red.'
  ),
  'fundamentos-live': T(
    'Fórum, podcast e webinar com corte, áudio e transmissão.',
    'Forum, podcast and webinar with switching, audio and streaming.',
    'Foro, pódcast y seminario web con corte, audio y transmisión.'
  ),
  'audio-ao-vivo': T(
    'Culto com PA, debate com retornos e podcast com quatro participantes.',
    'Church service with PA, debate with foldback and a four-person podcast.',
    'Culto con PA, debate con retornos y pódcast con cuatro participantes.'
  ),
  'video-broadcast': T(
    'Culto completo, Câmara Municipal e telejornal com SDI, gravação e GC.',
    'Full church service, city council and newscast with SDI, recording and lower thirds.',
    'Culto completo, ayuntamiento y telediario con SDI, grabación y GC.'
  ),
  'esportes-ao-vivo': T(
    'Futsal, vôlei, basquete, futebol regional e kart com replay, GC e redundância.',
    'Futsal, volleyball, basketball, regional football and karting with replay, graphics and redundancy.',
    'Fútbol sala, voleibol, baloncesto, fútbol regional y kart con repetición, gráficos y redundancia.'
  ),
  'redundancia-backup': T(
    'Encoder separado, modem 4G, gravação e caminhos alternativos.',
    'Separate encoder, 4G modem, recording and alternate paths.',
    'Encoder independiente, módem 4G, grabación y rutas alternativas.'
  ),
  'producoes-profissionais': T(
    'E-sports, aula magna, feira, show acústico, podcast com plateia e treinamento com encoder.',
    'Esports, lecture, trade show, acoustic gig, podcast with an audience and encoder training.',
    'Esports, clase magistral, feria, concierto acústico, pódcast con público y formación con encoder.'
  ),
  'broadcast-avancado': T(
    'Telejornal com GC, festival com LED, unidade móvel, externa 4G, formatura e podcast com IFB.',
    'Newscast with graphics, LED festival, mobile unit, 4G remote, graduation and podcast with IFB.',
    'Telediario con GC, festival con LED, unidad móvil, exterior 4G, graduación y pódcast con IFB.'
  ),
  'temporada-completa': T(
    'As 19 produções finais: documentário, cozinha, arena, congresso, casamento, comédia, telemedicina, aula, leilão, desfile, feira, Natal, campeonato, festival, ópera, eleição, formatura, final esportiva e estúdio remoto com PTZ/NDI/PoE.',
    'The 19 final productions: documentary, kitchen, arena, congress, wedding, comedy, telemedicine, class, auction, fashion show, fair, Christmas, championship, festival, opera, election, graduation, sports final and remote studio with PTZ/NDI/PoE.',
    'Las 19 producciones finales: documental, cocina, arena, congreso, boda, comedia, telemedicina, clase, subasta, desfile, feria, Navidad, campeonato, festival, ópera, elección, graduación, final deportiva y estudio remoto con PTZ/NDI/PoE.'
  )
};

/* ---------- avaliações por capítulo ---------- */
const crit = (label, hint) => ({ label: T(...label), hint: T(...hint) });
export const ASSESSMENT_I18N = {
  fundamentos: {
    name: T('Fundamentos', 'Fundamentals', 'Fundamentos'),
    desc: T(
      'Ligar, levar sinal ao monitor e publicar o primeiro programa.',
      'Power up, carry the signal to the monitor and publish the first program.',
      'Encender, llevar la señal al monitor y publicar el primer programa.'
    ),
    criteria: {
      camera: crit(['Câmera na bancada com imagem', 'Camera on the workbench with a picture', 'Cámara en la bancada con imagen'],
        ['Abra o catálogo e escolha uma câmera; o apoio vem do tripé.', 'Open the catalog and pick a camera; the tripod supports it.', 'Abre el catálogo y elige una cámara; el trípode la sostiene.']),
      energia: crit(['Equipamentos ativos na bancada', 'Powered equipment on the workbench', 'Equipos encendidos en la bancada'],
        ['Saída AC da tomada entra na entrada AC de cada equipamento.', 'The outlet AC output goes into each device AC input.', 'La salida AC del enchufe entra en la entrada AC de cada equipo.']),
      hdmi: crit(['HDMI sai da câmera e entra no monitor', 'HDMI leaves the camera and enters the monitor', 'HDMI sale de la cámara y entra en el monitor'],
        ['Cabo sempre sai de uma porta e entra em outra do mesmo tipo.', 'A cable always leaves one port and enters another of the same type.', 'Un cable siempre sale de un puerto y entra en otro del mismo tipo.']),
      internet: crit(['Corte chegando à internet', 'Switcher reaching the internet', 'Mezclador que llega a internet'],
        ['Câmera → captura → computador → cabo RJ45 → internet.', 'Camera → capture → computer → RJ45 cable → internet.', 'Cámara → captura → ordenador → cable RJ45 → internet.']),
      ac: crit(['Energia entra pela porta AC', 'Power enters through the AC port', 'La energía entra por el puerto AC'],
        ['A tomada tem saída AC; a câmera tem entrada AC.', 'The outlet has an AC output; the camera has an AC input.', 'El enchufe tiene salida AC; la cámara tiene entrada AC.'])
    }
  },
  audio: {
    name: T('Áudio', 'Audio', 'Audio'),
    desc: T(
      'Microfone, mesa, retorno e som ambiente no programa.',
      'Microphone, mixer, foldback and ambient sound in the program.',
      'Micrófono, mesa, retorno y sonido ambiente en el programa.'
    ),
    criteria: {
      mic: crit(['Microfone chegando na mesa', 'Microphone reaching the mixer', 'Micrófono que llega a la mesa'],
        ['O XLR do microfone entra numa entrada XLR da mesa de som.', 'The microphone XLR goes into an XLR input on the audio mixer.', 'El XLR del micrófono entra en una entrada XLR de la mesa de sonido.']),
      retorno: crit(['Som do microfone chega no fone', 'Microphone sound reaches the headphones', 'El sonido del micrófono llega a los auriculares'],
        ['A saída auxiliar da mesa alimenta o amplificador e o fone.', 'The mixer aux output feeds the amp and the headphones.', 'La salida auxiliar de la mesa alimenta el amplificador y los auriculares.']),
      xlr: crit(['XLR e mesa de som', 'XLR and audio mixer', 'XLR y mesa de sonido'],
        ['Microfone com fio usa XLR; a mesa precisa de energia para misturar.', 'A wired mic uses XLR; the mixer needs power to mix.', 'Un micrófono con cable usa XLR; la mesa necesita energía para mezclar.']),
      ambiente: crit(['Áudio ambiente no ar', 'Ambient audio on air', 'Audio ambiente al aire'],
        ['Um microfone condensador capta plateia ou torcida.', 'A condenser mic picks up the audience or the crowd.', 'Un micrófono de condensador capta al público o a la hinchada.'])
    }
  },
  video: {
    name: T('Vídeo', 'Video', 'Vídeo'),
    desc: T(
      'Conversão, distância, captura e monitoração da imagem.',
      'Conversion, distance, capture and picture monitoring.',
      'Conversión, distancia, captura y monitorización de la imagen.'
    ),
    criteria: {
      sdi: crit(['Câmeras distantes chegando por SDI', 'Distant cameras arriving over SDI', 'Cámaras lejanas que llegan por SDI'],
        ['HDMI não aguenta 25 m: use SDI ou converta ao lado da câmera.', 'HDMI cannot handle 25 m: use SDI or convert beside the camera.', 'HDMI no aguanta 25 m: usa SDI o convierte junto a la cámara.']),
      captura: crit(['Vídeo entra no computador pela captura', 'Video enters the computer through the capture device', 'El vídeo entra en el ordenador por la captura'],
        ['HDMI na captura, USB da captura no computador.', 'HDMI into the capture device, USB from the capture device into the computer.', 'HDMI en la captura, USB de la captura al ordenador.']),
      conversor: crit(['Conversor na direção certa', 'Converter in the right direction', 'Conversor en la dirección correcta'],
        ['SDI → HDMI significa entrada SDI e saída HDMI.', 'SDI → HDMI means SDI input and HDMI output.', 'SDI → HDMI significa entrada SDI y salida HDMI.']),
      monitor: crit(['Monitor mostrando a fonte correta', 'Monitor showing the right source', 'Monitor que muestra la fuente correcta'],
        ['Multiview liga direto numa saída do corte; telão mostra a projeção.', 'Multiview plugs straight into a switcher output; the big screen shows the projection.', 'El multiview se conecta directo a una salida del mezclador; la pantalla muestra la proyección.'])
    }
  },
  rede: {
    name: T('Rede', 'Network', 'Red'),
    desc: T(
      'Rede cabeada, switch e caminho de transmissão.',
      'Wired network, switch and streaming path.',
      'Red cableada, conmutador y ruta de transmisión.'
    ),
    criteria: {
      caminho: crit(['Programa chega à internet', 'Program reaches the internet', 'El programa llega a internet'],
        ['O corte precisa de um caminho de rede até o ponto de internet do local.', 'The switcher needs a network path to the venue internet point.', 'El mezclador necesita una ruta de red hasta el punto de internet del local.']),
      switch: crit(['Switch multiplica as portas RJ45', 'Switch multiplies the RJ45 ports', 'El conmutador multiplica los puertos RJ45'],
        ['Rede cabeada é mais estável que Wi-Fi para transmissão.', 'A wired network is steadier than Wi-Fi for streaming.', 'Una red cableada es más estable que el Wi-Fi para transmitir.']),
      encoder: crit(['Transmissão passa pelo encoder', 'Stream goes through the encoder', 'La transmisión pasa por el encoder'],
        ['Corte → captura → encoder → internet; o corte não vai direto na rede.', 'Switcher → capture → encoder → internet; the switcher does not go straight to the network.', 'Mezclador → captura → encoder → internet; el mezclador no va directo a la red.']),
      cabeada: crit(['Cabo de rede é o caminho estável', 'Network cable is the stable path', 'El cable de red es la ruta estable'],
        ['Use RJ45 até o ponto de internet; Wi-Fi fica como plano B.', 'Use RJ45 to the internet point; keep Wi-Fi as plan B.', 'Usa RJ45 hasta el punto de internet; deja el Wi-Fi como plan B.'])
    }
  },
  energia: {
    name: T('Energia', 'Power', 'Energía'),
    desc: T(
      'Entradas obrigatórias, réguas e consumo da bancada.',
      'Required inputs, power strips and workbench load.',
      'Entradas obligatorias, regletas y consumo de la bancada.'
    ),
    criteria: {
      'tudo-ligado': crit(['Tudo ligado e funcionando', 'Everything powered on and working', 'Todo encendido y funcionando'],
        ['Conte energia, pilhas e lentes antes de testar.', 'Count power, batteries and lenses before testing.', 'Cuenta energía, pilas y lentes antes de probar.']),
      direcao: crit(['Saída AC na entrada AC', 'AC output into AC input', 'Salida AC en entrada AC'],
        ['Duas entradas não fecham o caminho da energia.', 'Two inputs do not close the power path.', 'Dos entradas no cierran la ruta de energía.']),
      regua: crit(['Régua multiplica tomadas', 'Power strip multiplies outlets', 'La regleta multiplica enchufes'],
        ['Ligue a régua na tomada e os equipamentos na régua, nunca régua em régua.', 'Plug the strip into the outlet and devices into the strip, never strip into strip.', 'Enchufa la regleta en el enchufe y los equipos en la regleta, nunca regleta en regleta.']),
      ativo: crit(['Equipamento ativo repassa o sinal', 'Powered equipment passes the signal on', 'El equipo encendido reparte la señal'],
        ['Conversores ativos também precisam de energia.', 'Active converters need power too.', 'Los conversores activos también necesitan energía.'])
    }
  },
  'producao-corporativa': {
    name: T('Produção corporativa', 'Corporate production', 'Producción corporativa'),
    desc: T(
      'Webinar, reunião híbrida e produção enxuta com slides e corte.',
      'Webinar, hybrid meeting and lean production with slides and switching.',
      'Seminario web, reunión híbrida y producción austera con diapositivas y corte.'
    ),
    criteria: {
      slides: crit(['Slides passando pelo corte', 'Slides passing through the switcher', 'Diapositivas que pasan por el mezclador'],
        ['A saída HDMI do notebook entra na captura ou na mesa de corte.', 'The laptop HDMI output goes into a capture device or the switcher.', 'La salida HDMI del portátil entra en una captura o en el mezclador.']),
      camera: crit(['Câmera no ar', 'Camera on air', 'Cámara al aire'],
        ['Uma câmera HDMI já basta para o estúdio do webinar.', 'One HDMI camera is enough for the webinar studio.', 'Una cámara HDMI basta para el estudio del seminario web.']),
      apresentador: crit(['Microfone da apresentadora no ar', 'Host microphone on air', 'Micrófono de la presentadora al aire'],
        ['O headset XLR entra direto numa entrada da mesa de corte.', 'The XLR headset plugs straight into a switcher input.', 'El auricular XLR entra directo en una entrada del mezclador.']),
      enxuto: crit(['Produção dentro da verba', 'Production within budget', 'Producción dentro del presupuesto'],
        ['Não adicione equipamento que não entra no checklist.', 'Do not add gear outside the checklist.', 'No añadas equipo que no esté en el checklist.']),
      corte: crit(['Corte junta as fontes antes da internet', 'Switching combines sources before the internet', 'El corte junta las fuentes antes de internet'],
        ['Nada de fonte direta na rede: o corte escolhe o programa.', 'No direct source into the network: the switcher picks the program.', 'Ninguna fuente directa a la red: el mezclador elige el programa.'])
    }
  },
  esportes: {
    name: T('Esportes', 'Sports', 'Deportes'),
    desc: T(
      'Câmeras longe, narração, torcida, replay e equipe de jogo.',
      'Distant cameras, commentary, crowd, replay and match crew.',
      'Cámaras lejanas, narración, hinchada, repetición y equipo del partido.'
    ),
    criteria: {
      replay: crit(['Replay recebe câmera e volta ao ar', 'Replay receives a camera and returns to air', 'La repetición recibe una cámara y vuelve al aire'],
        ['Pelo menos uma câmera entra no servidor de replay.', 'At least one camera feeds the replay server.', 'Al menos una cámara entra en el servidor de repetición.']),
      'narração': crit(['Narração sem fio no ar', 'Wireless commentary on air', 'Narración inalámbrica al aire'],
        ['Transmissor com pilha + receptor + entrada XLR na mesa.', 'Battery transmitter + receiver + XLR input on the mixer.', 'Transmisor con pilas + receptor + entrada XLR en la mesa.']),
      torcida: crit(['Som da torcida no ar', 'Crowd sound on air', 'Sonido de la hinchada al aire'],
        ['Microfone ambiente apontado para a arquibancada.', 'Ambient mic pointed at the stands.', 'Micrófono de ambiente apuntado a la grada.']),
      equipe: crit(['Operadores de corte e replay contratados', 'Switcher and replay operators hired', 'Operadores de corte y repetición contratados'],
        ['Jogo ao vivo pede gente dedicada ao corte e ao replay.', 'A live match needs dedicated people for switching and replay.', 'Un partido en vivo necesita personas dedicadas al corte y a la repetición.']),
      distancia: crit(['Câmeras do outro lado da quadra por SDI', 'Cameras across the court over SDI', 'Cámaras al otro lado de la cancha por SDI'],
        ['Cabo SDI aguenta a distância; HDMI não.', 'SDI cable handles the distance; HDMI does not.', 'El cable SDI aguanta la distancia; el HDMI no.'])
    }
  },
  broadcast: {
    name: T('Broadcast', 'Broadcast', 'Broadcast'),
    desc: T(
      'Telejornal, GC, teleprompter, câmera de ombro e encoder separado.',
      'Newscast, lower thirds, teleprompter, shoulder camera and separate encoder.',
      'Telediario, GC, teleprónter, cámara de hombro y encoder independiente.'
    ),
    criteria: {
      encoder: crit(['Programa pelo encoder separado', 'Program through the separate encoder', 'Programa por el encoder independiente'],
        ['Se o corte reiniciar, a live continua no ar.', 'If the switcher restarts, the stream stays on air.', 'Si el mezclador se reinicia, la transmisión sigue al aire.']),
      gc: crit(['Gerador de caracteres no ar', 'Character generator on air', 'Generador de caracteres al aire'],
        ['A saída HDMI do GC entra numa captura do computador de corte.', 'The graphics HDMI output goes into a capture device on the switcher computer.', 'La salida HDMI del GC entra en una captura del ordenador de corte.']),
      'camera-broadcast': crit(['Câmera broadcast ou PTZ no ar', 'Broadcast or PTZ camera on air', 'Cámara broadcast o PTZ al aire'],
        ['Câmera de ombro com saídas SDI ou PTZ no plenário.', 'Shoulder camera with SDI outputs or a PTZ in the hall.', 'Cámara de hombro con salidas SDI o PTZ en el salón de plenos.']),
      retorno: crit(['Teleprompter ou gravador recebe o corte', 'Teleprompter or recorder receives the switcher', 'El teleprónter o grabador recibe el mezclador'],
        ['Não basta ter o equipamento: ele precisa receber a saída do corte.', 'Owning the gear is not enough: it must receive the switcher output.', 'Tener el equipo no basta: debe recibir la salida del mezclador.']),
      separacao: crit(['Corte e transmissão em equipamentos distintos', 'Switching and streaming on separate devices', 'Corte y transmisión en equipos distintos'],
        ['Encoder separado evita que um travamento derrube a live.', 'A separate encoder keeps a freeze from dropping the stream.', 'Un encoder independiente evita que un bloqueo tire la transmisión.'])
    }
  },
  redundancia: {
    name: T('Redundância', 'Redundancy', 'Redundancia'),
    desc: T(
      'Caminhos alternativos, gravação fora da live e energia conferida.',
      'Alternate paths, recording outside the live path and checked power.',
      'Rutas alternativas, grabación fuera de la transmisión y energía revisada.'
    ),
    criteria: {
      separacao: crit(['Corte e transmissão separados', 'Switching and streaming separated', 'Corte y transmisión separados'],
        ['O encoder publica; o corte apenas entrega o programa.', 'The encoder publishes; the switcher only delivers the program.', 'El encoder publica; el mezclador solo entrega el programa.']),
      gravacao: crit(['Gravação fora do caminho da live', 'Recording outside the live path', 'Grabación fuera de la ruta de la transmisión'],
        ['O gravador recebe o programa sem substituir o encoder.', 'The recorder receives the program without replacing the encoder.', 'El grabador recibe el programa sin sustituir al encoder.']),
      backup: crit(['Rede cabeada e plano B', 'Wired network and plan B', 'Red cableada y plan B'],
        ['Cabo RJ45 é o caminho principal; modem 4G entra se o link cair.', 'RJ45 is the main path; a 4G modem steps in if the link drops.', 'RJ45 es la ruta principal; un módem 4G entra si cae el enlace.']),
      energia: crit(['Energia conferida na bancada', 'Power checked on the workbench', 'Energía revisada en la bancada'],
        ['Toda entrada obrigatória precisa receber cabo de uma fonte ativa.', 'Every required input needs a cable from a powered source.', 'Cada entrada obligatoria necesita un cable de una fuente encendida.'])
    }
  },
  diagnostico: {
    name: T('Diagnóstico', 'Troubleshooting', 'Diagnóstico'),
    desc: T(
      'Ler a recusa do motor, corrigir direção, tipo e energia sem punição.',
      'Read engine refusals, fix direction, type and power without penalty.',
      'Leer los rechazos del motor, corregir dirección, tipo y energía sin castigo.'
    ),
    criteria: {
      recusa: crit(['Encaixe recusado não trava o jogo', 'A refused plug does not stall the game', 'Una conexión rechazada no bloquea el juego'],
        ['O cabo recusado não entra na montagem; corrija e continue.', 'The refused cable is not added; fix it and carry on.', 'El cable rechazado no se añade; corrígelo y sigue.']),
      direcao: crit(['Saída com entrada, sempre do mesmo tipo', 'Output into input, always the same type', 'Salida con entrada, siempre del mismo tipo'],
        ['O motivo "dir" aparece quando duas saídas são ligadas.', 'The "dir" reason appears when two outputs are joined.', 'El motivo "dir" aparece cuando se unen dos salidas.']),
      tipo: crit(['Tipo errado pede conversor', 'Wrong type calls for a converter', 'El tipo equivocado pide un conversor'],
        ['SDI na entrada HDMI: use conversor na direção correta.', 'SDI into an HDMI input: use a converter in the right direction.', 'SDI en una entrada HDMI: usa un conversor en la dirección correcta.']),
      sintoma: crit(['Live parada: faltou rede ou energia', 'Stream down: network or power is missing', 'Transmisión detenida: falta red o energía'],
        ['Confira o cabo RJ45 e as entradas obrigatórias antes de culpar o equipamento.', 'Check the RJ45 cable and required inputs before blaming the gear.', 'Revisa el cable RJ45 y las entradas obligatorias antes de culpar al equipo.'])
    }
  }
};

/* ---------- A1-A8: primeiro dia ---------- */
// títulos/resumos/clientes/capítulos e checklist vêm dos dicionários da homologação.
const REQ = (label, hint) => ({ label: T(...label), hint: T(...hint) });
const STEP = (action, validacao, feedback) => ({
  action: T(...action), validacao: T(...validacao), feedback: T(...feedback)
});

export const INTRO_I18N = {
  'f0-tutorial': {
    title: T('A1 · Conhecendo a bancada', 'A1 · Getting to know the workbench', 'A1 · Conociendo la bancada'),
    client: T('Produtora audiovisual · primeiro dia', 'Production company · first day', 'Productora audiovisual · primer día'),
    chapter: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    skill: T('Identificar câmera e tripé no catálogo', 'Identify a camera and tripod in the catalog', 'Identificar una cámara y un trípode en el catálogo'),
    summary: T(
      'Seu primeiro dia. O instrutor pede só o começo: escolher uma câmera e um tripé no catálogo e colocar os dois na bancada. Ainda não há energia, cabo, monitor, transmissão nem internet.',
      'Your first day. The instructor asks only for the basics: pick a camera and a tripod from the catalog and place both on the workbench. No power, cable, monitor, stream or internet yet.',
      'Tu primer día. El instructor pide solo el comienzo: elegir una cámara y un trípode en el catálogo y poner los dos en la bancada. Todavía no hay energía, cable, monitor, transmisión ni internet.'
    ),
    notes: [
      T('Esta etapa é só de reconhecimento: câmera e tripé. Não ligue nada ainda.', 'This step is only recognition: camera and tripod. Do not power anything yet.', 'Este paso es solo de reconocimiento: cámara y trípode. No enciendas nada todavía.'),
      T('Não precisa de monitor, cabo de vídeo, internet, computador ou operador.', 'No monitor, video cable, internet, computer or operator needed.', 'No necesitas monitor, cable de vídeo, internet, ordenador ni operador.'),
      T('O tripé não tem cabo: é só colocar na bancada junto com a câmera.', 'The tripod has no cable: just place it on the workbench with the camera.', 'El trípode no tiene cable: solo ponlo en la bancada junto con la cámara.'),
      T('O checklist do lado direito é o seu supervisor. Ele mostra o próximo passo.', 'The checklist on the right is your supervisor. It shows the next step.', 'El checklist de la derecha es tu supervisor: muestra el siguiente paso.')
    ],
    rundown: [
      T('Chegada', 'Arrival', 'Llegada'), T('O instrutor apresenta o catálogo e pede para você reconhecer a câmera.', 'The instructor introduces the catalog and asks you to recognize the camera.', 'El instructor presenta el catálogo y te pide reconocer la cámara.'),
      T('Separação', 'Gathering', 'Preparación'), T('Você adiciona uma câmera e um tripé à bancada.', 'You add a camera and a tripod to the workbench.', 'Añades una cámara y un trípode a la bancada.'),
      T('Conferência', 'Check', 'Comprobación'), T('O checklist confirma que os dois itens estão na bancada.', 'The checklist confirms both items are on the workbench.', 'El checklist confirma que los dos artículos están en la bancada.'),
      T('Próximo passo', 'Next step', 'Siguiente paso'), T('Agora sim: ligar a câmera na energia.', 'Now then: power up the camera.', 'Ahora sí: enciende la cámara.')
    ],
    steps: [
      STEP(['Adicione uma câmera à bancada.', 'Add a camera to the workbench.', 'Añade una cámara a la bancada.'],
        ['Pelo menos uma câmera (role camera) na bancada.', 'At least one camera (camera role) on the workbench.', 'Al menos una cámara (rol camera) en la bancada.'],
        ['Abra o catálogo e escolha “Câmera de lente fixa”.', 'Open the catalog and pick "Fixed lens camera".', 'Abre el catálogo y elige "Cámara de lente fija".']),
      STEP(['Adicione um tripé para apoiar a câmera.', 'Add a tripod to support the camera.', 'Añade un trípode para sostener la cámara.'],
        ['Um tripé para cada câmera.', 'One tripod per camera.', 'Un trípode por cámara.'],
        ['A câmera não fica na mão: adicione um tripé do catálogo.', 'Do not hold the camera: add a tripod from the catalog.', 'La cámara no queda en la mano: añade un trípode del catálogo.'])
    ],
    requirements: {
      cam: REQ(['Câmera na bancada', 'Camera on the workbench', 'Cámara en la bancada de trabajo'],
        ['Abra o catálogo e adicione uma câmera.', 'Open the catalog and add a camera.', 'Abre el catálogo y añade una cámara.']),
      tripe: REQ(['Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'],
        ['A câmera não fica na mão: adicione um tripé.', 'Do not hold the camera: add a tripod.', 'La cámara no queda en la mano: añade un trípode.'])
    }
  },
  'f0-02-energia': {
    title: T('A2 · Ligando a câmera', 'A2 · Powering up the camera', 'A2 · Encendiendo la cámara'),
    client: T('Produtora audiovisual · primeiro dia', 'Production company · first day', 'Productora audiovisual · primer día'),
    chapter: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    skill: T('Ligar um equipamento pela entrada AC', 'Power a device through its AC input', 'Encender un equipo por la entrada AC'),
    summary: T(
      'Agora só a câmera. O instrutor quer ver você encontrar a entrada de energia e deixar o equipamento ativo, sem monitor e sem cabo de vídeo.',
      'Now just the camera. The instructor wants to see you find the power input and get the device running, with no monitor and no video cable.',
      'Ahora solo la cámara. El instructor quiere verte encontrar la entrada de energía y dejar el equipo activo, sin monitor y sin cable de vídeo.'
    ),
    notes: [
      T('Energia é uma entrada obrigatória: sem ela, nenhum sinal sai da câmera.', 'Power is a required input: without it no signal leaves the camera.', 'La energía es una entrada obligatoria: sin ella ninguna señal sale de la cámara.'),
      T('A tomada do local é uma fonte de energia; a câmera tem uma entrada AC.', 'The venue outlet is a power source; the camera has an AC input.', 'El enchufe del local es una fuente de energía; la cámara tiene una entrada AC.'),
      T('Não adicione monitor nem cabo HDMI nesta etapa: o objetivo é só ligar a câmera.', 'Do not add a monitor or HDMI cable in this step: the goal is only to power the camera.', 'No añadas monitor ni cable HDMI en este paso: el objetivo es solo encender la cámara.'),
      T('Se a câmera não ficar ativa, confira se o cabo de força saiu da tomada e entrou na câmera.', 'If the camera is not active, check that the power cord leaves the outlet and enters the camera.', 'Si la cámara no se enciende, revisa que el cable de fuerza salga del enchufe y entre en la cámara.')
    ],
    rundown: [
      T('Nova tarefa', 'New task', 'Nueva tarea'), T('O instrutor tira o monitor e pede para deixar só a câmera pronta.', 'The instructor removes the monitor and asks you to get only the camera ready.', 'El instructor quita el monitor y te pide dejar solo la cámara lista.'),
      T('Entrada e saída', 'Input and output', 'Entrada y salida'), T('Você identifica a entrada AC da câmera e a saída da tomada.', 'You identify the camera AC input and the outlet output.', 'Identificas la entrada AC de la cámara y la salida del enchufe.'),
      T('Teste', 'Test', 'Prueba'), T('A câmera liga e o checklist confirma o equipamento ativo.', 'The camera powers on and the checklist confirms the active device.', 'La cámara enciende y el checklist confirma el equipo activo.'),
      T('Próximo passo', 'Next step', 'Siguiente paso'), T('Com a câmera ligada, já dá para pensar em imagem.', 'With the camera on, you can think about the picture.', 'Con la cámara encendida, ya puedes pensar en la imagen.')
    ],
    steps: [
      STEP(['Mantenha a câmera na bancada.', 'Keep the camera on the workbench.', 'Mantén la cámara en la bancada.'],
        ['Câmera presente no catálogo da bancada.', 'Camera present in the workbench catalog.', 'Cámara presente en el catálogo de la bancada.'],
        ['Adicione uma câmera antes de ligar a energia.', 'Add a camera before connecting power.', 'Añade una cámara antes de conectar la energía.']),
      STEP(['Ligue a tomada à entrada AC da câmera.', 'Connect the outlet to the camera AC input.', 'Conecta el enchufe a la entrada AC de la cámara.'],
        ['A câmera fica ativa: evaluate confirma a energia.', 'The camera becomes active: evaluate confirms power.', 'La cámara queda activa: evaluate confirma la energía.'],
        ['Use a saída AC da tomada e a entrada AC da câmera; saída com entrada, sempre do mesmo tipo.', 'Use the outlet AC output and the camera AC input; output into input, always the same type.', 'Usa la salida AC del enchufe y la entrada AC de la cámara: salida con entrada, siempre del mismo tipo.']),
      STEP(['Apoie a câmera num tripé.', 'Support the camera on a tripod.', 'Apoya la cámara en un trípode.'],
        ['Tripé por câmera confirmado pelo checklist.', 'Tripod per camera confirmed by the checklist.', 'Trípode por cámara confirmado por el checklist.'],
        ['A câmera continua no tripé nesta etapa.', 'The camera stays on the tripod in this step.', 'La cámara sigue en el trípode en este paso.'])
    ],
    requirements: {
      cam: REQ(['Câmera na bancada', 'Camera on the workbench', 'Cámara en la bancada de trabajo'],
        ['Adicione uma câmera ao catálogo.', 'Add a camera from the catalog.', 'Añade una cámara al catálogo.']),
      power: REQ(['Câmera ligada', 'Camera powered on', 'Cámara encendida'],
        ['Ligue a tomada do local na entrada AC da câmera.', 'Connect the venue outlet to the camera AC input.', 'Conecta el enchufe del local a la entrada AC de la cámara.']),
      tripe: REQ(['Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'],
        ['Adicione um tripé para apoiar a câmera.', 'Add a tripod to support the camera.', 'Añade un trípode para sostener la cámara.'])
    }
  },
  'f0-03-imagem': {
    title: T('A3 · Minha primeira imagem', 'A3 · My first picture', 'A3 · Mi primera imagen'),
    client: T('Produtora audiovisual · primeiro dia', 'Production company · first day', 'Productora audiovisual · primer día'),
    chapter: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    skill: T('Levar vídeo da câmera ao monitor por HDMI', 'Carry video from the camera to the monitor over HDMI', 'Llevar vídeo de la cámara al monitor por HDMI'),
    summary: T(
      'A câmera já liga. Agora o instrutor pede a primeira imagem: um cabo HDMI da saída da câmera até a entrada do monitor, com os dois equipamentos energizados.',
      'The camera already powers on. Now the instructor asks for the first image: an HDMI cable from the camera output to the monitor input, with both devices powered.',
      'La cámara ya enciende. Ahora el instructor pide la primera imagen: un cable HDMI de la salida de la cámara a la entrada del monitor, con los dos equipos encendidos.'
    ),
    notes: [
      T('HDMI é o cabo de vídeo mais comum em câmeras e monitores pequenos.', 'HDMI is the most common video cable on cameras and small monitors.', 'HDMI es el cable de vídeo más común en cámaras y monitores pequeños.'),
      T('A saída fica na câmera; a entrada fica no monitor. Cabo não entra de saída em saída.', 'The output is on the camera; the input is on the monitor. Never plug output into output.', 'La salida está en la cámara; la entrada en el monitor. Nunca conectes salida con salida.'),
      T('Ainda não use computador, captura ou internet: a imagem é local.', 'Do not use a computer, capture device or internet yet: the picture is local.', 'Todavía no uses ordenador, captura ni internet: la imagen es local.'),
      T('O monitor também precisa de energia para acender.', 'The monitor also needs power to turn on.', 'El monitor también necesita energía para encenderse.')
    ],
    rundown: [
      T('Objetivo', 'Goal', 'Objetivo'), T('Levar a imagem da câmera até o monitor.', 'Carry the camera picture to the monitor.', 'Llevar la imagen de la cámara al monitor.'),
      T('Cabo', 'Cable', 'Cable'), T('Você escolhe um cabo HDMI e liga saída em entrada.', 'You pick an HDMI cable and plug output into input.', 'Eliges un cable HDMI y conectas salida con entrada.'),
      T('Energia', 'Power', 'Energía'), T('Câmera e monitor precisam estar ligados.', 'Camera and monitor must both be powered.', 'Cámara y monitor deben estar encendidos.'),
      T('Conferência', 'Check', 'Comprobación'), T('O checklist confirma que o monitor mostra a câmera.', 'The checklist confirms the monitor shows the camera.', 'El checklist confirma que el monitor muestra la cámara.')
    ],
    steps: [
      STEP(['Ligue a saída HDMI da câmera na entrada HDMI do monitor.', 'Connect the camera HDMI output to the monitor HDMI input.', 'Conecta la salida HDMI de la cámara a la entrada HDMI del monitor.'],
        ['O monitor mostra a câmera (check shows).', 'The monitor shows the camera (shows check).', 'El monitor muestra la cámara (comprobación shows).'],
        ['HDMI sai da câmera e entra no monitor; saída com entrada, nunca saída com saída.', 'HDMI leaves the camera and enters the monitor; output into input, never output into output.', 'HDMI sale de la cámara y entra en el monitor: salida con entrada, nunca salida con salida.']),
      STEP(['Ligue a câmera e o monitor na tomada.', 'Plug the camera and monitor into the outlet.', 'Enchufa la cámara y el monitor en el enchufe.'],
        ['Todos os equipamentos ativos.', 'All devices active.', 'Todos los equipos activos.'],
        ['O monitor também precisa de energia para acender.', 'The monitor also needs power to turn on.', 'El monitor también necesita energía para encenderse.']),
      STEP(['Mantenha a câmera no tripé.', 'Keep the camera on the tripod.', 'Mantén la cámara en el trípode.'],
        ['Tripé por câmera confirmado pelo checklist.', 'Tripod per camera confirmed by the checklist.', 'Trípode por cámara confirmado por el checklist.'],
        ['Adicione um tripé para a câmera.', 'Add a tripod for the camera.', 'Añade un trípode para la cámara.'])
    ],
    requirements: {
      image: REQ(['Monitor mostrando a câmera', 'Monitor showing the camera', 'Monitor que muestra la cámara'],
        ['Ligue a saída HDMI da câmera na entrada HDMI do monitor.', 'Connect the camera HDMI output to the monitor HDMI input.', 'Conecta la salida HDMI de la cámara a la entrada HDMI del monitor.']),
      power: REQ(['Câmera e monitor ligados', 'Camera and monitor powered on', 'Cámara y monitor encendidos'],
        ['As duas pontas precisam de energia: câmera e monitor.', 'Both ends need power: camera and monitor.', 'Ambos extremos necesitan energía: cámara y monitor.']),
      tripe: REQ(['Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'],
        ['A câmera continua no tripé.', 'Keep the camera on the tripod.', 'La cámara sigue en el trípode.'])
    }
  },
  'f0-04-audio': {
    title: T('A4 · Meu primeiro áudio', 'A4 · My first audio', 'A4 · Mi primer audio'),
    client: T('Produtora audiovisual · primeiro dia', 'Production company · first day', 'Productora audiovisual · primer día'),
    chapter: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    skill: T('Levar áudio de microfone à mesa por XLR', 'Carry microphone audio to the mixer over XLR', 'Llevar el audio del micrófono a la mesa por XLR'),
    summary: T(
      'A imagem já aparece. Falta o som: o instrutor entrega um microfone com fio e uma mesa de som e pede para levar o áudio até a mesa.',
      'The image is up. Now for sound: the instructor hands you a wired microphone and a mixer and asks you to carry the audio to the mixer.',
      'La imagen ya aparece. Falta el sonido: el instructor te entrega un micrófono con cable y una mesa de sonido y te pide llevar el audio hasta la mesa.'
    ),
    notes: [
      T('Microfone com fio usa cabo XLR: três pinos, com trava.', 'A wired microphone uses an XLR cable: three pins with a latch.', 'Un micrófono con cable usa cable XLR: tres pines con pestillo.'),
      T('A mesa de som tem várias entradas XLR; qualquer uma serve para o primeiro teste.', 'The mixer has several XLR inputs; any one works for the first test.', 'La mesa tiene varias entradas XLR; cualquiera sirve para la primera prueba.'),
      T('A mesa precisa de energia. O microfone com fio não precisa de pilha.', 'The mixer needs power. The wired microphone needs no battery.', 'La mesa necesita energía. El micrófono con cable no necesita pilas.'),
      T('Ainda não é preciso mandar o áudio para o computador; o objetivo termina na mesa.', 'You do not need to send audio to the computer yet; the goal ends at the mixer.', 'Todavía no hay que enviar el audio al ordenador: el objetivo termina en la mesa.')
    ],
    rundown: [
      T('Novo desafio', 'New challenge', 'Nuevo reto'), T('O instrutor apresenta o microfone e a mesa de som.', 'The instructor introduces the microphone and the mixer.', 'El instructor presenta el micrófono y la mesa de sonido.'),
      T('Cabo certo', 'Right cable', 'Cable correcto'), T('Você identifica a saída XLR do microfone e a entrada XLR da mesa.', 'You identify the microphone XLR output and the mixer XLR input.', 'Identificas la salida XLR del micrófono y la entrada XLR de la mesa.'),
      T('Energia', 'Power', 'Energía'), T('A mesa precisa estar ligada.', 'The mixer must be powered on.', 'La mesa debe estar encendida.'),
      T('Conferência', 'Check', 'Comprobación'), T('O checklist confirma que o som do microfone chega na mesa.', 'The checklist confirms microphone sound reaches the mixer.', 'El checklist confirma que el sonido del micrófono llega a la mesa.')
    ],
    steps: [
      STEP(['Adicione um microfone com fio à bancada.', 'Add a wired microphone to the workbench.', 'Añade un micrófono con cable a la bancada.'],
        ['Microfone com role mic presente.', 'Microphone with mic role present.', 'Micrófono con rol mic presente.'],
        ['Escolha “Microfone com fio (bastão)” no catálogo.', 'Pick "Wired handheld microphone" in the catalog.', 'Elige "Micrófono con cable (de mano)" en el catálogo.']),
      STEP(['Ligue o XLR do microfone numa entrada XLR da mesa.', 'Connect the microphone XLR to an XLR input on the mixer.', 'Conecta el XLR del micrófono a una entrada XLR de la mesa.'],
        ['O som do microfone chega na mesa (check fed).', 'Microphone sound reaches the mixer (fed check).', 'El sonido del micrófono llega a la mesa (comprobación fed).'],
        ['XLR sai do microfone e entra na mesa; microfone com fio não precisa de pilha.', 'XLR leaves the microphone and enters the mixer; a wired mic needs no battery.', 'El XLR sale del micrófono y entra en la mesa; el micrófono con cable no necesita pilas.']),
      STEP(['Ligue a mesa de som na tomada.', 'Plug the mixer into the outlet.', 'Enchufa la mesa de sonido en el enchufe.'],
        ['Mesa ativa confirmada por evaluate.', 'Mixer active, confirmed by evaluate.', 'Mesa activa, confirmada por evaluate.'],
        ['Sem energia a mesa não mistura nem repassa o áudio.', 'Without power the mixer cannot mix or pass audio on.', 'Sin energía la mesa no mezcla ni reparte el audio.'])
    ],
    requirements: {
      mic: REQ(['Microfone na bancada', 'Microphone on the workbench', 'Micrófono en la bancada de trabajo'],
        ['Adicione um microfone com fio.', 'Add a wired microphone.', 'Añade un micrófono con cable.']),
      audio: REQ(['Som chegando na mesa', 'Audio reaching the mixer', 'Audio que llega a la mesa'],
        ['Ligue a saída XLR do microfone numa entrada XLR da mesa de som.', 'Connect the microphone XLR output to an XLR input on the mixer.', 'Conecta la salida XLR del micrófono a una entrada XLR de la mesa de sonido.']),
      power: REQ(['Mesa ligada', 'Mixer powered on', 'Mesa encendida'],
        ['Ligue a mesa de som na tomada do local.', 'Plug the mixer into the venue outlet.', 'Enchufa la mesa de sonido en el enchufe del local.'])
    }
  },
  'f0-05-conversor': {
    title: T('A5 · Entradas e conversores', 'A5 · Inputs and converters', 'A5 · Entradas y conversores'),
    client: T('Produtora audiovisual · primeiro dia', 'Production company · first day', 'Productora audiovisual · primer día'),
    chapter: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    skill: T('Converter SDI em HDMI sem perder o sinal', 'Convert SDI to HDMI without losing the signal', 'Convertir SDI en HDMI sin perder la señal'),
    summary: T(
      'O monitor só tem HDMI e a câmera está longe, então o instrutor pede o caminho profissional: SDI da câmera até um conversor SDI → HDMI, e HDMI do conversor até o monitor.',
      'The monitor only has HDMI and the camera is far away, so the instructor asks for the professional path: SDI from the camera to an SDI → HDMI converter, then HDMI from the converter to the monitor.',
      'El monitor solo tiene HDMI y la cámara está lejos, así que el instructor pide el camino profesional: SDI de la cámara a un conversor SDI → HDMI, y HDMI del conversor al monitor.'
    ),
    notes: [
      T('SDI e HDMI são tipos diferentes: não encaixam diretamente.', 'SDI and HDMI are different types: they do not plug into each other.', 'SDI y HDMI son tipos distintos: no encajan directamente.'),
      T('O conversor SDI → HDMI tem entrada SDI e saída HDMI. Respeite a direção.', 'The SDI → HDMI converter has an SDI input and an HDMI output. Respect the direction.', 'El conversor SDI → HDMI tiene entrada SDI y salida HDMI. Respeta la dirección.'),
      T('O conversor também precisa de energia.', 'The converter needs power too.', 'El conversor también necesita energía.'),
      T('Esta é a base das câmeras distantes que você vai montar nas próximas fases.', 'This is the basis for the distant cameras you will set up in later phases.', 'Esta es la base de las cámaras lejanas que montarás en fases posteriores.')
    ],
    rundown: [
      T('Problema', 'Problem', 'Problema'), T('A câmera vai ficar longe; HDMI não é confiável nessa distância.', 'The camera will be far away; HDMI is not reliable at that distance.', 'La cámara quedará lejos; HDMI no es fiable a esa distancia.'),
      T('Conversor', 'Converter', 'Conversor'), T('Você liga o SDI da câmera na entrada do conversor.', 'You connect the camera SDI to the converter input.', 'Conectas el SDI de la cámara a la entrada del conversor.'),
      T('Saída', 'Output', 'Salida'), T('O conversor entrega HDMI para o monitor.', 'The converter delivers HDMI to the monitor.', 'El conversor entrega HDMI al monitor.'),
      T('Conferência', 'Check', 'Comprobación'), T('A imagem continua aparecendo e o checklist confirma o caminho.', 'The picture still appears and the checklist confirms the path.', 'La imagen sigue apareciendo y el checklist confirma la ruta.')
    ],
    steps: [
      STEP(['Adicione um conversor SDI → HDMI.', 'Add an SDI → HDMI converter.', 'Añade un conversor SDI → HDMI.'],
        ['Conversor com role converter na bancada.', 'Converter with converter role on the workbench.', 'Conversor con rol converter en la bancada.'],
        ['A câmera sai em SDI e o monitor entra em HDMI: o conversor faz a ponte.', 'The camera outputs SDI and the monitor takes HDMI: the converter bridges them.', 'La cámara sale en SDI y el monitor entra en HDMI: el conversor hace el puente.']),
      STEP(['Ligue SDI da câmera ao conversor e HDMI do conversor ao monitor.', 'Connect camera SDI to the converter and converter HDMI to the monitor.', 'Conecta el SDI de la cámara al conversor y el HDMI del conversor al monitor.'],
        ['O monitor mostra a câmera pelo conversor.', 'The monitor shows the camera through the converter.', 'El monitor muestra la cámara por el conversor.'],
        ['Respeite a direção: SDI entra no conversor e HDMI sai dele.', 'Respect the direction: SDI enters the converter and HDMI leaves it.', 'Respeta la dirección: SDI entra en el conversor y HDMI sale de él.']),
      STEP(['Ligue câmera, conversor e monitor na tomada.', 'Plug camera, converter and monitor into the outlet.', 'Enchufa cámara, conversor y monitor en el enchufe.'],
        ['Todos os equipamentos ativos.', 'All devices active.', 'Todos los equipos activos.'],
        ['O conversor ativo também precisa de energia.', 'The active converter needs power too.', 'El conversor activo también necesita energía.']),
      STEP(['Mantenha a câmera no tripé.', 'Keep the camera on the tripod.', 'Mantén la cámara en el trípode.'],
        ['Tripé por câmera confirmado pelo checklist.', 'Tripod per camera confirmed by the checklist.', 'Trípode por cámara confirmado por el checklist.'],
        ['A câmera continua no tripé.', 'The camera stays on the tripod.', 'La cámara sigue en el trípode.'])
    ],
    requirements: {
      image: REQ(['Monitor mostrando a câmera pelo conversor', 'Monitor showing the camera through the converter', 'Monitor que muestra la cámara por el conversor'],
        ['Câmera → SDI → conversor SDI/HDMI → HDMI → monitor.', 'Camera → SDI → SDI/HDMI converter → HDMI → monitor.', 'Cámara → SDI → conversor SDI/HDMI → HDMI → monitor.']),
      conv: REQ(['Conversor SDI → HDMI na bancada', 'SDI → HDMI converter on the workbench', 'Conversor SDI → HDMI en la bancada'],
        ['Adicione um conversor SDI → HDMI.', 'Add an SDI → HDMI converter.', 'Añade un conversor SDI → HDMI.']),
      power: REQ(['Câmera, conversor e monitor ligados', 'Camera, converter and monitor powered on', 'Cámara, conversor y monitor encendidos'],
        ['O conversor também precisa de energia.', 'The converter needs power too.', 'El conversor también necesita energía.']),
      tripe: REQ(['Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'],
        ['A câmera continua no tripé.', 'Keep the camera on the tripod.', 'La cámara sigue en el trípode.'])
    }
  },
  'f0-06-captura': {
    title: T('A6 · Capturando a câmera', 'A6 · Capturing the camera', 'A6 · Capturando la cámara'),
    client: T('Produtora audiovisual · primeiro dia', 'Production company · first day', 'Productora audiovisual · primer día'),
    chapter: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    skill: T('Capturar HDMI no computador por USB', 'Capture HDMI into the computer over USB', 'Capturar HDMI en el ordenador por USB'),
    summary: T(
      'Chegou o computador. O instrutor pede para a câmera entrar nele: HDMI da câmera na captura USB e a captura numa entrada USB do computador. O monitor mostra o que o computador recebe.',
      'The computer has arrived. The instructor asks for the camera to feed it: HDMI from the camera into the USB capture device, and the capture device into a USB port on the computer. The monitor shows what the computer receives.',
      'Llegó el ordenador. El instructor pide que la cámara entre en él: HDMI de la cámara a la captura USB y la captura en una entrada USB del ordenador. El monitor muestra lo que recibe el ordenador.'
    ),
    notes: [
      T('O computador não tem entrada HDMI: ele precisa de uma captura HDMI → USB.', 'The computer has no HDMI input: it needs an HDMI → USB capture device.', 'El ordenador no tiene entrada HDMI: necesita una captura HDMI → USB.'),
      T('A captura tem entrada HDMI e saída USB. Não tente ligar HDMI direto no USB.', 'The capture device has an HDMI input and a USB output. Do not plug HDMI straight into USB.', 'La captura tiene entrada HDMI y salida USB. No intentes conectar HDMI directo al USB.'),
      T('Ligue o computador, a câmera e o monitor na tomada.', 'Plug the computer, camera and monitor into the outlet.', 'Enchufa el ordenador, la cámara y el monitor en el enchufe.'),
      T('A verba começa a valer aqui: use só o que o checklist pede.', 'The budget starts to matter here: use only what the checklist asks for.', 'El presupuesto empieza a contar aquí: usa solo lo que pide el checklist.')
    ],
    rundown: [
      T('Computador', 'Computer', 'Ordenador'), T('O instrutor apresenta o computador de produção.', 'The instructor introduces the production computer.', 'El instructor presenta el ordenador de producción.'),
      T('Captura', 'Capture', 'Captura'), T('Você liga o HDMI da câmera na captura USB.', 'You connect the camera HDMI to the USB capture device.', 'Conectas el HDMI de la cámara a la captura USB.'),
      T('USB', 'USB', 'USB'), T('A captura entra numa porta USB do computador.', 'The capture device goes into a computer USB port.', 'La captura entra en un puerto USB del ordenador.'),
      T('Monitor', 'Monitor', 'Monitor'), T('O computador manda a imagem para o monitor.', 'The computer sends the picture to the monitor.', 'El ordenador envía la imagen al monitor.')
    ],
    steps: [
      STEP(['Adicione uma captura HDMI → USB.', 'Add an HDMI → USB capture device.', 'Añade una captura HDMI → USB.'],
        ['Captura com role capture na bancada.', 'Capture device with capture role on the workbench.', 'Captura con rol capture en la bancada.'],
        ['O computador não tem entrada HDMI: use a captura USB.', 'The computer has no HDMI input: use the USB capture device.', 'El ordenador no tiene entrada HDMI: usa la captura USB.']),
      STEP(['Ligue HDMI da câmera na captura e USB da captura no computador.', 'Connect camera HDMI to the capture device and capture USB to the computer.', 'Conecta el HDMI de la cámara a la captura y el USB de la captura al ordenador.'],
        ['O monitor mostra o computador (check shows).', 'The monitor shows the computer (shows check).', 'El monitor muestra el ordenador (comprobación shows).'],
        ['HDMI entra na captura, USB sai dela; HDMI direto no USB não encaixa.', 'HDMI enters the capture device, USB leaves it; HDMI does not plug into USB.', 'HDMI entra en la captura, USB sale de ella: HDMI no encaja en USB.']),
      STEP(['Ligue câmera, computador e monitor na tomada.', 'Plug camera, computer and monitor into the outlet.', 'Enchufa cámara, ordenador y monitor en el enchufe.'],
        ['Todos os equipamentos ativos.', 'All devices active.', 'Todos los equipos activos.'],
        ['Os três equipamentos precisam de energia.', 'The three devices need power.', 'Los tres equipos necesitan energía.']),
      STEP(['Mantenha a câmera no tripé.', 'Keep the camera on the tripod.', 'Mantén la cámara en el trípode.'],
        ['Tripé por câmera confirmado pelo checklist.', 'Tripod per camera confirmed by the checklist.', 'Trípode por cámara confirmado por el checklist.'],
        ['Adicione um tripé para a câmera.', 'Add a tripod for the camera.', 'Añade un trípode para la cámara.']),
      STEP(['Confira se o custo ficou dentro da verba.', 'Check that the cost stayed within budget.', 'Comprueba que el costo quedó dentro del presupuesto.'],
        ['Custo da bancada ≤ verba da etapa.', 'Workbench cost ≤ step budget.', 'Costo de la bancada ≤ presupuesto del paso.'],
        ['A verba é de $ 1.000: não adicione equipamento fora do checklist.', 'The budget is $ 1,000: do not add gear outside the checklist.', 'El presupuesto es de $ 1.000: no añadas equipo fuera del checklist.'])
    ],
    requirements: {
      cap: REQ(['Captura HDMI → USB na bancada', 'HDMI → USB capture on the workbench', 'Captura HDMI → USB en la bancada'],
        ['Adicione uma captura USB 1× HDMI.', 'Add a 1× HDMI USB capture device.', 'Añade una captura USB 1× HDMI.']),
      image: REQ(['Monitor mostrando o computador', 'Monitor showing the computer', 'Monitor que muestra el ordenador'],
        ['Ligue uma saída HDMI do computador na entrada do monitor.', 'Connect a computer HDMI output to the monitor input.', 'Conecta una salida HDMI del ordenador a la entrada del monitor.']),
      power: REQ(['Câmera, computador e monitor ligados', 'Camera, computer and monitor powered on', 'Cámara, ordenador y monitor encendidos'],
        ['Os três equipamentos precisam de energia.', 'The three devices need power.', 'Los tres equipos necesitan energía.']),
      tripe: REQ(['Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'],
        ['A câmera continua no tripé.', 'Keep the camera on the tripod.', 'La cámara sigue en el trípode.']),
      budget: REQ(['Custo dentro da verba', 'Cost within budget', 'Costo dentro del presupuesto'],
        ['A verba é de $ 1.000; não adicione equipamento fora do checklist.', 'The budget is $ 1,000; do not add gear outside the checklist.', 'El presupuesto es de $ 1.000; no añadas equipo fuera del checklist.'])
    }
  },
  'f0-07-transmissao': {
    title: T('A7 · Primeira transmissão', 'A7 · First live stream', 'A7 · Primera transmisión'),
    client: T('Produtora audiovisual · primeiro dia', 'Production company · first day', 'Productora audiovisual · primer día'),
    chapter: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    skill: T('Levar o programa do computador à internet', 'Take the program from the computer to the internet', 'Llevar el programa del ordenador a internet'),
    summary: T(
      'A imagem chega no computador. Agora o instrutor quer ver o programa sair: um cabo de rede do computador até a internet do local, com a câmera chegando no computador e o monitor conferindo.',
      'The image reaches the computer. Now the instructor wants to see the program go out: a network cable from the computer to the venue internet, with the camera feeding the computer and the monitor keeping watch.',
      'La imagen llega al ordenador. Ahora el instructor quiere ver salir el programa: un cable de red del ordenador a internet del local, con la cámara llegando al ordenador y el monitor revisando.'
    ),
    notes: [
      T('Internet é o destino final do sinal: sem cabo de rede, a transmissão não sai.', 'The internet is the signal destination: without a network cable the stream does not go out.', 'Internet es el destino final de la señal: sin cable de red, la transmisión no sale.'),
      T('O computador já recebe a câmera pela captura USB; agora ele precisa mandar o programa para a internet.', 'The computer already receives the camera over USB capture; now it must send the program to the internet.', 'El ordenador ya recibe la cámara por captura USB; ahora debe enviar el programa a internet.'),
      T('Cabo de rede é mais estável que Wi-Fi para transmissão.', 'A network cable is steadier than Wi-Fi for streaming.', 'Un cable de red es más estable que el Wi-Fi para transmitir.'),
      T('O monitor não é obrigatório para a transmissão, mas ajuda a conferir o programa.', 'The monitor is not required for the stream, but it helps check the program.', 'El monitor no es obligatorio para la transmisión, pero ayuda a revisar el programa.')
    ],
    rundown: [
      T('Retorno', 'Back', 'Regreso'), T('Depois do almoço, o instrutor pede a primeira transmissão.', 'After lunch, the instructor asks for the first live stream.', 'Después de comer, el instructor pide la primera transmisión.'),
      T('Rede', 'Network', 'Red'), T('Você liga o computador à internet do local por cabo.', 'You connect the computer to the venue internet by cable.', 'Conectas el ordenador a internet del local por cable.'),
      T('Teste', 'Test', 'Prueba'), T('O checklist confirma câmera e computador chegando na internet.', 'The checklist confirms camera and computer reaching the internet.', 'El checklist confirma que cámara y ordenador llegan a internet.'),
      T('Próximo passo', 'Next step', 'Siguiente paso'), T('Amanhã tem avaliação prática.', 'The practical assessment is tomorrow.', 'Mañana hay evaluación práctica.')
    ],
    steps: [
      STEP(['Confirme que a câmera chega ao computador pela captura.', 'Confirm the camera reaches the computer through capture.', 'Confirma que la cámara llega al ordenador por la captura.'],
        ['Câmera no ar (check reach).', 'Camera on air (reach check).', 'Cámara al aire (comprobación reach).'],
        ['Câmera → captura → computador antes de pensar na internet.', 'Camera → capture → computer before thinking about the internet.', 'Cámara → captura → ordenador antes de pensar en internet.']),
      STEP(['Ligue a saída RJ45 do computador na internet do local.', 'Connect the computer RJ45 output to the venue internet.', 'Conecta la salida RJ45 del ordenador a internet del local.'],
        ['Computador de corte chega na internet.', 'Switcher computer reaches the internet.', 'El ordenador de corte llega a internet.'],
        ['Use cabo de rede RJ45; Wi-Fi não é o caminho desta etapa.', 'Use an RJ45 network cable; Wi-Fi is not the path in this step.', 'Usa cable de red RJ45; el Wi-Fi no es la ruta de este paso.']),
      STEP(['Confira o programa no monitor.', 'Check the program on the monitor.', 'Revisa el programa en el monitor.'],
        ['Monitor mostra o programa do corte.', 'Monitor shows the switcher program.', 'El monitor muestra el programa del corte.'],
        ['Ligue uma saída HDMI do computador no monitor.', 'Connect a computer HDMI output to the monitor.', 'Conecta una salida HDMI del ordenador al monitor.']),
      STEP(['Confira energia de câmera, computador e monitor.', 'Check power for camera, computer and monitor.', 'Revisa la energía de cámara, ordenador y monitor.'],
        ['Todos os equipamentos ativos.', 'All devices active.', 'Todos los equipos activos.'],
        ['Sem energia o sinal para antes da internet.', 'Without power the signal stops before the internet.', 'Sin energía la señal se detiene antes de internet.']),
      STEP(['Mantenha a câmera no tripé.', 'Keep the camera on the tripod.', 'Mantén la cámara en el trípode.'],
        ['Tripé por câmera confirmado pelo checklist.', 'Tripod per camera confirmed by the checklist.', 'Trípode por cámara confirmado por el checklist.'],
        ['A câmera continua no tripé.', 'The camera stays on the tripod.', 'La cámara sigue en el trípode.']),
      STEP(['Confira a verba de $ 1.000.', 'Check the $ 1,000 budget.', 'Revisa el presupuesto de $ 1.000.'],
        ['Custo da bancada ≤ verba da etapa.', 'Workbench cost ≤ step budget.', 'Costo de la bancada ≤ presupuesto del paso.'],
        ['Não adicione equipamento que não entra no checklist.', 'Do not add gear outside the checklist.', 'No añadas equipo fuera del checklist.'])
    ],
    requirements: {
      cam: REQ(['Câmera chegando na internet', 'Camera reaching the internet', 'Cámara que llega a internet'],
        ['Câmera → captura → computador → internet.', 'Camera → capture → computer → internet.', 'Cámara → captura → ordenador → internet.']),
      mixer: REQ(['Computador de corte na internet', 'Switcher computer on the internet', 'Ordenador de corte conectado a internet'],
        ['Ligue a saída de rede do computador na internet do local.', "Connect the computer network output to the venue internet.", 'Conecta la salida de red del ordenador a internet del local.']),
      monitor: REQ(['Monitor mostrando o programa', 'Monitor showing the program', 'Monitor que muestra el programa'],
        ['Ligue uma saída HDMI do computador no monitor.', 'Connect a computer HDMI output to the monitor.', 'Conecta una salida HDMI del ordenador al monitor.']),
      power: REQ(['Tudo ligado e funcionando', 'Everything powered on and working', 'Todo encendido y funcionando'],
        ['Câmera, computador e monitor precisam de energia.', 'Camera, computer and monitor need power.', 'Cámara, ordenador y monitor necesitan energía.']),
      tripe: REQ(['Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'],
        ['A câmera continua no tripé.', 'Keep the camera on the tripod.', 'La cámara sigue en el trípode.']),
      budget: REQ(['Custo dentro da verba', 'Cost within budget', 'Costo dentro del presupuesto'],
        ['A verba é de $ 1.000; não adicione equipamento fora do checklist.', 'The budget is $ 1,000; do not add gear outside the checklist.', 'El presupuesto es de $ 1.000; no añadas equipo fuera del checklist.'])
    }
  },
  'f0-08-avaliacao': {
    title: T('A8 · Avaliação do assistente', 'A8 · Assistant assessment', 'A8 · Evaluación del asistente'),
    client: T('Produtora audiovisual · avaliação prática', 'Production company · practical assessment', 'Productora audiovisual · evaluación práctica'),
    chapter: T('Assistente de montagem', 'Assembly assistant', 'Asistente de montaje'),
    skill: T('Montar uma bancada completa com vídeo, áudio e internet', 'Build a complete workbench with video, audio and internet', 'Armar una bancada completa con vídeo, audio e internet'),
    summary: T(
      'Avaliação do primeiro dia: montar sozinho uma bancada completa com câmera, tripé, captura, computador, monitor, microfone, mesa de som, energia e internet. Se o sinal chegar e a verba fechar, você é promovido a operador de montagem.',
      'End-of-day assessment: build a complete workbench on your own with camera, tripod, capture, computer, monitor, microphone, mixer, power and internet. If the signal arrives and the budget holds, you are promoted to assembly operator.',
      'Evaluación del primer día: montar solo una bancada completa con cámara, trípode, captura, ordenador, monitor, micrófono, mesa de sonido, energía e internet. Si la señal llega y el presupuesto cierra, asciendes a operador de montaje.'
    ),
    notes: [
      T('A avaliação junta tudo: vídeo, áudio, energia e rede.', 'The assessment brings everything together: video, audio, power and network.', 'La evaluación reúne todo: vídeo, audio, energía y red.'),
      T('O microfone entra na mesa por XLR; a mesa manda o áudio para o computador por USB.', 'The microphone enters the mixer over XLR; the mixer sends audio to the computer over USB.', 'El micrófono entra en la mesa por XLR; la mesa envía el audio al ordenador por USB.'),
      T('A câmera entra no computador pela captura HDMI → USB.', 'The camera enters the computer through the HDMI → USB capture device.', 'La cámara entra en el ordenador por la captura HDMI → USB.'),
      T('A tomada tem três saídas; use uma régua para ligar os quatro equipamentos da house mix.', 'The outlet has three outputs; use a power strip for the four house-mix devices.', 'El enchufe tiene tres salidas; usa una regleta para los cuatro equipos de la house mix.'),
      T('Fechando a avaliação, a carreira promove você a operador de montagem.', 'Passing the assessment promotes you to assembly operator.', 'Al superar la evaluación, asciendes a operador de montaje.')
    ],
    rundown: [
      T('Avaliação', 'Assessment', 'Evaluación'), T('O instrutor entrega o checklist e sai da bancada.', 'The instructor hands over the checklist and leaves the workbench.', 'El instructor entrega el checklist y se va de la bancada.'),
      T('Vídeo', 'Video', 'Vídeo'), T('Câmera → captura → computador → monitor.', 'Camera → capture → computer → monitor.', 'Cámara → captura → ordenador → monitor.'),
      T('Áudio', 'Audio', 'Audio'), T('Microfone → mesa → computador.', 'Microphone → mixer → computer.', 'Micrófono → mesa → ordenador.'),
      T('Transmissão', 'Stream', 'Transmisión'), T('Computador → internet; conferência final e promoção.', 'Computer → internet; final check and promotion.', 'Ordenador → internet; comprobación final y ascenso.')
    ],
    steps: [
      STEP(['Monte o vídeo: câmera → captura → computador → internet.', 'Build the video path: camera → capture → computer → internet.', 'Monta el vídeo: cámara → captura → ordenador → internet.'],
        ['Câmera no ar (check reach).', 'Camera on air (reach check).', 'Cámara al aire (comprobación reach).'],
        ['A câmera precisa chegar no computador pela captura e depois na internet.', 'The camera must reach the computer through capture and then the internet.', 'La cámara debe llegar al ordenador por la captura y después a internet.']),
      STEP(['Ligue o computador de corte à internet.', 'Connect the switcher computer to the internet.', 'Conecta el ordenador de corte a internet.'],
        ['Computador de corte no ar.', 'Switcher computer on air.', 'Ordenador de corte al aire.'],
        ['O programa do computador precisa sair pela porta RJ45.', 'The computer program must leave through the RJ45 port.', 'El programa del ordenador debe salir por el puerto RJ45.']),
      STEP(['Monte o áudio: microfone → XLR → mesa → computador.', 'Build the audio path: microphone → XLR → mixer → computer.', 'Monta el audio: micrófono → XLR → mesa → ordenador.'],
        ['Som do microfone chega na mesa (check fed).', 'Microphone sound reaches the mixer (fed check).', 'El sonido del micrófono llega a la mesa (comprobación fed).'],
        ['Microfone entra na mesa por XLR; a mesa manda a mixagem para o computador por USB.', 'The microphone enters the mixer over XLR; the mixer sends the mix to the computer over USB.', 'El micrófono entra en la mesa por XLR; la mesa envía la mezcla al ordenador por USB.']),
      STEP(['Ligue o monitor numa saída do computador.', 'Connect the monitor to a computer output.', 'Conecta el monitor a una salida del ordenador.'],
        ['Monitor mostrando o programa.', 'Monitor showing the program.', 'Monitor que muestra el programa.'],
        ['O monitor confere o que está indo ao ar.', 'The monitor checks what is going on air.', 'El monitor revisa lo que sale al aire.']),
      STEP(['Ligue tudo na energia; use uma régua na house mix.', 'Power everything; use a strip at the house mix.', 'Enciende todo; usa una regleta en la house mix.'],
        ['Todos os equipamentos ativos.', 'All devices active.', 'Todos los equipos activos.'],
        ['A tomada tem três saídas: uma régua multiplica pontos sem ligar régua em régua.', 'The outlet has three outputs: a strip multiplies points, never strip into strip.', 'El enchufe tiene tres salidas: una regleta multiplica puntos, nunca regleta en regleta.']),
      STEP(['Apoie a câmera no tripé.', 'Support the camera on a tripod.', 'Apoya la cámara en un trípode.'],
        ['Tripé por câmera confirmado pelo checklist.', 'Tripod per camera confirmed by the checklist.', 'Trípode por cámara confirmado por el checklist.'],
        ['A câmera não fica na mão na avaliação.', 'Do not hold the camera during the assessment.', 'La cámara no queda en la mano durante la evaluación.']),
      STEP(['Feche a avaliação dentro da verba de $ 1.400.', 'Finish the assessment within the $ 1,400 budget.', 'Cierra la evaluación dentro del presupuesto de $ 1.400.'],
        ['Custo da bancada ≤ verba da etapa.', 'Workbench cost ≤ step budget.', 'Costo de la bancada ≤ presupuesto del paso.'],
        ['Monte enxuto: só o que o checklist pede.', 'Keep it lean: only what the checklist asks for.', 'Monta algo austero: solo lo que pide el checklist.'])
    ],
    requirements: {
      cam: REQ(['Câmera chegando na internet', 'Camera reaching the internet', 'Cámara que llega a internet'],
        ['Câmera → captura → computador → internet.', 'Camera → capture → computer → internet.', 'Cámara → captura → ordenador → internet.']),
      mixer: REQ(['Computador de corte na internet', 'Switcher computer on the internet', 'Ordenador de corte conectado a internet'],
        ['O computador precisa receber a câmera e o áudio e mandar o programa para a internet.', 'The computer must receive camera and audio and send the program to the internet.', 'El ordenador debe recibir la cámara y el audio y enviar el programa a internet.']),
      audio: REQ(['Áudio do microfone chegando na mesa', 'Microphone audio reaching the mixer', 'Audio del micrófono que llega a la mesa'],
        ['Ligue o microfone numa entrada XLR da mesa de som.', 'Connect the microphone to an XLR input on the mixer.', 'Conecta el micrófono a una entrada XLR de la mesa de sonido.']),
      monitor: REQ(['Monitor mostrando o programa', 'Monitor showing the program', 'Monitor que muestra el programa'],
        ['Ligue uma saída HDMI do computador no monitor.', 'Connect a computer HDMI output to the monitor.', 'Conecta una salida HDMI del ordenador al monitor.']),
      power: REQ(['Tudo ligado e funcionando', 'Everything powered on and working', 'Todo encendido y funcionando'],
        ['Use a tomada e uma régua para ligar câmera, computador, monitor e mesa.', 'Use the outlet and a strip to power camera, computer, monitor and mixer.', 'Usa el enchufe y una regleta para cámara, ordenador, monitor y mesa.']),
      tripe: REQ(['Tripé na câmera', 'Tripod on the camera', 'Trípode en la cámara'],
        ['A câmera não fica na mão.', 'Do not hold the camera.', 'La cámara no queda en la mano.']),
      budget: REQ(['Custo dentro da verba', 'Cost within budget', 'Costo dentro del presupuesto'],
        ['A avaliação tem verba de $ 1.400; monte enxuto.', 'The assessment has a $ 1,400 budget; keep it lean.', 'La evaluación tiene un presupuesto de $ 1.400; monta algo austero.'])
    }
  }
};

/* ---------- helpers puros (sem DOM, sem storage) ---------- */
export function ccText(field, lang = 'pt') {
  if (field == null) return '';
  if (typeof field !== 'object') return String(field);
  const code = CC_LANGS.includes(lang) ? lang : 'pt';
  return field[code] || field.en || field.pt || '';
}

const pick = (v, base, lang) => (v ? ccText(v, lang) : base);

export function localizeIntroPhase(lang, phase) {
  if (!phase) return phase;
  const i = phase.i18n || {};
  const notes = Array.isArray(i.notes) ? i.notes : [];
  const rundown = Array.isArray(i.rundown) ? i.rundown : [];
  const steps = Array.isArray(i.steps) ? i.steps : [];
  const reqs = i.requirements || {};
  return {
    ...phase,
    title: pick(i.title, phase.title, lang),
    client: pick(i.client, phase.client, lang),
    chapter: pick(i.chapter, phase.chapter, lang),
    skill: pick(i.skill, phase.skill, lang),
    summary: pick(i.summary, phase.summary, lang),
    notes: Array.isArray(phase.notes) ? phase.notes.map((n, k) => pick(notes[k], n, lang)) : phase.notes,
    // O dicionário guarda o roteiro achatado: [título0, descrição0, título1, descrição1, ...].
    rundown: Array.isArray(phase.rundown) ? phase.rundown.map((r, k) =>
      Array.isArray(r) ? [r[0], pick(rundown[k * 2], r[1], lang), pick(rundown[k * 2 + 1], r[2], lang)] : r
    ) : phase.rundown,
    steps: Array.isArray(phase.steps) ? phase.steps.map((s, k) => ({
      ...s,
      action: pick(steps[k]?.action, s.action, lang),
      validacao: pick(steps[k]?.validacao, s.validacao, lang),
      feedback: pick(steps[k]?.feedback, s.feedback, lang)
    })) : phase.steps,
    requirements: Array.isArray(phase.requirements) ? phase.requirements.map((r) => ({
      ...r,
      label: pick(reqs[r.id]?.label, r.label, lang),
      hint: pick(reqs[r.id]?.hint, r.hint, lang)
    })) : phase.requirements
  };
}

export function localizeRole(lang, role) {
  if (!role) return role;
  const i = role.i18n || {};
  return { ...role, name: pick(i.name, role.name, lang), desc: pick(i.desc, role.desc, lang) };
}

export function localizeAssessment(lang, assessment) {
  if (!assessment) return assessment;
  const i = assessment.i18n || {};
  const criteria = i.criteria || {};
  return {
    ...assessment,
    name: pick(i.name, assessment.name, lang),
    desc: pick(i.desc, assessment.desc, lang),
    criteria: Array.isArray(assessment.criteria) ? assessment.criteria.map((c) => ({
      ...c,
      label: pick(criteria[c.id]?.label, c.label, lang),
      hint: pick(criteria[c.id]?.hint, c.hint, lang)
    })) : assessment.criteria
  };
}

export function localizeCertification(lang, cert) {
  if (!cert) return cert;
  return {
    ...cert,
    name: pick(CERTIFICATION_I18N[cert.id], cert.name, lang),
    desc: pick(CERTIFICATION_DESC_I18N[cert.id], cert.desc, lang),
    disclaimer: ccText(CERTIFICATION_DISCLAIMER, lang)
  };
}
