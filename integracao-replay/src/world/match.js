// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/world/match.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Estado canônico da partida. Uma única simulação alimenta câmeras, replay,
// placar, eventos, grafismo e avaliação. Sem Math.random e sem relógio real.

import { createRng, range } from '../core/rng.js';
import {
  TICK_MS, DT, FIELD, TEAMS, ROLES, STATE_CODES,
  SNAPSHOT_STRIDE, PLAYER_STRIDE, DEFAULT_SEED, SCENARIOS
} from '../core/constants.js';
import { EventBus } from '../events/event-bus.js';

export const PLAYER_OFFSET = 0;
export const BALL_OFFSET = 22 * PLAYER_STRIDE; // 132
export const META_OFFSET = BALL_OFFSET + 8;    // 140

const FORMATION = {
  GK: { x: -47, ys: [0] },
  DEF: { x: -31, ys: [-26, -9, 9, 26] },
  MID: { x: -11, ys: [-23, -8, 8, 23] },
  FWD: { x: 10, ys: [-12, 12] }
};

function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

function buildPlayers() {
  const players = [];
  for (const team of TEAMS) {
    let number = 1;
    for (const role of ROLES) {
      for (const y of FORMATION[role].ys) {
        const x = FORMATION[role].x * team.dir;
        players.push({
          id: `${team.id}-${String(number).padStart(2, '0')}`,
          team: team.id, dir: team.dir, role, number,
          baseX: x, baseY: y,
          x, y, z: 0, vx: 0, vy: 0,
          heading: team.dir > 0 ? 0 : Math.PI,
          speed: role === 'GK' ? 7.2 : role === 'DEF' ? 8.4 : role === 'MID' ? 9.1 : 9.6
        });
        number += 1;
      }
    }
  }
  return players;
}

export function readPlayer(snapshot, index) {
  const o = PLAYER_OFFSET + index * PLAYER_STRIDE;
  return {
    x: snapshot[o], y: snapshot[o + 1], z: snapshot[o + 2],
    vx: snapshot[o + 3], vy: snapshot[o + 4], heading: snapshot[o + 5]
  };
}

export function readBall(snapshot) {
  const o = BALL_OFFSET;
  return {
    x: snapshot[o], y: snapshot[o + 1], z: snapshot[o + 2],
    vx: snapshot[o + 3], vy: snapshot[o + 4], vz: snapshot[o + 5],
    possessorIndex: snapshot[o + 6] | 0, lastTouchIndex: snapshot[o + 7] | 0
  };
}

export function readMeta(snapshot) {
  const o = META_OFFSET;
  return {
    tick: snapshot[o] | 0, clockMs: snapshot[o + 1],
    scoreBlue: snapshot[o + 2] | 0, scoreOrange: snapshot[o + 3] | 0,
    period: snapshot[o + 4] | 0, stateCode: snapshot[o + 5] | 0,
    restartTimer: snapshot[o + 6] | 0
  };
}

export class Match {
  constructor({ seed = DEFAULT_SEED, scenario = 'auto', matchId = 'match-001', bus = null } = {}) {
    if (!SCENARIOS.includes(scenario)) throw new Error(`cenário desconhecido: ${scenario}`);
    this.seed = seed;
    this.scenario = scenario;
    this.matchId = matchId;
    this.rng = createRng(`${seed}|${scenario}`);
    this.bus = bus || new EventBus(matchId);
    this.players = buildPlayers();
    this.ball = { x: 0, y: 0, z: 0.12, vx: 0, vy: 0, vz: 0, possessor: null, lastTouch: null };
    this.tick = 0;
    this.clockMs = 0;
    this.simTimeMs = 0;
    this.period = 1;
    this.state = 'kickoff';
    this.restartTimer = 18;
    this.score = { blue: 0, orange: 0 };
    this.possessionTeam = null;
    this.scriptFired = false;
    this.foulCooldown = 0;
    this.stats = { shots: 0, saves: 0, goals: 0, passes: 0, fouls: 0, outs: 0 };
  }

  get teamById() { return Object.fromEntries(TEAMS.map((team) => [team.id, team])); }
  playerById(id) { return this.players.find((p) => p.id === id); }
  indexOf(id) { return this.players.findIndex((p) => p.id === id); }

  emit(type, extra = {}) {
    return this.bus.emit({
      type, tick: this.tick, timestampMs: this.simTimeMs,
      matchId: this.matchId, ...extra
    });
  }

  step() {
    this.tick += 1;
    this.simTimeMs += TICK_MS;
    this.clockMs += TICK_MS;
    if (this.foulCooldown > 0) this.foulCooldown -= 1;

    this.applyScenario();
    if (this.state !== 'playing') {
      this.restartTimer -= 1;
      if (this.restartTimer <= 0) this.finishRestart();
      return;
    }

    this.updatePlayers();
    this.updateBall();
    this.checkGoal();
    if (this.state !== 'playing') return;
    this.checkOut();
  }

  finishRestart() {
    if (this.state === 'goal' || this.state === 'foul') {
      for (const player of this.players) {
        player.x = player.baseX;
        player.y = player.baseY;
        player.vx = 0; player.vy = 0;
        player.heading = player.dir > 0 ? 0 : Math.PI;
      }
      this.ball.x = 0; this.ball.y = 0; this.ball.z = 0.12;
      this.ball.vx = 0; this.ball.vy = 0; this.ball.vz = 0;
      this.ball.possessor = null; this.ball.lastTouch = null;
      this.possessionTeam = null;
      this.state = 'kickoff';
      this.restartTimer = 12;
    } else if (this.state === 'kickoff') {
      this.state = 'playing';
      const starter = this.playerById('blue-06');
      this.ball.possessor = starter.id;
      this.ball.lastTouch = starter.id;
      this.possessionTeam = 'blue';
      this.emit('KICKOFF', { teamId: 'blue', playerId: starter.id, position: { x: 0, y: 0 } });
    }
  }

  applyScenario() {
    if (this.scenario === 'auto' || this.scriptFired || this.tick !== 60 || this.state !== 'playing') return;
    this.scriptFired = true;
    const striker = this.playerById('blue-11');
    if (this.scenario === 'long-goal') {
      striker.x = 34; striker.y = 0; striker.vx = 0; striker.vy = 0;
      const keeper = this.playerById('orange-01');
      keeper.x = 47; keeper.y = 12; keeper.vx = 0; keeper.vy = 0;
      for (const p of this.players) {
        if (p.team === 'orange' && p.role !== 'GK') {
          p.x = Math.min(p.x, 16);
          p.y = p.y >= 0 ? clamp(p.y + 9, -32, 32) : clamp(p.y - 9, -32, 32);
        }
      }
      this.ball.x = 34.9; this.ball.y = 0; this.ball.z = 0.12;
      this.forceShot(striker, 1.2, 27, 0.35);
    } else if (this.scenario === 'save') {
      striker.x = 29; striker.y = 0; striker.vx = 0; striker.vy = 0;
      const keeper = this.playerById('orange-01');
      keeper.x = 47; keeper.y = 0; keeper.vx = 0; keeper.vy = 0;
      for (const p of this.players) {
        if (p.team === 'orange' && p.role !== 'GK') p.x = Math.min(p.x, 12);
      }
      this.ball.x = 29.9; this.ball.y = 0; this.ball.z = 0.12;
      this.forceShot(striker, 0, 28, 0.15);
    } else if (this.scenario === 'counter') {
      striker.x = -26; striker.y = 12; striker.vx = 0; striker.vy = 0;
      for (const p of this.players) {
        if (p.team === 'orange' && p.role !== 'GK' && p.x > -14) p.x = -14 - this.rng() * 8;
      }
      this.ball.x = -25; this.ball.y = 12; this.ball.z = 0.12;
      this.ball.possessor = striker.id; this.ball.lastTouch = striker.id;
      this.possessionTeam = 'blue';
    }
  }

  forceShot(player, targetY, speed, vz) {
    const goalX = player.dir * FIELD.length / 2;
    const dx = goalX - this.ball.x;
    const dy = targetY - this.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    this.ball.vx = (dx / len) * speed;
    this.ball.vy = (dy / len) * speed;
    this.ball.vz = vz;
    this.ball.possessor = null;
    this.ball.lastTouch = player.id;
    this.stats.shots += 1;
    this.emit('SHOT', {
      type: 'SHOT', teamId: player.team, playerId: player.id,
      from: { x: this.ball.x, y: this.ball.y },
      target: { x: goalX, y: targetY }, speed, source: 'scenario'
    });
  }

  nearestOpponent(player) {
    let best = Infinity;
    for (const other of this.players) {
      if (other.team === player.team) continue;
      const d = Math.hypot(other.x - player.x, other.y - player.y);
      if (d < best) best = d;
    }
    return best;
  }

  moveTowards(player, targetX, targetY, factor = 1) {
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    const desired = Math.min(player.speed * factor, dist / DT);
    const vx = (dx / dist) * desired;
    const vy = (dy / dist) * desired;
    player.vx += (vx - player.vx) * 0.28;
    player.vy += (vy - player.vy) * 0.28;
    const magnitude = Math.hypot(player.vx, player.vy);
    if (magnitude > player.speed) {
      player.vx = (player.vx / magnitude) * player.speed;
      player.vy = (player.vy / magnitude) * player.speed;
    }
    player.x = clamp(player.x + player.vx * DT, -FIELD.length / 2 + 0.5, FIELD.length / 2 - 0.5);
    player.y = clamp(player.y + player.vy * DT, -FIELD.width / 2 + 0.5, FIELD.width / 2 - 0.5);
    if (magnitude > 0.3) player.heading = Math.atan2(player.vy, player.vx);
  }

  updatePlayers() {
    const holder = this.ball.possessor ? this.playerById(this.ball.possessor) : null;
    const defendingTeam = holder ? (holder.team === 'blue' ? 'orange' : 'blue') : null;
    for (const player of this.players) {
      if (player.role === 'GK') this.updateKeeper(player, holder, defendingTeam);
      else if (holder && holder.id === player.id) this.updateCarrier(player);
      else this.updateOffBall(player, holder, defendingTeam);
    }
  }

  updateCarrier(player) {
    const goalX = player.dir * FIELD.length / 2;
    const distance = Math.abs(goalX - player.x);
    const pressure = this.nearestOpponent(player);
    if (distance < 29 && pressure > 2.2 && this.rng() < 0.045) {
      this.shoot(player);
      return;
    }
    if (pressure < 2.8 && this.rng() < 0.07) {
      this.pass(player);
      return;
    }
    const targetY = clamp(player.y * 0.82 + range(this.rng, -2.5, 2.5), -26, 26);
    const targetX = goalX - player.dir * (distance < 16 ? 0.5 : 3);
    this.moveTowards(player, targetX, targetY);
    this.ball.x = player.x + Math.cos(player.heading) * 0.95;
    this.ball.y = player.y + Math.sin(player.heading) * 0.95;
    this.ball.z = 0.12;
    this.ball.vx = player.vx;
    this.ball.vy = player.vy;
    this.ball.vz = 0;
    this.ball.lastTouch = player.id;
  }

  shoot(player) {
    const goalX = player.dir * FIELD.length / 2;
    const offset = this.scenario === 'auto'
      ? range(this.rng, -FIELD.goalWidth / 2 + 0.6, FIELD.goalWidth / 2 - 0.6)
      : 0;
    const dx = goalX - this.ball.x;
    const dy = offset - this.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = range(this.rng, 23, 29);
    this.ball.vx = (dx / len) * speed;
    this.ball.vy = (dy / len) * speed;
    this.ball.vz = range(this.rng, 0.1, 1.1);
    this.ball.possessor = null;
    this.ball.lastTouch = player.id;
    this.stats.shots += 1;
    this.emit('SHOT', {
      teamId: player.team, playerId: player.id,
      from: { x: this.ball.x, y: this.ball.y },
      target: { x: goalX, y: offset }, speed
    });
  }

  pass(player) {
    const candidates = this.players.filter((p) => p.team === player.team && p.role !== 'GK' && p.id !== player.id);
    let best = null;
    let bestScore = -Infinity;
    for (const mate of candidates) {
      const forward = (mate.x - player.x) * player.dir;
      const danger = this.nearestOpponent(mate);
      const score = forward * 1.4 + danger * 0.9 + this.rng() * 2;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    if (!best) return;
    const dx = best.x - this.ball.x;
    const dy = best.y - this.ball.y;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 13 + len * 0.18;
    this.ball.vx = (dx / len) * speed;
    this.ball.vy = (dy / len) * speed;
    this.ball.vz = 0.4;
    this.ball.possessor = null;
    this.ball.lastTouch = player.id;
    this.stats.passes += 1;
    this.emit('PASS', {
      teamId: player.team, playerId: player.id, targetPlayerId: best.id,
      from: { x: this.ball.x, y: this.ball.y }, to: { x: best.x, y: best.y }
    });
  }

  updateOffBall(player, holder, defendingTeam) {
    const weDefend = defendingTeam === player.team;
    if (holder && !weDefend) {
      const shift = player.role === 'FWD' ? 0.65 : 0.42;
      const targetX = player.baseX + (this.ball.x - player.baseX) * shift;
      const targetY = player.baseY + (this.ball.y - player.baseY) * shift;
      this.moveTowards(player, targetX, targetY, 0.92);
      return;
    }
    if (weDefend || (!holder && player.role !== 'GK')) {
      let closest = null;
      let closestDistance = Infinity;
      for (const mate of this.players) {
        if (mate.team !== player.team || mate.role === 'GK') continue;
        const d = Math.hypot(mate.x - this.ball.x, mate.y - this.ball.y);
        if (d < closestDistance) { closestDistance = d; closest = mate; }
      }
      if (closest && closest.id === player.id) {
        this.moveTowards(player, this.ball.x, this.ball.y, 1);
      } else if (closest) {
        const opponent = holder || this.players.reduce((a, b) => {
          const da = Math.hypot(a.x - player.x, a.y - player.y);
          const db = Math.hypot(b.x - player.x, b.y - player.y);
          return db < da ? b : a;
        }, this.players[0]);
        this.moveTowards(player, opponent.x - player.dir * 1.6, opponent.y, 0.9);
      }
    }
  }

  updateKeeper(player, holder, defendingTeam) {
    const ownGoalX = -player.dir * FIELD.length / 2;
    const targetX = ownGoalX + player.dir * 1.4;
    const targetY = clamp(this.ball.y * 0.55, -4.6, 4.6);
    this.moveTowards(player, targetX, targetY, 0.85);

    const incomingTowardsGoal = this.ball.vx * player.dir < 0;
    const distance = Math.abs(ownGoalX - this.ball.x);
    const laterallyClose = Math.abs(this.ball.y - player.y) < FIELD.saveRadius;
    const free = !holder || holder.team !== player.team;
    if (free && incomingTowardsGoal && distance < 8 && laterallyClose && this.ball.z < 2.2) {
      this.ball.vx = -this.ball.vx * 0.62 + player.dir * 3.5;
      this.ball.vy = (this.ball.y - player.y) * 1.4 + range(this.rng, -1.2, 1.2);
      this.ball.vz = 1.4;
      this.ball.lastTouch = player.id;
      this.stats.saves += 1;
      this.emit('SAVE', {
        teamId: player.team, playerId: player.id,
        position: { x: this.ball.x, y: this.ball.y, z: this.ball.z }
      });
      this.ball.x += player.dir * 0.8;
    }
    if (holder && holder.team === player.team && distance < 12 && this.rng() < 0.035) {
      this.pass(player);
    }
  }

  updateBall() {
    if (this.ball.possessor) return;
    this.ball.x += this.ball.vx * DT;
    this.ball.y += this.ball.vy * DT;
    this.ball.z += this.ball.vz * DT;
    this.ball.vz -= 9.81 * DT;
    this.ball.vx *= 0.999;
    this.ball.vy *= 0.999;
    if (this.ball.z <= 0) {
      this.ball.z = 0;
      this.ball.vz = this.ball.vz < -1.5 ? -this.ball.vz * 0.45 : 0;
      this.ball.vx *= 0.986;
      this.ball.vy *= 0.986;
    }
    const speed = Math.hypot(this.ball.vx, this.ball.vy);
    if (speed > 16 || this.ball.z > 0.9) return;
    let nearest = null;
    let distance = Infinity;
    for (const player of this.players) {
      const d = Math.hypot(player.x - this.ball.x, player.y - this.ball.y);
      if (d < distance) { distance = d; nearest = player; }
    }
    if (nearest && distance < FIELD.controlRadius) {
      const previousTeam = this.possessionTeam;
      this.ball.possessor = nearest.id;
      this.ball.lastTouch = nearest.id;
      this.possessionTeam = nearest.team;
      if (previousTeam && previousTeam !== nearest.team) {
        this.emit('POSSESSION', { teamId: nearest.team, playerId: nearest.id, position: { x: this.ball.x, y: this.ball.y } });
      }
    }
  }

  checkGoal() {
    const half = FIELD.length / 2;
    const inGoal = Math.abs(this.ball.y) <= FIELD.goalWidth / 2 && this.ball.z <= FIELD.goalHeight;
    let scoringTeam = null;
    if (this.ball.x >= half && inGoal) scoringTeam = 'blue';
    else if (this.ball.x <= -half && inGoal) scoringTeam = 'orange';
    if (!scoringTeam) return;
    this.score[scoringTeam] += 1;
    this.stats.goals += 1;
    this.state = 'goal';
    this.restartTimer = 66;
    this.ball.possessor = null;
    this.emit('GOAL', {
      teamId: scoringTeam,
      playerId: this.ball.lastTouch || `${scoringTeam}-11`,
      position: { x: this.ball.x, y: this.ball.y, z: this.ball.z },
      score: { ...this.score }, period: this.period
    });
  }

  checkOut() {
    const halfLength = FIELD.length / 2;
    const halfWidth = FIELD.width / 2;
    const outSide = Math.abs(this.ball.y) > halfWidth || Math.abs(this.ball.x) > halfLength + 1;
    if (!outSide) return;
    const lastTeam = this.ball.lastTouch ? this.playerById(this.ball.lastTouch)?.team : null;
    const receivingTeam = lastTeam === 'blue' ? 'orange' : 'blue';
    this.ball.y = clamp(this.ball.y, -halfWidth + 0.6, halfWidth - 0.6);
    this.ball.x = clamp(this.ball.x, -halfLength + 0.6, halfLength - 0.6);
    this.ball.vx = 0; this.ball.vy = 0; this.ball.vz = 0;
    let nearest = null;
    let distance = Infinity;
    for (const player of this.players) {
      if (player.team !== receivingTeam) continue;
      const d = Math.hypot(player.x - this.ball.x, player.y - this.ball.y);
      if (d < distance) { distance = d; nearest = player; }
    }
    if (nearest) {
      this.ball.possessor = nearest.id;
      this.ball.lastTouch = nearest.id;
      this.possessionTeam = receivingTeam;
    }
    this.stats.outs += 1;
    this.emit('OUT', { teamId: receivingTeam, position: { x: this.ball.x, y: this.ball.y } });
  }

  writeSnapshot(target, offset = 0) {
    let o = offset;
    for (const player of this.players) {
      target[o] = player.x; target[o + 1] = player.y; target[o + 2] = player.z;
      target[o + 3] = player.vx; target[o + 4] = player.vy; target[o + 5] = player.heading;
      o += PLAYER_STRIDE;
    }
    target[o] = this.ball.x; target[o + 1] = this.ball.y; target[o + 2] = this.ball.z;
    target[o + 3] = this.ball.vx; target[o + 4] = this.ball.vy; target[o + 5] = this.ball.vz;
    target[o + 6] = this.indexOf(this.ball.possessor) + 1;
    target[o + 7] = this.indexOf(this.ball.lastTouch) + 1;
    o += 8;
    target[o] = this.tick; target[o + 1] = this.clockMs;
    target[o + 2] = this.score.blue; target[o + 3] = this.score.orange;
    target[o + 4] = this.period; target[o + 5] = STATE_CODES.indexOf(this.state);
    target[o + 6] = this.restartTimer;
    return target;
  }

  snapshot() {
    return this.writeSnapshot(new Float32Array(SNAPSHOT_STRIDE), 0);
  }

  restore(snapshot, offset = 0) {
    let o = offset;
    for (const player of this.players) {
      player.x = snapshot[o]; player.y = snapshot[o + 1]; player.z = snapshot[o + 2];
      player.vx = snapshot[o + 3]; player.vy = snapshot[o + 4]; player.heading = snapshot[o + 5];
      o += PLAYER_STRIDE;
    }
    this.ball.x = snapshot[o]; this.ball.y = snapshot[o + 1]; this.ball.z = snapshot[o + 2];
    this.ball.vx = snapshot[o + 3]; this.ball.vy = snapshot[o + 4]; this.ball.vz = snapshot[o + 5];
    const holder = snapshot[o + 6] | 0;
    const lastTouch = snapshot[o + 7] | 0;
    this.ball.possessor = holder > 0 ? this.players[holder - 1].id : null;
    this.ball.lastTouch = lastTouch > 0 ? this.players[lastTouch - 1].id : null;
    o += 8;
    this.tick = snapshot[o] | 0; this.clockMs = snapshot[o + 1];
    this.score.blue = snapshot[o + 2] | 0; this.score.orange = snapshot[o + 3] | 0;
    this.period = snapshot[o + 4] | 0;
    this.state = STATE_CODES[snapshot[o + 5] | 0] || 'playing';
    this.restartTimer = snapshot[o + 6] | 0;
    this.possessionTeam = this.ball.possessor ? this.playerById(this.ball.possessor)?.team : null;
    return this;
  }
}
