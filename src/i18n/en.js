// English dictionary (en). Mirrors the exact key tree of pt.js.
// Equipment/key parity is enforced by tests/i18n.test.mjs.
export const en = {
  ui: {
    meta: {
      title: 'OnAirSimulator · Build your production and go live',
      description: 'A free game for live production training: build an event setup, connect equipment and cables, and go live.'
    },
    nav: {
      phases: 'Phases',
      career: 'Career',
      catalog: 'Catalog',
      academy: 'Academy',
      sos: 'SOS',
      sandbox: 'Sandbox',
      encyclopedia: 'Encyclopedia',
      account: 'Account'
    },
    actions: {
      start: 'Start',
      back: 'Back',
      test: 'Test',
      mount: 'Build',
      organize: 'Organize',
      operation: 'Operation',
      close: 'Close',
      briefing: 'Briefing',
      online: 'Online',
      report: 'Report',
      reset: 'Restart',
      language: 'Language',
      difficulty: 'Difficulty'
    },
    modes: {
      career: 'Career',
      free: 'Free build',
      academy: 'Academy',
      sos: 'SOS desk',
      sandbox: 'Sandbox'
    },
    status: {
      onAir: 'On air',
      offAir: 'Off air',
      active: 'On',
      inactive: 'Off',
      missingPower: 'No power',
      missingBattery: 'No batteries',
      missingLens: 'No lens',
      missingPort: 'Missing {port}'
    },
    checklist: {
      title: 'Stream checklist',
      done: 'All set',
      pending: 'Needs attention',
      empty: 'Add equipment to get started.',
      budget: 'Cost within budget',
      allActive: 'Everything powered and working'
    },
    language: {
      label: 'Language',
      pt: 'Português',
      en: 'English',
      es: 'Español',
      changed: 'Language changed to {language}.'
    }
  },

  ports: {
    sdi: {
      label: 'SDI',
      cable: 'SDI cable (BNC)',
      desc: 'Professional video over a locking BNC connector. Handles long runs (100 m or more).'
    },
    hdmi: {
      label: 'HDMI',
      cable: 'HDMI cable',
      desc: 'Digital video and audio, common on cameras and laptops. It does not run far: problems start above roughly 10 m.'
    },
    xlr: {
      label: 'XLR',
      cable: 'XLR cable (microphone)',
      desc: 'Balanced audio for microphones and mixers. Three pins with a locking latch.'
    },
    usb: {
      label: 'USB',
      cable: 'USB cable',
      desc: 'Connects an audio interface or external capture device to the computer.'
    },
    rj45: {
      label: 'Network',
      cable: 'Network cable (RJ45)',
      desc: 'Internet and local network. For streaming, a cable is always safer than Wi-Fi.'
    },
    ac: {
      label: 'Power',
      cable: 'Power cable',
      desc: 'Wall outlet. Without power the device does not turn on and the signal dies there.'
    },
    pcie: {
      label: 'PCIe',
      cable: 'Slot connector',
      desc: 'Internal computer slot where the capture card is installed.'
    },
    pilha: {
      label: 'Battery',
      cable: 'Battery compartment',
      desc: 'Wireless microphones run on batteries. Always bring spares.'
    },
    lente: {
      label: 'Lens',
      cable: 'Lens mount',
      desc: 'An interchangeable-lens camera produces no image without a lens.'
    },
    rf: {
      label: 'RF',
      cable: 'Wireless pairing',
      desc: 'Radio link between the wireless microphone and receiver. They must be paired.'
    },
    fone: {
      label: 'Headphone',
      cable: 'Headphone cable (P10/P2)',
      desc: 'Carries the return audio to the headphone of the person speaking.'
    },
    p10: {
      label: 'P10',
      cable: 'P10 cable (line/instrument)',
      desc: 'Analog line or instrument audio. It is not the same as a microphone XLR.'
    },
    speakon: {
      label: 'Speakon',
      cable: 'Speaker cable (Speakon)',
      desc: 'Already-amplified audio for passive speakers. Never plug an amplified output into a microphone input.'
    },
    fiber: {
      label: 'Fiber',
      cable: 'Fiber-optic cable',
      desc: 'Video and data over long distances, immune to electrical interference. Needs converters at both ends.'
    },
    ndi: {
      label: 'NDI',
      cable: 'NDI stream (network)',
      desc: 'Video over IP. It is not an HDMI cable in disguise: it needs a network and NDI equipment.'
    },
    dante: {
      label: 'Dante',
      cable: 'Dante stream (network)',
      desc: 'Digital audio over IP. Clocking and discovery are part of the protocol.'
    },
    poe: {
      label: 'PoE',
      cable: 'PoE network cable',
      desc: 'Ethernet with power over the cable. It powers the camera but does not replace a program video path.'
    },
    phantom: {
      label: 'Phantom 48 V',
      cable: 'Phantom power (48 V)',
      desc: '48 V power for a condenser microphone. In practice it travels over the XLR itself; here it is a separate port so the engine can require the source.'
    },
    ctrl: {
      label: 'Control',
      cable: 'PTZ control cable',
      desc: 'Controls camera pan, tilt, zoom and presets. Control carries neither program video nor program audio.'
    },
    dmx: {
      label: 'DMX',
      cable: 'DMX cable',
      desc: 'Lighting control. It carries neither program video nor program audio.'
    },
    tally: {
      label: 'Tally',
      cable: 'Tally cable',
      desc: 'Control signal that lights the camera’s red lamp. It is not program.'
    },
    intercom: {
      label: 'Intercom',
      cable: 'Intercom cable',
      desc: 'Crew communication. It does not enter the program or the audio ranking.'
    },
    genlock: {
      label: 'Genlock',
      cable: 'Genlock cable',
      desc: 'Synchronizes the video clock between devices. It does not carry picture.'
    },
    timecode: {
      label: 'Timecode',
      cable: 'Timecode cable',
      desc: 'Time reference for replay and editing. It does not carry program.'
    },
    thunderbolt: {
      label: 'Thunderbolt',
      cable: 'Thunderbolt cable',
      desc: 'High-speed data and video between a computer and an expansion unit.'
    },
    usbc: {
      label: 'USB-C',
      cable: 'USB-C cable',
      desc: 'Data, video and power in one connector. Capability depends on the device.'
    }
  },

  equipment: {
    'cam-fixa': {
      name: 'Fixed-lens camera',
      desc: 'Camcorder with a built-in zoom. It has SDI and HDMI outputs.'
    },
    switcher: {
      name: '4× HDMI video switcher',
      desc: 'Hardware switcher: cuts 4 HDMI sources, receives audio and streams straight over the network.'
    },
    notebook: {
      name: 'Laptop',
      desc: 'Plays slides or videos. Send its HDMI output to the switcher. The battery will not last a long event: plug it into power.'
    },
    'mesa-som': {
      name: '8-channel audio mixer',
      desc: 'Mixes up to 8 inputs. The master output sends the program mix (PGM) to the switcher; the aux output sends the return to headphones or the stage.'
    },
    'mic-fio': {
      name: 'Wired microphone (handheld)',
      desc: 'Dynamic microphone with an XLR output. It does not need a battery.'
    },
    'caixa-ativa': {
      name: 'Powered speaker',
      desc: 'Speaker with a built-in amplifier: takes a line-level XLR signal and plays. For the event PA so the audience can hear.'
    },
    'local-internet': {
      name: 'Venue internet',
      desc: 'The venue’s wired network point. The stream goes out here.'
    },
    nobreak: {
      name: '1 kVA UPS',
      desc: 'Passes power through and distributes four outlets. The engine validates the electrical path; real battery runtime is not simulated yet.'
    },
    'cam-ptz': {
      name: 'PTZ camera',
      desc: 'Robotic camera with pan, tilt and zoom. In this version it outputs SDI/HDMI; NDI and PoE are not simulated yet.'
    },
    'stagebox-analogico': {
      name: '8-channel analog stagebox',
      desc: 'Collects up to 8 microphones on stage and sends the channels to the mixer over a snake. Avoids running one XLR per microphone to the control room. In the game, the two outputs represent the snake groups.'
    },
    'ifb-tx': {
      name: 'IFB transmitter station',
      desc: 'Sends the program and talkback by radio to the presenter’s earpiece. Receives the program and the operator’s voice on XLR and transmits over RF.'
    },
    'tally-controller': {
      name: '4-camera tally controller',
      desc: 'Lights the red lamp on the camera that is on air. It is control communication, separate from video.'
    }
  },

  categories: {
    video: 'Video',
    computers: 'Computers',
    audio: 'Audio',
    network: 'Network',
    power: 'Power',
    support: 'Support and crew',
    lighting: 'Lighting',
    local: 'Venue'
  },

  chapters: {
    assistant: 'Assembly assistant',
    operator: 'Assembly operator',
    fundamentals: 'Fundamentals',
    smallProductions: 'Small productions',
    corporate: 'Social and corporate events',
    music: 'Music and entertainment',
    sports: 'Sports',
    television: 'Television'
  },

  phases: {
    'f1-forum': {
      title: 'Phase 1 · Conference with a keynote',
      client: 'City Chamber of Commerce',
      summary: 'A 3-hour event in an auditorium, streamed live over the internet. You build the entire production from scratch.',
      notes: [
        'The audience ambience (clapping, questions) must be in the stream.',
        'The venue has only 3 outlets and one wired internet point near the house mix.',
        'The client pays a flat $ 4,000 for the event. Setup cost includes equipment, cables and crew; whatever remains is the production company’s profit.'
      ],
      rundown: [
        ['00:00', 'Opening slate', 'A static graphic with the event name, played from the computer.'],
        ['00:01', 'Host enters', 'Opens the event walking across the stage with a wireless microphone.'],
        ['00:05', 'Intro video', 'A 2-minute institutional video.'],
        ['00:08', 'Keynote', 'The speaker talks at the podium with a microphone and shows PowerPoint slides from their laptop.'],
        ['00:08', '3 cameras', 'Wide shot, stage close-up and audience, cut live.'],
        ['02:50', 'Closing video', 'Sponsor video and end of stream.']
      ]
    }
  },

  errors: {
    wrong_type: 'Does not fit: {from} does not connect to {to}.',
    busy: 'That port is already in use.',
    missing_power: 'This device has no power. Connect its AC input to an outlet.',
    no_signal: 'No signal reached the destination. Check the cable path from the source.',
    phantom_required: 'This condenser microphone needs phantom power (+48 V) from the mixer or interface.',
    poe_required: 'This device needs PoE. Use a PoE switch or injector.',
    unknown: 'Unknown error ({code}).'
  }
};

export default en;
