import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/equipment.js';
import { REFERENCES } from '../src/data/solutions.js';
import { BRIEFINGS } from '../src/data/briefings.js';
import { SOURCE_KINDS, benchSetup, sourcesFromBench, audioFromBench, createOperation, setPreview, cut } from '../src/data/operacao-core.js';
import {
  STATION_IDS, LEVEL_IDS, createStationSession, dispatch, startClock, tick, sessionResult,
  audioState, streamHealth, ptzState, directorContinuity,
} from '../src/data/operation-stations.js';
import {
  REPLAY_CONTRACT, TICK_RATE, sessionNonce, matchClock, cameraSourcesFromMatch, toStationCommand,
} from '../src/data/sports-adapter.js';

const bench = () => REFERENCES['f1-forum']();
const session = (level = 3) => createStationSession({ bench: bench(), phase: BRIEFINGS[0], phaseId: 'f1-forum', level });

test('contrato de sessão operacional e estações por nível', () => {
  assert.deepEqual(STATION_IDS, ['cortar', 'replay', 'gc', 'audio', 'streaming', 'ptz', 'diretor']);
  assert.deepEqual(LEVEL_IDS, ['iniciacao', 'operador', 'intermediario', 'profissional', 'broadcast', 'direcao']);
  const s = session(1);
  assert.equal(s.contract, 'onair.operation.stations/1');
  assert.ok(s.stations.length < STATION_IDS.length);
  assert.ok(!s.stations.includes('ptz'));
});

test('fontes derivadas apenas da bancada efetivamente montada', () => {
  assert.deepEqual(sourcesFromBench({ devices: [], cables: [] }, CATALOG), []);
  const setup = benchSetup(bench(), CATALOG);
  assert.ok(setup.sources.length > 0);
  const uids = new Set(bench().devices.map((d) => d.uid));
  for (const src of setup.sources) {
    assert.ok(uids.has(src.deviceUid), `${src.id}: device fora da bancada`);
    assert.ok(SOURCE_KINDS.includes(src.kind), `${src.id}: kind inválido`);
  }
  const broken = bench();
  broken.cables = [];
  const off = benchSetup(broken, CATALOG);
  assert.ok(off.sources.filter((s) => s.live).length < setup.sources.filter((s) => s.live).length);
});

test('preview/program usam somente fontes disponíveis', () => {
  const op = createOperation({ sources: benchSetup(bench()).sources });
  const available = op.sources.find((s) => s.available);
  assert.equal(setPreview(op, available.id), true);
  assert.equal(op.preview, available.id);
  assert.equal(cut(op), true);
  assert.equal(op.program, available.id);
  assert.equal(setPreview(op, 'camera:inexistente'), false);
});

test('comandos de estação mudam estado e são auditáveis', () => {
  const s = session(4);
  const src = s.sources.find((x) => x.available);
  assert.equal(dispatch(s, { type: 'preview:set', sourceId: src.id }).ok, true);
  assert.equal(dispatch(s, { type: 'cut' }).ok, true);
  // A bancada da F1 não tem GC/stream/PTZ: recusa com razão, sem lançar erro.
  for (const e of [
    { type: 'gc:field', field: 'name', value: 'Equipe' },
    { type: 'audio:fader', channelId: audioState(s).channels[0].id, value: 0.6 },
    { type: 'stream:fault', faultId: 'bitrate' },
    { type: 'ptz:command', sourceId: src.id, patch: { pan: 10 } },
    { type: 'director:cue', commandId: s.commands[0].id },
  ]) assert.equal(typeof dispatch(s, e).ok, 'boolean');
  assert.equal(dispatch(s, { type: 'mensagem-invalida' }).ok, false);
  assert.equal(typeof dispatch(s, { type: 'director:apply' }).ok, 'boolean');
  assert.ok(audioState(s) && streamHealth(s) && ptzState(s) && directorContinuity(s));
});

test('relógio único e resultado sem duplicar fontes', () => {
  const s = session();
  startClock(s);
  const before = s.clock.elapsed;
  tick(s, 1000);
  assert.ok(s.clock.elapsed > before);
  const r = sessionResult(s);
  assert.equal(r.sourceCount, s.sources.length);
  assert.equal(r.total, s.commands.length);
  assert.equal(r.finished, false);
});

test('adaptador de replay é puro e determinístico', () => {
  assert.equal(REPLAY_CONTRACT, 'onair.replay.integration/1');
  assert.equal(TICK_RATE, 30);
  assert.equal(sessionNonce({ seed: 1, sessionId: 'a' }), sessionNonce({ seed: 1, sessionId: 'a' }));
  assert.notEqual(sessionNonce({ seed: 1, sessionId: 'a' }), sessionNonce({ seed: 1, sessionId: 'b' }));
  assert.equal(matchClock({ tick: 900 }).tick, 900);
  const cams = cameraSourcesFromMatch({ tick: 10, meta: {} }, {});
  assert.ok(Array.isArray(cams) && cams.length > 0);
  assert.equal(toStationCommand('Cut').type, 'cut');
});



test('microfone desconectado não é canal ativo', () => {
  const b = bench();
  const before = audioFromBench(b);
  assert.ok(before.micCount > 0, 'bancada de referência deveria ter microfone');
  const disconnected = bench();
  const micUids = new Set(disconnected.devices.filter((d) => CATALOG[d.type]?.roles?.some((r) => r === 'mic' || r === 'mic-wireless')).map((d) => d.uid));
  disconnected.cables = disconnected.cables.filter((c) => !micUids.has(c.from.uid) && !micUids.has(c.to.uid));
  const after = audioFromBench(disconnected);
  assert.equal(after.micCount, 0, 'microfone sem cabo continua ativo');
});

test('RJ45 desconectado derruba a saúde do stream', () => {
  const s = createStationSession({ bench: bench(), level: 4, phaseId: 'f1-forum' });
  const ok = streamHealth(s);
  assert.equal(ok.faults.includes('rj45-disconnected'), false);
  const broken = structuredClone(s);
  broken.bench = structuredClone(broken.bench);
  broken.bench.cables = broken.bench.cables.filter((c) => c.type !== 'rj45');
  const bad = streamHealth(broken);
  assert.equal(bad.status, 'fail');
  assert.ok(bad.faults.includes('rj45-disconnected'));
});
