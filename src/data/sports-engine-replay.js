// Instant replay with two independent players. The live match never pauses:
// replay only re-reads reconstructed states from the ring buffer.

import { TICK_MS, SPEEDS } from './sports-engine-constants.js';
import { readMeta } from './sports-engine-match.js';
import { CAMERA_IDS } from './sports-engine-cameras.js';
import { Playlist } from './sports-engine-playlist.js';

function makePlayer(id) {
  return {
    id, mode: 'live', eventId: null, nameKey: 'source.live', name: null,
    inTick: null, outTick: null, playhead: 0,
    cameraId: 'cam-1', speed: 1, playing: false, loop: false,
    preparedAt: null, playedMs: 0
  };
}

export class ReplayEngine {
  constructor({ match, buffer, bus = null, playlist = null } = {}) {
    if (!match || !buffer) throw new Error('ReplayEngine needs a match and a buffer');
    this.match = match;
    this.buffer = buffer;
    this.bus = bus || match.bus;
    this.players = { A: makePlayer('A'), B: makePlayer('B') };
    this.selected = 'A';
    this.outputSource = 'live'; // live | A | B
    this.outputCamera = 'cam-1';
    this.playlist = playlist || new Playlist();
    this.actions = {
      markedIn: false, markedOut: false, played: false, slowMotion: false,
      speedChanged: false, inTick: null, outTick: null,
      cameraSwitches: 0, returnedLive: false, preparedPlayers: 0,
      directorCommands: 0, frameSteps: 0, eventsCreated: 0
    };
  }

  get(id = this.selected) { return this.players[id] || this.players.A; }
  liveTick() { return this.match.tick; }
  select(id) { if (this.players[id]) this.selected = id; return this.get(); }

  setCamera(id, cameraId) {
    if (!CAMERA_IDS.includes(cameraId)) return null;
    const player = this.get(id);
    if (player.cameraId !== cameraId) {
      player.cameraId = cameraId;
      this.actions.cameraSwitches += 1;
    }
    this.outputCamera = cameraId;
    return player;
  }

  setSpeed(id, speed) {
    if (!SPEEDS.includes(speed)) return null;
    const player = this.get(id);
    player.speed = speed;
    if (speed < 1) this.actions.slowMotion = true;
    if (speed !== 1) this.actions.speedChanged = true;
    return player;
  }

  markIn(id = this.selected, tick = this.liveTick()) {
    const player = this.get(id);
    player.inTick = tick;
    if (player.outTick == null || player.outTick <= tick) player.outTick = tick + 150;
    this.actions.markedIn = true;
    this.actions.inTick = tick;
    return player;
  }

  markOut(id = this.selected, tick = this.liveTick()) {
    const player = this.get(id);
    player.outTick = Math.max(tick, player.inTick ?? tick - 1);
    this.actions.markedOut = true;
    this.actions.outTick = player.outTick;
    return player;
  }

  createEvent(id = this.selected, options = {}) {
    const player = this.get(id);
    if (player.inTick == null || player.outTick == null || player.outTick <= player.inTick) return null;
    const nameKey = options.nameKey || 'clip.default';
    const event = this.bus.emit({
      type: 'MANUAL', tick: player.inTick,
      inTick: player.inTick, outTick: player.outTick,
      name: options.name ?? null, nameKey,
      notes: options.notes ?? '',
      cameraId: player.cameraId, speed: player.speed, source: 'operator'
    });
    const pinned = this.buffer.pinEvent(event.id, player.inTick, player.outTick);
    event.frameCount = pinned.ticks.length;
    this.actions.eventsCreated += 1;
    this.playlist.add({
      id: event.id, name: event.name, nameKey,
      inTick: player.inTick, outTick: player.outTick,
      cameraId: player.cameraId, speed: player.speed,
      source: 'operator', eventId: event.id
    });
    return event;
  }

  prepare(id, event) {
    const player = this.get(id);
    player.mode = 'event';
    player.eventId = event.id;
    player.name = event.name ?? null;
    player.nameKey = event.nameKey || 'clip.default';
    player.inTick = event.inTick ?? event.tick;
    player.outTick = event.outTick ?? event.tick + 120;
    player.playhead = player.inTick;
    player.playing = false;
    player.preparedAt = this.liveTick();
    if (event.cameraId) player.cameraId = event.cameraId;
    if (event.speed) player.speed = event.speed;
    if (!this.buffer.isPinned(event.id)) this.buffer.pinEvent(event.id, player.inTick, player.outTick);
    this.actions.preparedPlayers += 1;
    return player;
  }

  prepareGoal(id, event) {
    return this.prepare(id, {
      ...event,
      type: 'GOAL', name: event.name ?? null, nameKey: 'clip.goal',
      inTick: Math.max(event.tick - 45, this.buffer.oldestTick ?? event.tick - 45),
      outTick: Math.min(event.tick + 30, this.buffer.newestTick ?? event.tick + 30)
    });
  }

  play(id = this.selected) {
    const player = this.get(id);
    if (player.mode !== 'event') return player;
    player.playing = true;
    this.actions.played = true;
    return player;
  }

  pause(id = this.selected) { this.get(id).playing = false; return this.get(id); }

  toggle(id = this.selected) {
    const player = this.get(id);
    return player.playing ? this.pause(id) : this.play(id);
  }

  stop(id = this.selected) {
    const player = this.get(id);
    player.playing = false;
    player.playhead = player.inTick ?? this.liveTick();
    return player;
  }

  goToIn(id = this.selected) { this.get(id).playhead = this.get(id).inTick ?? this.liveTick(); return this.get(id); }
  goToOut(id = this.selected) { this.get(id).playhead = this.get(id).outTick ?? this.liveTick(); return this.get(id); }

  seek(id, tick) {
    const player = this.get(id);
    if (player.mode === 'event') {
      player.playhead = Math.max(player.inTick ?? tick, Math.min(player.outTick ?? tick, Math.round(tick)));
    } else {
      player.mode = 'event';
      player.eventId = null;
      player.nameKey = 'clip.default';
      if (player.inTick == null) player.inTick = this.buffer.oldestTick ?? tick;
      if (player.outTick == null) player.outTick = this.buffer.newestTick ?? tick;
      player.playhead = Math.max(player.inTick, Math.min(player.outTick, Math.round(tick)));
    }
    return player;
  }

  frameStep(id = this.selected, delta = 1) {
    const player = this.get(id);
    player.playing = false;
    if (player.mode !== 'event') this.seek(id, this.liveTick());
    player.playhead = Math.max(player.inTick, Math.min(player.outTick, Math.round(player.playhead) + Math.round(delta)));
    this.actions.frameSteps += 1;
    return player;
  }

  jog(id = this.selected, delta = 1) { return this.frameStep(id, delta); }

  goLive(id = this.selected) {
    const player = this.get(id);
    player.mode = 'live';
    player.eventId = null;
    player.name = null;
    player.nameKey = 'source.live';
    player.playing = false;
    player.playhead = this.liveTick();
    if (this.outputSource === id) this.outputSource = 'live';
    this.actions.returnedLive = true;
    return player;
  }

  onAir(source = this.selected, cameraId = null) {
    if (source !== 'live' && !this.players[source]) return this.outputSource;
    this.outputSource = source;
    if (cameraId) this.setCamera(source === 'live' ? 'A' : source, cameraId);
    return this.outputSource;
  }

  // Advances replay playheads only; the live match is never touched here.
  step(dtMs) {
    const dt = Number.isFinite(dtMs) ? Math.max(0, dtMs) : 0;
    for (const player of Object.values(this.players)) {
      if (player.mode !== 'event' || !player.playing) continue;
      player.playedMs += dt;
      player.playhead += (dt / TICK_MS) * player.speed;
      if (player.playhead >= player.outTick) {
        if (player.loop) player.playhead = player.inTick;
        else { player.playhead = player.outTick; player.playing = false; }
      }
      if (player.playhead < player.inTick) player.playhead = player.inTick;
    }
    return this;
  }

  snapshotFor(id = this.selected) {
    const player = this.get(id);
    if (player.mode === 'event') {
      return this.buffer.getPinned(player.eventId, player.playhead)
        || this.buffer.get(player.playhead)
        || this.match.snapshot();
    }
    return this.buffer.get(this.liveTick()) || this.match.snapshot();
  }

  tickFor(id = this.selected) {
    const snapshot = this.snapshotFor(id);
    const meta = readMeta(snapshot);
    return Number.isFinite(meta.tick) ? meta.tick : Math.round(this.get(id).playhead);
  }

  addToPlaylist(id = this.selected) {
    const player = this.get(id);
    if (!player.eventId) return null;
    const stored = this.playlist.get(player.eventId);
    if (stored) return stored;
    return this.playlist.add({
      id: player.eventId, name: player.name, nameKey: player.nameKey,
      inTick: player.inTick, outTick: player.outTick,
      cameraId: player.cameraId, speed: player.speed,
      source: 'operator', eventId: player.eventId
    });
  }

  // Semantic director intents. Replies are translation keys, never prose.
  command(intent, args = {}) {
    this.actions.directorCommands += 1;
    const ok = (key, vars = {}) => ({ ok: true, key, vars });
    const no = (key, vars = {}) => ({ ok: false, key, vars });

    switch (intent) {
      case 'empty': return no('reply.empty');
      case 'live':
        this.goLive(this.selected);
        this.onAir('live');
        return ok('reply.live');
      case 'prepareGoal': {
        const goal = this.bus.latest('GOAL', 1)[0];
        if (!goal) return no('reply.goalMissing');
        this.prepareGoal(this.selected, goal);
        return ok('reply.goalReady', { player: this.selected });
      }
      case 'selectB':
        this.select('B');
        return ok('reply.playerB');
      case 'setCamera': {
        const player = this.setCamera(this.selected, args.cameraId);
        if (!player) return no('reply.unknown');
        return ok('reply.camera', { camera: player.cameraId, player: this.selected });
      }
      case 'setSpeed': {
        const player = this.setSpeed(this.selected, args.speed);
        if (!player) return no('reply.speedInvalid');
        return ok('reply.speed', { n: Math.round(args.speed * 100), player: this.selected });
      }
      case 'slower': {
        const index = SPEEDS.indexOf(this.get().speed);
        const next = SPEEDS[Math.max(0, index - 1)];
        this.setSpeed(this.selected, next);
        return ok('reply.slower');
      }
      case 'play': {
        if (args.speed != null && SPEEDS.includes(args.speed)) this.setSpeed(this.selected, args.speed);
        this.play(this.selected);
        this.onAir(this.selected);
        return ok('reply.play', { player: this.selected, speed: args.speed ?? null });
      }
      case 'pause':
        this.pause(this.selected);
        return ok('reply.pause');
      case 'markIn': {
        const tick = this.markIn(this.selected).inTick;
        return ok('reply.in', { n: tick });
      }
      case 'markOut': {
        const tick = this.markOut(this.selected).outTick;
        return ok('reply.out', { n: tick });
      }
      case 'jog': {
        const delta = Number.isFinite(args.delta) ? Math.round(args.delta) : 1;
        this.jog(this.selected, delta);
        return ok('reply.jog', { n: delta });
      }
      case 'createEvent': {
        const event = this.createEvent(this.selected, { nameKey: args.nameKey || 'clip.default' });
        if (!event) return no('reply.noEvent');
        return ok('reply.event', { name: event.name || event.nameKey });
      }
      case 'playlist': {
        const item = this.addToPlaylist(this.selected);
        if (!item) return no('reply.noEvent');
        return ok('reply.playlist');
      }
      default: return no('reply.unknown');
    }
  }

  status() {
    return {
      selected: this.selected,
      outputSource: this.outputSource,
      outputCamera: this.outputCamera,
      liveTick: this.liveTick(),
      buffer: this.buffer.stats(),
      players: Object.fromEntries(Object.entries(this.players).map(([id, p]) => [id, {
        mode: p.mode, name: p.name, nameKey: p.nameKey, eventId: p.eventId,
        inTick: p.inTick, outTick: p.outTick, playhead: Math.round(p.playhead),
        cameraId: p.cameraId, speed: p.speed, playing: p.playing
      }])),
      playlist: this.playlist.size(),
      actions: { ...this.actions }
    };
  }
}
