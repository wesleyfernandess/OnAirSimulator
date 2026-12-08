// Ponte PURA entre o Instant Replay do Sports Engine 2D (#59) e o contrato de
// estações operacionais (#66). ReplayEngine, Match, buffer, bus, câmeras, fontes
// da bancada e a sessão são INJETADOS: este arquivo não importa nenhuma dessas
// frentes e não cria motor, relógio, event bus, DOM, áudio ou vídeo.
//
// Regras inegociáveis:
// - um único relógio: os ticks vêm de match.tick / replay.liveTick(), nunca Date.now;
// - um único evento: não existe EventBus novo, apenas o bus injetado é reutilizado;
// - o clipe é uma janela sobre snapshots da partida, não um vídeo sintético solto;
// - a fonte entregue ao switcher deriva de um equipamento real da bancada;
// - sem replay, sem partida ou sem servidor na bancada: falha explicita e traduzida.

export const REPLAY_STATION_CONTRACT = 'onair.replay.station/1';
export const REPLAY_SOURCE_ID = 'replay:clip';
export const DEFAULT_LANG = 'pt';
export const REPLAY_LANGS = Object.freeze(['pt', 'en', 'es']);

// Nomes canônicos das ações adaptadas (vocabulário de onair.replay.integration/1).
export const STATION_REPLAY_ACTIONS = Object.freeze([
  'CameraSelect', 'MarkIn', 'MarkOut', 'ClipCreate', 'ReplayPlay', 'ReplayStop',
  'ReplayLive', 'ReplaySpeed', 'Jog', 'Shuttle', 'PlayerA', 'PlayerB', 'Player',
  'PlaylistAdd', 'PlaylistList', 'PlaylistRemove', 'PlaylistMove', 'PlaylistClear',
  'Sources', 'Status', 'Cut', 'Mix', 'GraphicsShow', 'GraphicsHide'
]);

// Valores padrão só quando a frente não fornece os seus. Nenhum é usado para
// criar estado: servem apenas para validar a entrada injetada.
export const DEFAULT_SPEEDS = Object.freeze([0.1, 0.25, 0.5, 0.75, 1, 1.5, 2]);
export const DEFAULT_CAMERA_IDS = Object.freeze([
  'cam-1', 'cam-2', 'cam-3', 'cam-4', 'cam-5', 'cam-6', 'cam-7', 'cam-8'
]);

/* ---------- i18n (pt / en / es) ---------- */
export const REPLAY_STATION_TEXTS = Object.freeze({
  'empty': { pt: 'Ação vazia.', en: 'Empty action.', es: 'Acción vacía.' },
  'unknown': { pt: 'Ação sem handler de replay.', en: 'Action has no replay handler.', es: 'Acción sin handler de repetición.' },
  'unavailable': { pt: 'Replay indisponível nesta sessão.', en: 'Replay unavailable in this session.', es: 'Repetición no disponible en esta sesión.' },
  'unsupported': { pt: 'Esta frente de replay não implementa essa ação.', en: 'This replay front does not implement that action.', es: 'Esta frente de repetición no implementa esa acción.' },
  'matchMissing': { pt: 'Sem partida: marque IN/OUT apenas com o Sports Engine ativo.', en: 'No match: mark IN/OUT only with the Sports Engine active.', es: 'Sin partido: marque IN/OUT solo con el Sports Engine activo.' },
  'serverMissing': { pt: 'Servidor de replay não está na bancada.', en: 'No replay server on the bench.', es: 'No hay servidor de repetición en la bancada.' },
  'clipInvalid': { pt: 'Clip inválido: IN deve ser anterior ao OUT.', en: 'Invalid clip: IN must come before OUT.', es: 'Clip inválido: IN debe ser anterior a OUT.' },
  'clipMissing': { pt: 'Nenhum clipe preparado neste player.', en: 'No clip prepared on this player.', es: 'Ningún clip preparado en este reproductor.' },
  'clipCreated': { pt: 'Clip salvo no tick {n}.', en: 'Clip saved at tick {n}.', es: 'Clip guardado en el tick {n}.' },
  'clipOnAir': { pt: 'Clip no ar no player {player}.', en: 'Clip on air on player {player}.', es: 'Clip al aire en el reproductor {player}.' },
  'inMarked': { pt: 'IN marcado no tick {n}.', en: 'IN marked at tick {n}.', es: 'IN marcado en el tick {n}.' },
  'outMarked': { pt: 'OUT marcado no tick {n}.', en: 'OUT marked at tick {n}.', es: 'OUT marcado en el tick {n}.' },
  'cameraInvalid': { pt: 'Ângulo indisponível.', en: 'Angle unavailable.', es: 'Ángulo no disponible.' },
  'cameraSelected': { pt: 'Ângulo {camera} no player {player}.', en: 'Angle {camera} on player {player}.', es: 'Ángulo {camera} en el reproductor {player}.' },
  'speedInvalid': { pt: 'Velocidade indisponível.', en: 'Speed unavailable.', es: 'Velocidad no disponible.' },
  'speedSet': { pt: 'Velocidade {n}% no player {player}.', en: 'Speed {n}% on player {player}.', es: 'Velocidad {n}% en el reproductor {player}.' },
  'jogMoved': { pt: 'Passo de {n} quadro(s).', en: 'Moved {n} frame(s).', es: 'Avance de {n} fotograma(s).' },
  'playerInvalid': { pt: 'Player inválido (use A ou B).', en: 'Invalid player (use A or B).', es: 'Reproductor inválido (use A o B).' },
  'playerSelected': { pt: 'Player {player} selecionado.', en: 'Player {player} selected.', es: 'Reproductor {player} seleccionado.' },
  'paused': { pt: 'Reprodução pausada.', en: 'Playback paused.', es: 'Reproducción en pausa.' },
  'liveReturn': { pt: 'Volta ao vivo.', en: 'Back to live.', es: 'Vuelta a en vivo.' },
  'playlistAdded': { pt: 'Clipe adicionado à playlist.', en: 'Clip added to the playlist.', es: 'Clip añadido a la lista.' },
  'playlistList': { pt: '{n} clipe(s) na playlist.', en: '{n} clip(s) in the playlist.', es: '{n} clip(s) en la lista.' },
  'playlistRemoved': { pt: 'Clipe removido da playlist.', en: 'Clip removed from the playlist.', es: 'Clip quitado de la lista.' },
  'playlistCleared': { pt: 'Playlist limpa.', en: 'Playlist cleared.', es: 'Lista vacía.' },
  'sourceReady': { pt: 'Replay pronto para o switcher.', en: 'Replay ready for the switcher.', es: 'Repetición lista para el switcher.' },
  'stationOnly': { pt: 'Comando encaminhado à estação.', en: 'Command forwarded to the station.', es: 'Comando enviado a la estación.' },
  'readOnly': { pt: 'Leitura sem alteração de estado.', en: 'Read-only, no state change.', es: 'Solo lectura, sin cambio de estado.' }
});

export function replayStationText(key, vars, lang = DEFAULT_LANG) {
  const value = REPLAY_STATION_TEXTS[key];
  if (value == null) return '';
  const order = lang === 'es' ? ['es', 'en', 'pt'] : lang === 'en' ? ['en', 'pt', 'es'] : ['pt', 'en', 'es'];
  let text = '';
  for (const code of order) {
    if (typeof value[code] === 'string' && value[code]) { text = value[code]; break; }
  }
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => (
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  ));
}

// Apenas para a UI: nunca chamado automaticamente pelo factory (que é determinístico).
export function detectReplayStationLang() {
  try {
    const raw = String(globalThis.document?.documentElement?.lang
      || globalThis.localStorage?.getItem('onair-idioma-v1') || DEFAULT_LANG);
    const code = raw.toLowerCase().split('-')[0];
    if (REPLAY_LANGS.includes(code)) return code;
  } catch { /* armazenamento pode ser bloqueado */ }
  return DEFAULT_LANG;
}

/* ---------- auxiliares puros ---------- */
const asInt = (value) => {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : null;
};
const asNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
const asText = (value, fallback = '') => {
  const s = String(value ?? '').trim();
  return s || fallback;
};

const ACTION_ALIASES = Object.freeze({
  'markin': 'MarkIn', 'replay:markin': 'MarkIn', 'replay:mark': 'MarkIn',
  'markout': 'MarkOut', 'replay:markout': 'MarkOut',
  'clip': 'ClipCreate', 'clipcreate': 'ClipCreate', 'createclip': 'ClipCreate',
  'replayclip': 'ClipCreate', 'replay:clip': 'ClipCreate', 'createevent': 'ClipCreate',
  'cameraselect': 'CameraSelect', 'replay:camera': 'CameraSelect', 'setcamera': 'CameraSelect',
  'replayplay': 'ReplayPlay', 'replay:play': 'ReplayPlay', 'play': 'ReplayPlay',
  'replaystop': 'ReplayStop', 'replay:stop': 'ReplayStop', 'pause': 'ReplayStop',
  'replaylive': 'ReplayLive', 'replay:live': 'ReplayLive', 'golive': 'ReplayLive',
  'replayspeed': 'ReplaySpeed', 'replay:speed': 'ReplaySpeed', 'setspeed': 'ReplaySpeed',
  'replay:jog': 'Jog', 'jog': 'Jog', 'replay:shuttle': 'Shuttle', 'shuttle': 'Shuttle',
  'playera': 'PlayerA', 'replay:playera': 'PlayerA',
  'playerb': 'PlayerB', 'replay:playerb': 'PlayerB',
  'replay:player': 'Player', 'player': 'Player', 'selectplayer': 'Player',
  'playlistadd': 'PlaylistAdd', 'replay:playlist': 'PlaylistAdd', 'playlist:add': 'PlaylistAdd',
  'playlistlist': 'PlaylistList', 'playlist:list': 'PlaylistList',
  'playlistremove': 'PlaylistRemove', 'playlist:remove': 'PlaylistRemove',
  'playlistmove': 'PlaylistMove', 'playlist:move': 'PlaylistMove',
  'playlistclear': 'PlaylistClear', 'playlist:clear': 'PlaylistClear',
  'replay:sources': 'Sources', 'sources': 'Sources',
  'replay:status': 'Status', 'status': 'Status',
  'graphicshow': 'GraphicsShow', 'graphicshide': 'GraphicsHide'
});

/**
 * Cria a ponte de replay para as estações. Todos os argumentos são opcionais:
 * createReplayStation() funciona e responde "indisponível" sem nenhuma frente.
 *
 * @param {object} [options]
 * @param {object} [options.replay]       ReplayEngine (#59) ou objeto compatível.
 * @param {object} [options.match]        Match canônico (#59).
 * @param {object} [options.buffer]       SnapshotRingBuffer (#59).
 * @param {object} [options.bus]          EventBus já existente (não é criado aqui).
 * @param {Array}  [options.cameras]      CAMERAS (#59) ou descrições compatíveis.
 * @param {Array}  [options.speeds]       SPEEDS (#59); ausente usa DEFAULT_SPEEDS.
 * @param {Array}  [options.sources]      Fontes já derivadas da bancada (#66).
 * @param {object} [options.session]      Sessão de estação (#66), somente leitura.
 * @param {object} [options.setup]        benchSetup já calculado (#66), somente leitura.
 * @param {object} [options.adapter]      sports-adapter (#66), delegado quando existe.
 * @param {string} [options.lang]         pt | en | es (padrão: pt).
 */
export function createReplayStation(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  let lang = REPLAY_LANGS.includes(opts.lang) ? opts.lang : DEFAULT_LANG;

  const replay = opts.replay && typeof opts.replay === 'object' ? opts.replay : null;
  const hasEngine = Boolean(replay && (
    typeof replay.markIn === 'function' || typeof replay.command === 'function'
  ));
  const match = opts.match || replay?.match || null;
  const hasMatch = Boolean(match && Number.isFinite(Number(match.tick)));
  const buffer = opts.buffer || replay?.buffer || null;
  const bus = opts.bus || replay?.bus || match?.bus || null;
  const session = opts.session && typeof opts.session === 'object' ? opts.session : null;
  const setup = opts.setup || session?.setup || null;
  const adapter = opts.adapter && typeof opts.adapter.toStationCommand === 'function' ? opts.adapter : null;

  const cameras = Array.isArray(opts.cameras) ? opts.cameras : (Array.isArray(opts.CAMERAS) ? opts.CAMERAS : []);
  const cameraIds = cameras.length ? cameras.map((c) => c?.id).filter(Boolean) : DEFAULT_CAMERA_IDS;
  const speeds = Array.isArray(opts.speeds) && opts.speeds.length ? opts.speeds : DEFAULT_SPEEDS;

  const text = (key, vars) => replayStationText(key, vars, lang);
  const reply = (ok, key, extra = {}) => ({
    ok, key, vars: extra.vars || {}, reason: ok ? '' : key,
    action: extra.action || null, player: extra.player || null,
    tick: extra.tick ?? null, data: extra.data ?? null,
    stationCommand: extra.stationCommand ?? null
  });
  const call = (name, ...args) => {
    const fn = replay?.[name];
    return typeof fn === 'function' ? fn.apply(replay, args) : null;
  };
  const playerId = (payload) => {
    const id = asText(payload?.player, '').toUpperCase();
    return id === 'A' || id === 'B' ? id : (replay?.selected === 'B' ? 'B' : 'A');
  };
  const getPlayer = (id) => (replay?.players?.[id] || call('get', id) || null);
  const tickNow = (payload) => {
    const explicit = asInt(payload?.tick);
    if (explicit != null) return explicit;
    const fromMatch = asInt(match?.tick);
    if (fromMatch != null) return fromMatch;
    return asInt(call('liveTick'));
  };
  const requireEngine = (action) => (
    hasEngine ? null : reply(false, 'unavailable', { action })
  );
  const requireMatch = (action) => {
    if (hasMatch) return null;
    return reply(false, 'matchMissing', { action });
  };

  function benchSources() {
    const raw = Array.isArray(opts.sources)
      ? opts.sources
      : (Array.isArray(session?.sources) ? session.sources : []);
    return raw.filter((source) => source && typeof source === 'object').map((source) => ({ ...source }));
  }

  function replayServer() {
    const flag = setup?.replay || session?.setup?.replay || null;
    const list = benchSources();
    const activeClip = list.find((source) => source.id === REPLAY_SOURCE_ID && source.available !== false);
    const available = Boolean(flag?.available || activeClip);
    return {
      available,
      serverUid: asText(flag?.serverUid, activeClip?.deviceUid || ''),
      serverName: asText(flag?.serverName, activeClip?.deviceName || 'Servidor de replay'),
      deviceType: asText(flag?.deviceType, activeClip?.deviceType || 'servidor-replay')
    };
  }

  // Nenhuma fonte é inventada: a fonte de replay só aparece quando há servidor
  // ativo na bancada, motor injetado E partida com snapshots. Ela aponta para a
  // origem real da bancada e para o tick da partida — nunca para um vídeo solto.
  function sources() {
    const list = benchSources();
    const server = replayServer();
    const origin = list.find((source) => source.kind === 'camera' && source.available !== false)
      || list.find((source) => source.available !== false) || null;
    if (!server.available || !hasEngine || !hasMatch || !origin) return list;
    const tick = tickNow({});
    const current = getPlayer(replay?.selected || 'A');
    const existing = list.find((source) => source.id === REPLAY_SOURCE_ID) || null;
    const source = {
      ...(existing || {}),
      id: REPLAY_SOURCE_ID,
      kind: 'replay',
      label: existing?.label || `Replay · ${origin.label || origin.id}`,
      deviceUid: server.serverUid || existing?.deviceUid || origin.deviceUid || '',
      deviceType: server.deviceType,
      deviceName: server.serverName,
      available: true,
      live: false,
      ptz: false,
      synthetic: true,
      clipOf: existing?.clipOf || origin.id,
      derivedFrom: 'match+bench',
      fromMatch: true,
      matchId: asText(match.matchId, null),
      tick,
      cameraId: asText(current?.cameraId, 'cam-1'),
      reason: ''
    };
    const index = list.findIndex((item) => item.id === REPLAY_SOURCE_ID);
    if (index >= 0) list[index] = source; else list.push(source);
    return list;
  }

  function stationsFor(action, payload) {
    if (adapter) {
      try {
        return adapter.toStationCommand(action, payload, {
          sessionId: session?.id, matchId: match?.matchId, seed: match?.seed
        });
      } catch { return null; }
    }
    const data = payload && typeof payload === 'object' ? payload : {};
    const station = (type, extra = {}) => ({
      via: REPLAY_STATION_CONTRACT, action, source: 'replay', type, ...extra
    });
    switch (action) {
      case 'MarkIn':
        return station('replay:mark', { marker: 'in', tick: asInt(data.tick) ?? 0 });
      case 'MarkOut':
        return station('replay:mark', { marker: 'out', tick: asInt(data.tick) ?? 0 });
      case 'ReplayPlay':
        return station('preview:set', {
          sourceId: REPLAY_SOURCE_ID,
          then: [station('cut')]
        });
      case 'ReplayStop':
      case 'ReplayLive':
        return station('replay:return');
      case 'CameraSelect': {
        const id = asText(data.cameraId);
        if (!cameraIds.includes(id)) return null;
        const fromBench = benchSources().find((s) => s.kind === 'camera' && s.deviceUid === id && s.available !== false);
        if (!fromBench) return null;
        return station('preview:set', { sourceId: fromBench.id });
      }
      case 'Cut': return station('cut');
      case 'Mix': return station('take', { mixMs: Math.max(0, Math.round(asNumber(data.ms) ?? 500)) });
      case 'GraphicsHide': return station('gc:out');
      case 'GraphicsShow': {
        const fields = Object.keys(data).filter((key) => key !== 'template' && data[key] != null);
        if (!fields.length) return null;
        return station('gc:in', { template: asText(data.template, 'lowerThird'), fields });
      }
      // ReplaySpeed, Jog, Shuttle, PlayerA/B e playlist pertencem ao motor:
      // a estação não tem handler equivalente (ver onair.replay.integration/1).
      default:
        return null;
    }
  }

  const handlers = {
    Sources: (action) => reply(true, 'readOnly', { action, data: sources() }),
    Status: (action) => reply(true, 'readOnly', { action, data: status() }),

    MarkIn: (action, payload) => {
      const missing = requireEngine(action) || requireMatch(action);
      if (missing) return missing;
      const id = playerId(payload);
      const tick = tickNow(payload);
      const player = call('markIn', id, tick);
      if (!player) return reply(false, 'unsupported', { action, player: id, tick });
      return reply(true, 'inMarked', { action, player: id, tick, vars: { n: player.inTick ?? tick } });
    },

    MarkOut: (action, payload) => {
      const missing = requireEngine(action) || requireMatch(action);
      if (missing) return missing;
      const id = playerId(payload);
      const tick = tickNow(payload);
      const player = call('markOut', id, tick);
      if (!player) return reply(false, 'unsupported', { action, player: id, tick });
      return reply(true, 'outMarked', { action, player: id, tick, vars: { n: player.outTick ?? tick } });
    },

    ClipCreate: (action, payload) => {
      const missing = requireEngine(action) || requireMatch(action);
      if (missing) return missing;
      const id = playerId(payload);
      const current = getPlayer(id);
      const inTick = asInt(payload.inTick) ?? asInt(current?.inTick);
      const outTick = asInt(payload.outTick) ?? asInt(current?.outTick);
      if (inTick == null || outTick == null || outTick <= inTick) {
        return reply(false, 'clipInvalid', { action, player: id, tick: inTick });
      }
      const event = call('createEvent', id, {
        nameKey: asText(payload.nameKey, 'clip.default'),
        name: payload.name ?? null,
        notes: asText(payload.notes)
      });
      if (!event) return reply(false, 'clipInvalid', { action, player: id, tick: inTick });
      let item = null;
      if (payload.playlist !== false) item = call('addToPlaylist', id);
      return reply(true, 'clipCreated', {
        action, player: id, tick: inTick, vars: { n: event.id || inTick },
        data: { event, clip: { id: event.id, inTick, outTick, cameraId: current?.cameraId || 'cam-1' }, playlistItem: item }
      });
    },

    CameraSelect: (action, payload) => {
      const missing = requireEngine(action);
      if (missing) return missing;
      const id = playerId(payload);
      const cameraId = asText(payload?.cameraId);
      const benchCamera = sources().find((s) => s.kind === 'camera' && s.deviceUid === cameraId && s.available !== false);
      if (!benchCamera || !cameraIds.includes(cameraId)) return reply(false, 'cameraInvalid', { action, player: id });
      const player = call('setCamera', id, cameraId);
      if (!player) return reply(false, 'cameraInvalid', { action, player: id });
      return reply(true, 'cameraSelected', { action, player: id, vars: { camera: cameraId, player: id } });
    },

    ReplaySpeed: (action, payload) => {
      const missing = requireEngine(action);
      if (missing) return missing;
      const id = playerId(payload);
      const speed = asNumber(payload?.speed);
      if (speed == null || !speeds.some((value) => Number(value) === speed)) {
        return reply(false, 'speedInvalid', { action, player: id });
      }
      const player = call('setSpeed', id, speed);
      if (!player) return reply(false, 'speedInvalid', { action, player: id });
      return reply(true, 'speedSet', {
        action, player: id, vars: { n: Math.round(speed * 100), player: id }
      });
    },

    Jog: (action, payload) => jogStep(action, payload),
    Shuttle: (action, payload) => jogStep(action, payload),

    Player: (action, payload) => selectPlayer(action, asText(payload?.player).toUpperCase()),
    PlayerA: (action) => selectPlayer(action, 'A'),
    PlayerB: (action) => selectPlayer(action, 'B'),

    ReplayPlay: (action, payload) => {
      const missing = requireEngine(action);
      if (missing) return missing;
      const id = playerId(payload);
      const current = getPlayer(id);
      if (current && (current.mode !== 'event' || !current.eventId) && !payload?.force) {
        return reply(false, 'clipMissing', { action, player: id });
      }
      call('play', id);
      call('onAir', id);
      return reply(true, 'clipOnAir', { action, player: id, vars: { player: id } });
    },

    ReplayStop: (action, payload) => {
      const missing = requireEngine(action);
      if (missing) return missing;
      const id = playerId(payload);
      call('pause', id);
      return reply(true, 'paused', { action, player: id });
    },

    ReplayLive: (action, payload) => {
      const missing = requireEngine(action);
      if (missing) return missing;
      const id = playerId(payload);
      call('goLive', id);
      call('onAir', 'live');
      return reply(true, 'liveReturn', { action, player: id });
    },

    PlaylistAdd: (action, payload) => {
      const missing = requireEngine(action);
      if (missing) return missing;
      const id = playerId(payload);
      const item = call('addToPlaylist', id);
      if (!item) return reply(false, 'clipMissing', { action, player: id });
      return reply(true, 'playlistAdded', { action, player: id, data: item });
    },

    PlaylistList: (action) => {
      const list = replay?.playlist?.list ? replay.playlist.list() : [];
      return reply(true, 'playlistList', { action, vars: { n: list.length }, data: list });
    },

    PlaylistRemove: (action, payload) => {
      const playlist = replay?.playlist;
      const id = asText(payload?.id);
      const ok = Boolean(id && typeof playlist?.remove === 'function' && playlist.remove(id));
      return reply(ok, ok ? 'playlistRemoved' : 'clipMissing', { action, data: id });
    },

    PlaylistMove: (action, payload) => {
      const playlist = replay?.playlist;
      const id = asText(payload?.id);
      const index = asInt(payload?.index) ?? 0;
      const ok = Boolean(id && typeof playlist?.move === 'function' && playlist.move(id, index));
      return reply(ok, ok ? 'playlistAdded' : 'clipMissing', { action, data: { id, index } });
    },

    PlaylistClear: (action) => {
      const playlist = replay?.playlist;
      const ok = typeof playlist?.clear === 'function' && Boolean(playlist.clear());
      return reply(ok, ok ? 'playlistCleared' : 'unsupported', { action });
    },

    Cut: (action) => reply(true, 'stationOnly', { action }),
    Mix: (action) => reply(true, 'stationOnly', { action }),
    GraphicsShow: (action) => reply(true, 'stationOnly', { action }),
    GraphicsHide: (action) => reply(true, 'stationOnly', { action })
  };

  function jogStep(action, payload) {
    const missing = requireEngine(action);
    if (missing) return missing;
    const id = playerId(payload);
    const delta = asInt(payload?.delta ?? payload?.frames ?? 1) ?? 1;
    const signed = payload?.direction === 'back' || payload?.reverse ? -delta : delta;
    const player = call('jog', id, signed);
    if (!player) return reply(false, 'unsupported', { action, player: id });
    return reply(true, 'jogMoved', { action, player: id, vars: { n: signed } });
  }

  function selectPlayer(action, id) {
    const missing = requireEngine(action);
    if (missing) return missing;
    if (id !== 'A' && id !== 'B') return reply(false, 'playerInvalid', { action });
    call('select', id);
    return reply(true, 'playerSelected', { action, player: id, vars: { player: id } });
  }

  // Um único ponto de entrada. O reply carrega o comando pronto para
  // dispatch() da sessão (#66), quando existir equivalente na estação.
  function command(action, payload = {}) {
    const raw = asText(action);
    if (!raw) return reply(false, 'empty', { action: raw });
    const name = ACTION_ALIASES[raw.toLowerCase()] || raw;
    const handler = handlers[name];
    if (!handler) return reply(false, 'unknown', { action: raw });
    const result = handler(name, payload && typeof payload === 'object' ? payload : {});
    result.stationCommand = stationsFor(name, payload);
    return result;
  }

  function status() {
    const current = getPlayer(replay?.selected || 'A');
    const tick = tickNow({});
    return {
      contract: REPLAY_STATION_CONTRACT,
      lang,
      available: hasEngine,
      replayInstalled: replayServer().available,
      hasMatch,
      selected: asText(replay?.selected, 'A'),
      outputSource: asText(replay?.outputSource, 'live'),
      outputCamera: asText(replay?.outputCamera, null),
      liveTick: hasMatch ? asInt(match.tick) : null,
      snapshotTick: tick,
      snapshotAvailable: Boolean(buffer && typeof buffer.has === 'function' && tick != null && buffer.has(tick)),
      sourceCount: sources().length,
      clip: current?.eventId ? {
        eventId: current.eventId, inTick: current.inTick ?? null,
        outTick: current.outTick ?? null, cameraId: current.cameraId || 'cam-1'
      } : null,
      actions: replay?.actions && typeof replay.actions === 'object' ? { ...replay.actions } : null
    };
  }

  return {
    contract: REPLAY_STATION_CONTRACT,
    get available() { return hasEngine; },
    get hasMatch() { return hasMatch; },
    get lang() { return lang; },
    setLang(next) { if (REPLAY_LANGS.includes(next)) lang = next; return this; },
    text,
    command,
    sources,
    status,
    cameras: () => (cameras.length ? cameras.map((camera) => ({ ...camera })) : cameraIds.map((id) => ({ id }))),
    speeds: () => [...speeds],
    toStationCommand: stationsFor,
    // Leitura: nunca cria snapshot nem avança relógio.
    snapshot: () => (typeof replay?.snapshotFor === 'function' ? replay.snapshotFor(replay.selected || 'A') : null)
  };
}

export default createReplayStation;
