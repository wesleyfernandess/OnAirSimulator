// Fase isolada C31 (estúdio remoto com PTZ, NDI e PoE), extraída de
// eddy/homologacao-expansao:src/data/campaign7.js. Vive fora de BRIEFINGS, como os
// demais módulos de campanha: o coordenador integra em ALL_PHASES em PR separado.
// Título, cliente, resumo, capítulo e os 12 rótulos/dicas de requisitos vêm dos
// dicionários oficiais phases-en/es e requirements-en/es; rundown e notes foram
// traduzidos seguindo a edição da fonte. Nenhum id, check ou parâmetro foi inventado,
// e nenhum texto visível traz "$" seguido de dígito (a verba vive só em `budget`).
//
// Eixo didático: a imagem da câmera PTZ chega à internet por NDI (cabo de programa),
// enquanto PoE só alimenta a câmera e ctrl/tally são controle — nenhum dos dois
// carrega o programa. A referência usa PoE; a alternativa usa AC direto.
export const CAMPAIGN_C31 = [
  {
    id: 'c31-estudio-ptz-remoto',
    title: { pt: 'C31 · Estúdio remoto com PTZ, NDI e PoE', en: 'C31 · Remote studio with PTZ, NDI and PoE', es: 'C31 · Estudio remoto con PTZ, NDI y PoE' },
    chapter: { pt: 'Televisão', en: 'Television', es: 'Televisión' },
    client: { pt: 'Rede regional · telejornal de estúdio remoto', en: 'Regional network · remote studio newscast', es: 'Cadena regional · telediario de estudio remoto' },
    minLevel: 52,
    requires: ['c30-final-esportiva'],
    budget: 7000,
    stars: { efficiency: 1.05, mistakes: 0 },
    venue: ['local-tomada', 'local-internet'],
    summary: {
      pt: 'Telejornal de 1 hora num estúdio remoto montado em sala comercial. Uma câmera PTZ NDI alimentada por PoE, vídeo pela rede até um decoder NDI → HDMI, corte numa mesa SDI, encoder separado para a internet e um segundo link de reserva. O controle de pan/tilt/zoom e o tally ficam à parte do programa.',
      en: 'A one-hour newscast in a remote studio set up in a commercial room. One NDI PTZ camera powered by PoE, video over the network to an NDI to HDMI decoder, switching on an SDI mixer, a separate encoder for the internet and a second backup link. Pan/tilt/zoom control and tally stay separate from the program.',
      es: 'Un telediario de una hora en un estudio remoto montado en una sala comercial. Una cámara PTZ NDI alimentada por PoE, vídeo por red hasta un decodificador NDI a HDMI, corte en una mesa SDI, un codificador separado para internet y un segundo enlace de respaldo. El control de pan/tilt/zoom y el tally quedan aparte del programa.'
    },
    rundown: [
      ['18:00',
        { pt: 'Abertura', en: 'Opening', es: 'Apertura' },
        { pt: 'Vinheta e manchetes com a PTZ enquadrando a âncora; o programa já sai pelo encoder.',
          en: 'Opening slate and headlines with the PTZ framing the anchor; the program is already going out through the encoder.',
          es: 'Cabecera y titulares con la PTZ encuadrando al presentador; el programa ya sale por el codificador.' }],
      ['18:08',
        { pt: 'Bloco local', en: 'Local block', es: 'Bloque local' },
        { pt: 'O operador de PTZ reposiciona a câmera por presets enquanto o operador de corte chama o plano na mesa.',
          en: 'The PTZ operator repositions the camera using presets while the switcher operator calls the shot on the mixer.',
          es: 'El operador de PTZ reposiciona la cámara con presets mientras el operador de corte llama el plano en la mesa.' }],
      ['18:30',
        { pt: 'Entrevista remota', en: 'Remote interview', es: 'Entrevista remota' },
        { pt: 'A PTZ vira para o convidado; o decoder NDI entrega a imagem à house mix sem cabo HDMI longo.',
          en: 'The PTZ turns to the guest; the NDI decoder delivers the picture to the house mix without a long HDMI cable.',
          es: 'La PTZ gira hacia el invitado; el decoder NDI entrega la imagen a la house mix sin cable HDMI largo.' }],
      ['18:50',
        { pt: 'Últimas notícias', en: 'Latest news', es: 'Últimas noticias' },
        { pt: 'A central de tally acende na câmera; o link principal cai e a transmissão segue pelo modem de reserva.',
          en: 'The tally controller lights the camera; the main link drops and the stream continues through the backup modem.',
          es: 'La central de tally enciende la cámara; el enlace principal cae y la transmisión continúa por el módem de respaldo.' }],
      ['19:00',
        { pt: 'Encerramento', en: 'Closing', es: 'Cierre' },
        { pt: 'Créditos finais e saída do ar; a equipe confere a luz de tally e o estado dos dois links de internet.',
          en: 'End credits and sign-off; the crew checks the tally light and the state of both internet links.',
          es: 'Créditos finales y fin de la transmisión; el equipo revisa la luz de tally y el estado de los dos enlaces de internet.' }]
    ],
    notes: [
      {
        pt: 'A câmera PTZ NDI tem duas entradas de alimentação: AC ou PoE. Na montagem enxuta, o switch PoE de 8 portas alimenta a câmera pelo cabo de rede PoE; na alternativa, a câmera vai direto na tomada. As duas opções deixam a câmera ligada — o importante é escolher uma.',
        en: 'The NDI PTZ camera has two power inputs: AC or PoE. In the lean setup, an 8-port PoE switch powers the camera over the PoE network cable; in the alternative, the camera plugs straight into the outlet. Both options keep the camera on — the important thing is to choose one.',
        es: 'La cámara PTZ NDI tiene dos entradas de alimentación: AC o PoE. En el montaje compacto, un switch PoE de 8 puertos alimenta la cámara por el cable de red PoE; en la alternativa, la cámara va directo a la toma. Ambas opciones mantienen la cámara encendida — lo importante es elegir una.'
      },
      {
        pt: 'PoE é alimentação, não imagem: o cabo PoE não carrega o programa. O vídeo sai pela porta NDI da câmera e entra no decoder NDI → HDMI. Um cabo de controle liga a saída ctrl da mesa de corte na entrada ctrl da PTZ; ele comanda o movimento, mas não transporta vídeo nem áudio.',
        en: 'PoE is power, not picture: the PoE cable does not carry the program. Video leaves the camera NDI port and enters the NDI → HDMI decoder. A control cable connects the switcher ctrl output to the PTZ ctrl input; it commands movement but carries neither video nor audio.',
        es: 'PoE es alimentación, no imagen: el cable PoE no transporta el programa. El vídeo sale por el puerto NDI de la cámara y entra en el decoder NDI → HDMI. Un cable de control conecta la salida ctrl de la mesa con la entrada ctrl de la PTZ; comanda el movimiento, pero no transporta vídeo ni audio.'
      },
      {
        pt: 'O decoder devolve HDMI. Como a mesa de corte é SDI, o HDMI passa por um conversor HDMI → SDI antes de entrar na mesa. O programa sai da mesa por SDI para o monitor e para o encoder SDI separado; a mesa não vai direto na internet.',
        en: 'The decoder returns HDMI. Since the switcher is SDI, the HDMI goes through an HDMI → SDI converter before entering the switcher. The program leaves the switcher over SDI to the monitor and to the separate SDI encoder; the switcher does not go straight to the internet.',
        es: 'El decoder devuelve HDMI. Como la mesa es SDI, el HDMI pasa por un conversor HDMI → SDI antes de entrar en la mesa. El programa sale de la mesa por SDI hacia el monitor y hacia el codificador SDI separado; la mesa no va directo a internet.'
      },
      {
        pt: 'O encoder entrega o programa a um switch de rede, que distribui o sinal ao ponto de internet do estúdio e ao modem 4G de reserva. São dois pontos de internet na bancada: se o principal falhar, o backup continua no ar.',
        en: 'The encoder hands the program to a network switch, which distributes the signal to the studio internet point and to the backup 4G modem. There are two internet points on the bench: if the main one fails, the backup stays on air.',
        es: 'El codificador entrega el programa a un switch de red, que distribuye la señal al punto de internet del estudio y al módem 4G de respaldo. Hay dos puntos de internet en la bancada: si falla el principal, el respaldo sigue en el aire.'
      },
      {
        pt: 'A central de tally acende a luz da câmera quando ela entra no ar. Tally e controle PTZ são sinais de operação: ficam fora do caminho do programa e não contam como vídeo.',
        en: 'The tally controller lights the camera when it goes on air. Tally and PTZ control are operational signals: they stay off the program path and do not count as video.',
        es: 'La central de tally enciende la luz de la cámara cuando entra en el aire. El tally y el control PTZ son señales de operación: quedan fuera del camino del programa y no cuentan como vídeo.'
      },
      {
        pt: 'Um operador de corte e um operador de PTZ são necessários: um escolhe os planos na mesa, o outro cuida dos presets e do enquadramento da câmera robótica.',
        en: 'A switcher operator and a PTZ operator are needed: one chooses the shots on the switcher, the other handles presets and the robotic camera framing.',
        es: 'Se necesitan un operador de corte y un operador de PTZ: uno elige los planos en la mesa, el otro cuida los presets y el encuadre de la cámara robótica.'
      },
      {
        pt: 'A sala tem três tomadas na parede e um ponto de internet. Três réguas alimentam o switch PoE, o decoder, o conversor, a mesa, o encoder, o monitor, o switch de rede, o modem, a central de tally e a câmera na alternativa.',
        en: 'The room has three wall outlets and one internet point. Three power strips feed the PoE switch, decoder, converter, switcher, encoder, monitor, network switch, modem, tally controller and the camera in the alternative.',
        es: 'La sala tiene tres tomas en la pared y un punto de internet. Tres regletas alimentan el switch PoE, el decoder, el conversor, la mesa, el codificador, el monitor, el switch de red, el módem, la central de tally y la cámara en la alternativa.'
      },
      {
        pt: 'A rede reservou 7.000 para o telejornal remoto. Decoder, conversor, switch PoE, encoder e os dois operadores precisam caber na verba.',
        en: 'The network reserved 7,000 for the remote newscast. Decoder, converter, PoE switch, encoder and the two operators must fit within that budget.',
        es: 'La cadena reservó 7.000 para el telediario remoto. El decoder, el conversor, el switch PoE, el codificador y los dos operadores deben caber en el presupuesto.'
      }
    ],
    requirements: [
      {
        id: 'ptz',
        label: { pt: 'Câmera PTZ no ar', en: 'PTZ camera on air', es: 'Cámara PTZ en el aire' },
        check: { type: 'reach', role: 'camera-ptz', min: 1 },
        hint: { pt: 'A PTZ precisa estar ativa (AC ou PoE) e com o vídeo chegando à internet.', en: 'The PTZ must be powered (AC or PoE) with video reaching the internet.', es: 'La PTZ debe estar encendida (AC o PoE) y con vídeo llegando a internet.' }
      },
      {
        id: 'ndi',
        label: { pt: 'Vídeo da PTZ chega por NDI', en: 'PTZ video arriving via NDI', es: 'Vídeo de la PTZ llega por NDI' },
        check: { type: 'via', role: 'camera-ptz', cable: 'ndi', min: 1 },
        hint: { pt: 'Ligue a saída NDI da câmera ao decoder NDI → HDMI. O cabo de controle não carrega imagem.', en: 'Connect the camera NDI output to the NDI → HDMI decoder. The control cable doesn’t carry video.', es: 'Conecta la salida NDI de la cámara al decoder NDI → HDMI. El cable de control no lleva imagen.' }
      },
      {
        id: 'decoder',
        label: { pt: 'Decoder NDI → HDMI na house mix', en: 'NDI → HDMI decoder in the house mix', es: 'Decoder NDI → HDMI en la house mix' },
        check: { type: 'count', role: 'decoder', min: 1 },
        hint: { pt: 'O fluxo NDI precisa virar HDMI antes de entrar no conversor para a mesa SDI.', en: 'The NDI stream must become HDMI before entering the converter for the SDI switcher.', es: 'El flujo NDI debe pasar a HDMI antes de entrar en el conversor para la mesa SDI.' }
      },
      {
        id: 'mixer',
        label: { pt: 'Corte na mesa SDI', en: 'Switching on the SDI switcher', es: 'Corte en la mesa SDI' },
        check: { type: 'reach', role: 'mixer', min: 1 },
        hint: { pt: 'A mesa junta o vídeo da PTZ, o áudio e manda o programa ao encoder.', en: 'The switcher combines the PTZ video and audio and sends the program to the encoder.', es: 'La mesa junta el vídeo de la PTZ y el audio y envía el programa al encoder.' }
      },
      {
        id: 'encoder',
        label: { pt: 'Programa indo pelo encoder separado', en: 'Program going out through the separate encoder', es: 'Programa que sale por el encoder separado' },
        check: { type: 'through', role: 'mixer', via: 'encoder', min: 1 },
        hint: { pt: 'O encoder SDI recebe a saída da mesa e é o único caminho da mesa até a internet.', en: 'The SDI encoder takes the switcher output and is the only path from the switcher to the internet.', es: 'El encoder SDI recibe la salida de la mesa y es el único camino de la mesa a internet.' }
      },
      {
        id: 'mv',
        label: { pt: 'Monitor no corte', en: 'Monitor on the switcher output', es: 'Monitor en el corte' },
        check: { type: 'monitor' },
        hint: { pt: 'Ligue um monitor SDI numa saída da mesa de corte para acompanhar o programa.', en: 'Connect an SDI monitor to an output on the switcher to follow the program.', es: 'Conecta un monitor SDI a una salida de la mesa de corte para seguir el programa.' }
      },
      {
        id: 'ptz-op',
        label: { pt: 'Operador de PTZ contratado', en: 'PTZ operator hired', es: 'Operador de PTZ externo' },
        check: { type: 'count', role: 'ptz-operator', min: 1 },
        hint: { pt: 'Alguém precisa operar os presets e o pan/tilt/zoom da câmera robótica.', en: 'Someone must operate the presets and pan/tilt/zoom of the robotic camera.', es: 'Alguien debe operar los presets y el pan/tilt/zoom de la cámara robótica.' }
      },
      {
        id: 'tally',
        label: { pt: 'Central de tally no estúdio', en: 'Tally controller in the studio', es: 'Central de tally en el estudio' },
        check: { type: 'count', role: 'tally', min: 1 },
        hint: { pt: 'A central acende a luz da câmera no ar. Tally é controle, não imagem.', en: 'The tally controller lights the on-air camera. Tally is control, not video.', es: 'La central enciende la luz de la cámara en el aire. El tally es control, no imagen.' }
      },
      {
        id: 'backup',
        label: { pt: 'Internet principal e link de reserva', en: 'Main internet and backup link', es: 'Internet principal y enlace de respaldo' },
        check: { type: 'count', role: 'internet', min: 2 },
        hint: { pt: 'O ponto de internet do local e o modem 4G são os dois destinos do programa.', en: 'The venue internet point and the 4G modem are the program’s two destinations.', es: 'El punto de internet del local y el módem 4G son los dos destinos del programa.' }
      },
      {
        id: 'op',
        label: { pt: 'Operador de corte contratado', en: 'Switcher operator hired', es: 'Operador de switcher externo' },
        check: { type: 'count', role: 'operator', min: 1 },
        hint: { pt: 'Alguém precisa cortar o telejornal e chamar os planos da PTZ.', en: 'Someone must cut the newscast and call the PTZ shots.', es: 'Alguien debe cortar el telediario y llamar los planos de la PTZ.' }
      },
      {
        id: 'power',
        label: { pt: 'Tudo ligado e funcionando', en: 'Everything powered on and working', es: 'Todo encendido y funcionando' },
        check: { type: 'allActive' },
        hint: { pt: 'Confira AC ou PoE na câmera, a energia do decoder, do conversor, da mesa, do encoder, do monitor, do switch, do modem e da central de tally.', en: 'Check AC or PoE on the camera, plus power for the decoder, converter, switcher, encoder, monitor, switch, modem and tally controller.', es: 'Comprueba AC o PoE en la cámara, y la energía del decoder, conversor, mesa, codificador, monitor, switch, módem y central de tally.' }
      },
      {
        id: 'budget',
        label: { pt: 'Custo dentro da verba', en: 'Cost within budget', es: 'Costo dentro del presupuesto' },
        check: { type: 'budget' },
        hint: { pt: 'O conversor HDMI → SDI é barato e evita trocar a mesa inteira; o switch PoE substitui a fonte da câmera.', en: 'The HDMI → SDI converter is cheap and avoids replacing the whole switcher; the PoE switch replaces the camera power supply.', es: 'El conversor HDMI → SDI es barato y evita cambiar toda la mesa; el switch PoE sustituye la fuente de la cámara.' }
      }
    ]
  }
];

// Integração campanha consolidada: rótulos com pt idêntico a uma fase já registrada
// recebem o prefixo da fase nas três línguas. Nomes únicos no mapa reverso de engmsg.js;
// "house mix" e o conteúdo didático permanecem intactos em pt/en/es.
const LABEL_PREFIXES_C31 = {
  "c31-estudio-ptz-remoto": {
    "mixer": "C31 · ",
    "encoder": "C31 · ",
    "ptz-op": "C31 · ",
    "tally": "C31 · ",
    "op": "C31 · ",
    "power": "C31 · ",
    "budget": "C31 · "
  }
};
for (const phase of CAMPAIGN_C31) {
  const prefixes = LABEL_PREFIXES_C31[phase.id] || {};
  for (const req of phase.requirements || []) {
    const prefix = prefixes[req.id];
    if (prefix && req.label && typeof req.label === 'object') {
      for (const lang of ['pt', 'en', 'es']) req.label[lang] = prefix + req.label[lang];
    }
  }
}
