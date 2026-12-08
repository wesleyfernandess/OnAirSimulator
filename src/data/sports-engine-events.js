// Single event contract shared by the match, replay players, playlist and UI.
// Events are plain objects; no side effects and no wall-clock timestamps.

export const EVENT_TYPES = Object.freeze([
  'KICKOFF', 'POSSESSION', 'PASS', 'SHOT', 'SAVE', 'GOAL', 'FOUL', 'OUT', 'MANUAL'
]);

export class EventBus {
  constructor(matchId = 'match-001') {
    this.matchId = matchId;
    this.events = [];
    this.listeners = new Map();
    this.seq = 0;
  }

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    return () => this.off(type, fn);
  }

  off(type, fn) {
    this.listeners.get(type)?.delete(fn);
  }

  emit(event) {
    const full = {
      id: event.id || `event-${String(this.seq + 1).padStart(3, '0')}`,
      matchId: event.matchId || this.matchId,
      tick: event.tick ?? 0,
      timestampMs: event.timestampMs ?? 0,
      source: event.source || 'engine',
      ...event
    };
    if (!event.id) this.seq += 1;
    this.events.push(full);
    for (const type of [full.type, '*']) {
      for (const fn of this.listeners.get(type) || []) fn(full);
    }
    return full;
  }

  byType(type) {
    return this.events.filter((event) => event.type === type);
  }

  since(tick) {
    return this.events.filter((event) => event.tick >= tick);
  }

  latest(type, count = 8) {
    const list = type ? this.byType(type) : this.events;
    return list.slice(-count).reverse();
  }

  clear() {
    this.events = [];
    this.seq = 0;
  }
}
