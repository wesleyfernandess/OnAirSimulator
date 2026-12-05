// Progresso LOCAL da frente de replay. Não cria conta, não cria projeto
// Supabase e não envia pontuação ao servidor. A camada oficial de carreira
// do OnAirSimulator poderá substituir este módulo na integração consolidada.

const KEY = 'onair-replay-progress-v1';

function storage() {
  if (typeof localStorage === 'undefined') return null;
  return localStorage;
}

export function defaultProgress() {
  return { levels: {}, unlocked: [1], playlists: [], updatedAt: null };
}

export function loadProgress() {
  const store = storage();
  if (!store) return defaultProgress();
  try {
    const parsed = JSON.parse(store.getItem(KEY) || 'null');
    if (!parsed || typeof parsed !== 'object') return defaultProgress();
    return {
      levels: parsed.levels || {},
      unlocked: Array.isArray(parsed.unlocked) && parsed.unlocked.length ? parsed.unlocked : [1],
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
      updatedAt: parsed.updatedAt || null
    };
  } catch (error) {
    return defaultProgress();
  }
}

function persist(progress) {
  const store = storage();
  if (!store) return progress;
  progress.updatedAt = new Date().toISOString();
  store.setItem(KEY, JSON.stringify(progress));
  return progress;
}

export function recordResult(levelId, result) {
  const progress = loadProgress();
  const id = Number(levelId);
  if (result.passed) {
    const previous = progress.levels[id];
    if (!previous || (result.score || 0) >= (previous.score || 0)) {
      progress.levels[id] = { score: result.score, passed: true, at: new Date().toISOString() };
    }
    if (id < 7 && !progress.unlocked.includes(id + 1)) progress.unlocked.push(id + 1);
    progress.unlocked.sort((a, b) => a - b);
  }
  return persist(progress);
}

export function isUnlocked(levelId, progress = loadProgress()) {
  return progress.unlocked.includes(Number(levelId));
}

export function savePlaylist(name, events) {
  const progress = loadProgress();
  const record = {
    id: `pl-${Date.now()}`,
    name: name || `Playlist ${progress.playlists.length + 1}`,
    events: (events || []).map((event) => ({
      id: event.id, type: event.type, name: event.name,
      inTick: event.inTick, outTick: event.outTick,
      cameraId: event.cameraId, speed: event.speed
    })),
    at: new Date().toISOString()
  };
  progress.playlists.push(record);
  persist(progress);
  return record;
}

export function clearProgress() {
  const store = storage();
  if (store) store.removeItem(KEY);
  return defaultProgress();
}
