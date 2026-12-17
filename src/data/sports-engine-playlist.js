// Operation playlist for replay clips. Pure data: no DOM, no clock, no storage.
// Names are data objects ({ pt, en, es }) or translation keys, never hardcoded UI text.

export class Playlist {
  constructor({ max = 24 } = {}) {
    if (!Number.isInteger(max) || max <= 0) throw new Error('Invalid playlist capacity');
    this.max = max;
    this.items = [];
    this.seq = 0;
  }

  add(entry) {
    if (!entry || typeof entry !== 'object') return null;
    if (this.items.length >= this.max) return null;
    const id = entry.id || `clip-${String(this.seq + 1).padStart(3, '0')}`;
    if (this.items.some((item) => item.id === id)) return this.items.find((item) => item.id === id);
    if (!entry.id) this.seq += 1;
    const item = {
      id,
      name: entry.name ?? null,
      nameKey: entry.nameKey ?? 'clip.default',
      inTick: entry.inTick ?? null,
      outTick: entry.outTick ?? null,
      cameraId: entry.cameraId ?? 'cam-1',
      speed: entry.speed ?? 1,
      source: entry.source ?? 'operator',
      eventId: entry.eventId ?? id
    };
    this.items.push(item);
    return item;
  }

  get(id) { return this.items.find((item) => item.id === id) || null; }
  list() { return [...this.items]; }
  size() { return this.items.length; }

  remove(id) {
    const index = this.items.findIndex((item) => item.id === id);
    if (index < 0) return false;
    this.items.splice(index, 1);
    return true;
  }

  move(id, index) {
    const from = this.items.findIndex((item) => item.id === id);
    if (from < 0) return false;
    const to = Math.max(0, Math.min(this.items.length - 1, Math.round(index)));
    const [item] = this.items.splice(from, 1);
    this.items.splice(to, 0, item);
    return true;
  }

  clear() { this.items = []; this.seq = 0; return this; }

  toJSON() { return { max: this.max, seq: this.seq, items: this.list() }; }

  static fromJSON(data) {
    const playlist = new Playlist({ max: data?.max || 24 });
    playlist.seq = data?.seq || 0;
    playlist.items = Array.isArray(data?.items) ? data.items.map((item) => ({ ...item })) : [];
    return playlist;
  }
}
