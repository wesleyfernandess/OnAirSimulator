"""Frente D - homologação operacional real (sem mocks de vMix/OBS).

Executa no navegador (Playwright/Chromium real) com módulos ES servidos por HTTP:
  - inventário das 7 estações (contrato, motor, interface, integração, jogabilidade);
  - três produções com MONTAGEM REAL (referências de solutions*.js), fontes derivadas
    da bancada e câmera ausente/desligada recusada pelo switcher;
  - futebol com replay real (#59 + #71) alimentando o switcher pela MESMA partida;
  - falhas físicas (energia, cabo, áudio, rede, encoder) e recuperação/redundância;
  - opcional --long-run: 30 minutos de relógio REAL, sem acelerar o tempo.

Uso:
  python tests/e2e/qa_operations_journey.py
  python tests/e2e/qa_operations_journey.py --long-run

Nada é escrito em app.js, graph.js, briefings.js ou solutions.js. Nenhum push/merge/deploy.
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import sys
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
EVID = ROOT / "homologacao" / "evidencias"
HTML = b'<!doctype html><html lang="pt-BR"><body>qa-operations-journey</body></html>'
LONG_SECONDS = 30 * 60


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?", 1)[0] == "/__qa__":
            body = HTML
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        return super().do_GET()

    def log_message(self, *_args):
        pass


def start_server():
    handler = functools.partial(Handler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    server.daemon_threads = True
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}"


RESULTS: list[bool] = []
NOTES: list[dict] = []


def check(kind, name, condition, detail=""):
    RESULTS.append(bool(condition))
    print(("OK    " if condition else "FALHA ") + f"[{kind}] {name}" + (f"  [{detail}]" if detail else ""))


def note(kind, name, detail=""):
    NOTES.append({"kind": kind, "name": name, "detail": detail})
    print(f"NOTA  [{kind}] {name}" + (f"  [{detail}]" if detail else ""))


def save(path: Path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"evidência: {path.relative_to(ROOT)}")


JS_SHORT = r"""
async () => {
  const names = [
    'equipment', 'operacao-core', 'operation-stations', 'solutions', 'solutions-c4-c6',
    'briefings', 'campaign-c4-c6', 'solutions-c10-c12', 'campaign-c10-c12',
    'replay-station', 'sports-engine-match', 'sports-engine-buffer',
    'sports-engine-replay', 'sports-engine-cameras', 'sports-engine-events',
    'sports-engine-constants'
  ];
  const mods = {};
  for (const name of names) mods[name] = await import(`/src/data/${name}.js`);
  mods.graph = await import('/src/engine/graph.js');
  const { CATALOG } = mods.equipment;
  const core = mods['operacao-core'];
  const st = mods['operation-stations'];
  const graph = mods.graph;
  const CAT = CATALOG;

  const clone = (bench) => ({
    devices: bench.devices.map((d) => ({ ...d })),
    cables: bench.cables.map((c) => ({ ...c, from: { ...c.from }, to: { ...c.to } }))
  });
  const withoutCable = (bench, predicate) => {
    const copy = clone(bench);
    copy.cables = copy.cables.filter((c) => !predicate(c));
    return copy;
  };
  const stateOf = (bench) => core.parseBench(bench);
  const airUids = (bench) => {
    const state = stateOf(bench);
    const active = graph.computeActive(CAT, state);
    return Array.from(graph.onAir(CAT, state, active));
  };
  const newSession = (bench, phase, phaseId, level = 6) =>
    st.createStationSession({ bench, phase, phaseId, level });

  const defs = [
    { key: 'podcast', phaseId: 'f2-podcast', bench: mods.solutions.REFERENCES['f2-podcast'](),
      phase: mods.briefings.BRIEFINGS.find((p) => p.id === 'f2-podcast') },
    { key: 'evento-corporativo', phaseId: 'c6-treinamento-encoder',
      bench: mods['solutions-c4-c6'].REFERENCES_C4_C6['c6-treinamento-encoder'](),
      phase: mods['campaign-c4-c6'].CAMPAIGN_C4_C6.find((p) => p.id === 'c6-treinamento-encoder') },
    { key: 'futebol', phaseId: 'f6-futsal', bench: mods.solutions.REFERENCES['f6-futsal'](),
      phase: mods.briefings.BRIEFINGS.find((p) => p.id === 'f6-futsal') }
  ];

  const productions = [];
  for (const def of defs) {
    const bench = def.bench;
    const setup = core.benchSetup(bench, CAT);
    const s = newSession(bench, def.phase, def.phaseId);
    st.startClock(s);
    st.tick(s, 80);
    const uids = new Set(bench.devices.map((d) => d.uid));
    const derived = s.sources.length > 0 && s.sources.every((x) => uids.has(x.deviceUid));
    const pick = s.sources.find((x) => x.available && x.live) || s.sources.find((x) => x.available);
    const preview = st.dispatch(s, { type: 'preview:set', sourceId: pick?.id });
    const cut = st.dispatch(s, { type: 'cut' });
    const tallyProgram = s.tally.program;

    const camera = s.sources.find((x) => x.kind === 'camera');
    const absent = clone(bench);
    absent.devices = absent.devices.filter((d) => d.uid !== camera.deviceUid);
    absent.cables = absent.cables.filter((c) =>
      c.from.uid !== camera.deviceUid && c.to.uid !== camera.deviceUid);
    const absentSources = core.sourcesFromBench(absent, CAT);

    const off = withoutCable(bench, (c) => c.to.uid === camera.deviceUid && c.type === 'ac');
    const offSources = core.sourcesFromBench(off, CAT);
    const offSource = offSources.find((x) => x.id === camera.id) || null;
    const offSession = newSession(off, def.phase, def.phaseId);
    const offPreview = st.dispatch(offSession, { type: 'preview:set', sourceId: camera.id });
    const offCut = st.dispatch(offSession, { type: 'cut' });
    const offProgram = offSession.operation.program;

    const probe = (type, extra = {}) => {
      const x = newSession(bench, def.phase, def.phaseId);
      st.startClock(x);
      const r = st.dispatch(x, { type, ...extra });
      return { ok: Boolean(r.ok), reason: r.reason || '' };
    };
    const channel = x => x.operation?.audio?.channels?.[0]?.id;
    const ptzSource = s.sources.find((x) => x.ptz && x.available)?.id || s.sources[0]?.id;
    const stationProbes = {
      cortar: { ok: preview.ok && cut.ok && tallyProgram === s.operation.program },
      replay: probe('replay:mark'),
      gc: probe('gc:in'),
      audio: probe('audio:fader', { channelId: channel({ operation: s.operation }), value: 70 }),
      streaming: probe('stream:config', { patch: { bitrate: 3500 } }),
      ptz: probe('ptz:command', { sourceId: ptzSource, patch: { pan: 10 } }),
      diretor: probe('director:cue', { commandId: s.commands[0]?.id })
    };
    const inventory = st.STATION_IDS.map((id) => ({
      id, label: st.STATIONS.find((x) => x.id === id)?.label || id,
      contract: s.contract, unlockedAt6: s.stations.includes(id),
      probe: stationProbes[id]
    }));

    productions.push({
      key: def.key, phaseId: def.phaseId,
      title: def.phase?.title?.pt || def.phase?.title || '',
      deviceCount: bench.devices.length, cableCount: bench.cables.length,
      sourceIds: s.sources.map((x) => x.id),
      sourcesAvailable: s.sources.filter((x) => x.available).map((x) => x.id),
      sourcesLive: s.sources.filter((x) => x.live).map((x) => x.id),
      allFromBench: derived,
      preview: preview.ok, cut: cut.ok, program: s.operation.program, tallyProgram,
      commands: s.commands.length,
      audioReady: setup.audio.ready, gcAvailable: setup.gc.available,
      replayAvailable: setup.replay.available, tallyOfficial: setup.tally.official,
      streamDevices: Object.fromEntries(Object.entries(s.stream.devices).map(([k, v]) => [k, v ? v.uid : null])),
      streamHealth: s.stream.health.status,
      cameras: s.sources.filter((x) => x.kind === 'camera').map((x) => ({ id: x.id, available: x.available, live: x.live })),
      absent: { sourceCount: absentSources.filter((x) => x.kind === 'camera' && x.deviceUid === camera.deviceUid).length },
      off: { id: camera.id, present: Boolean(offSource), available: Boolean(offSource?.available),
             reason: offSource?.reason || '', preview: offPreview.ok, cut: offCut.ok,
             program: offProgram },
      inventory
    });
  }

  /* ---- replay real: mesma partida, mesmo buffer, mesmo relógio ---- */
  const f6 = defs[2];
  const session = newSession(f6.bench, f6.phase, f6.phaseId);
  st.startClock(session);
  st.tick(session, 1000);
  const first = session.sources.find((x) => x.available && x.live);
  st.dispatch(session, { type: 'preview:set', sourceId: first.id });
  st.dispatch(session, { type: 'cut' });
  const markFromCut = st.dispatch(session, { type: 'replay:mark' });

  const { Match } = mods['sports-engine-match'];
  const { SnapshotRingBuffer } = mods['sports-engine-buffer'];
  const { ReplayEngine } = mods['sports-engine-replay'];
  const { EventBus } = mods['sports-engine-events'];
  const { CAMERAS } = mods['sports-engine-cameras'];
  const { SPEEDS, SNAPSHOT_STRIDE, TICK_RATE } = mods['sports-engine-constants'];
  const bus = new EventBus('qa-futebol-d');
  const match = new Match({ seed: 'qa-futebol-d', scenario: 'long-goal', bus });
  const buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 30, tickRate: TICK_RATE });
  buffer.push(match.tick, match.snapshot());
  for (let i = 0; i < 260; i += 1) { match.step(); buffer.push(match.tick, match.snapshot()); }
  const engine = new ReplayEngine({ match, buffer, bus });
  const replayStation = mods['replay-station'].createReplayStation({
    replay: engine, match, buffer, bus, cameras: CAMERAS, speeds: SPEEDS,
    session, setup: session.setup, sources: session.sources
  });
  const goal = bus.latest('GOAL', 1)[0] || bus.events.find((e) => e.type === 'GOAL');
  const inTick = Math.max(0, goal.tick - 30);
  const outTick = goal.tick + 10;
  const markIn = replayStation.command('MarkIn', { tick: inTick });
  const markOut = replayStation.command('MarkOut', { tick: outTick });
  const clip = replayStation.command('ClipCreate');
  if (clip.ok) engine.prepare('A', clip.data.event);
  const preparedPlayer = engine.get('A');
  const preparedOk = preparedPlayer?.mode === 'event' && Boolean(preparedPlayer.eventId);
  const play = replayStation.command('ReplayPlay');
  const previewReplay = play.ok ? st.dispatch(session, play.stationCommand) : null;
  const cutReplay = play.ok ? st.dispatch(session, play.stationCommand.then[0]) : null;
  const programAfterReplayCut = session.operation.program;
  const replaySource = replayStation.sources().find((x) => x.id === 'replay:clip') || null;
  const liveCommand = replayStation.command('ReplayLive');
  const liveDispatch = liveCommand.ok ? st.dispatch(session, liveCommand.stationCommand) : null;
  const cameraCommand = replayStation.command('CameraSelect', { cameraId: 'cam-2' });
  const cameraDispatch = cameraCommand.ok ? st.dispatch(session, cameraCommand.stationCommand) : null;
  const tickAfter = match.tick;

  const replay = {
    contract: replayStation.contract || mods['replay-station'].REPLAY_STATION_CONTRACT,
    stationAvailable: replayStation.available,
    matchId: match.matchId, goalTick: goal.tick, inTick, outTick,
    engineTickBefore: 260, engineTickAfter: tickAfter,
    markIn: markIn.ok, markOut: markOut.ok, clipCreated: clip.ok,
    event: clip.data?.event ? { id: clip.data.event.id, inTick: clip.data.event.inTick,
      outTick: clip.data.event.outTick, frameCount: clip.data.event.frameCount } : null,
    pinned: clip.ok ? buffer.isPinned(clip.data.event.id) : false,
    prepared: preparedOk,
    play: play.ok, playKey: play.key,
    previewReplay: Boolean(previewReplay?.ok), cutReplay: Boolean(cutReplay?.ok),
    programOnReplay: programAfterReplayCut,
    source: replaySource ? { id: replaySource.id, deviceUid: replaySource.deviceUid,
      fromMatch: replaySource.fromMatch, matchId: replaySource.matchId, tick: replaySource.tick,
      clipOf: replaySource.clipOf, derivedFrom: replaySource.derivedFrom } : null,
    benchReplayUid: session.setup.replay.serverUid,
    markFromCut: markFromCut.ok,
    live: liveCommand.ok && Boolean(liveDispatch?.ok), programAfterLive: session.operation.program,
    cameraCommand: cameraCommand.ok, cameraCommandId: cameraCommand.stationCommand?.sourceId || null,
    cameraDispatch: Boolean(cameraDispatch?.ok),
    buffer: buffer.stats()
  };

  /* ---- falhas físicas e recuperação (motor real) ---- */
  const f2 = defs[0], c6 = defs[1], c10PhaseId = 'c10-externa-4g';
  const c10Bench = mods['solutions-c10-c12'].REFERENCES_C10_C12[c10PhaseId]();
  const c10Phase = mods['campaign-c10-c12'].CAMPAIGN_C10_C12.find((p) => p.id === c10PhaseId);

  const f2Camera = core.sourcesFromBench(f2.bench, CAT).find((x) => x.kind === 'camera');
  const allOff = withoutCable(f2.bench, (c) => c.type === 'ac');
  const allOffSources = core.sourcesFromBench(allOff, CAT);
  const allOffSession = newSession(allOff, f2.phase, f2.phaseId);
  const allOffPreview = st.dispatch(allOffSession, { type: 'preview:set', sourceId: f2Camera.id });

  const f6Camera = core.sourcesFromBench(f6.bench, CAT).find((x) => x.kind === 'camera');
  const unplugged = withoutCable(f6.bench, (c) =>
    (c.from.uid === f6Camera.deviceUid || c.to.uid === f6Camera.deviceUid) &&
    ['sdi', 'hdmi'].includes(c.type));
  const unpluggedSource = core.sourcesFromBench(unplugged, CAT).find((x) => x.id === f6Camera.id);
  const unpluggedAir = new Set(airUids(unplugged));

  const mics = core.audioSourcesFromBench(f2.bench, CAT).filter((x) => x.kind === 'mic');
  const noMic = withoutCable(f2.bench, (c) =>
    mics.some((m) => m.deviceUid === c.from.uid || m.deviceUid === c.to.uid) &&
    ['xlr', 'rf', 'pilha'].includes(c.type));
  const noMicSession = newSession(noMic, f2.phase, f2.phaseId);
  const intactF2 = newSession(f2.bench, f2.phase, f2.phaseId);
  const micChannels = intactF2.operation.audio.channels.filter((c) => c.kind === 'mic');
  const mute = micChannels.map((c) => st.dispatch(intactF2, { type: 'audio:mute', channelId: c.id }));
  const mutedOnAir = st.audioState(intactF2).onAir;
  const unmute = micChannels.map((c) => st.dispatch(intactF2, { type: 'audio:mute', channelId: c.id }));
  const unmutedOnAir = st.audioState(intactF2).onAir;
  const audioFault = st.dispatch(intactF2, { type: 'stream:fault', fault: 'audio-missing' });
  const badAudioHealth = st.streamHealth(intactF2);
  const audioRecover = st.dispatch(intactF2, { type: 'stream:recover', action: 'restore-audio' });
  const goodAudioHealth = st.streamHealth(intactF2);

  const c6AirIntact = new Set(airUids(c6.bench));
  const c6Types = new Map(c6.bench.devices.map((d) => [d.uid, d.type]));
  const noInternet = withoutCable(c6.bench, (c) => c.type === 'rj45' &&
    CAT[c6Types.get(c.to.uid)]?.roles?.includes('internet'));
  const noInternetSession = newSession(noInternet, c6.phase, c6.phaseId);
  const c6NoBackup = newSession(c6.bench, c6.phase, c6.phaseId);
  const refusedInternet = st.dispatch(c6NoBackup, { type: 'stream:fault', fault: 'internet' });

  const c6ForEncoder = newSession(c6.bench, c6.phase, c6.phaseId);
  const encoderFault = st.dispatch(c6ForEncoder, { type: 'stream:fault', fault: 'encoder' });
  const encoderFailHealth = st.streamHealth(c6ForEncoder);
  const encoderRecover = st.dispatch(c6ForEncoder, { type: 'stream:recover', action: 'restart-encoder' });
  const encoderOkHealth = st.streamHealth(c6ForEncoder);
  const encoderUid = c6ForEncoder.stream.devices.encoder?.uid;
  const noEncoder = withoutCable(c6.bench, (c) => c.to.uid === encoderUid && c.type === 'ac');
  const noEncoderSession = newSession(noEncoder, c6.phase, c6.phaseId);

  const c10 = newSession(c10Bench, c10Phase, c10PhaseId);
  const c10Backup = c10.stream.config.backup;
  const netFault = st.dispatch(c10, { type: 'stream:fault', fault: 'internet' });
  const netFailHealth = st.streamHealth(c10);
  const netRecover = st.dispatch(c10, { type: 'stream:recover', action: 'switch-backup' });
  const netOkHealth = st.streamHealth(c10);

  const faults = {
    power: {
      available: allOffSources.filter((x) => x.available).length,
      liveSources: allOffSources.filter((x) => x.live).length,
      airUids: airUids(allOff),
      preview: allOffPreview.ok,
      reason: allOffSources.find((x) => x.id === f2Camera.id)?.reason || ''
    },
    disconnect: {
      sourceAvailable: Boolean(unpluggedSource?.available),
      liveInGraph: unpluggedAir.has(f6Camera.deviceUid),
      sourceLive: Boolean(unpluggedSource?.live)
    },
    audio: {
      micRemovedReady: core.audioFromBench(noMic, CAT).ready,
      micRemovedOnAir: st.audioState(noMicSession).onAir,
      mute: mute.every((r) => r.ok) && !mutedOnAir,
      unmute: unmute.every((r) => r.ok) && unmutedOnAir,
      injectedFault: audioFault.ok,
      healthWithFault: { audioPresent: badAudioHealth.audioPresent, status: badAudioHealth.status },
      recovered: audioRecover.ok,
      healthRecovered: { audioPresent: goodAudioHealth.audioPresent, status: goodAudioHealth.status }
    },
    destination: {
      intactAir: c6AirIntact.size,
      brokenAir: airUids(noInternet).length,
      brokenHealth: noInternetSession.stream.health.status,
      backupRefused: !refusedInternet.ok,
      backupReason: refusedInternet.reason || ''
    },
    encoder: {
      faultInjected: encoderFault.ok,
      faultHealth: { status: encoderFailHealth.status, bitrate: encoderFailHealth.bitrate },
      recovered: encoderRecover.ok,
      recoveredHealth: { status: encoderOkHealth.status, bitrate: encoderOkHealth.bitrate },
      benchEncoderUid: encoderUid,
      powerlessEncoder: noEncoderSession.stream.devices.encoder,
      powerlessHealth: noEncoderSession.stream.health.status
    },
    redundancy: {
      backupFlag: c10Backup,
      faultInjected: netFault.ok,
      failHealth: { status: netFailHealth.status, bitrate: netFailHealth.bitrate },
      recovered: netRecover.ok,
      recoveredHealth: { status: netOkHealth.status, backupActive: netOkHealth.backupActive },
      recoveredList: c10.stream.recovered
    }
  };

  /* ---- inventário de interface: o que existe no DOM real ---- */
  return {
    stationIds: st.STATION_IDS,
    levels: st.LEVEL_IDS,
    stationContract: defs[0] && newSession(defs[0].bench, defs[0].phase, defs[0].phaseId).contract,
    replayStationContract: mods['replay-station'].REPLAY_STATION_CONTRACT,
    productions, replay, faults,
    f19Defined: mods.briefings.BRIEFINGS.some((p) => p.id === 'f19-futebol')
  };
}
"""

JS_LONG_START = r"""
async () => {
  const names = ['operation-stations', 'solutions', 'briefings', 'sports-engine-match',
    'sports-engine-buffer', 'sports-engine-replay', 'sports-engine-constants',
    'replay-station'];
  const mods = {};
  for (const name of names) mods[name] = await import(`/src/data/${name}.js`);
  const st = mods['operation-stations'];
  const bench = mods.solutions.REFERENCES['f6-futsal']();
  const phase = mods.briefings.BRIEFINGS.find((p) => p.id === 'f6-futsal');
  const session = st.createStationSession({ bench, phase, phaseId: 'f6-futsal', level: 6 });
  st.startClock(session);
  const first = session.sources.find((x) => x.available && x.live);
  st.dispatch(session, { type: 'preview:set', sourceId: first.id });
  st.dispatch(session, { type: 'cut' });

  const { Match } = mods['sports-engine-match'];
  const { SnapshotRingBuffer } = mods['sports-engine-buffer'];
  const { ReplayEngine } = mods['sports-engine-replay'];
  const { SNAPSHOT_STRIDE, TICK_MS, TICK_RATE } = mods['sports-engine-constants'];
  const match = new Match({ seed: 'qa-long-d', scenario: 'long-goal' });
  const buffer = new SnapshotRingBuffer({ stride: SNAPSHOT_STRIDE, seconds: 60, tickRate: TICK_RATE });
  buffer.push(match.tick, match.snapshot());
  const engine = new ReplayEngine({ match, buffer, bus: match.bus });
  const station = mods['replay-station'].createReplayStation({
    replay: engine, match, buffer, bus: match.bus, session, setup: session.setup,
    sources: session.sources
  });

  const state = {
    running: true, session, match, buffer, engine, station,
    start: performance.now(), last: performance.now(), lastSample: performance.now(),
    frames: 0, frameTimes: [], accumulator: 0, capped: 0, samples: []
  };
  const loop = (now) => {
    if (!state.running) return;
    const delta = Math.max(0, now - state.last);
    state.last = now;
    state.frames += 1;
    state.frameTimes.push(delta);
    st.tick(session, delta);
    state.accumulator += delta;
    let steps = 0;
    while (state.accumulator >= TICK_MS && steps < 300) {
      match.step();
      buffer.push(match.tick, match.snapshot());
      state.accumulator -= TICK_MS;
      steps += 1;
    }
    if (steps >= 300) state.capped += 1;
    if (now - state.lastSample >= 5000) {
      state.lastSample = now;
      const mem = performance.memory || {};
      state.samples.push({
        atMs: Math.round(now - state.start),
        clockMs: Math.round(session.clock.elapsed),
        matchTick: match.tick,
        frames: state.frames,
        usedJSHeapSize: mem.usedJSHeapSize ?? null,
        totalJSHeapSize: mem.totalJSHeapSize ?? null,
        buffer: buffer.stats(),
        stream: session.stream.health.status
      });
    }
    state.raf = requestAnimationFrame(loop);
  };
  window.__qaLongD = state;
  state.raf = requestAnimationFrame(loop);
  return { started: true, contract: session.contract,
           replayContract: station.contract || mods['replay-station'].REPLAY_STATION_CONTRACT };
}
"""

JS_LONG_STOP = r"""
() => {
  const x = window.__qaLongD;
  if (!x) return null;
  x.running = false;
  cancelAnimationFrame(x.raf);
  const end = performance.now();
  const elapsed = Math.max(1, end - x.start);
  const sorted = x.frameTimes.slice().sort((a, b) => a - b);
  const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] || 0;
  return {
    contract: x.session.contract,
    replayContract: x.station.contract || 'onair.replay.station/1',
    wallMsBrowser: Math.round(elapsed),
    clockMs: Math.round(x.session.clock.elapsed),
    frames: x.frames,
    fps: Number((x.frames / (elapsed / 1000)).toFixed(2)),
    frameMs: {
      mean: Number((x.frameTimes.reduce((a, b) => a + b, 0) / Math.max(1, x.frames)).toFixed(3)),
      p50: Number(pick(0.5).toFixed(3)),
      p95: Number(pick(0.95).toFixed(3)),
      p99: Number(pick(0.99).toFixed(3)),
      max: Number((sorted[sorted.length - 1] || 0).toFixed(3))
    },
    cappedFrames: x.capped,
    matchTick: x.match.tick,
    buffer: x.buffer.stats(),
    streamHealth: x.session.stream.health.status,
    events: x.session.events.length,
    samples: x.samples,
    memory: performance.memory ? {
      usedJSHeapSize: performance.memory.usedJSHeapSize,
      totalJSHeapSize: performance.memory.totalJSHeapSize,
      jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
    } : null
  };
}
"""


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--long-run", action="store_true", help="executa teste prolongado de relógio real")
    parser.add_argument("--long-seconds", type=int, default=LONG_SECONDS,
                        help="duração do teste prolongado (padrão: 1800 s)")
    args = parser.parse_args()

    EVID.mkdir(parents=True, exist_ok=True)
    server, base = start_server()
    errors: list[str] = []
    console_errors: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page(locale="pt-BR", viewport={"width": 1280, "height": 800})
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.goto(base + "/__qa__")

            data = page.evaluate(JS_SHORT)
            save(EVID / "qa-operacao-jornada.json", data)

            check("contrato", "contrato único da sessão operacional",
                  data["stationContract"] == "onair.operation.stations/1", data["stationContract"])
            check("contrato", "contrato da estação de replay",
                  data["replayStationContract"] == "onair.replay.station/1", data["replayStationContract"])
            check("inventário", "7 estações e 6 níveis",
                  len(data["stationIds"]) == 7 and len(data["levels"]) == 6,
                  f'{len(data["stationIds"])} / {len(data["levels"])}')
            check("inventário", "todas as estações desbloqueadas no nível 6",
                  all(all(i["unlockedAt6"] for i in prod["inventory"])
                      for prod in data["productions"]))

            for prod in data["productions"]:
                key = prod["key"]
                check("produção", f"{key}: bancada real com fontes derivadas",
                      prod["allFromBench"] and len(prod["sourceIds"]) > 0,
                      f'{len(prod["sourceIds"])} fontes / {prod["deviceCount"]} dispositivos')
                check("produção", f"{key}: preview/CUT no ar",
                      prod["preview"] and prod["cut"] and prod["program"] and
                      prod["tallyProgram"] == prod["program"], prod["program"])
                check("produção", f"{key}: câmera ausente não é fonte",
                      prod["absent"]["sourceCount"] == 0)
                check("produção", f"{key}: câmera desligada não é fonte jogável",
                      prod["off"]["present"] and not prod["off"]["available"] and
                      not prod["off"]["preview"] and prod["off"]["program"] != prod["off"]["id"],
                      f'{prod["off"]["reason"]}; program={prod["off"]["program"]}')
                check("produção", f"{key}: pelo menos uma fonte ao vivo no grafo",
                      len(prod["sourcesLive"]) > 0, ", ".join(prod["sourcesLive"][:3]))
                for station in prod["inventory"]:
                    if station["id"] == "cortar":
                        continue
                    note("inventário",
                         f"{key}/{station['id']}: " +
                         ("operável" if station["probe"]["ok"] else "indisponível na bancada"),
                         station["probe"]["reason"])

            if data["f19Defined"]:
                note("escopo", "f19-futebol possui briefing nesta árvore")
            else:
                note("escopo", "f19-futebol é referenciado, mas sem briefing/solução nesta árvore",
                     "futebol homologado como f6-futsal (referência real)")

            r = data["replay"]
            check("replay", "ponte de replay com contrato #71", r["contract"] == "onair.replay.station/1")
            check("replay", "clipe real da partida com IN/OUT e buffer fixado",
                  r["markIn"] and r["markOut"] and r["clipCreated"] and r["pinned"] and r["prepared"],
                  json.dumps(r["event"], ensure_ascii=False))
            check("replay", "replay alimenta o switcher (preview + CUT)",
                  r["play"] and r["previewReplay"] and r["cutReplay"] and
                  r["programOnReplay"] == "replay:clip", r["programOnReplay"])
            check("replay", "fonte de replay vem da bancada e da MESMA partida",
                  bool(r["source"]) and r["source"]["deviceUid"] == r["benchReplayUid"] and
                  r["source"]["fromMatch"] is True and r["source"]["matchId"] == r["matchId"],
                  json.dumps(r["source"], ensure_ascii=False))
            check("replay", "volta ao vivo sem segundo relógio",
                  r["live"] and r["programAfterLive"] != "replay:clip" and
                  r["engineTickAfter"] == r["engineTickBefore"], r["programAfterLive"])
            if r["cameraCommand"] and not r["cameraDispatch"]:
                note("limitação", "CameraSelect do replay usa cam-2, ausente na bancada do futsal",
                     f'comando {r["cameraCommandId"]} recusado pelo switcher')

            f = data["faults"]
            check("falha", "perda de energia derruba todas as fontes",
                  f["power"]["available"] == 0 and f["power"]["liveSources"] == 0 and
                  not f["power"]["preview"], f["power"]["reason"])
            check("falha", "desconexão tira a câmera do caminho de sinal",
                  f["disconnect"]["sourceAvailable"] and not f["disconnect"]["liveInGraph"] and
                  not f["disconnect"]["sourceLive"])
            check("falha", "perda de áudio por mute e falha injetada com recuperação",
                  f["audio"]["mute"] and f["audio"]["unmute"] and
                  f["audio"]["injectedFault"] and not f["audio"]["healthWithFault"]["audioPresent"] and
                  f["audio"]["recovered"] and f["audio"]["healthRecovered"]["audioPresent"])
            if f["audio"]["micRemovedOnAir"]:
                note("limitação", "microfone com fio desconectado continua 'ativo' no motor de áudio",
                     "audioFromBench usa computeActive (sem req de cabo de sinal); use mute/fault para perda de áudio")
            check("falha", "perda de destino/rede não deixa sinal no ar",
                  f["destination"]["intactAir"] > 1 and f["destination"]["brokenAir"] <= 1,
                  f'air {f["destination"]["intactAir"]} -> {f["destination"]["brokenAir"]}')
            check("falha", "falha de encoder e reinício recuperam o stream",
                  f["encoder"]["faultInjected"] and f["encoder"]["faultHealth"]["status"] == "fail" and
                  f["encoder"]["recovered"] and f["encoder"]["recoveredHealth"]["status"] == "ready" and
                  f["encoder"]["powerlessEncoder"] is None)
            redundancy_ok = (f["redundancy"]["backupFlag"] and f["redundancy"]["faultInjected"] and
                             f["redundancy"]["failHealth"]["status"] == "fail" and
                             f["redundancy"]["recovered"] and
                             f["redundancy"]["recoveredHealth"]["backupActive"])
            check("falha", "redundância alterna para link de backup", redundancy_ok)
            if f["destination"]["brokenHealth"] == "ready":
                note("limitação", "health do stream não detecta RJ45 desconectado fisicamente",
                     "motor de falhas usa eventos injetados; o grafo detecta, o health não")

            check("navegador", "sem erros de página na jornada curta", not errors, " | ".join(errors[:2]))
            note("navegador", "erros de console", " | ".join(console_errors[:2]) or "nenhum")

            # Capturas reais da aplicação (index.html), com o painel de replay aberto.
            app = browser.new_page(locale="pt-BR", viewport={"width": 1366, "height": 900})
            app.on("pageerror", lambda e: errors.append("app: " + str(e)))
            app.goto(base + "/index.html")
            app.wait_for_timeout(1500)
            app.screenshot(path=str(EVID / "qa-operacao-app.png"), full_page=False)
            toggle = app.locator("button.sr-toggle")
            if toggle.count() and toggle.first.is_visible():
                toggle.first.click()
                app.wait_for_timeout(700)
                app.screenshot(path=str(EVID / "qa-operacao-replay-panel.png"), full_page=False)
                note("captura", "painel de replay real aberto", "qa-operacao-replay-panel.png")
            else:
                note("limitação", "botão do painel de replay não visível", "captura apenas da home")

            if args.long_run:
                app.bring_to_front()
                started = app.evaluate(JS_LONG_START)
                print(f"teste prolongado iniciado: {started}", flush=True)
                wall_start = time.monotonic()
                deadline = wall_start + args.long_seconds
                while time.monotonic() < deadline:
                    left = deadline - time.monotonic()
                    app.wait_for_timeout(int(min(10000, max(100, left * 1000))))
                long_data = app.evaluate(JS_LONG_STOP)
                wall_seconds = time.monotonic() - wall_start
                long_data["wallSecondsPython"] = round(wall_seconds, 3)
                long_data["errors"] = list(errors)
                long_data["consoleErrors"] = list(console_errors)
                save(EVID / "qa-operacao-30min.json", long_data)
                check("resiliência", f"{args.long_seconds}s de relógio real (sem aceleração)",
                      wall_seconds >= args.long_seconds - 1 and
                      long_data["wallMsBrowser"] >= args.long_seconds * 1000 - 1000,
                      f'Python={wall_seconds:.1f}s browser={long_data["wallMsBrowser"] / 1000:.1f}s')
                check("resiliência", f"sem erros de página nos {args.long_seconds}s",
                      not long_data["errors"], " | ".join(long_data["errors"][:2]))
                note("resiliência", "FPS e frame time",
                     f'{long_data["fps"]} fps; p95={long_data["frameMs"]["p95"]}ms; '
                     f'max={long_data["frameMs"]["max"]}ms')
                note("resiliência", "memória e buffer",
                     f'heap={long_data["memory"] and long_data["memory"]["usedJSHeapSize"]}; '
                     f'buffer={json.dumps(long_data["buffer"])}')
                app.bring_to_front()
                app.screenshot(path=str(EVID / "qa-operacao-30min.png"), full_page=False)

            browser.close()
    finally:
        server.shutdown()

    print(f"\n{sum(RESULTS)}/{len(RESULTS)} verificações OK; {len(NOTES)} notas")
    return 0 if all(RESULTS) else 1


if __name__ == "__main__":
    sys.exit(run())
