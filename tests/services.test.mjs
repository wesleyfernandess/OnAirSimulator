import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  SUPABASE_CONFIG,
  getSupabaseConfig,
  resetSupabaseConfig
} from '../src/config/supabase.js';
import { isConfigured, getClient, __resetClientForTests } from '../src/services/client.js';
import { sendOtp, verifyOtp, getSession, signOut, onAuthChange } from '../src/services/auth.js';
import {
  STORAGE_KEYS,
  readLocalSnapshot,
  writeLocalSnapshot,
  snapshotFromEntries,
  entriesFromSnapshot,
  difficultyOf,
  withDifficulty,
  hasMeaningfulProgress,
  buildCloudPayload,
  parseCloudPayload,
  snapshotFingerprint
} from '../src/services/progress.js';
import {
  createLocalAdapter,
  createCloudAdapter,
  createMemoryStore
} from '../src/services/storage.js';
import { createSyncEngine, SYNC_STATUS } from '../src/services/sync.js';
import { fetchLeaderboard, createRankingsService } from '../src/services/rankings.js';

const CLOCK_NOW = '2026-12-05T00:00:00.000Z';

function makeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    }
  };
}

function manualClock() {
  let callback = null;
  let nextId = 0;
  return {
    setTimer(fn) {
      callback = fn;
      nextId += 1;
      return nextId;
    },
    clearTimer() {
      callback = null;
    },
    async run() {
      const pending = callback;
      callback = null;
      if (pending) await pending();
    },
    pending() {
      return Boolean(callback);
    }
  };
}

function seedDoc(progressSnapshot, revision = 1) {
  return {
    key: 'progress',
    revision,
    payload: buildCloudPayload(progressSnapshot, { savedAt: CLOCK_NOW })
  };
}

const careerLocal = { version: 2, xp: 100, money: 10, cards: 2, phases: {} };
const careerRemote = { version: 2, xp: 900, money: 500, cards: 1, phases: { 'f1-forum': { bestStars: 3 } } };

beforeEach(() => {
  resetSupabaseConfig();
  __resetClientForTests();
});

test('modo visitante: configuração vazia não toca na rede', async () => {
  assert.equal(isConfigured(), false);
  assert.equal(isConfigured(SUPABASE_CONFIG), false);
  assert.equal(await getClient(), null);

  const otp = await sendOtp('jogador@example.com');
  assert.equal(otp.ok, false);
  assert.equal(otp.mode, 'visitor');
  assert.equal(otp.error, 'not-configured');

  const verified = await verifyOtp('jogador@example.com', '123456');
  assert.equal(verified.ok, false);
  assert.equal(verified.mode, 'visitor');
  assert.equal(verified.session, null);

  const session = await getSession();
  assert.equal(session.mode, 'visitor');
  assert.equal(session.session, null);

  const out = await signOut();
  assert.equal(out.ok, true);
  assert.equal(out.mode, 'visitor');

  const off = onAuthChange(() => {});
  assert.equal(typeof off, 'function');
  off();

  assert.deepEqual(await fetchLeaderboard(), []);
  const service = createRankingsService();
  assert.deepEqual(await service.list({ page: 2 }), []);
});

test('cliente configurado usa dublê/factory e mantém a chave pública', async () => {
  const config = {
    ...getSupabaseConfig(),
    url: 'https://exemplo.supabase.co',
    anonKey: 'chave-publica-de-teste'
  };
  assert.equal(isConfigured(config), true);

  const fake = { __fake: true };
  assert.equal(await getClient({ config, client: fake }), fake);

  let factoryConfig = null;
  const created = await getClient({
    config,
    factory: (received) => {
      factoryConfig = received;
      return { created: true };
    }
  });
  assert.equal(created.created, true);
  assert.equal(factoryConfig.url, config.url);

  // Segunda chamada usa o cache (a factory não roda de novo).
  const cached = await getClient({
    config,
    factory: () => {
      throw new Error('factory não deveria rodar');
    }
  });
  assert.equal(cached.created, true);
});

test('auth: OTP, sessão, signOut e unsubscribe com cliente falso', async () => {
  const calls = [];
  let handler = null;
  let unsubscribed = false;

  const fake = {
    auth: {
      async signInWithOtp(args) {
        calls.push(['otp', args]);
        return { error: null };
      },
      async verifyOtp(args) {
        calls.push(['verify', args]);
        return { data: { session: { access_token: 'token-teste' }, user: { id: 'u1' } }, error: null };
      },
      async getSession() {
        calls.push(['session']);
        return { data: { session: { user: { id: 'u1' } } }, error: null };
      },
      async signOut() {
        calls.push(['out']);
        return { error: null };
      },
      onAuthStateChange(callback) {
        handler = callback;
        return {
          data: {
            subscription: {
              unsubscribe() {
                unsubscribed = true;
              }
            }
          }
        };
      }
    }
  };

  const sent = await sendOtp('  jogador@example.com  ', { client: fake });
  assert.equal(sent.ok, true);
  assert.equal(sent.mode, 'cloud');
  assert.equal(calls[0][1].email, 'jogador@example.com');

  const verified = await verifyOtp('jogador@example.com', ' 654321 ', { client: fake });
  assert.equal(verified.ok, true);
  assert.equal(verified.session.access_token, 'token-teste');
  assert.equal(calls[1][1].token, '654321');

  const session = await getSession({ client: fake });
  assert.equal(session.mode, 'cloud');
  assert.equal(session.user.id, 'u1');

  const out = await signOut({ client: fake });
  assert.equal(out.ok, true);

  const events = [];
  const off = onAuthChange((current, event) => events.push([current, event]), { client: fake });
  assert.equal(typeof handler, 'function');
  handler('SIGNED_IN', { user: { id: 'u1' } });
  assert.equal(events.length, 1);
  assert.equal(events[0][1], 'SIGNED_IN');
  off();
  assert.equal(unsubscribed, true);
});

test('progresso: mapeia todas as chaves atuais e faz round-trip', () => {
  const bench = {
    state: { devices: [{ uid: 'camera#1', type: 'camera-mirrorless', x: 0, y: 0 }], cables: [] },
    seen: true,
    difficulty: 'facil'
  };
  const academyBench = { state: { devices: [] } };
  const academy = { version: 1, completed: { a1: { at: '2026-01-01' } }, attempts: { a2: 2 } };
  const sos = { version: 1, completed: {}, attempts: { s1: 1 } };
  const sandbox = { state: { devices: [] } };
  const preferences = { cat: false, side: true };

  const source = makeStorage({
    [STORAGE_KEYS.career]: JSON.stringify(careerLocal),
    [STORAGE_KEYS.phase]: 'f2-podcast',
    [`${STORAGE_KEYS.benchPrefix}f2-podcast`]: JSON.stringify(bench),
    [`${STORAGE_KEYS.academyBenchPrefix}a1`]: JSON.stringify(academyBench),
    [STORAGE_KEYS.academy]: JSON.stringify(academy),
    [STORAGE_KEYS.sos]: JSON.stringify(sos),
    [STORAGE_KEYS.sandbox]: JSON.stringify(sandbox),
    [STORAGE_KEYS.layout]: JSON.stringify(preferences),
    'onair-chave-desconhecida': 'ignorar',
    'outro-app': 'ignorar'
  });

  const snapshot = readLocalSnapshot({ storage: source });
  assert.deepEqual(snapshot.career, careerLocal);
  assert.equal(snapshot.phase, 'f2-podcast');
  assert.deepEqual(snapshot.bench['f2-podcast'], bench);
  assert.deepEqual(snapshot.academyBench.a1, academyBench);
  assert.deepEqual(snapshot.academy, academy);
  assert.deepEqual(snapshot.sos, sos);
  assert.deepEqual(snapshot.sandbox, sandbox);
  assert.deepEqual(snapshot.preferences, preferences);
  assert.equal(snapshot.difficulties['f2-podcast'], 'facil');
  assert.equal(difficultyOf(snapshot, 'f2-podcast'), 'facil');
  assert.equal(hasMeaningfulProgress(snapshot), true);

  const entries = entriesFromSnapshot(snapshot);
  assert.ok(entries.every((entry) => entry.key !== 'onair-chave-desconhecida'));
  assert.ok(entries.every((entry) => entry.key.startsWith('onair-')));

  const target = makeStorage();
  assert.equal(writeLocalSnapshot(snapshot, { storage: target }), entries.length);
  const again = readLocalSnapshot({ storage: target });
  assert.deepEqual(again, snapshot);
  assert.equal(snapshotFingerprint(again), snapshotFingerprint(snapshot));

  const changed = withDifficulty(again, 'f2-podcast', 'treinamento');
  assert.equal(difficultyOf(changed, 'f2-podcast'), 'treinamento');
  assert.equal(changed.bench['f2-podcast'].difficulty, 'treinamento');

  const fromEmpty = snapshotFromEntries([]);
  assert.equal(hasMeaningfulProgress(fromEmpty), false);
});

test('storage: adaptador local, cloud e revisão otimista com store falso', async () => {
  const raw = makeStorage({ a: '1' });
  const local = createLocalAdapter({ storage: raw });
  assert.equal(await local.get('a'), '1');
  assert.equal(await local.set('b', '2'), true);
  assert.deepEqual((await local.list()).map((entry) => entry.key), ['a', 'b']);
  assert.equal(await local.remove('a'), true);
  assert.equal(await local.get('a'), null);

  const unavailable = createLocalAdapter({ storage: null });
  assert.equal(await unavailable.get('x'), null);
  assert.equal(await unavailable.set('x', '1'), false);
  assert.deepEqual(await unavailable.list(), []);

  const store = createMemoryStore();
  const cloud = createCloudAdapter({ store });

  const created = await cloud.set('progress', { xp: 1 }, null);
  assert.equal(created.ok, true);
  assert.equal(created.revision, 1);

  // expectedRevision null não sobrescreve um documento existente.
  const duplicate = await cloud.set('progress', { xp: 2 }, null);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.conflict, true);
  assert.equal(duplicate.current.revision, 1);

  const stale = await cloud.set('progress', { xp: 2 }, 0);
  assert.equal(stale.conflict, true);

  const updated = await cloud.set('progress', { xp: 2 }, 1);
  assert.equal(updated.ok, true);
  assert.equal(updated.revision, 2);

  const loaded = await cloud.get('progress');
  assert.deepEqual(loaded.payload, { xp: 2 });
  assert.equal(loaded.revision, 2);
});

test('sync: save com debounce, single-flight e idempotente', async () => {
  const raw = makeStorage();
  const local = createLocalAdapter({ storage: raw });
  const store = createMemoryStore();
  let writes = 0;
  const originalSet = store.set.bind(store);
  store.set = (...args) => {
    writes += 1;
    return originalSet(...args);
  };

  const clock = manualClock();
  const engine = createSyncEngine({
    localAdapter: local,
    cloudStore: store,
    debounceMs: 10,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    now: () => CLOCK_NOW
  });

  const statuses = [];
  engine.onStatus((status) => statuses.push(status));

  const initialized = await engine.initialize();
  assert.equal(initialized.ok, true);
  assert.equal(engine.getStatus(), SYNC_STATUS.LOCAL);
  assert.equal(engine.isReady(), true);

  await local.set(STORAGE_KEYS.career, JSON.stringify(careerLocal));
  engine.queueSave();
  engine.queueSave();
  assert.equal(clock.pending(), true);

  await clock.run();
  assert.equal(writes, 1);
  assert.equal(engine.getStatus(), SYNC_STATUS.CLOUD);

  const first = await store.get('progress');
  assert.equal(first.revision, 1);
  assert.equal(first.payload.progress.career.xp, careerLocal.xp);

  const unchanged = await engine.flush();
  assert.equal(unchanged.skipped, 'unchanged');
  assert.equal(writes, 1);

  const second = await store.get('progress');
  assert.equal(second.revision, 1);
  assert.ok(statuses.includes(SYNC_STATUS.SAVING));
  assert.ok(statuses.includes(SYNC_STATUS.CLOUD));
});

test('sync: visita continua local e não grava na nuvem', async () => {
  const raw = makeStorage({ [STORAGE_KEYS.career]: JSON.stringify(careerLocal) });
  const clock = manualClock();
  const engine = createSyncEngine({
    localAdapter: createLocalAdapter({ storage: raw }),
    cloudStore: null,
    resolveCloudStore: async () => null,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer
  });

  const initialized = await engine.initialize();
  assert.equal(initialized.mode, 'visitor');
  assert.equal(engine.getStatus(), SYNC_STATUS.LOCAL);

  engine.queueSave();
  await clock.run();
  assert.equal(engine.getStatus(), SYNC_STATUS.LOCAL);

  const saved = await engine.saveNow();
  assert.equal(saved.mode, 'visitor');
  assert.equal(engine.getRevision(), null);
});

test('sync: conflito de revisão não sobrescreve e resolve explicitamente', async () => {
  const raw = makeStorage({ [STORAGE_KEYS.career]: JSON.stringify(careerLocal) });
  const store = createMemoryStore({
    seed: [seedDoc({ version: 1, career: careerRemote }, 3)]
  });

  const engine = createSyncEngine({
    localAdapter: createLocalAdapter({ storage: raw }),
    cloudStore: store,
    now: () => CLOCK_NOW
  });

  const initialized = await engine.initialize();
  assert.equal(initialized.ok, false);
  assert.equal(initialized.status, SYNC_STATUS.ERROR);
  assert.equal(engine.isReady(), false);
  assert.equal(engine.getConflict().remoteRevision, 3);

  const blocked = await engine.saveNow();
  assert.equal(blocked.reason, 'conflict');

  const stillRemote = await store.get('progress');
  assert.equal(stillRemote.revision, 3);
  assert.equal(JSON.parse(await raw.getItem(STORAGE_KEYS.career)).xp, careerLocal.xp);

  const resolved = await engine.resolveConflict('cloud');
  assert.equal(resolved.ok, true);
  assert.equal(resolved.applied, 'cloud');
  assert.equal(engine.getStatus(), SYNC_STATUS.CLOUD);
  assert.equal(JSON.parse(await raw.getItem(STORAGE_KEYS.career)).xp, careerRemote.xp);
});

test('sync: resolver conflito a favor do local exige chamada explícita e usa revisão', async () => {
  const raw = makeStorage({ [STORAGE_KEYS.career]: JSON.stringify(careerLocal) });
  const store = createMemoryStore({
    seed: [seedDoc({ version: 1, career: careerRemote }, 3)]
  });

  const engine = createSyncEngine({
    localAdapter: createLocalAdapter({ storage: raw }),
    cloudStore: store,
    now: () => CLOCK_NOW
  });

  await engine.initialize();
  assert.equal(engine.getStatus(), SYNC_STATUS.ERROR);

  const resolved = await engine.resolveConflict('local');
  assert.equal(resolved.ok, true);
  assert.equal(resolved.revision, 4);

  const doc = await store.get('progress');
  assert.equal(doc.revision, 4);
  assert.equal(doc.payload.progress.career.xp, careerLocal.xp);
});

test('sync: migração é explícita e não sobrescreve carreira remota sem estratégia', async () => {
  const raw = makeStorage({ [STORAGE_KEYS.career]: JSON.stringify(careerLocal) });
  const store = createMemoryStore();
  const clock = manualClock();

  const engine = createSyncEngine({
    localAdapter: createLocalAdapter({ storage: raw }),
    cloudStore: store,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    now: () => CLOCK_NOW
  });

  const initialized = await engine.initialize();
  assert.equal(initialized.reason, 'migration-required');
  assert.equal(engine.getStatus(), SYNC_STATUS.LOCAL);

  engine.queueSave();
  await clock.run();
  assert.equal((await store.list()).length, 0);

  const noConfirm = await engine.migrate();
  assert.equal(noConfirm.reason, 'confirmation-required');
  assert.equal((await store.list()).length, 0);

  const migrated = await engine.migrate({ confirm: true });
  assert.equal(migrated.ok, true);
  assert.equal(migrated.migrated, true);
  assert.equal(engine.getStatus(), SYNC_STATUS.CLOUD);

  const doc = await store.get('progress');
  assert.equal(doc.revision, 1);
  assert.equal(doc.payload.progress.career.xp, careerLocal.xp);
});

test('sync: migração com carreira remota pede decisão e respeita local/cloud', async () => {
  const remoteDoc = seedDoc({ version: 1, career: careerRemote }, 5);

  // Sem estratégia: conflito e nada muda.
  const storeA = createMemoryStore({ seed: [remoteDoc] });
  const engineA = createSyncEngine({
    localAdapter: createLocalAdapter({
      storage: makeStorage({ [STORAGE_KEYS.career]: JSON.stringify(careerLocal) })
    }),
    cloudStore: storeA
  });
  const conflict = await engineA.migrate({ confirm: true });
  assert.equal(conflict.reason, 'conflict');
  assert.equal((await storeA.get('progress')).revision, 5);

  // Estratégia cloud: adota o remoto.
  const rawB = makeStorage({ [STORAGE_KEYS.career]: JSON.stringify(careerLocal) });
  const storeB = createMemoryStore({ seed: [remoteDoc] });
  const engineB = createSyncEngine({
    localAdapter: createLocalAdapter({ storage: rawB }),
    cloudStore: storeB
  });
  const cloudWins = await engineB.migrate({ confirm: true, strategy: 'cloud' });
  assert.equal(cloudWins.ok, true);
  assert.equal(cloudWins.applied, 'cloud');
  assert.equal(JSON.parse(await rawB.getItem(STORAGE_KEYS.career)).xp, careerRemote.xp);

  // Estratégia local: sobrescreve o remoto de forma explícita.
  const rawC = makeStorage({ [STORAGE_KEYS.career]: JSON.stringify(careerLocal) });
  const storeC = createMemoryStore({ seed: [remoteDoc] });
  const engineC = createSyncEngine({
    localAdapter: createLocalAdapter({ storage: rawC }),
    cloudStore: storeC
  });
  const localWins = await engineC.migrate({ confirm: true, strategy: 'local' });
  assert.equal(localWins.ok, true);
  const doc = await storeC.get('progress');
  assert.equal(doc.revision, 6);
  assert.equal(doc.payload.progress.career.xp, careerLocal.xp);
});

test('ranking: consulta paginada com cliente falso', async () => {
  const calls = [];
  const fake = {
    from(table) {
      calls.push(['from', table]);
      return {
        select(columns) {
          calls.push(['select', columns]);
          return this;
        },
        order(column, options) {
          calls.push(['order', column, options]);
          return this;
        },
        async range(from, to) {
          calls.push(['range', from, to]);
          return { data: [{ id: 'u1', xp: 10 }, { id: 'u2', xp: 5 }], error: null };
        }
      };
    }
  };

  const rows = await fetchLeaderboard({ client: fake, page: 3, pageSize: 10 });
  assert.equal(rows.length, 2);
  assert.deepEqual(calls[0], ['from', 'leaderboard']);
  assert.deepEqual(calls[1], ['select', '*']);
  assert.deepEqual(calls[2], ['order', 'score', { ascending: false }]);
  assert.deepEqual(calls[3], ['range', 20, 29]);

  const service = createRankingsService({ client: fake });
  await service.list({ page: 1, pageSize: 5 });
  assert.deepEqual(calls.at(-1), ['range', 0, 4]);

  // A UI de ranking pede `limit`; ele é aceito como apelido de pageSize.
  await fetchLeaderboard({ client: fake, limit: 5 });
  assert.deepEqual(calls.at(-1), ['range', 0, 4]);
});

test('configuração padrão vazia e nenhuma credencial nas fontes', () => {
  assert.equal(SUPABASE_CONFIG.url, '');
  assert.equal(SUPABASE_CONFIG.anonKey, '');
  assert.equal(getSupabaseConfig().url, '');

  const files = [
    '../src/config/supabase.js',
    '../src/services/client.js',
    '../src/services/auth.js',
    '../src/services/progress.js',
    '../src/services/sync.js',
    '../src/services/rankings.js',
    '../src/services/storage.js'
  ];
  const source = files.map((file) => readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n');

  assert.doesNotMatch(source, /service[_ -]?role/i);
  assert.doesNotMatch(source, /SUPABASE_SERVICE/i);
  assert.doesNotMatch(source, /eyJ[a-zA-Z0-9_-]{10,}/);
  assert.doesNotMatch(source, /sk_live_/);
  assert.doesNotMatch(source, /BEGIN [A-Z ]*PRIVATE KEY/);
  assert.doesNotMatch(source, /\bsecret\b/i);
});
