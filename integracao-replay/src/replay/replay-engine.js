// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/replay/replay-engine.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Replay virtual com dois players independentes. A partida ao vivo nunca
// pausa: o replay apenas RELÊ estados reconstruídos do buffer.

import { TICK_MS } from '../core/constants.js';
import { readMeta } from '../world/match.js';

export const SPEEDS = Object.freeze([0.1, 0.25, 0.5, 0.75, 1, 1.5, 2]);

function makePlayer(id) {
  return {
    id, mode: 'live', eventId: null, name: 'Ao vivo',
    inTick: null, outTick: null, playhead: 0,
    cameraId: 'cam-1', speed: 1, playing: false, loop: false,
    preparedAt: null, playedMs: 0
  };
}

export class ReplayEngine {
  constructor({ match, buffer, bus }) {
    this.match = match;
    this.buffer = buffer;
    this.bus = bus;
    this.players = { A: makePlayer('A'), B: makePlayer('B') };
    this.selected = 'A';
    this.outputSource = 'live'; // live | A | B
    this.outputCamera = 'cam-1';
    this.directorLog = [];
    this.camerasUsed = new Set(['cam-1']);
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
    const player = this.get(id);
    if (player.cameraId !== cameraId) {
      player.cameraId = cameraId;
      this.actions.cameraSwitches += 1;
    }
    this.camerasUsed.add(cameraId);
    this.outputCamera = cameraId;
    return player;
  }
  setSpeed(id, speed) {
    if (!SPEEDS.includes(speed)) throw new Error(`velocidade inválida: ${speed}`);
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

  createEvent(id = this.selected, name = 'Lance marcado', notes = '') {
    const player = this.get(id);
    if (player.inTick == null || player.outTick == null || player.outTick <= player.inTick) return null;
    const event = this.bus.emit({
      type: 'MANUAL', tick: player.inTick, inTick: player.inTick,
      outTick: player.outTick, name, notes,
      cameraId: player.cameraId, speed: player.speed, source: 'operator'
    });
    const pinned = this.buffer.pinEvent(event.id, player.inTick, player.outTick);
    event.frameCount = pinned.ticks.length;
    this.actions.eventsCreated += 1;
    return event;
  }

  prepare(id, event) {
    const player = this.get(id);
    player.mode = 'event';
    player.eventId = event.id;
    player.name = event.name || event.type;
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
      type: 'GOAL', name: event.name || 'Gol',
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
      player.name = 'Buffer';
      // MARCAÇÕES já feitas pelo operador não podem ser perdidas ao navegar.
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
    player.playhead = Math.max(player.inTick, Math.min(player.outTick, Math.round(player.playhead) + delta));
    this.actions.frameSteps += 1;
    return player;
  }

  goLive(id = this.selected) {
    const player = this.get(id);
    player.mode = 'live';
    player.eventId = null;
    player.name = 'Ao vivo';
    player.playing = false;
    player.playhead = this.liveTick();
    if (this.outputSource === id) this.outputSource = 'live';
    this.actions.returnedLive = true;
    return player;
  }

  onAir(source = this.selected, cameraId = null) {
    if (source !== 'live' && !this.players[source]) throw new Error(`fonte inválida: ${source}`);
    this.outputSource = source;
    if (cameraId) this.outputCamera = cameraId;
    return this.outputSource;
  }

  // Avanço real do tempo de reprodução: velocidade altera o playhead,
  // não apenas o número exibido na interface.
  step(dtMs) {
    for (const player of Object.values(this.players)) {
      if (player.mode !== 'event' || !player.playing) continue;
      player.playedMs += dtMs;
      player.playhead += (dtMs / TICK_MS) * player.speed;
      if (player.playhead >= player.outTick) {
        if (player.loop) player.playhead = player.inTick;
        else { player.playhead = player.outTick; player.playing = false; }
      }
      if (player.playhead < player.inTick) player.playhead = player.inTick;
    }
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

  command(text) {
    const raw = String(text || '').trim().toLowerCase();
    if (!raw) return { ok: false, reply: 'Comando vazio.' };
    this.directorLog.push({ text: String(text), tick: this.liveTick(), at: Date.now() });
    this.actions.directorCommands += 1;
    const result = (reply, ok = true) => ({ ok, reply });

    if (/(volta|voltar).*(vivo|live)|^\s*live\s*$/.test(raw)) {
      this.goLive(this.selected);
      this.onAir('live');
      return result('Volta ao vivo.');
    }
    if (/(prepara|preparar|quero).*(gol|goal)/.test(raw)) {
      const goal = this.bus.latest('GOAL', 1)[0];
      if (!goal) return result('Ainda não há gol registrado.', false);
      this.prepareGoal(this.selected, goal);
      return result(`Gol preparado no player ${this.selected}.`);
    }
    if (/(segundo replay|player\s*b|prepara.*b\b)/.test(raw)) {
      this.select('B');
      return result('Player B selecionado.');
    }
    if (/(outro|outro.*ângulo|outro.*angulo).*(câmera|camera|ângulo|angulo)/.test(raw)) {
      const index = CAMERA_IDS.indexOf(this.get().cameraId);
      this.setCamera(this.selected, CAMERA_IDS[(index + 1) % CAMERA_IDS.length]);
      return result(`Ângulo alterado para ${this.get().cameraId}.`);
    }
    const cam = raw.match(/c[âa]mera\s*([1-8])/);
    if (cam) {
      this.setCamera(this.selected, `cam-${cam[1]}`);
      return result(`Câmera ${cam[1]} no player ${this.selected}.`);
    }
    const pct = raw.match(/(\d+)\s*%/);
    if (pct && !/(roda|rodar|reproduz|play)/.test(raw)) {
      const speed = Number(pct[1]) / 100;
      if (SPEEDS.includes(speed)) {
        this.setSpeed(this.selected, speed);
        return result(`Velocidade ${pct[1]}% no player ${this.selected}.`);
      }
      return result('Velocidade não disponível.', false);
    }
    if (/mais lento|mais devagar/.test(raw)) {
      const index = SPEEDS.indexOf(this.get().speed);
      this.setSpeed(this.selected, SPEEDS[Math.max(0, index - 1)]);
      return result('Mais lento.');
    }
    if (/(pode rodar|roda|rodar|reproduz|reproduzir|play)/.test(raw)) {
      if (pct && SPEEDS.includes(Number(pct[1]) / 100)) this.setSpeed(this.selected, Number(pct[1]) / 100);
      this.play(this.selected);
      this.onAir(this.selected);
      return result(`Player ${this.selected} no ar${pct ? ` a ${pct[1]}%` : ''}.`);
    }
    if (/(para|pare|stop|pause)/.test(raw)) {
      this.pause(this.selected);
      return result('Reprodução pausada.');
    }
    return result('Comando reconhecido, mas sem ação vinculada.', false);
  }

  status() {
    return {
      selected: this.selected,
      outputSource: this.outputSource,
      outputCamera: this.outputCamera,
      liveTick: this.liveTick(),
      buffer: this.buffer.stats(),
      players: Object.fromEntries(Object.entries(this.players).map(([id, p]) => [id, {
        mode: p.mode, name: p.name, eventId: p.eventId,
        inTick: p.inTick, outTick: p.outTick, playhead: Math.round(p.playhead),
        cameraId: p.cameraId, speed: p.speed, playing: p.playing
      }])),
      actions: { ...this.actions }
    };
  }
}

export const CAMERA_IDS = Object.freeze([
  'cam-1', 'cam-2', 'cam-3', 'cam-4', 'cam-5', 'cam-6', 'cam-7', 'cam-8'
]);
