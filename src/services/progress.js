// Mapa entre as chaves atuais do localStorage e um documento de progresso.
//
// Contrato público:
// - STORAGE_KEYS / isProgressKey(key): chaves reconhecidas do jogo.
// - emptySnapshot(), normalizeSnapshot(snapshot), snapshotFromEntries(entries)
// - readLocalSnapshot({ storage? }), readAdapterSnapshot(adapter)
// - writeLocalSnapshot(snapshot, { storage? }), writeSnapshotToAdapter(snapshot, adapter)
// - entriesFromSnapshot(snapshot)
// - buildCloudPayload(snapshot), parseCloudPayload(payload)
// - hasMeaningfulProgress(snapshot), hasCareer(snapshot)
// - snapshotFingerprint(snapshot)
// - difficultyOf(snapshot, phaseId), withDifficulty(snapshot, phaseId, difficulty)
//
// Chaves mapeadas (contrato com src/ui/app.js e demais UIs):
//   onair-carreira-v1             carreira (XP, dinheiro, cartas, fases)
//   onair-fase-atual              fase escolhida (string crua)
//   onair-bancada-<id>            bancada da fase + seen + difficulty
//   onair-academia-bancada-<id>   bancada do exercício
//   onair-academia-v1             progresso da Academia
//   onair-sos-v1                  progresso do Plantão SOS
//   onair-sandbox-bancada-v1      bancada do Sandbox
//   onair-layout-v1               preferências de layout
//
// Dificuldades não têm chave própria: vivem em onair-bancada-<id>.difficulty e
// são expostas em snapshot.difficulties. Nenhuma chamada Supabase mora aqui;
// este módulo só transforma dados. A nuvem é responsabilidade de sync.js.

export const STORAGE_KEYS = Object.freeze({
  career: 'onair-carreira-v1',
  phase: 'onair-fase-atual',
  benchPrefix: 'onair-bancada-',
  academyBenchPrefix: 'onair-academia-bancada-',
  academy: 'onair-academia-v1',
  sos: 'onair-sos-v1',
  sandbox: 'onair-sandbox-bancada-v1',
  layout: 'onair-layout-v1'
});

const SINGLE_KEYS = new Set([
  STORAGE_KEYS.career,
  STORAGE_KEYS.phase,
  STORAGE_KEYS.academy,
  STORAGE_KEYS.sos,
  STORAGE_KEYS.sandbox,
  STORAGE_KEYS.layout
]);

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const parseJson = (raw) => {
  if (raw == null || raw === '') return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const stableStringify = (value) => {
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  if (isObject(value)) {
    const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  const text = JSON.stringify(value);
  return text === undefined ? 'null' : text;
};

export function isProgressKey(key) {
  if (typeof key !== 'string') return false;
  if (SINGLE_KEYS.has(key)) return true;
  return key.startsWith(STORAGE_KEYS.benchPrefix) || key.startsWith(STORAGE_KEYS.academyBenchPrefix);
}

export function emptySnapshot() {
  return {
    version: 1,
    career: null,
    phase: null,
    bench: {},
    academyBench: {},
    academy: null,
    sos: null,
    sandbox: null,
    preferences: null,
    difficulties: {}
  };
}

export function normalizeSnapshot(raw) {
  const snapshot = emptySnapshot();
  if (!isObject(raw)) return snapshot;

  snapshot.career = isObject(raw.career) ? { ...raw.career } : null;
  snapshot.phase = typeof raw.phase === 'string' && raw.phase ? raw.phase : null;
  snapshot.bench = isObject(raw.bench) ? { ...raw.bench } : {};
  snapshot.academyBench = isObject(raw.academyBench) ? { ...raw.academyBench } : {};
  snapshot.academy = isObject(raw.academy) ? { ...raw.academy } : null;
  snapshot.sos = isObject(raw.sos) ? { ...raw.sos } : null;
  snapshot.sandbox = isObject(raw.sandbox) ? { ...raw.sandbox } : null;
  snapshot.preferences = isObject(raw.preferences) ? { ...raw.preferences } : null;

  const difficulties = isObject(raw.difficulties) ? { ...raw.difficulties } : {};
  for (const [id, bench] of Object.entries(snapshot.bench)) {
    if (isObject(bench) && typeof bench.difficulty === 'string') {
      difficulties[id] = bench.difficulty;
    }
  }
  snapshot.difficulties = difficulties;
  return snapshot;
}

export function snapshotFromEntries(entries = []) {
  const snapshot = emptySnapshot();
  if (!Array.isArray(entries)) return snapshot;

  for (const entry of entries) {
    if (!entry || !isProgressKey(entry.key) || entry.value == null) continue;
    const { key, value } = entry;

    if (key === STORAGE_KEYS.career) {
      snapshot.career = parseJson(value);
    } else if (key === STORAGE_KEYS.phase) {
      snapshot.phase = String(value);
    } else if (key === STORAGE_KEYS.academy) {
      snapshot.academy = parseJson(value);
    } else if (key === STORAGE_KEYS.sos) {
      snapshot.sos = parseJson(value);
    } else if (key === STORAGE_KEYS.sandbox) {
      snapshot.sandbox = parseJson(value);
    } else if (key === STORAGE_KEYS.layout) {
      snapshot.preferences = parseJson(value);
    } else if (key.startsWith(STORAGE_KEYS.academyBenchPrefix)) {
      const id = key.slice(STORAGE_KEYS.academyBenchPrefix.length);
      if (id) snapshot.academyBench[id] = parseJson(value);
    } else if (key.startsWith(STORAGE_KEYS.benchPrefix)) {
      const id = key.slice(STORAGE_KEYS.benchPrefix.length);
      if (!id) continue;
      const parsed = parseJson(value);
      snapshot.bench[id] = parsed;
      if (isObject(parsed) && typeof parsed.difficulty === 'string') {
        snapshot.difficulties[id] = parsed.difficulty;
      }
    }
  }

  return snapshot;
}

export function entriesFromSnapshot(raw) {
  const snapshot = normalizeSnapshot(raw);
  const entries = [];

  if (snapshot.career != null) {
    entries.push({ key: STORAGE_KEYS.career, value: JSON.stringify(snapshot.career) });
  }
  if (snapshot.phase != null) {
    entries.push({ key: STORAGE_KEYS.phase, value: snapshot.phase });
  }
  for (const [id, bench] of Object.entries(snapshot.bench)) {
    if (bench == null) continue;
    entries.push({ key: `${STORAGE_KEYS.benchPrefix}${id}`, value: JSON.stringify(bench) });
  }
  for (const [id, bench] of Object.entries(snapshot.academyBench)) {
    if (bench == null) continue;
    entries.push({ key: `${STORAGE_KEYS.academyBenchPrefix}${id}`, value: JSON.stringify(bench) });
  }
  if (snapshot.academy != null) {
    entries.push({ key: STORAGE_KEYS.academy, value: JSON.stringify(snapshot.academy) });
  }
  if (snapshot.sos != null) {
    entries.push({ key: STORAGE_KEYS.sos, value: JSON.stringify(snapshot.sos) });
  }
  if (snapshot.sandbox != null) {
    entries.push({ key: STORAGE_KEYS.sandbox, value: JSON.stringify(snapshot.sandbox) });
  }
  if (snapshot.preferences != null) {
    entries.push({ key: STORAGE_KEYS.layout, value: JSON.stringify(snapshot.preferences) });
  }

  entries.sort((a, b) => a.key.localeCompare(b.key));
  return entries;
}

function storageEntries(storage) {
  const entries = [];
  if (!storage) return entries;
  try {
    const total = Number(storage.length) || 0;
    for (let i = 0; i < total; i += 1) {
      const key = storage.key(i);
      if (key == null) continue;
      if (!isProgressKey(key)) continue;
      entries.push({ key, value: storage.getItem(key) });
    }
  } catch {
    return [];
  }
  entries.sort((a, b) => a.key.localeCompare(b.key));
  return entries;
}

export function readLocalSnapshot({ storage = globalThis.localStorage, entries = null } = {}) {
  if (Array.isArray(entries)) return snapshotFromEntries(entries);
  return snapshotFromEntries(storageEntries(storage));
}

export function writeLocalSnapshot(raw, { storage = globalThis.localStorage, replace = false } = {}) {
  if (!storage) return 0;
  const entries = entriesFromSnapshot(raw);
  const target = new Set(entries.map((entry) => entry.key));

  try {
    if (replace) {
      for (const entry of storageEntries(storage)) {
        if (!target.has(entry.key)) storage.removeItem(entry.key);
      }
    }
    for (const entry of entries) storage.setItem(entry.key, entry.value);
    return entries.length;
  } catch {
    return 0;
  }
}

export async function readAdapterSnapshot(adapter) {
  if (!adapter?.list) return emptySnapshot();
  const entries = await adapter.list();
  return snapshotFromEntries((entries || []).filter((entry) => isProgressKey(entry.key)));
}

export async function writeSnapshotToAdapter(raw, adapter, { replace = false } = {}) {
  if (!adapter?.set) return 0;
  const entries = entriesFromSnapshot(raw);
  const target = new Set(entries.map((entry) => entry.key));

  if (replace && adapter.list && adapter.remove) {
    const current = await adapter.list();
    for (const entry of current || []) {
      if (isProgressKey(entry.key) && !target.has(entry.key)) {
        await adapter.remove(entry.key);
      }
    }
  }

  for (const entry of entries) {
    await adapter.set(entry.key, entry.value);
  }
  return entries.length;
}

export function hasCareer(snapshot) {
  return isObject(snapshot?.career);
}

export function hasMeaningfulProgress(raw) {
  const snapshot = normalizeSnapshot(raw);
  return Boolean(
    snapshot.career ||
    snapshot.phase ||
    Object.keys(snapshot.bench).length ||
    Object.keys(snapshot.academyBench).length ||
    snapshot.academy ||
    snapshot.sos ||
    snapshot.sandbox ||
    snapshot.preferences
  );
}

export function buildCloudPayload(raw, { savedAt = new Date().toISOString() } = {}) {
  return {
    schema: 1,
    savedAt,
    progress: normalizeSnapshot(raw)
  };
}

export function parseCloudPayload(payload) {
  if (!isObject(payload)) return emptySnapshot();
  if (isObject(payload.progress)) return normalizeSnapshot(payload.progress);
  // Aceita um snapshot cru (payload antigo ou gravado por outra ferramenta).
  return normalizeSnapshot(payload);
}

export function snapshotFingerprint(raw) {
  return stableStringify(normalizeSnapshot(raw));
}

export function difficultyOf(snapshot, phaseId) {
  const normalized = normalizeSnapshot(snapshot);
  const bench = normalized.bench?.[phaseId];
  if (isObject(bench) && typeof bench.difficulty === 'string') return bench.difficulty;
  return normalized.difficulties?.[phaseId] || null;
}

export function withDifficulty(raw, phaseId, difficulty) {
  const snapshot = normalizeSnapshot(raw);
  if (!phaseId) return snapshot;
  const bench = isObject(snapshot.bench[phaseId]) ? { ...snapshot.bench[phaseId] } : {};
  if (difficulty == null) {
    delete bench.difficulty;
    delete snapshot.difficulties[phaseId];
  } else {
    bench.difficulty = String(difficulty);
    snapshot.difficulties[phaseId] = bench.difficulty;
  }
  snapshot.bench[phaseId] = bench;
  return snapshot;
}
