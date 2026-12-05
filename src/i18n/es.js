// Diccionario español (es). Respeta exactamente el árbol de claves de pt.js.
// La paridad de claves y la ausencia de valores vacíos se validan en tests/i18n.test.mjs.
export const es = {
  ui: {
    meta: {
      title: 'OnAirSimulator · Monta tu producción y sal al aire',
      description: 'Juego gratuito para entrenar producción en vivo: monta el setup de un evento, conecta equipos y cables y sal al aire.'
    },
    nav: {
      phases: 'Fases',
      career: 'Carrera',
      catalog: 'Catálogo',
      academy: 'Academia',
      sos: 'SOS',
      sandbox: 'Sandbox',
      encyclopedia: 'Enciclopedia',
      account: 'Cuenta'
    },
    actions: {
      start: 'Comenzar',
      back: 'Volver',
      test: 'Probar',
      mount: 'Montar',
      organize: 'Organizar',
      operation: 'Operación',
      close: 'Cerrar',
      briefing: 'Briefing',
      online: 'En línea',
      report: 'Reportar',
      reset: 'Reiniciar',
      language: 'Idioma',
      difficulty: 'Dificultad'
    },
    modes: {
      career: 'Carrera',
      free: 'Montaje libre',
      academy: 'Academia',
      sos: 'Turno SOS',
      sandbox: 'Sandbox'
    },
    status: {
      onAir: 'Al aire',
      offAir: 'Fuera del aire',
      active: 'Encendido',
      inactive: 'Apagado',
      missingPower: 'Sin energía',
      missingBattery: 'Sin pilas',
      missingLens: 'Sin lente',
      missingPort: 'Falta {port}'
    },
    checklist: {
      title: 'Lista de control de la transmisión',
      done: 'Todo listo',
      pending: 'Falta ajustar',
      empty: 'Agrega equipos para comenzar.',
      budget: 'Costo dentro del presupuesto',
      allActive: 'Todo encendido y funcionando'
    },
    language: {
      label: 'Idioma',
      pt: 'Português',
      en: 'English',
      es: 'Español',
      changed: 'Idioma cambiado a {language}.'
    }
  },

  ports: {
    sdi: {
      label: 'SDI',
      cable: 'Cable SDI (BNC)',
      desc: 'Video profesional con conector BNC que bloquea. Soporta tiradas largas (100 m o más).'
    },
    hdmi: {
      label: 'HDMI',
      cable: 'Cable HDMI',
      desc: 'Video y audio digital, común en cámaras y portátiles. No llega lejos: empieza a fallar por encima de unos 10 m.'
    },
    xlr: {
      label: 'XLR',
      cable: 'Cable XLR (micrófono)',
      desc: 'Audio balanceado de micrófono y mesa de sonido. Tres pines con bloqueo.'
    },
    usb: {
      label: 'USB',
      cable: 'Cable USB',
      desc: 'Conecta una interfaz de audio o una capturadora externa a la computadora.'
    },
    rj45: {
      label: 'Red',
      cable: 'Cable de red (RJ45)',
      desc: 'Internet y red local. Para transmitir, el cable siempre es más seguro que el Wi-Fi.'
    },
    ac: {
      label: 'Energía',
      cable: 'Cable de alimentación',
      desc: 'Tomacorriente. Sin energía el equipo no enciende y la señal muere en él.'
    },
    pcie: {
      label: 'PCIe',
      cable: 'Ranura interna',
      desc: 'Ranura interna de la computadora donde se instala la tarjeta capturadora.'
    },
    pilha: {
      label: 'Pila',
      cable: 'Compartimento de pilas',
      desc: 'El micrófono inalámbrico funciona con pilas. Lleva siempre repuestos.'
    },
    lente: {
      label: 'Lente',
      cable: 'Montura de lente',
      desc: 'Una cámara de lente intercambiable no produce imagen sin lente.'
    },
    rf: {
      label: 'RF',
      cable: 'Emparejamiento inalámbrico',
      desc: 'Enlace de radio entre el micrófono inalámbrico y el receptor. Deben estar emparejados.'
    },
    fone: {
      label: 'Auriculares',
      cable: 'Cable de auriculares (P10/P2)',
      desc: 'Lleva el audio de retorno a los auriculares de quien habla.'
    },
    p10: {
      label: 'P10',
      cable: 'Cable P10 (línea/instrumento)',
      desc: 'Audio analógico de línea o instrumento. No es lo mismo que un XLR de micrófono.'
    },
    speakon: {
      label: 'Speakon',
      cable: 'Cable de altavoz (Speakon)',
      desc: 'Audio ya amplificado para altavoces pasivos. No conectes una salida amplificada a una entrada de micrófono.'
    },
    fiber: {
      label: 'Fibra',
      cable: 'Cable de fibra óptica',
      desc: 'Video y datos a larga distancia, inmune a interferencias eléctricas. Necesita convertidores en los extremos.'
    },
    ndi: {
      label: 'NDI',
      cable: 'Flujo NDI (red)',
      desc: 'Video por red IP. No es un HDMI disfrazado: necesita red y equipos NDI.'
    },
    dante: {
      label: 'Dante',
      cable: 'Flujo Dante (red)',
      desc: 'Audio digital por red IP. El reloj y el descubrimiento forman parte del protocolo.'
    },
    poe: {
      label: 'PoE',
      cable: 'Red PoE',
      desc: 'Ethernet con alimentación por el cable. Alimenta la cámara, pero no sustituye un camino de video de programa.'
    },
    phantom: {
      label: 'Phantom 48 V',
      cable: 'Alimentación phantom (48 V)',
      desc: 'Alimentación de 48 V para micrófono de condensador. En la práctica va por el propio XLR; aquí es un puerto separado para que el motor exija la fuente.'
    },
    ctrl: {
      label: 'Control',
      cable: 'Cable de control PTZ',
      desc: 'Controla pan, tilt, zoom y presets de la cámara. El control no transporta video ni audio de programa.'
    },
    dmx: {
      label: 'DMX',
      cable: 'Cable DMX',
      desc: 'Control de iluminación. No transporta video ni audio de programa.'
    },
    tally: {
      label: 'Tally',
      cable: 'Cable de tally',
      desc: 'Señal de control que enciende la luz roja de la cámara. No es programa.'
    },
    intercom: {
      label: 'Intercom',
      cable: 'Cable de intercom',
      desc: 'Comunicación del equipo. No entra en el programa ni en el ranking de audio.'
    },
    genlock: {
      label: 'Genlock',
      cable: 'Cable de sincronismo',
      desc: 'Sincroniza el reloj de video entre equipos. No transporta imagen.'
    },
    timecode: {
      label: 'Timecode',
      cable: 'Cable de timecode',
      desc: 'Referencia de tiempo para replay y edición. No transporta programa.'
    },
    thunderbolt: {
      label: 'Thunderbolt',
      cable: 'Cable Thunderbolt',
      desc: 'Datos y video de alta velocidad entre la computadora y una unidad de expansión.'
    },
    usbc: {
      label: 'USB-C',
      cable: 'Cable USB-C',
      desc: 'Datos, video y energía en un solo conector. La capacidad depende del equipo.'
    }
  },

  equipment: {
    'cam-fixa': {
      name: 'Cámara de lente fija',
      desc: 'Videocámara con zoom incorporado. Tiene salida SDI y HDMI.'
    },
    switcher: {
      name: 'Mesa de mezclas 4× HDMI',
      desc: 'Switcher de hardware: corta 4 fuentes HDMI, recibe audio y transmite directamente por la red.'
    },
    notebook: {
      name: 'Portátil',
      desc: 'Pasa diapositivas o reproduce videos. Envía su salida HDMI al corte. La batería no aguanta un evento largo: conéctalo a la corriente.'
    },
    'mesa-som': {
      name: 'Mesa de sonido de 8 canales',
      desc: 'Mezcla hasta 8 entradas. La salida master lleva la mezcla de programa (PGM) al corte; la auxiliar envía el retorno a los auriculares o al escenario.'
    },
    'mic-fio': {
      name: 'Micrófono con cable (de mano)',
      desc: 'Micrófono dinámico con salida XLR. No necesita pila.'
    },
    'caixa-ativa': {
      name: 'Altavoz activo',
      desc: 'Altavoz con amplificador incorporado: recibe línea XLR y suena. Para el PA del evento y que el público escuche.'
    },
    'local-internet': {
      name: 'Internet del local',
      desc: 'Punto de red cableada del local. La transmisión sale por aquí.'
    },
    nobreak: {
      name: 'SAI/UPS de 1 kVA',
      desc: 'Pasa la energía y distribuye cuatro tomacorrientes. El motor valida el camino eléctrico; la autonomía real de la batería aún no se simula.'
    },
    'cam-ptz': {
      name: 'Cámara PTZ',
      desc: 'Cámara robótica con pan, tilt y zoom. En esta versión sale por SDI/HDMI; NDI y PoE todavía no se simulan.'
    },
    'stagebox-analogico': {
      name: 'Stagebox analógico de 8 canales',
      desc: 'Recoge hasta 8 micrófonos en el escenario y lleva los canales a la mesa por un snake. Evita tirar un XLR por micrófono hasta la régie. En el juego, las dos salidas representan los grupos del snake.'
    },
    'ifb-tx': {
      name: 'Estación transmisora IFB',
      desc: 'Lleva el programa y el talkback por radio hasta el auricular de quien presenta. Recibe el programa y la voz del operador por XLR y transmite por RF.'
    },
    'tally-controller': {
      name: 'Central de tally de 4 cámaras',
      desc: 'Enciende la luz roja de la cámara que está al aire. Es comunicación de control, separada del video.'
    }
  },

  categories: {
    video: 'Video',
    computers: 'Computadoras',
    audio: 'Audio',
    network: 'Red',
    power: 'Energía',
    support: 'Soporte y equipo',
    lighting: 'Iluminación',
    local: 'Local'
  },

  chapters: {
    assistant: 'Asistente de montaje',
    operator: 'Operador de montaje',
    fundamentals: 'Fundamentos',
    smallProductions: 'Producciones pequeñas',
    corporate: 'Eventos sociales y corporativos',
    music: 'Música y entretenimiento',
    sports: 'Deportes',
    television: 'Televisión'
  },

  phases: {
    'f1-forum': {
      title: 'Fase 1 · Foro con charla',
      client: 'Asociación Comercial de la ciudad',
      summary: 'Evento de 3 horas en un auditorio, transmitido en vivo por internet. Tú montas toda la producción desde cero.',
      notes: [
        'El audio ambiente del público (aplausos, preguntas) tiene que estar en la transmisión.',
        'El local solo tiene 3 tomacorrientes y un punto de internet por cable cerca de la house mix.',
        'El cliente paga $ 4.000 fijos por el evento. El costo del montaje suma equipos, cables y equipo humano; lo que sobre es la ganancia de la productora.'
      ],
      rundown: [
        ['00:00', 'Cortinilla de apertura', 'Arte fijo con el nombre del evento, reproducido desde la computadora.'],
        ['00:01', 'Entra el presentador', 'Abre el evento caminando por el escenario con un micrófono inalámbrico.'],
        ['00:05', 'Video introductorio', 'Video institucional de 2 minutos.'],
        ['00:08', 'Charla', 'El ponente habla en el atril con un micrófono y pasa diapositivas de PowerPoint desde su portátil.'],
        ['00:08', '3 cámaras', 'Plano general, primer plano del escenario y público, con corte en vivo.'],
        ['02:50', 'Video de cierre', 'Video de los patrocinadores y fin de la transmisión.']
      ]
    }
  },

  errors: {
    wrong_type: 'No encaja: {from} no se conecta con {to}.',
    busy: 'Ese puerto ya está ocupado.',
    missing_power: 'Este equipo no tiene energía. Conecta su entrada AC a un tomacorriente.',
    no_signal: 'Ninguna señal llegó al destino. Revisa el camino de los cables desde la fuente.',
    phantom_required: 'Este micrófono de condensador necesita phantom power (+48 V) de la mesa o de la interfaz.',
    poe_required: 'Este equipo necesita PoE. Usa un switch PoE o un inyector.',
    unknown: 'Error desconocido ({code}).'
  }
};

export default es;
