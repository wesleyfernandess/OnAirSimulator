// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/events/event-bus.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Contrato único de acontecimentos. Um mesmo gol é emitido uma única vez
// e distribuído para replay, placar, GC, áudio, direção e avaliação.

export const EVENT_TYPES = Object.freeze([
  'KICKOFF', 'POSSESSION', 'PASS', 'SHOT', 'SAVE', 'GOAL', 'FOUL', 'OUT', 'MANUAL'
]);

export class EventBus {
  constructor(matchId) {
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
      id: event.id || `event-${String(++this.seq).padStart(3, '0')}`,
      matchId: event.matchId || this.matchId,
      tick: event.tick ?? 0,
      timestampMs: event.timestampMs ?? 0,
      source: event.source || 'engine',
      ...event
    };
    if (!full.id.startsWith('event-')) this.seq += 1;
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
}
