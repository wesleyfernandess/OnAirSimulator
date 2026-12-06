// Integração/auditoria da frente de replay: contrato puro, host honesto e
// adaptação para as estações existentes. Sem DOM real, sem motor esportivo e sem
// duplicação de partida. Executar: node --test tests/replay-host.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BRIEFINGS } from '../src/data/briefings.js';
import {
  REPLAY_CONTRACT, REPLAY_FRONT_PATH, REPLAY_PR_URL, REPLAY_EVENT_TYPES,
  REPLAY_BRANCH_ACTIONS, STATION_ONLY_ACTIONS, REPLAY_ACTIONS, CAMERA_CONTRACT,
  sessionNonce, replayTimecode, normalizeReplayEvent, matchClock,
  cameraSourcesFromMatch, replayMarkers, toStationCommand
} from '../src/data/sports-adapter.js';
import {
  HOST_CONTRACT, HOST_STATUS, ABSENT_MESSAGE,
  probeReplayFront, replayHostView, renderReplayHost, mountReplayHost, applyReplayAction
} from '../src/ui/replay-host.js';
import { createStationSession } from '../src/ui/operation-stations.js';

const ADAPTER_FILE = new URL('../src/data/sports-adapter.js', import.meta.url);
const HOST_FILE = new URL('../src/ui/replay-host.js', import.meta.url);

function fakeDocument() {
  return {
    createElement(tag) {
      return {
        tag, className: '', textContent: '', attrs: {}, children: [],
        setAttribute(key, value) { this.attrs[key] = String(value); },
        appendChild(child) { this.children.push(child); return child; }
      };
    }
  };
}

function fakeMount() {
  return {
    children: [],
    replaceChildren() { this.children = []; },
    appendChild(child) { this.children.push(child); return child; }
  };
}

function okResponse(body) {
  return { ok: true, status: 200, text: async () => body };
}

const goal = {
  id: 'event-003', matchId: 'match-onair-2026', type: 'GOAL', tick: 80,
  timestampMs: 2666.66, teamId: 'blue', playerId: 'blue-11',
  position: { x: 52.5, y: 1.1, z: 0.2 }, score: { blue: 1, orange: 0 },
  period: 1, source: 'engine'
};

const manual = {
  id: 'event-004', type: 'MANUAL', tick: 140, inTick: 120, outTick: 170,
  name: 'Defesa', cameraId: 'cam-3', speed: 0.5, source: 'operator'
};

const context = { seed: 'onair-2026', sessionId: 'qa-replay', matchId: goal.matchId };

function fullBench() {
  const spec = [
    'cam-fixa', 'cam-ptz-ndi', 'notebook', 'mic-fio', 'mic-sf', 'mesa-som',
    'gerador-caracteres', 'servidor-replay', 'pc-encoder', 'gravador-2ch',
    'modem-4g', 'tally-controller'
  ];
  const ac = new Set([
    'cam-fixa', 'cam-ptz-ndi', 'notebook', 'mesa-som', 'gerador-caracteres',
    'servidor-replay', 'pc-encoder', 'gravador-2ch', 'modem-4g', 'tally-controller'
  ]);
  const devices = [], cables = [], counts = {};
  let sockets = 0;
  for (const type of spec) {
    counts[type] = (counts[type] || 0) + 1;
    const uid = `${type}#${counts[type]}`;
    devices.push({ uid, type, x: 0, y: 0 });
    if (type === 'mic-sf') {
      const battery = `pilhas#${(counts.pilhas = (counts.pilhas || 0) + 1)}`;
      devices.push({ uid: battery, type: 'pilhas', x: 0, y: 0 });
      cables.push({ id: `bat-${uid}`, from: { uid: battery, port: 'out-pilha-1' },
        to: { uid, port: 'in-pilha-1' }, type: 'pilha' });
    }
    if (ac.has(type)) {
      if (sockets % 3 === 0) devices.push({ uid: `local-tomada#${sockets / 3 + 1}`, type: 'local-tomada', x: 0, y: 0 });
      cables.push({ id: `ac-${uid}`, from: { uid: `local-tomada#${Math.floor(sockets / 3) + 1}`, port: `out-ac-${sockets % 3 + 1}` },
        to: { uid, port: 'in-ac-1' }, type: 'ac' });
      sockets += 1;
    }
  }
  return { devices, cables };
}

test('contrato: versão única, nove tipos de evento, 15 ações da frente e quatro ações só de estação', () => {
  assert.equal(REPLAY_CONTRACT, 'onair.replay.integration/1');
  assert.equal(HOST_CONTRACT, 'onair.replay.host/1');
  assert.equal(REPLAY_EVENT_TYPES.length, 9);
  assert.equal(REPLAY_BRANCH_ACTIONS.length, 15);
  assert.deepEqual(STATION_ONLY_ACTIONS, ['AudioMute', 'AudioFader', 'StreamFault', 'StreamRecover']);
  assert.equal(REPLAY_ACTIONS.length, 19);
  assert.equal(CAMERA_CONTRACT.length, 4);
  assert.deepEqual(CAMERA_CONTRACT.map((camera) => camera.id), ['cam-1', 'cam-2', 'cam-3', 'cam-4']);
  assert.equal(REPLAY_FRONT_PATH, 'simulador-replay/index.html');
  assert.match(REPLAY_PR_URL, /pull\/33$/);
});

test('host: estados produzem badges e mensagens distintas e rótulo honesto', () => {
  const statuses = Object.values(HOST_STATUS);
  const views = statuses.map((status) => replayHostView(status, { prUrl: REPLAY_PR_URL, frontUrl: 'http://127.0.0.1:9999/' }));
  assert.equal(views.length, statuses.length);
  assert.equal(new Set(views.map((v) => v.badge)).size, views.length);
  assert.ok(views.every((v) => typeof v.message === 'string' && v.message.length > 10));
  assert.ok(views.every((v) => v.contract === HOST_CONTRACT));
  assert.ok(views.some((v) => /branch|sess|replay/i.test(v.message)));
});

test('auditabilidade: adaptador e host não importam nem reimplementam o motor esportivo', () => {
  const codeOnly = (file) => readFileSync(file, 'utf8')
    .split('\n').filter((line) => !line.trim().startsWith('//')).join('\n');
  for (const source of [codeOnly(ADAPTER_FILE), codeOnly(HOST_FILE)]) {
    assert.doesNotMatch(source, /Math\.random|Date\.now|new Match|ReplayEngine|simulador-replay\/src/);
  }
  assert.doesNotMatch(codeOnly(ADAPTER_FILE), /^\s*import\s/m);
  assert.match(codeOnly(HOST_FILE), /from '\.\/operation-stations\.js'/);
});

test('nonce de sessão: determinístico, isolado por sessão e com pass-through explicito', () => {
  assert.equal(sessionNonce(context), sessionNonce({ ...context }));
  assert.notEqual(sessionNonce(context), sessionNonce({ ...context, sessionId: 'outra-sessao' }));
  assert.notEqual(sessionNonce({ seed: 'a' }), sessionNonce({ seed: 'b' }));
  assert.equal(sessionNonce({ nonce: 'rn-custom' }), 'rn-custom');
  assert.match(sessionNonce(context), /^rn-[0-9a-f]{8}$/);
});

test('evento: GOAL canônico é normalizado sem perder tick, posição, placar e nonce', () => {
  const event = normalizeReplayEvent(goal, context);
  assert.equal(event.contract, REPLAY_CONTRACT);
  assert.equal(event.nonce, sessionNonce(context));
  assert.equal(event.type, 'GOAL');
  assert.equal(event.tick, 80);
  assert.equal(event.timestampMs, 2667);
  assert.deepEqual(event.position, { x: 52.5, y: 1.1, z: 0.2 });
  assert.deepEqual(event.score, { blue: 1, orange: 0 });
  assert.equal(event.playerId, 'blue-11');
  assert.equal(event.id, 'event-003');
  assert.equal(event.inTick, null);
});

test('evento: determinismo, pureza e nonce distinto entre sessões', () => {
  const frozen = JSON.stringify(goal);
  const first = normalizeReplayEvent(goal, context);
  const second = normalizeReplayEvent(goal, context);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(goal), frozen, 'entrada não é mutada');
  const other = normalizeReplayEvent(goal, { ...context, sessionId: 'b' });
  assert.notEqual(other.nonce, first.nonce);
  assert.equal(other.tick, first.tick);
  assert.equal(normalizeReplayEvent({ type: 'goal', tick: 1 }, context).type, 'GOAL');
});

test('evento: entradas inválidas viram null, sem exceção', () => {
  assert.equal(normalizeReplayEvent(null, context), null);
  assert.equal(normalizeReplayEvent('GOAL', context), null);
  assert.equal(normalizeReplayEvent([goal], context), null);
  assert.equal(normalizeReplayEvent({ type: 'PENALTY', tick: 1 }, context), null);
  assert.equal(normalizeReplayEvent({}, context), null);
});

test('câmeras: quatro fontes derivadas, indisponíveis quando a frente não está integrada', () => {
  const sources = cameraSourcesFromMatch({}, context);
  assert.equal(sources.length, 4);
  assert.deepEqual(sources.map((source) => source.cameraId), ['cam-1', 'cam-2', 'cam-3', 'cam-4']);
  assert.deepEqual(sources.map((source) => source.id),
    ['camera:cam-1', 'camera:cam-2', 'camera:cam-3', 'camera:cam-4']);
  assert.ok(sources.every((source) => source.available === false && source.live === false));
  assert.ok(sources.every((source) => source.reason === ABSENT_MESSAGE));
  assert.deepEqual(sources, cameraSourcesFromMatch({}, context), 'determinístico');
});

test('câmeras: estado da partida gera quatro fontes disponíveis sem criar outra partida', () => {
  const match = {
    tick: 10,
    cameras: CAMERA_CONTRACT.map((camera, index) => ({ ...camera, fov: camera.fov + index }))
  };
  const sources = cameraSourcesFromMatch(match, context);
  assert.equal(sources.length, 4);
  assert.ok(sources.every((source) => source.available === true));
  assert.deepEqual(sources.map((source) => source.fov), [34, 55, 56, 61]);
  assert.equal(new Set(sources.map((source) => source.label)).size, 4);
  assert.ok(sources.every((source) => !('players' in source) && !('ball' in source) && !('score' in source)));
  assert.deepEqual(match.cameras.length, 4, 'estado de entrada preservado');
});

test('marcadores: GOAL ganha janela determinística e MANUAL preserva IN/OUT exatos', () => {
  const markers = replayMarkers([goal, manual], context);
  assert.equal(markers.length, 2);
  const [first, second] = markers;
  assert.equal(first.eventId, 'event-003');
  assert.equal(first.in.tick, 0, '80 ticks - 90 ticks de pre-roll = 0');
  assert.equal(first.out.tick, 140, '80 + 60 ticks de post-roll');
  assert.equal(first.frames, 140);
  assert.equal(first.in.timecode, '00:00:00');
  assert.equal(first.out.timecode, '00:04:20');
  assert.equal(second.eventId, 'event-004');
  assert.equal(second.in.tick, 120);
  assert.equal(second.out.tick, 170);
  assert.equal(second.durationMs, Math.round(50 * (1000 / 30)));
  assert.equal(second.cameraId, 'cam-3');
  assert.equal(second.speed, 0.5);
  assert.deepEqual(markers, replayMarkers([goal, manual], context));
});

test('marcadores: inválidos são ignorados, ids repetidos não duplicam e janela é configurável', () => {
  const markers = replayMarkers([null, { type: 'ERRO' }, goal, { ...goal }, manual], context);
  assert.equal(markers.length, 2);
  const custom = replayMarkers([goal], { ...context, preRollSeconds: 1, postRollSeconds: 1 });
  assert.equal(custom[0].in.tick, 50);
  assert.equal(custom[0].out.tick, 110);
  const narrow = replayMarkers([goal], { ...context, preRollSeconds: 0, postRollSeconds: 0 });
  assert.equal(narrow[0].out.tick, narrow[0].in.tick + 1, 'intervalo nunca fica vazio');
});

test('relógio: tick, clockMs, timecode, período, estado e placar compartilhados', () => {
  const clock = matchClock({ tick: 80, clockMs: 2666.66, period: 2, state: 'goal', score: { blue: 1, orange: 0 } }, context);
  assert.equal(clock.tick, 80);
  assert.equal(clock.elapsedMs, 2667);
  assert.equal(clock.timecode, '00:02:20');
  assert.equal(clock.period, 2);
  assert.equal(clock.state, 'goal');
  assert.deepEqual(clock.score, { blue: 1, orange: 0 });
  assert.equal(clock.nonce, sessionNonce(context));
  assert.deepEqual(clock, matchClock({ tick: 80, clockMs: 2666.66, period: 2, state: 'goal', score: { blue: 1, orange: 0 } }, context));
  assert.equal(replayTimecode(30), '00:01:00');
  const fromStation = matchClock({ tick: 90, clock: { elapsed: 3100 } }, context);
  assert.equal(fromStation.elapsedMs, 3100);
  assert.equal(fromStation.tick, 90);
});

test('comandos: câmera, corte, replay e mix viram eventos das estações com nonce', () => {
  const camera = toStationCommand('CameraSelect', { cameraId: 'cam-3' }, context);
  assert.equal(camera.type, 'preview:set');
  assert.equal(camera.sourceId, 'camera:cam-3');
  assert.equal(camera.nonce, sessionNonce(context));
  assert.equal(camera.source, 'replay');
  assert.deepEqual(toStationCommand('Cut', {}, context).type, 'cut');
  assert.equal(toStationCommand('Mix', { ms: 700 }, context).mixMs, 700);
  assert.equal(toStationCommand('MarkIn', { tick: 80 }, context).marker, 'in');
  assert.equal(toStationCommand('MarkOut', { tick: 170 }, context).marker, 'out');
  const play = toStationCommand('ReplayPlay', {}, context);
  assert.equal(play.type, 'preview:set');
  assert.equal(play.then[0].type, 'cut');
  assert.equal(toStationCommand('ReplayLive', {}, context).type, 'replay:return');
  assert.equal(toStationCommand('ReplayStop', {}, context).type, 'replay:return');
});

test('comandos: GC é adaptado como sequência de eventos já existentes', () => {
  const command = toStationCommand('GraphicsShow', { home: 'Azul', away: 'Laranja', score: '2 x 1' }, context);
  assert.equal(command.type, 'gc:template');
  assert.equal(command.template, 'placar');
  assert.deepEqual(command.then.map((step) => step.type), ['gc:field', 'gc:field', 'gc:field', 'gc:in']);
  assert.deepEqual(command.then.slice(0, -1).map((step) => step.field), ['home', 'away', 'score']);
  assert.equal(command.then.at(-1).type, 'gc:in');
  const lower = toStationCommand('GraphicsShow', { name: 'Marina', role: 'Apresentadora' }, context);
  assert.equal(lower.template, 'lowerThird');
  assert.equal(toStationCommand('GraphicsHide', {}, context).type, 'gc:out');
  assert.equal(toStationCommand('GraphicsShow', {}, context), null);
});

test('comandos: áudio e streaming apenas despacham eventos das estações', () => {
  const mute = toStationCommand('AudioMute', { channelId: 'mic:1' }, context);
  assert.equal(mute.type, 'audio:mute');
  assert.equal(mute.channelId, 'mic:1');
  assert.equal(toStationCommand('AudioFader', { channelId: 'mic:1', value: 12 }, context).value, 12);
  assert.equal(toStationCommand('StreamFault', { fault: 'dropped' }, context).type, 'stream:fault');
  assert.equal(toStationCommand('StreamRecover', { action: 'lower-bitrate' }, context).type, 'stream:recover');
  assert.ok(STATION_ONLY_ACTIONS.every((action) => toStationCommand(action, {}, context) === null),
    'sem argumentos não há comando inventado');
});

test('comandos: ações do motor puro não têm equivalente nas estações', () => {
  for (const action of ['ReplaySpeed', 'Jog', 'Shuttle', 'PlayerA', 'PlayerB', 'Desconhecida']) {
    assert.equal(toStationCommand(action, { speed: 0.5, delta: 1 }, context), null, action);
  }
});

test('host: ausência é honesta, com mensagem exata e link do PR #33', () => {
  const view = replayHostView(HOST_STATUS.ABSENT, { nonceContext: context });
  assert.equal(view.status, 'absent');
  assert.equal(view.integrated, false);
  assert.equal(view.message, ABSENT_MESSAGE);
  assert.equal(view.link.href, REPLAY_PR_URL);
  assert.equal(view.link.rel, 'noopener noreferrer');
  assert.equal(view.frontLink, null);
});

test('host: presença local detectada ainda NÃO afirma integração ativa', () => {
  const view = replayHostView(HOST_STATUS.AVAILABLE, {
    frontUrl: 'http://127.0.0.1:8199/simulador-replay/index.html',
    nonceContext: context
  });
  assert.equal(view.status, 'available');
  assert.equal(view.integrated, false);
  assert.match(view.message, /integração real ainda depende/i);
  assert.equal(view.frontLink.href, 'http://127.0.0.1:8199/simulador-replay/index.html');
  assert.equal(view.link.href, REPLAY_PR_URL);
});

test('host: sonda trata 404, erro de rede, HTML sem marca e fetch ausente como ausência', async () => {
  const base = 'http://127.0.0.1:8199/';
  const absent404 = await probeReplayFront({ fetchImpl: async () => ({ ok: false, status: 404 }), baseUrl: base });
  assert.equal(absent404.status, HOST_STATUS.ABSENT);
  assert.match(absent404.reason, /404/);
  const failed = await probeReplayFront({ fetchImpl: async () => { throw new Error('offline'); }, baseUrl: base });
  assert.equal(failed.reason, 'offline');
  const fallback = await probeReplayFront({ fetchImpl: async () => okResponse('<html>SPA</html>'), baseUrl: base });
  assert.equal(fallback.status, HOST_STATUS.ABSENT);
  assert.equal(fallback.marker, false);
  const noFetch = await probeReplayFront({ fetchImpl: null, baseUrl: base });
  assert.equal(noFetch.status, HOST_STATUS.ABSENT);
  assert.equal(noFetch.reason, 'fetch indisponível');
});

test('host: sonda reconhece a frente real pela marca de identidade', async () => {
  const result = await probeReplayFront({
    fetchImpl: async () => okResponse('<title>OnAir · Sports Engine — Replay ISO</title>'),
    baseUrl: 'http://127.0.0.1:8199/'
  });
  assert.equal(result.status, HOST_STATUS.AVAILABLE);
  assert.equal(result.marker, true);
  assert.equal(result.url, 'http://127.0.0.1:8199/simulador-replay/index.html');
});

test('host: renderização cria texto e links, nunca canvas ou iframe', () => {
  const doc = fakeDocument();
  const mount = fakeMount();
  const wrapper = renderReplayHost(mount, replayHostView(HOST_STATUS.ABSENT, { nonceContext: context }), { document: doc });
  assert.equal(wrapper.className, 'replay-host replay-host--absent');
  assert.equal(wrapper.attrs['data-integrated'], 'false');
  const tags = [wrapper, ...wrapper.children].map((node) => node.tag);
  assert.ok(tags.includes('h2') && tags.includes('p') && tags.filter((tag) => tag === 'a').length === 1);
  assert.ok(!tags.includes('canvas') && !tags.includes('iframe'));
  assert.equal(wrapper.children.find((node) => node.tag === 'a').attrs.href, REPLAY_PR_URL);
  renderReplayHost(mount, replayHostView(HOST_STATUS.ABSENT), { document: doc });
  assert.equal(mount.children.length, 1, 'render anterior é substituído');
});

test('host: mount usa a sonda e mostra ausência sem depender de DOM do Node', async () => {
  const mount = fakeMount();
  const result = await mountReplayHost({
    mount,
    document: fakeDocument(),
    baseUrl: 'http://127.0.0.1:8199/',
    fetchImpl: async () => ({ ok: false, status: 404 }),
    nonceContext: context
  });
  assert.equal(result.status, HOST_STATUS.ABSENT);
  assert.equal(result.probe.url, 'http://127.0.0.1:8199/simulador-replay/index.html');
  assert.equal(mount.children.length, 1);
  assert.equal(mount.children[0].attrs['data-status'], 'absent');
});

test('adaptação: sequência de comandos é despachada na ordem, sem novo motor', () => {
  const calls = [];
  const result = applyReplayAction({}, 'GraphicsShow', { name: 'Marina', role: 'Apresentadora' }, {
    nonceContext: context,
    dispatch: (session, command) => { calls.push(command.type); return { ok: true, seq: calls.length }; }
  });
  assert.equal(result.ok, true);
  assert.deepEqual(calls, ['gc:template', 'gc:field', 'gc:field', 'gc:in']);
  assert.equal(result.results.length, 4);
  assert.equal(result.nonce, sessionNonce(context));
});

test('adaptação: ação sem contrato e sessão ausente falham com elegância', () => {
  const unsupported = applyReplayAction({}, 'ReplaySpeed', { speed: 0.5 }, {
    dispatch: () => { throw new Error('não deveria despachar'); }
  });
  assert.equal(unsupported.ok, false);
  assert.deepEqual(unsupported.results, []);
  const noSession = applyReplayAction(null, 'Cut', {}, { dispatch: () => ({ ok: true }) });
  assert.equal(noSession.ok, false);
  assert.match(noSession.reason, /sessão/);
});

test('adaptação real: GC, áudio e streaming usam as estações existentes', () => {
  const phase = BRIEFINGS.find((item) => item.id === 'f1-forum');
  const session = createStationSession({ bench: fullBench(), phase, phaseId: 'f1-forum', level: 6 });

  const graphics = applyReplayAction(session, 'GraphicsShow', {
    home: 'Azul', away: 'Laranja', score: '2 x 1'
  }, { nonceContext: context });
  assert.equal(graphics.ok, true);
  assert.equal(session.gc.onAir, true);
  assert.equal(session.gc.program.template, 'placar');
  assert.equal(session.gc.program.fields.score, '2 x 1');

  const channelId = session.operation.audio.channels[0].id;
  const audio = applyReplayAction(session, 'AudioMute', { channelId }, { nonceContext: context });
  assert.equal(audio.ok, true);
  assert.equal(session.operation.audio.channels[0].mute, true);

  const stream = applyReplayAction(session, 'StreamFault', { fault: 'dropped' }, { nonceContext: context });
  assert.equal(stream.ok, true);
  assert.deepEqual(session.stream.faults, ['dropped']);
  const recovered = applyReplayAction(session, 'StreamRecover', { action: 'lower-bitrate' }, { nonceContext: context });
  assert.equal(recovered.ok, true);
  assert.deepEqual(session.stream.faults, []);
  assert.equal(session.stream.recovered[0], 'dropped');
});
