import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  REPLAY_STATION_CONTRACT, REPLAY_SOURCE_ID, STATION_REPLAY_ACTIONS,
  DEFAULT_SPEEDS, createReplayStation, replayStationText, detectReplayStationLang
} from '../src/data/replay-station.js';

// A frente esportiva NÃO é dependência deste módulo. Quando as branches #59/#66
// estiverem presentes na árvore combinada, os testes reais abaixo são ativados;
// na branch isolada (base origin/main) eles simplesmente não existem.
let real = null;
try {
  const [replayMod, matchMod, bufferMod, constantsMod, camerasMod, eventsMod] = await Promise.all([
    import('../src/data/sports-engine-replay.js'),
    import('../src/data/sports-engine-match.js'),
    import('../src/data/sports-engine-buffer.js'),
    import('../src/data/sports-engine-constants.js'),
    import('../src/data/sports-engine-cameras.js'),
    import('../src/data/sports-engine-events.js')
  ]);
  real = {
    ReplayEngine: replayMod.ReplayEngine,
    Match: matchMod.Match,
    SnapshotRingBuffer: bufferMod.SnapshotRingBuffer,
    SNAPSHOT_STRIDE: constantsMod.SNAPSHOT_STRIDE,
    TICK_RATE: constantsMod.TICK_RATE,
    SPEEDS: constantsMod.SPEEDS,
    CAMERAS: camerasMod.CAMERAS,
    EventBus: eventsMod.EventBus
  };
} catch { /* frente de replay não instalada nesta árvore */ }

/* ---------- dupla de teste: ReplayEngine compatível, sem relógio nem DOM ---------- */
function fakeEngine({ withMatch = true } = {}) {
  const state = {
    selected: 'A',
    outputSource: 'live',
    outputCamera: 'cam-1',
    events: [],
    playlistItems: [],
    actions: { markedIn: false, markedOut: false, eventsCreated: 0 },
    players: {
      A: { id: 'A', mode: 'event', eventId: null, inTick: 100, outTick: 140, playhead: 100, cameraId: 'cam-1', speed: 1, playing: false },
      B: { id: 'B', mode: 'live', eventId: null, inTick: null, outTick: null, playhead: 0, cameraId: 'cam-1', speed: 1, playing: false }
    }
  };
  const get = (id) => state.players[id] || state.players.A;
  return {
    state,
    match: withMatch ? { tick: 120, matchId: 'm-fake', seed: 's' } : null,
    players: state.players,
    get selected() { return state.selected; },
    get outputSource() { return state.outputSource; },
    get outputCamera() { return state.outputCamera; },
    get actions() { return state.actions; },
    liveTick() { return withMatch ? 120 : 0; },
    select(id) { if (state.players[id]) state.selected = id; return get(id); },
    markIn(id, tick) { const p = get(id); p.inTick = tick; state.actions.markedIn = true; return p; },
    markOut(id, tick) { const p = get(id); p.outTick = Math.max(tick, p.inTick ?? tick); state.actions.markedOut = true; return p; },
    setCamera(id, cameraId) { get(id).cameraId = cameraId; return get(id); },
    setSpeed(id, speed) { get(id).speed = speed; return get(id); },
    jog(id, delta) { get(id).playhead += delta; return get(id); },
    play(id) { get(id).playing = true; return get(id); },
    pause(id) { get(id).playing = false; return get(id); },
    goLive(id) { const p = get(id); p.mode = 'live'; p.playing = false; p.eventId = null; return p; },
    onAir(source, cameraId) { state.outputSource = source; if (cameraId) get(source === 'live' ? 'A' : source).cameraId = cameraId; return source; },
    createEvent(id, options = {}) {
      const p = get(id);
      if (p.inTick == null || p.outTick == null || p.outTick <= p.inTick) return null;
      const event = {
        id: `clip-${state.events.length + 1}`,
        inTick: p.inTick, outTick: p.outTick, cameraId: p.cameraId,
        speed: p.speed, nameKey: options.nameKey || 'clip.default'
      };
      state.events.push(event);
      p.eventId = event.id;
      state.actions.eventsCreated += 1;
      return event;
    },
    addToPlaylist(id) {
      const p = get(id);
      if (!p.eventId) return null;
      const item = { id: p.eventId, inTick: p.inTick, outTick: p.outTick };
      state.playlistItems.push(item);
      return item;
    },
    snapshotFor() { return new Float32Array(147); },
    playlist: {
      list: () => [...state.playlistItems],
      add(item) { state.playlistItems.push(item); return item; },
      remove(id) { const i = state.playlistItems.findIndex((x) => x.id === id); if (i < 0) return false; state.playlistItems.splice(i, 1); return true; },
      move(id, index) { const i = state.playlistItems.findIndex((x) => x.id === id); if (i < 0) return false; state.playlistItems.splice(index, 0, state.playlistItems.splice(i, 1)[0]); return true; },
      clear() { state.playlistItems = []; return this; }
    }
  };
}

const benchSources = () => [
  { id: 'camera:u1', kind: 'camera', deviceUid: 'cam-1', label: 'Câmera 1', available: true, live: true },
  { id: 'camera:u2', kind: 'camera', deviceUid: 'cam-2', label: 'Câmera 2', available: true, live: true },
  { id: 'camera:u3', kind: 'camera', deviceUid: 'cam-3', label: 'Câmera 3', available: true, live: true }
];
const replaySetup = () => ({
  replay: { available: true, serverUid: 'rep-1', serverName: 'Servidor de replay', deviceType: 'servidor-replay' }
});
const stationFor = (engine, extra = {}) => createReplayStation({
  replay: engine,
  cameras: [{ id: 'cam-1' }, { id: 'cam-2' }, { id: 'cam-3' }],
  speeds: DEFAULT_SPEEDS,
  sources: benchSources(),
  setup: replaySetup(),
  ...extra
});

/* ---------- contrato e i18n ---------- */
test('contrato puro, ações adaptadas e i18n pt/en/es', () => {
  assert.equal(REPLAY_STATION_CONTRACT, 'onair.replay.station/1');
  for (const action of [
    'MarkIn', 'MarkOut', 'ClipCreate', 'CameraSelect', 'ReplaySpeed', 'Jog',
    'Shuttle', 'PlayerA', 'PlayerB', 'PlaylistAdd', 'ReplayLive'
  ]) assert.ok(STATION_REPLAY_ACTIONS.includes(action), action);
  assert.match(replayStationText('clipInvalid', null, 'pt'), /IN deve ser anterior/);
  assert.match(replayStationText('clipInvalid', null, 'en'), /IN must come before/);
  assert.match(replayStationText('clipInvalid', null, 'es'), /IN debe ser anterior/);
  assert.equal(replayStationText('inMarked', { n: 42 }, 'en'), 'IN marked at tick 42.');
  assert.equal(replayStationText('chaveInexistente'), '');
  assert.ok(['pt', 'en', 'es'].includes(detectReplayStationLang()));
});

/* ---------- positivos: IN/OUT, clipe, playlist ---------- */
test('mark IN/OUT, cria clipe e adiciona à playlist sem motor próprio', () => {
  const engine = fakeEngine();
  const station = stationFor(engine);
  const tickBefore = engine.match.tick;

  assert.equal(station.command('MarkIn', { tick: 100 }).ok, true);
  assert.equal(station.command('MarkOut', { tick: 140 }).ok, true);
  const clip = station.command('ClipCreate', { tick: 100 });
  assert.equal(clip.ok, true);
  assert.equal(clip.data.event.inTick, 100);
  assert.equal(clip.data.event.outTick, 140);
  assert.equal(engine.state.events.length, 1);
  assert.equal(engine.state.playlistItems.length, 1);
  assert.equal(station.command('PlaylistList').data.length, 1);
  assert.equal(engine.match.tick, tickBefore, 'a estação não avançou o relógio da partida');
});

test('ângulo, velocidade, jog/shuttle e players A/B', () => {
  const engine = fakeEngine();
  const station = stationFor(engine);
  assert.equal(station.command('CameraSelect', { cameraId: 'cam-3' }).ok, true);
  assert.equal(engine.state.players.A.cameraId, 'cam-3');
  assert.equal(station.command('ReplaySpeed', { speed: 0.5 }).ok, true);
  assert.equal(engine.state.players.A.speed, 0.5);
  assert.equal(station.command('Jog', { delta: 3 }).ok, true);
  assert.equal(engine.state.players.A.playhead, 103);
  assert.equal(station.command('Shuttle', { delta: 2, direction: 'back' }).ok, true);
  assert.equal(engine.state.players.A.playhead, 101);
  assert.equal(station.command('PlayerB').ok, true);
  assert.equal(station.status().selected, 'B');
  assert.equal(station.command('Player', { player: 'A' }).ok, true);
  assert.equal(station.status().selected, 'A');
});

test('entra no ar com o clipe e volta ao vivo', () => {
  const engine = fakeEngine();
  const station = stationFor(engine);
  engine.state.players.A.eventId = 'clip-1';
  assert.equal(station.command('ReplayPlay').ok, true);
  assert.equal(engine.state.outputSource, 'A');
  assert.equal(engine.state.players.A.playing, true);
  assert.equal(station.command('ReplayStop').ok, true);
  assert.equal(engine.state.players.A.playing, false);
  assert.equal(station.command('ReplayLive').ok, true);
  assert.equal(engine.state.outputSource, 'live');
  assert.equal(engine.state.players.A.mode, 'live');
});

test('fonte de replay derivada da bancada e da partida', () => {
  const engine = fakeEngine();
  const station = stationFor(engine);
  const list = station.sources();
  const clip = list.find((source) => source.id === REPLAY_SOURCE_ID);
  assert.ok(clip, 'a fonte existe quando há servidor, motor e partida');
  assert.equal(clip.kind, 'replay');
  assert.equal(clip.clipOf, 'camera:u1');
  assert.equal(clip.derivedFrom, 'match+bench');
  assert.equal(clip.fromMatch, true);
  assert.equal(clip.tick, 120);
  assert.equal(clip.deviceUid, 'rep-1');
  assert.equal(clip.deviceName, 'Servidor de replay');
  const status = station.status();
  assert.equal(status.available, true);
  assert.equal(status.replayInstalled, true);
  assert.equal(status.liveTick, 120);
  assert.equal(status.sourceCount, list.length);
});

test('comandos de estação são encaminhados no vocabulário do #66', () => {
  const station = stationFor(fakeEngine());
  assert.deepEqual(
    station.toStationCommand('MarkIn', { tick: 7 }),
    { via: REPLAY_STATION_CONTRACT, action: 'MarkIn', source: 'replay', type: 'replay:mark', marker: 'in', tick: 7 }
  );
  const play = station.toStationCommand('ReplayPlay');
  assert.equal(play.type, 'preview:set');
  assert.equal(play.sourceId, REPLAY_SOURCE_ID);
  assert.equal(play.then[0].type, 'cut');
  assert.equal(station.toStationCommand('ReplayLive').type, 'replay:return');
  assert.equal(station.toStationCommand('CameraSelect', { cameraId: 'cam-2' }).sourceId, 'camera:u2');
  assert.equal(station.toStationCommand('ReplaySpeed', { speed: 0.5 }), null, 'velocidade pertence ao motor');
  assert.equal(station.command('MarkIn', { tick: 7 }).stationCommand.type, 'replay:mark');
});

test('determinismo: nenhuma data, aleatoriedade, global ou estado mutável vazado', () => {
  const a = stationFor(fakeEngine());
  const b = stationFor(fakeEngine());
  assert.deepEqual(a.status(), b.status());
  const globalsBefore = new Set(Object.keys(globalThis));
  createReplayStation();
  assert.deepEqual(Object.keys(globalThis).filter((key) => !globalsBefore.has(key)), []);
  const list = a.sources();
  list.push({ id: 'inventada' });
  assert.equal(a.sources().some((source) => source.id === 'inventada'), false);
  assert.deepEqual(a.speeds(), DEFAULT_SPEEDS);
  assert.equal(a.setLang('es').lang, 'es');
  assert.equal(a.text('liveReturn'), 'Vuelta a en vivo.');
  assert.equal(a.setLang('xx').lang, 'es');
});

/* ---------- negativos ---------- */
test('sem replay: falha explicita, sem fonte sintética e sem comando de estação', () => {
  const station = createReplayStation({ sources: benchSources(), setup: replaySetup() });
  for (const action of ['MarkIn', 'MarkOut', 'ClipCreate', 'CameraSelect', 'ReplayPlay', 'ReplayLive']) {
    const result = station.command(action, { tick: 10, cameraId: 'cam-1' });
    assert.equal(result.ok, false, action);
    assert.equal(result.reason, 'unavailable', action);
  }
  assert.ok(station.text('unavailable'), 'mensagem traduzida existe');
  assert.equal(station.available, false);
  assert.equal(station.sources().some((source) => source.id === REPLAY_SOURCE_ID), false);
  assert.equal(station.command('ClipCreate').stationCommand, null);
  assert.equal(station.command('').reason, 'empty');
  assert.equal(station.command('Inexistente').reason, 'unknown');
});

test('sem partida: IN/OUT e clipe são recusados, ângulo continua disponível', () => {
  const station = stationFor(fakeEngine({ withMatch: false }));
  for (const action of ['MarkIn', 'MarkOut', 'ClipCreate']) {
    const result = station.command(action, { tick: 10 });
    assert.equal(result.ok, false, action);
    assert.equal(result.reason, 'matchMissing', action);
  }
  assert.equal(station.command('CameraSelect', { cameraId: 'cam-2' }).ok, true);
  assert.equal(station.status().hasMatch, false);
});

test('clipe inválido: IN/OUT invertido, ausente e sem evento emitido', () => {
  const engine = fakeEngine();
  const station = stationFor(engine);
  engine.state.players.A.inTick = 150;
  engine.state.players.A.outTick = 140;
  const inverted = station.command('ClipCreate');
  assert.equal(inverted.ok, false);
  assert.equal(inverted.reason, 'clipInvalid');
  engine.state.players.A.outTick = null;
  assert.equal(station.command('ClipCreate').reason, 'clipInvalid');
  assert.equal(engine.state.events.length, 0, 'nenhum evento foi emitido');
  assert.equal(engine.state.playlistItems.length, 0);
});

test('parâmetros inválidos: câmera, velocidade e player', () => {
  const station = stationFor(fakeEngine());
  assert.equal(station.command('CameraSelect', { cameraId: 'cam-99' }).reason, 'cameraInvalid');
  assert.equal(station.command('ReplaySpeed', { speed: 0.7 }).reason, 'speedInvalid');
  assert.equal(station.command('Player', { player: 'C' }).reason, 'playerInvalid');
  assert.equal(station.command('ReplayPlay').reason, 'clipMissing');
});

/* ---------- integração real quando #59 e #66 estiverem na árvore ---------- */
if (real) {
  test('integração real: ReplayEngine + Match + SnapshotRingBuffer', () => {
    const bus = new real.EventBus('m-integracao');
    const match = new real.Match({ seed: 'replay-station', bus });
    const buffer = new real.SnapshotRingBuffer({ stride: real.SNAPSHOT_STRIDE, seconds: 30, tickRate: real.TICK_RATE });
    for (let i = 0; i < 200; i += 1) {
      match.step();
      buffer.push(match.tick, match.snapshot());
    }
    const replay = new real.ReplayEngine({ match, buffer, bus });
    const station = stationFor(replay, { match, buffer, bus, cameras: real.CAMERAS, speeds: real.SPEEDS });
    const tickBefore = match.tick;
    const manualBefore = bus.events.filter((event) => event.type === 'MANUAL').length;

    assert.equal(station.command('MarkIn', { tick: 120 }).ok, true);
    assert.equal(station.command('MarkOut', { tick: 150 }).ok, true);
    const clip = station.command('ClipCreate', { tick: 120 });
    assert.equal(clip.ok, true);
    assert.equal(buffer.isPinned(clip.data.event.id), true);
    assert.equal(bus.events.filter((event) => event.type === 'MANUAL').length, manualBefore + 1);
    assert.equal(match.tick, tickBefore, 'nenhum relógio concorrente');

    assert.equal(station.command('ReplaySpeed', { speed: 0.5 }).ok, true);
    assert.equal(station.command('CameraSelect', { cameraId: 'cam-3' }).ok, true);
    assert.equal(station.command('Jog', { delta: 2 }).ok, true);
    assert.equal(station.command('PlayerB').ok, true);
    replay.prepare('B', clip.data.event);
    assert.equal(station.command('ReplayPlay', { player: 'B' }).ok, true);
    assert.equal(replay.outputSource, 'B');
    assert.equal(station.command('ReplayLive', { player: 'B' }).ok, true);
    assert.equal(replay.outputSource, 'live');
    assert.ok(station.sources().some((source) => source.id === REPLAY_SOURCE_ID && source.fromMatch));
  });
}

test('CameraSelect não cria fonte fantasma fora da bancada', () => {
  const station = stationFor(fakeEngine());
  const result = station.command('CameraSelect', { cameraId: 'cam-4' });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'cameraInvalid');
  assert.equal(station.toStationCommand('CameraSelect', { cameraId: 'cam-4' }), null);
  assert.equal(station.sources().some((source) => source.id === 'camera:cam-4'), false);
});
