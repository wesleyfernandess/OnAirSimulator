// [composição local reversível] origem: PR #33 / eddy/simulacao-replay @ debdcff
// arquivo de origem: simulador-replay/src/recording/ring-buffer.js
// Autoria: Wesley Fernandes e colaboradores do OnAirSimulator.
// Licença: todos os direitos reservados (LICENSE do repositório). Uso restrito a homologação local.
// Árvore relativa preservada: imports relativos inalterados; lógica inalterada.
// Replay virtual: guardamos ESTADOS compactos, não quatro vídeos.
// Qualquer ângulo histórico pode ser reconstruído a partir do mesmo snapshot.

export class SnapshotRingBuffer {
  constructor({ stride, seconds = 60, tickRate = 30 }) {
    if (!Number.isInteger(stride) || stride <= 0) throw new Error('stride inválido');
    if (seconds <= 0 || tickRate <= 0) throw new Error('buffer inválido');
    this.stride = stride;
    this.tickRate = tickRate;
    this.capacity = Math.ceil(seconds * tickRate);
    this.data = new Float32Array(this.capacity * stride);
    this.ticks = new Int32Array(this.capacity).fill(-1);
    this.writeIndex = 0;
    this.count = 0;
    this.pinned = new Map();
  }

  push(tick, snapshot) {
    if (snapshot.length !== this.stride) throw new Error('snapshot com stride incompatível');
    const slot = this.writeIndex;
    this.data.set(snapshot, slot * this.stride);
    this.ticks[slot] = tick;
    this.writeIndex = (slot + 1) % this.capacity;
    this.count = Math.min(this.count + 1, this.capacity);
    return slot;
  }

  get oldestTick() {
    if (this.count === 0) return null;
    return this.ticks[(this.writeIndex - this.count + this.capacity) % this.capacity];
  }

  get newestTick() {
    if (this.count === 0) return null;
    return this.ticks[(this.writeIndex - 1 + this.capacity) % this.capacity];
  }

  get(tick) {
    if (this.count === 0 || tick == null) return null;
    const t = Math.round(tick);
    if (t < this.oldestTick || t > this.newestTick) return null;
    const slot = (this.writeIndex - this.count + this.capacity + (t - this.oldestTick)) % this.capacity;
    if (this.ticks[slot] !== t) return null;
    return this.data.subarray(slot * this.stride, (slot + 1) * this.stride);
  }

  has(tick) {
    return this.get(tick) !== null;
  }

  // Preserva um trecho mesmo depois que o buffer circular avançar.
  pinEvent(eventId, fromTick, toTick) {
    const start = Math.max(fromTick, this.oldestTick ?? fromTick);
    const end = Math.min(toTick, this.newestTick ?? toTick);
    const length = Math.max(0, end - start + 1);
    const frames = new Float32Array(length * this.stride);
    const ticks = new Int32Array(length);
    for (let i = 0; i < length; i += 1) {
      const frame = this.get(start + i);
      if (!frame) continue;
      frames.set(frame, i * this.stride);
      ticks[i] = start + i;
    }
    const record = { eventId, fromTick: start, toTick: end, ticks, frames, stride: this.stride };
    this.pinned.set(eventId, record);
    return record;
  }

  getPinned(eventId, tick) {
    const record = this.pinned.get(eventId);
    if (!record) return null;
    const t = Math.round(tick);
    if (t < record.fromTick || t > record.toTick) return null;
    const i = t - record.fromTick;
    if (record.ticks[i] !== t) return null;
    return record.frames.subarray(i * this.stride, (i + 1) * this.stride);
  }

  isPinned(eventId) {
    return this.pinned.has(eventId);
  }

  clearPinned(eventId) {
    if (eventId) return this.pinned.delete(eventId);
    this.pinned.clear();
    return true;
  }

  stats() {
    return {
      capacity: this.capacity,
      count: this.count,
      oldestTick: this.oldestTick,
      newestTick: this.newestTick,
      seconds: this.count / this.tickRate,
      pinnedEvents: this.pinned.size,
      bytes: this.data.byteLength
    };
  }
}
