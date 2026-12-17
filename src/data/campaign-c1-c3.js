// Campanha C1–C3 (e-sports, aula magna, feira de negócios) extraída de eddy/homologacao-expansao.
// IDs, mini-DSL de requisitos, níveis, verba, venue e conteúdo PT mantidos da fonte; textos visíveis
// em { pt, en, es } conforme o contrato i18n da main. Sem UPCOMING e sem tocar nas fases F1–F7.
// Rundown/notes em EN/ES traduzidos aqui: a source só trazia title/client/summary/chapter e
// label/hint dos requisitos traduzidos (os demais campos ficavam em PT por fallback).

export const CAMPAIGN_C1_C3 = [
  {
    "id": "c1-esports",
    "title": {
      "pt": "C1 · E-sports com game feed e POV",
      "en": "C1 · Esports with game feed and POV",
      "es": "C1 · E-sports con game feed y POV"
    },
    "chapter": {
      "pt": "Esportes",
      "en": "Sports",
      "es": "Deportes"
    },
    "client": {
      "pt": "Liga de e-sports · final transmitida da arena",
      "en": "Esports league · final streamed from the arena",
      "es": "Liga de e-sports · final transmitida desde la arena"
    },
    "minLevel": 3,
    "requires": [
      "f1-forum"
    ],
    "budget": 2800,
    "stars": {
      "efficiency": 1.05,
      "mistakes": 1
    },
    "venue": [
      "local-tomada",
      "local-internet"
    ],
    "summary": {
      "pt": "Final de e-sports de 2 horas. O jogo sai de um notebook em HDMI, uma câmera POV pega o jogador e uma câmera aberta mostra a arena; os dois casters usam headset e precisam ouvir o jogo no retorno.",
      "en": "A two-hour esports final. The game comes from a laptop over HDMI, a POV camera captures the player and a wide camera shows the arena; both casters wear headsets and need to hear the game in their return feed.",
      "es": "Final de e-sports de 2 horas. El juego sale de una notebook en HDMI, una cámara POV toma al jugador y una cámara abierta muestra la arena; los dos casters usan headset y necesitan oír el juego en el retorno."
    },
    "rundown": [
      [
        "18:00",
        {
          "pt": "Abertura",
          "en": "Opening",
          "es": "Apertura"
        },
        {
          "pt": "Cartela da liga rodando do notebook de jogo, com os casters já no ar.",
          "en": "League slate playing from the game laptop, with the casters already on air.",
          "es": "Placa de la liga reproduciéndose desde la notebook del juego, con los casters ya al aire."
        }
      ],
      [
        "18:05",
        {
          "pt": "Game feed",
          "en": "Game feed",
          "es": "Game feed"
        },
        {
          "pt": "O notebook do jogo entra em tela cheia; a câmera POV mostra o jogador na cabine.",
          "en": "The game laptop goes full screen; the POV camera shows the player in the cab.",
          "es": "La notebook del juego pasa a pantalla completa; la cámara POV muestra al jugador en la cabina."
        }
      ],
      [
        "18:30",
        {
          "pt": "Primeira partida",
          "en": "First match",
          "es": "Primera partida"
        },
        {
          "pt": "Casters comentam no headset enquanto o operador alterna game feed, POV e câmera aberta.",
          "en": "The casters commentate on headsets while the operator cuts between game feed, POV and the wide camera.",
          "es": "Los casters comentan con headset mientras el operador alterna game feed, POV y cámara estándar."
        }
      ],
      [
        "19:20",
        {
          "pt": "Intervalo",
          "en": "Break",
          "es": "Intervalo"
        },
        {
          "pt": "Replay da rodada anterior no telão dos casters e cartela de patrocinadores.",
          "en": "Replay of the previous round on the casters’ TV and sponsor slate.",
          "es": "Repetición de la ronda anterior en la TV de los casters y placa de patrocinadores."
        }
      ],
      [
        "20:00",
        {
          "pt": "Encerramento",
          "en": "Closing",
          "es": "Cierre"
        },
        {
          "pt": "Entrevista rápida no palco e cartela final.",
          "en": "Quick stage interview and closing slate.",
          "es": "Entrevista rápida en el escenario y placa final."
        }
      ]
    ],
    "notes": [
      {
        "pt": "O game feed é mais uma fonte HDMI: ele entra no corte como qualquer câmera, não vai direto para a internet.",
        "en": "The game feed is just another HDMI source: it goes into the switcher like any camera, not straight to the internet.",
        "es": "El game feed es otra fuente HDMI: entra en el corte como cualquier cámara, no va directo a internet."
      },
      {
        "pt": "O notebook de jogo também alimenta a TV dos casters. Uma saída só liga num lugar: para o mesmo jogo ir ao corte e à TV, distribua o HDMI.",
        "en": "The game laptop also feeds the casters’ TV. One output plugs into one place only: to send the same game to the switcher and the TV, split the HDMI.",
        "es": "La notebook del juego también alimenta la TV de los casters. Una salida solo se conecta a un lugar: para enviar el mismo juego al corte y a la TV, distribuye la HDMI."
      },
      {
        "pt": "Cada caster usa headset e precisa ouvir o jogo no fone. O retorno sai da mesa de som para um amplificador de fones; fone não liga direto no microfone.",
        "en": "Each caster wears a headset and needs to hear the game in the earpiece. The return leaves the audio mixer for a headphone amp; an earpiece does not plug straight into a microphone.",
        "es": "Cada caster usa headset y necesita oír el juego en el auricular. El retorno sale de la mesa de sonido hacia un amplificador de auriculares; el auricular no se conecta directo al micrófono."
      },
      {
        "pt": "A arena libera 3 tomadas e um ponto de internet cabeada. São 9 equipamentos na energia: duas réguas e uma tomada direta resolvem.",
        "en": "The arena provides 3 outlets and one wired internet drop. Nine devices need power: two power strips and one direct outlet are enough.",
        "es": "La arena ofrece 3 tomas y un punto de internet por cable. Nueve equipos necesitan energía: dos regletas y una toma directa bastan."
      },
      {
        "pt": "A liga paga um cachê fixo pela final (a verba da fase). O que sobrar depois de equipamentos, cabos e equipe é o lucro da produtora.",
        "en": "The league pays a fixed fee for the final (the phase budget). Whatever is left after gear, cables and crew is the producer’s profit.",
        "es": "La liga paga un monto fijo por la final (el presupuesto de la fase). Lo que sobra después de equipos, cables y personal es la ganancia de la productora."
      }
    ],
    "requirements": [
      {
        "id": "cams",
        "label": {
          "pt": "2 câmeras chegando no ar",
          "en": "2 cameras on air",
          "es": "2 cámaras llegando al aire"
        },
        "check": {
          "type": "reach",
          "role": "camera",
          "min": 2
        },
        "hint": {
          "pt": "Uma POV na cabine do jogador e uma aberta na arena; as duas entram no corte.",
          "en": "A POV in the player's cab and a standard camera in the arena; both enter the switcher.",
          "es": "Una POV en la cabina del jugador y una cámara estándar en la arena; ambas entran en el corte."
        }
      },
      {
        "id": "pov",
        "label": {
          "pt": "Câmera POV no jogador",
          "en": "POV camera on the player",
          "es": "Cámara POV en el jugador"
        },
        "check": {
          "type": "reach",
          "role": "camera-pov",
          "min": 1
        },
        "hint": {
          "pt": "A câmera compacta POV é a que mostra o rosto e as mãos do jogador.",
          "en": "The compact POV shows the player's face and hands.",
          "es": "La POV compacta muestra la cara y las manos del jugador."
        }
      },
      {
        "id": "game",
        "label": {
          "pt": "Game feed no ar",
          "en": "Game feed on air",
          "es": "Game feed en el aire"
        },
        "check": {
          "type": "reach",
          "role": "playback",
          "min": 1
        },
        "hint": {
          "pt": "O notebook do jogo é uma fonte de vídeo: saída HDMI dele para o corte.",
          "en": "The game laptop is a video source: its HDMI output to the switcher.",
          "es": "La notebook del juego es una fuente de vídeo: su salida HDMI al corte."
        }
      },
      {
        "id": "mics",
        "label": {
          "pt": "2 casters no ar",
          "en": "2 casters on air",
          "es": "2 casters en el aire"
        },
        "check": {
          "type": "reach",
          "role": "mic",
          "min": 2
        },
        "hint": {
          "pt": "Um microfone headset por caster, cada um num canal da mesa.",
          "en": "One headset mic per caster, each on a mixer channel.",
          "es": "Un micrófono headset por caster, cada uno en un canal de la mesa."
        }
      },
      {
        "id": "headset",
        "label": {
          "pt": "Headsets dos casters no ar",
          "en": "Casters' headsets on air",
          "es": "Headsets de los casters en el aire"
        },
        "check": {
          "type": "reach",
          "role": "mic-headset",
          "min": 2
        },
        "hint": {
          "pt": "Use dois microfones headset: eles deixam as mãos livres para o mouse e o teclado.",
          "en": "Use two headset mics: they leave hands free for the mouse and keyboard.",
          "es": "Usa dos micrófonos headset: dejan las manos libres para el ratón y el teclado."
        }
      },
      {
        "id": "returns",
        "label": {
          "pt": "Retorno nos fones dos 2 casters",
          "en": "Return in the casters' earpieces",
          "es": "Retorno en los auriculares de los casters"
        },
        "check": {
          "type": "fed",
          "role": "headphone",
          "min": 2
        },
        "hint": {
          "pt": "A saída auxiliar da mesa vai para o amplificador de fones; cada caster usa um fone.",
          "en": "The mixer's aux output goes to the headphone amp; each caster uses an earpiece.",
          "es": "La salida auxiliar de la mesa va al amplificador de auriculares; cada caster usa un auricular."
        }
      },
      {
        "id": "game-tv",
        "label": {
          "pt": "TV dos casters mostrando o jogo",
          "en": "Casters' TV showing the game",
          "es": "TV de los casters que muestra el partido"
        },
        "check": {
          "type": "shows",
          "role": "return-tv",
          "source": "playback",
          "min": 1
        },
        "hint": {
          "pt": "A TV precisa receber o game feed, não o programa do corte. Distribua a saída HDMI do notebook.",
          "en": "The TV must receive the game feed, not the switcher program. Distribute the laptop HDMI output.",
          "es": "La TV debe recibir el game feed, no el programa del corte. Distribuye la salida HDMI de la notebook."
        }
      },
      {
        "id": "mixer",
        "label": {
          "pt": "Corte no computador ou mesa",
          "en": "Switching on a computer or switcher",
          "es": "Corte en computadora o switcher"
        },
        "check": {
          "type": "reach",
          "role": "mixer",
          "min": 1
        },
        "hint": {
          "pt": "O corte junta game feed, câmeras e áudio e manda o programa para a internet.",
          "en": "The switcher combines game feed, cameras and audio and sends the program to the internet.",
          "es": "El corte junta game feed, cámaras y audio y envía el programa a internet."
        }
      },
      {
        "id": "mv",
        "label": {
          "pt": "Multiview para o operador",
          "en": "Multiview for the operator",
          "es": "Multivista para el operador"
        },
        "check": {
          "type": "monitor"
        },
        "hint": {
          "pt": "Ligue um monitor numa saída do corte para ver game feed, POV e câmera aberta.",
          "en": "Connect a monitor to a switcher output to watch game feed, POV and standard camera.",
          "es": "Conecta un monitor a una salida del corte para ver game feed, POV y cámara estándar."
        }
      },
      {
        "id": "power",
        "label": {
          "pt": "Tudo ligado e funcionando",
          "en": "Everything powered and working",
          "es": "Todo encendido y funcionando"
        },
        "check": {
          "type": "allActive"
        },
        "hint": {
          "pt": "Notebook, 2 câmeras, corte, mesa, amplificador, distribuidor, TV e monitor pedem energia.",
          "en": "Laptop, 2 cameras, switcher, mixer, amp, distributor, TV and monitor need power.",
          "es": "Notebook, 2 cámaras, corte, mesa, amplificador, distribuidor, TV y monitor necesitan energía."
        }
      },
      {
        "id": "tripe",
        "label": {
          "pt": "Um tripé por câmera",
          "en": "One tripod per camera",
          "es": "Un trípode por cámara"
        },
        "check": {
          "type": "perRole",
          "role": "tripod",
          "per": "camera"
        },
        "hint": {
          "pt": "A POV pode ir num monopé; a câmera aberta pede tripé. Um apoio por câmera.",
          "en": "The POV can use a monopod; the standard camera needs a tripod. One support per camera.",
          "es": "La POV puede ir en un monopié; la cámara estándar necesita trípode. Un soporte por cámara."
        }
      },
      {
        "id": "op",
        "label": {
          "pt": "Operador de corte da produção",
          "en": "Production switcher operator",
          "es": "Operador de corte de la producción"
        },
        "check": {
          "type": "count",
          "role": "operator",
          "min": 1
        },
        "hint": {
          "pt": "Alguém precisa alternar game feed, POV e câmera aberta durante as partidas.",
          "en": "Someone must switch between game feed, POV and standard camera during the matches.",
          "es": "Alguien debe alternar game feed, POV y cámara estándar durante los partidos."
        }
      },
      {
        "id": "budget",
        "label": {
          "pt": "Custo dentro da verba",
          "en": "Cost within budget",
          "es": "Costo dentro del presupuesto"
        },
        "check": {
          "type": "budget"
        },
        "hint": {
          "pt": "A mesa HDMI de hardware resolve o corte sem computador de produção; o dinheiro fica para a POV e a equipe.",
          "en": "The hardware HDMI switcher handles switching without a production computer; the money stays for the POV and crew.",
          "es": "El switcher HDMI de hardware resuelve el corte sin computadora de producción; el dinero queda para la POV y el equipo."
        }
      }
    ]
  },
  {
    "id": "c2-aula-magna",
    "title": {
      "pt": "C2 · Aula magna com telão e slides",
      "en": "C2 · Inaugural lecture with screen and slides",
      "es": "C2 · Clase magistral con pantalla y diapositivas"
    },
    "chapter": {
      "pt": "Eventos sociais e corporativos",
      "en": "Social and corporate events",
      "es": "Eventos sociales y corporativos"
    },
    "client": {
      "pt": "Universidade São Bento · aula magna do semestre",
      "en": "São Bento University · semester opening lecture",
      "es": "Universidad São Bento · clase magistral del semestre"
    },
    "minLevel": 5,
    "requires": [
      "c1-esports"
    ],
    "budget": 3900,
    "stars": {
      "efficiency": 1.05,
      "mistakes": 0
    },
    "venue": [
      "local-tomada",
      "local-internet",
      "local-telao"
    ],
    "summary": {
      "pt": "Aula magna de 2 horas no auditório, com o palestrante no palco e 200 alunos na plateia. Os slides precisam aparecer no telão e na live, a plateia precisa ouvir pelo PA e uma câmera PTZ acompanha as perguntas.",
      "en": "A two-hour inaugural lecture in the auditorium, with the speaker on stage and 200 students in the audience. The slides must appear on the big screen and in the stream, the audience must hear through the PA and a PTZ camera follows the questions.",
      "es": "Clase magistral de 2 horas en el auditorio, con el ponente en el escenario y 200 alumnos en la platea. Las diapositivas deben aparecer en la pantalla y en el directo, el público debe oír por el PA y una cámara PTZ sigue las preguntas."
    },
    "rundown": [
      [
        "19:00",
        {
          "pt": "Abertura",
          "en": "Opening",
          "es": "Apertura"
        },
        {
          "pt": "Cartela da universidade no telão e na live, com a plateia entrando.",
          "en": "University slate on the screen and in the stream as the audience comes in.",
          "es": "Placa de la universidad en la pantalla y en el directo mientras entra el público."
        }
      ],
      [
        "19:05",
        {
          "pt": "Aula magna",
          "en": "Inaugural lecture",
          "es": "Clase magistral"
        },
        {
          "pt": "O palestrante fala no headset enquanto os slides passam no telão.",
          "en": "The speaker talks on a headset while the slides play on the screen.",
          "es": "El ponente habla con headset mientras las diapositivas pasan en la pantalla."
        }
      ],
      [
        "19:40",
        {
          "pt": "Perguntas",
          "en": "Q&A",
          "es": "Preguntas"
        },
        {
          "pt": "A câmera PTZ vira para a plateia; o microfone ambiente capta as perguntas e os aplausos.",
          "en": "The PTZ camera turns to the audience; the ambient mic picks up questions and applause.",
          "es": "La cámara PTZ gira hacia el público; el micrófono ambiental capta las preguntas y los aplausos."
        }
      ],
      [
        "20:30",
        {
          "pt": "Encerramento",
          "en": "Closing",
          "es": "Cierre"
        },
        {
          "pt": "Agradecimento da reitoria, cartela final e saída do ar.",
          "en": "Thanks from the dean’s office, closing slate and off air.",
          "es": "Agradecimiento del decanato, placa final y salida del aire."
        }
      ],
      [
        "20:40",
        {
          "pt": "Fim da live",
          "en": "End of stream",
          "es": "Fin del directo"
        },
        {
          "pt": "A transmissão é encerrada e o telão volta para a programação do auditório.",
          "en": "The stream ends and the screen goes back to the auditorium’s own program.",
          "es": "El directo termina y la pantalla vuelve a la programación del auditorio."
        }
      ]
    ],
    "notes": [
      {
        "pt": "O telão desta fase mostra os slides, não o programa do corte. A saída HDMI do notebook precisa ser distribuída: uma cópia para o telão e outra para o corte.",
        "en": "The big screen in this phase shows the slides, not the switcher program. The laptop’s HDMI output must be split: one copy to the screen and one to the switcher.",
        "es": "La pantalla grande de esta fase muestra las diapositivas, no el programa del corte. La salida HDMI de la notebook debe distribuirse: una copia a la pantalla y otra al corte."
      },
      {
        "pt": "O palestrante usa headset para gesticular à vontade. A plateia reage e pergunta: microfone ambiente apontado para os alunos.",
        "en": "The speaker wears a headset to keep both hands free. The audience reacts and asks questions: an ambient mic points at the students.",
        "es": "El ponente usa headset para gesticular con libertad. El público reacciona y pregunta: un micrófono ambiental apunta a los alumnos."
      },
      {
        "pt": "A plateia precisa ouvir o palestrante pelas caixas do PA. A mesa de som tem duas saídas: uma para o corte e outra para a caixa ativa.",
        "en": "The audience needs to hear the speaker through the PA speakers. The audio mixer has two outputs: one to the switcher and one to the powered speaker.",
        "es": "El público debe oír al ponente por las cajas del PA. La mesa de sonido tiene dos salidas: una al corte y otra al altavoz activo."
      },
      {
        "pt": "A PTZ permite enquadrar a plateia sem trocar a câmera de lugar; a câmera aberta fica no palco.",
        "en": "The PTZ can frame the audience without anyone moving a camera; the standard camera stays on stage.",
        "es": "La PTZ encuadra al público sin que nadie mueva la cámara; la cámara estándar se queda en el escenario."
      },
      {
        "pt": "O auditório libera 3 tomadas e um ponto de internet. São 8 equipamentos na energia: duas réguas e uma tomada direta dão conta.",
        "en": "The auditorium provides 3 outlets and one internet drop. Eight devices need power: two power strips and one direct outlet cover it.",
        "es": "El auditorio ofrece 3 tomas y un punto de internet. Ocho equipos necesitan energía: dos regletas y una toma directa bastan."
      },
      {
        "pt": "A universidade reservou um cachê fixo para a aula magna (a verba da fase). Equipamentos, cabos e equipe precisam caber nesse valor.",
        "en": "The university reserved a fixed fee for the inaugural lecture (the phase budget). Gear, cables and crew must fit that amount.",
        "es": "La universidad reservó un monto fijo para la clase magistral (el presupuesto de la fase). Equipos, cables y personal deben caber en ese monto."
      }
    ],
    "requirements": [
      {
        "id": "cams",
        "label": {
          "pt": "2 câmeras chegando no ar",
          "en": "2 cameras on air",
          "es": "2 cámaras llegando al aire"
        },
        "check": {
          "type": "reach",
          "role": "camera",
          "min": 2
        },
        "hint": {
          "pt": "Uma câmera aberta no palco e uma PTZ para a plateia; as duas entram no corte.",
          "en": "A standard camera on the stage and a PTZ for the audience; both enter the switcher.",
          "es": "Una cámara estándar en el escenario y una PTZ para el público; ambas entran en el corte."
        }
      },
      {
        "id": "ptz",
        "label": {
          "pt": "Câmera PTZ para as perguntas",
          "en": "PTZ camera for questions",
          "es": "Cámara PTZ para las preguntas"
        },
        "check": {
          "type": "reach",
          "role": "camera-ptz",
          "min": 1
        },
        "hint": {
          "pt": "A PTZ reposiciona o enquadramento sem ninguém trocar a câmera de lugar.",
          "en": "The PTZ repositions the framing without anyone moving the camera.",
          "es": "La PTZ reposiciona el encuadre sin que nadie mueva la cámara."
        }
      },
      {
        "id": "slides",
        "label": {
          "pt": "Slides no ar",
          "en": "Slides on air",
          "es": "Diapositivas en el aire"
        },
        "check": {
          "type": "reach",
          "role": "slides",
          "min": 1
        },
        "hint": {
          "pt": "O notebook do palestrante é uma fonte HDMI do corte.",
          "en": "The speaker's laptop is an HDMI source for the switcher.",
          "es": "La notebook del ponente es una fuente HDMI del corte."
        }
      },
      {
        "id": "telao",
        "label": {
          "pt": "Slides no telão do auditório",
          "en": "Slides on the auditorium screen",
          "es": "Diapositivas en la pantalla del auditorio"
        },
        "check": {
          "type": "shows",
          "role": "screen",
          "source": "slides",
          "min": 1
        },
        "hint": {
          "pt": "Nesta fase o telão mostra os slides, não o programa. Ligue o telão numa saída que venha do notebook.",
          "en": "In this phase the big screen shows the slides, not the program. Connect the screen to an output coming from the laptop.",
          "es": "En esta fase la pantalla grande muestra las diapositivas, no el programa. Conecta la pantalla a una salida que venga de la notebook."
        }
      },
      {
        "id": "mics",
        "label": {
          "pt": "2 fontes de voz no ar",
          "en": "2 voice sources on air",
          "es": "2 fuentes de voz en el aire"
        },
        "check": {
          "type": "reach",
          "role": "mic",
          "min": 2
        },
        "hint": {
          "pt": "O headset do palestrante e o microfone ambiente da plateia precisam chegar na transmissão.",
          "en": "The speaker's headset and audience ambient mic must reach the stream.",
          "es": "El headset del ponente y el micrófono ambiental del público deben llegar a la transmisión."
        }
      },
      {
        "id": "headset",
        "label": {
          "pt": "Headset do palestrante no ar",
          "en": "Speaker's headset on air",
          "es": "Headset del ponente en el aire"
        },
        "check": {
          "type": "reach",
          "role": "mic-headset",
          "min": 1
        },
        "hint": {
          "pt": "O headset deixa o palestrante com as mãos livres para apontar os slides.",
          "en": "The headset leaves the speaker's hands free to point at the slides.",
          "es": "El headset deja al ponente las manos libres para señalar las diapositivas."
        }
      },
      {
        "id": "amb",
        "label": {
          "pt": "Perguntas e aplausos da plateia no ar",
          "en": "Questions and applause on air",
          "es": "Preguntas y aplausos en el aire"
        },
        "check": {
          "type": "reach",
          "role": "mic-ambient",
          "min": 1
        },
        "hint": {
          "pt": "Microfone condensador apontado para a plateia, entrando na mesa de som.",
          "en": "Condenser mic pointed at the audience, feeding the audio mixer.",
          "es": "Micrófono de condensador apuntado al público, que entra en la mesa de sonido."
        }
      },
      {
        "id": "pa",
        "label": {
          "pt": "Plateia ouvindo pelo PA",
          "en": "Audience listening through the PA",
          "es": "Público escuchando por el PA"
        },
        "check": {
          "type": "fed",
          "role": "pa-speaker",
          "min": 1
        },
        "hint": {
          "pt": "A caixa ativa recebe uma saída da mesa de som. Sem ela, só quem está perto do palco ouve.",
          "en": "The powered speaker gets an output from the audio mixer. Without it, only people near the stage hear.",
          "es": "El altavoz activo recibe una salida de la mesa de sonido. Sin él, solo quien está cerca del escenario oye."
        }
      },
      {
        "id": "mixer",
        "label": {
          "pt": "Corte no computador ou mesa",
          "en": "Switching on a computer or switcher",
          "es": "Corte en computadora o switcher"
        },
        "check": {
          "type": "reach",
          "role": "mixer",
          "min": 1
        },
        "hint": {
          "pt": "O corte junta as câmeras, os slides e o áudio e manda o programa para a internet.",
          "en": "The switcher combines cameras, slides and audio and sends the program to the internet.",
          "es": "El corte junta las cámaras, las diapositivas y el audio y envía el programa a internet."
        }
      },
      {
        "id": "mv",
        "label": {
          "pt": "Multiview para o operador",
          "en": "Multiview for the operator",
          "es": "Multivista para el operador"
        },
        "check": {
          "type": "monitor"
        },
        "hint": {
          "pt": "Ligue um monitor numa saída do corte para acompanhar o palco e a plateia.",
          "en": "Connect a monitor to a switcher output to follow stage and audience.",
          "es": "Conecta un monitor a una salida del corte para seguir escenario y público."
        }
      },
      {
        "id": "power",
        "label": {
          "pt": "Tudo ligado e funcionando",
          "en": "Everything powered and working",
          "es": "Todo encendido y funcionando"
        },
        "check": {
          "type": "allActive"
        },
        "hint": {
          "pt": "Notebook, 2 câmeras, corte, mesa, caixa, distribuidor e monitor pedem energia.",
          "en": "Laptop, 2 cameras, switcher, mixer, speaker, distributor and monitor need power.",
          "es": "Notebook, 2 cámaras, corte, mesa, altavoz, distribuidor y monitor necesitan energía."
        }
      },
      {
        "id": "tripe",
        "label": {
          "pt": "Um tripé por câmera",
          "en": "One tripod per camera",
          "es": "Un trípode por cámara"
        },
        "check": {
          "type": "perRole",
          "role": "tripod",
          "per": "camera"
        },
        "hint": {
          "pt": "A aula é longa: nenhuma câmera fica na mão.",
          "en": "The class is long: no camera is handheld.",
          "es": "La clase es larga: ninguna cámara queda en la mano."
        }
      },
      {
        "id": "op",
        "label": {
          "pt": "Operador de corte da produção",
          "en": "Production switcher operator",
          "es": "Operador de corte de la producción"
        },
        "check": {
          "type": "count",
          "role": "operator",
          "min": 1
        },
        "hint": {
          "pt": "Alguém precisa cortar entre palco, slides e plateia durante a aula.",
          "en": "Someone must cut between stage, slides and audience during the class.",
          "es": "Alguien debe cortar entre escenario, diapositivas y público durante la clase."
        }
      },
      {
        "id": "audio",
        "label": {
          "pt": "Técnico de áudio contratado",
          "en": "Audio technician hired",
          "es": "Técnico de audio contratado"
        },
        "check": {
          "type": "count",
          "role": "audio-tech",
          "min": 1
        },
        "hint": {
          "pt": "Headset, ambiente e PA: o áudio precisa de alguém dedicado para a plateia ouvir e a live não ficar muda.",
          "en": "Headset, ambience and PA: audio needs a dedicated person so the audience hears and the stream isn't silent.",
          "es": "Headset, ambiente y PA: el audio necesita una persona dedicada para que el público oiga y la transmisión no quede muda."
        }
      },
      {
        "id": "budget",
        "label": {
          "pt": "Custo dentro da verba",
          "en": "Cost within budget",
          "es": "Costo dentro del presupuesto"
        },
        "check": {
          "type": "budget"
        },
        "hint": {
          "pt": "A mesa HDMI de hardware evita computador e placas de captura; o dinheiro vai para a PTZ e o PA.",
          "en": "The hardware HDMI switcher avoids a computer and capture cards; the money goes to the PTZ and the PA.",
          "es": "El switcher HDMI de hardware evita computadora y tarjetas de captura; el dinero va a la PTZ y al PA."
        }
      }
    ]
  },
  {
    "id": "c3-feira-negocios",
    "title": {
      "pt": "C3 · Feira de negócios no pavilhão",
      "en": "C3 · Trade show in the pavilion",
      "es": "C3 · Feria de negocios en el pabellón"
    },
    "chapter": {
      "pt": "Eventos sociais e corporativos",
      "en": "Social and corporate events",
      "es": "Eventos sociales y corporativos"
    },
    "client": {
      "pt": "Feira Expo Regional · palco de negócios",
      "en": "Expo Regional Trade Fair · business stage",
      "es": "Feria Expo Regional · escenario de negocios"
    },
    "minLevel": 7,
    "requires": [
      "c2-aula-magna"
    ],
    "budget": 4600,
    "stars": {
      "efficiency": 1.05,
      "mistakes": 1
    },
    "venue": [
      "local-tomada",
      "local-tomada-palco",
      "local-internet",
      "local-telao"
    ],
    "summary": {
      "pt": "Feira de negócios de 4 horas num pavilhão. Dois apresentadores andam pelo palco com microfone sem fio, o telão roda o vídeo institucional dos expositores e a plateia precisa ouvir tudo pelo PA com subwoofer.",
      "en": "A four-hour trade show in a pavilion. Two presenters walk the stage with wireless microphones, the screen runs the exhibitors’ institutional video and the audience must hear everything through the PA with a subwoofer.",
      "es": "Feria de negocios de 4 horas en un pabellón. Dos presentadores caminan por el escenario con micrófono inalámbrico, la pantalla pasa el video institucional de los expositores y el público debe oír todo por el PA con subwoofer."
    },
    "rundown": [
      [
        "09:00",
        {
          "pt": "Abertura",
          "en": "Opening",
          "es": "Apertura"
        },
        {
          "pt": "Cartela da feira e vídeo institucional no telão.",
          "en": "Fair slate and institutional video on the screen.",
          "es": "Placa de la feria y vídeo institucional en la pantalla."
        }
      ],
      [
        "09:10",
        {
          "pt": "Palestras curtas",
          "en": "Short talks",
          "es": "Charlas cortas"
        },
        {
          "pt": "Dois apresentadores se revezam no palco com microfone sem fio; a plateia reage.",
          "en": "Two hosts take turns on stage with wireless mics; the audience reacts.",
          "es": "Dos presentadores se turnan en el escenario con micrófonos inalámbricos; el público reacciona."
        }
      ],
      [
        "11:00",
        {
          "pt": "Rodada de negócios",
          "en": "Business round",
          "es": "Ronda de negocios"
        },
        {
          "pt": "A câmera PTZ acompanha a mesa; a câmera POV mostra o produto em destaque.",
          "en": "The PTZ camera follows the panel; the POV camera shows the featured product.",
          "es": "La cámara PTZ sigue la mesa; la cámara POV muestra el producto destacado."
        }
      ],
      [
        "13:00",
        {
          "pt": "Intervalo",
          "en": "Break",
          "es": "Intervalo"
        },
        {
          "pt": "Vídeo dos expositores no telão e musica ambiente.",
          "en": "Exhibitors’ video on the screen and background music.",
          "es": "Vídeo de los expositores en la pantalla y música ambiental."
        }
      ],
      [
        "16:00",
        {
          "pt": "Encerramento",
          "en": "Closing",
          "es": "Cierre"
        },
        {
          "pt": "Sorteio, agradecimento e cartela final.",
          "en": "Prize draw, thank-you and closing slate.",
          "es": "Sorteo, agradecimiento y placa final."
        }
      ]
    ],
    "notes": [
      {
        "pt": "Os dois apresentadores não param no lugar: cada um usa microfone sem fio de mão, com pilha e receptor de 4 canais.",
        "en": "The two hosts keep moving: each uses a handheld wireless mic, with batteries and a four-channel receiver.",
        "es": "Los dos presentadores no se quedan quietos: cada uno usa un micrófono inalámbrico de mano, con pila y un receptor de 4 canales."
      },
      {
        "pt": "O telão roda o vídeo institucional dos expositores. Ele recebe a saída HDMI do servidor de playback, não o programa do corte.",
        "en": "The screen runs the exhibitors’ institutional video. It receives the playback server’s HDMI output, not the switcher program.",
        "es": "La pantalla pasa el vídeo institucional de los expositores. Recibe la salida HDMI del servidor de playback, no el programa del corte."
      },
      {
        "pt": "A plateia precisa ouvir o palco: uma caixa ativa e um subwoofer dão o corpo do som. A mesa tem uma saída master; distribua o áudio para o corte e para as duas caixas.",
        "en": "The audience needs to hear the stage: a powered speaker and a subwoofer give the sound body. The mixer has one master output; distribute the audio to the switcher and both speakers.",
        "es": "El público debe oír el escenario: un altavoz activo y un subwoofer dan cuerpo al sonido. La mesa tiene una salida master; distribuye el audio al corte y a los dos altavoces."
      },
      {
        "pt": "A câmera POV fica no palco, junto do produto; a PTZ cobre a plateia e a mesa. As duas vão de HDMI, porque o pavilhão é pequeno.",
        "en": "The POV camera stays on stage next to the product; the PTZ covers the audience and the panel. Both run HDMI because the pavilion is small.",
        "es": "La cámara POV está en el escenario junto al producto; la PTZ cubre al público y la mesa. Ambas usan HDMI porque el pabellón es pequeño."
      },
      {
        "pt": "O pavilhão libera 3 tomadas perto da house mix e 4 no palco, além do ponto de internet cabeada. Cada equipamento pega energia do lado mais próximo.",
        "en": "The pavilion provides 3 outlets near the house mix and 4 on stage, plus a wired internet drop. Each device draws power from the nearest side.",
        "es": "El pabellón ofrece 3 tomas cerca de la house mix y 4 en el escenario, además de un punto de internet por cable. Cada equipo toma energía del lado más cercano."
      },
      {
        "pt": "A feira paga um cachê fixo pela produção (a verba da fase). Equipamentos, cabos e equipe precisam caber nesse valor.",
        "en": "The fair pays a fixed fee for the production (the phase budget). Gear, cables and crew must fit that amount.",
        "es": "La feria paga un monto fijo por la producción (el presupuesto de la fase). Equipos, cables y personal deben caber en ese monto."
      }
    ],
    "requirements": [
      {
        "id": "cams",
        "label": {
          "pt": "2 câmeras chegando no ar",
          "en": "2 cameras on air",
          "es": "2 cámaras llegando al aire"
        },
        "check": {
          "type": "reach",
          "role": "camera",
          "min": 2
        },
        "hint": {
          "pt": "Uma PTZ para a mesa e o público, outra POV no produto do expositor.",
          "en": "A PTZ for the panel and audience, and a POV on the exhibitor's product.",
          "es": "Una PTZ para la mesa y el público, y otra POV en el producto del expositor."
        }
      },
      {
        "id": "ptz",
        "label": {
          "pt": "Câmera PTZ cobrindo o palco",
          "en": "PTZ camera covering the stage",
          "es": "Cámara PTZ cubriendo el escenario"
        },
        "check": {
          "type": "reach",
          "role": "camera-ptz",
          "min": 1
        },
        "hint": {
          "pt": "A PTZ permite virar para a plateia e para a mesa sem trocar a câmera de lugar.",
          "en": "The PTZ can turn to the audience and the panel without moving the camera.",
          "es": "La PTZ puede girar hacia el público y la mesa sin mover la cámara."
        }
      },
      {
        "id": "pov",
        "label": {
          "pt": "Câmera POV no produto",
          "en": "POV camera on the product",
          "es": "Cámara POV en el producto"
        },
        "check": {
          "type": "reach",
          "role": "camera-pov",
          "min": 1
        },
        "hint": {
          "pt": "A POV compacta mostra o detalhe do produto no palco.",
          "en": "The compact POV shows the product detail on stage.",
          "es": "La POV compacta muestra el detalle del producto en el escenario."
        }
      },
      {
        "id": "wireless",
        "label": {
          "pt": "2 microfones sem fio no ar",
          "en": "2 wireless microphones on air",
          "es": "2 micrófonos inalámbricos en el aire"
        },
        "check": {
          "type": "reach",
          "role": "mic-wireless",
          "min": 2
        },
        "hint": {
          "pt": "Dois apresentadores andando pelo palco: cada transmissor precisa de pilha e de um canal no receptor.",
          "en": "Two hosts walking the stage: each transmitter needs a battery and a channel on the receiver.",
          "es": "Dos presentadores caminando por el escenario: cada transmisor necesita pila y un canal en el receptor."
        }
      },
      {
        "id": "amb",
        "label": {
          "pt": "Reação da plateia no ar",
          "en": "Audience reaction on air",
          "es": "Reacción del público en el aire"
        },
        "check": {
          "type": "reach",
          "role": "mic-ambient",
          "min": 1
        },
        "hint": {
          "pt": "Microfone ambiente apontado para o auditório: sem ele, quem assiste pela internet não ouve as reações.",
          "en": "Ambient mic pointed at the auditorium: without it, online viewers won't hear reactions.",
          "es": "Micrófono ambiental apuntado al auditorio: sin él, quien ve por internet no oye las reacciones."
        }
      },
      {
        "id": "pa",
        "label": {
          "pt": "Plateia ouvindo pelo PA",
          "en": "Audience listening through the PA",
          "es": "Público escuchando por el PA"
        },
        "check": {
          "type": "fed",
          "role": "pa-speaker",
          "min": 2
        },
        "hint": {
          "pt": "A mesa manda o áudio para o distribuidor; uma cópia vai para o corte e as outras para a caixa ativa e o subwoofer. As duas caixas precisam receber som de microfone.",
          "en": "The mixer sends audio to the distributor; one copy goes to the switcher and others to the powered speaker and subwoofer. Both speakers must receive mic audio.",
          "es": "La mesa envía audio al distribuidor; una copia va al corte y las otras al altavoz activo y al subwoofer. Ambos altavoces deben recibir audio de micrófono."
        }
      },
      {
        "id": "playback",
        "label": {
          "pt": "Vídeo institucional no ar",
          "en": "Institutional video on air",
          "es": "Vídeo institucional en el aire"
        },
        "check": {
          "type": "reach",
          "role": "playback",
          "min": 1
        },
        "hint": {
          "pt": "O servidor de playback roda o vídeo dos expositores; a saída HDMI dele entra no corte.",
          "en": "The playback server plays the exhibitors' video; its HDMI output feeds the switcher.",
          "es": "El servidor de playback reproduce el vídeo de los expositores; su salida HDMI entra en el corte."
        }
      },
      {
        "id": "telao",
        "label": {
          "pt": "Vídeo institucional no telão",
          "en": "Institutional video on the big screen",
          "es": "Vídeo institucional en la pantalla grande"
        },
        "check": {
          "type": "shows",
          "role": "screen",
          "source": "playback",
          "min": 1
        },
        "hint": {
          "pt": "O telão mostra o vídeo do servidor de playback, não o programa do corte. Distribua a saída HDMI.",
          "en": "The big screen shows the playback server video, not the switcher program. Distribute the HDMI output.",
          "es": "La pantalla grande muestra el vídeo del servidor de playback, no el programa del corte. Distribuye la salida HDMI."
        }
      },
      {
        "id": "mixer",
        "label": {
          "pt": "Corte no computador ou mesa",
          "en": "Switching on a computer or switcher",
          "es": "Corte en computadora o switcher"
        },
        "check": {
          "type": "reach",
          "role": "mixer",
          "min": 1
        },
        "hint": {
          "pt": "O corte junta as câmeras, o playback e o áudio e manda o programa para a internet.",
          "en": "The switcher combines cameras, playback and audio and sends the program to the internet.",
          "es": "El corte junta las cámaras, el playback y el audio y envía el programa a internet."
        }
      },
      {
        "id": "mv",
        "label": {
          "pt": "Multiview para o operador",
          "en": "Multiview for the operator",
          "es": "Multivista para el operador"
        },
        "check": {
          "type": "monitor"
        },
        "hint": {
          "pt": "Ligue um monitor numa saída do corte para acompanhar o palco e a plateia.",
          "en": "Connect a monitor to a switcher output to follow stage and audience.",
          "es": "Conecta un monitor a una salida del corte para seguir escenario y público."
        }
      },
      {
        "id": "power",
        "label": {
          "pt": "Tudo ligado e funcionando",
          "en": "Everything powered and working",
          "es": "Todo encendido y funcionando"
        },
        "check": {
          "type": "allActive"
        },
        "hint": {
          "pt": "House mix: corte, playback, mesa, receptor, distribuidores, caixa, sub e monitor. Palco: 2 câmeras.",
          "en": "house mix: switcher, playback, mixer, receiver, distributors, speaker, sub and monitor. Stage: 2 cameras.",
          "es": "house mix: corte, playback, mesa, receptor, distribuidores, altavoz, sub y monitor. Escenario: 2 cámaras."
        }
      },
      {
        "id": "tripe",
        "label": {
          "pt": "Um tripé por câmera",
          "en": "One tripod per camera",
          "es": "Un trípode por cámara"
        },
        "check": {
          "type": "perRole",
          "role": "tripod",
          "per": "camera"
        },
        "hint": {
          "pt": "A feira dura 4 horas: as duas câmeras ficam em tripé ou monopé.",
          "en": "The fair lasts 4 hours: keep both cameras on tripods or monopods.",
          "es": "La feria dura 4 horas: las dos cámaras quedan en trípodes o monopíes."
        }
      },
      {
        "id": "op",
        "label": {
          "pt": "Operador de corte da produção",
          "en": "Production switcher operator",
          "es": "Operador de corte de la producción"
        },
        "check": {
          "type": "count",
          "role": "operator",
          "min": 1
        },
        "hint": {
          "pt": "Alguém precisa cortar entre palco, plateia e playback durante a feira.",
          "en": "Someone must cut between stage, audience and playback during the fair.",
          "es": "Alguien debe cortar entre escenario, público y playback durante la feria."
        }
      },
      {
        "id": "audio",
        "label": {
          "pt": "Técnico de áudio contratado",
          "en": "Audio technician hired",
          "es": "Técnico de audio contratado"
        },
        "check": {
          "type": "count",
          "role": "audio-tech",
          "min": 1
        },
        "hint": {
          "pt": "Dois sem fio, ambiente, PA, sub e distribuição: o áudio precisa de alguém dedicado.",
          "en": "Two wireless, ambience, PA, sub and distribution: audio needs a dedicated person.",
          "es": "Dos inalámbricos, ambiente, PA, sub y distribución: el audio necesita una persona dedicada."
        }
      },
      {
        "id": "budget",
        "label": {
          "pt": "Custo dentro da verba",
          "en": "Cost within budget",
          "es": "Costo dentro del presupuesto"
        },
        "check": {
          "type": "budget"
        },
        "hint": {
          "pt": "O pavilhão é pequeno: HDMI resolve o vídeo. O dinheiro vai para os sem fio, o subwoofer e a equipe.",
          "en": "The pavilion is small: HDMI handles video. The money goes to wireless mics, subwoofer and crew.",
          "es": "El pabellón es pequeño: HDMI resuelve el vídeo. El dinero va a los inalámbricos, el subwoofer y el equipo."
        }
      }
    ]
  }
];

// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C1_C3 = {
  "c1-esports": {
    "cams": "C1 · ",
    "mixer": "C1 · ",
    "mv": "C1 · ",
    "power": "C1 · ",
    "tripe": "C1 · ",
    "budget": "C1 · "
  },
  "c2-aula-magna": {
    "cams": "C2 · ",
    "mixer": "C2 · ",
    "mv": "C2 · ",
    "power": "C2 · ",
    "tripe": "C2 · ",
    "op": "C2 · ",
    "audio": "C2 · ",
    "budget": "C2 · "
  },
  "c3-feira-negocios": {
    "cams": "C3 · ",
    "wireless": "C3 · ",
    "pa": "C3 · ",
    "mixer": "C3 · ",
    "mv": "C3 · ",
    "power": "C3 · ",
    "tripe": "C3 · ",
    "op": "C3 · ",
    "audio": "C3 · ",
    "budget": "C3 · "
  }
};
for (const phase of CAMPAIGN_C1_C3) {
  const prefixes = LABEL_PREFIXES_C1_C3[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
