// Adaptadores de armazenamento (local e nuvem) e um store de nuvem em memória.
//
// Contrato público:
// - createLocalAdapter({ storage?, prefix? }):
//     { mode:'local', get(key), set(key, raw), remove(key), list() }
//   Trabalha com strings cruas do localStorage (a fase é string, não JSON).
// - createCloudAdapter({ store }): mesma interface, modo 'cloud'.
// - createMemoryStore({ seed?, now? }): store de nuvem falso, com revisão
//   otimista, ideal para testes e para rodar sem backend.
// - createSupabaseStore({ client, table?, userId? }): store real sobre a tabela
//   de progresso. A tabela/RLS são dependência externa (outro agente).
//
// Contrato do store:
//   get(key) -> { key, payload, revision } | null
//   set(key, payload, expectedRevision) -> { ok:true, revision }
//                                       | { ok:false, conflict:true, current }
//   remove(key) -> boolean
//   list() -> [{ key, payload, revision }]
// expectedRevision null/undefined significa "criar só se não existir"; nunca
// sobrescreve um documento que já chegou de outro aparelho.

import { getSupabaseConfig } from '../config/supabase.js';

const clone = (value) => {
  if (value == null) return value;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return value;
  }
};

const hasLocalStorageApi = (storage) => Boolean(
  storage &&
  typeof storage.getItem === 'function' &&
  typeof storage.setItem === 'function'
);

export function createLocalAdapter({ storage = globalThis.localStorage, prefix = '' } = {}) {
  const available = hasLocalStorageApi(storage);

  return {
    mode: 'local',
    available,

    async get(key) {
      if (!available) return null;
      try {
        return storage.getItem(key);
      } catch {
        return null;
      }
    },

    async set(key, value) {
      if (!available) return false;
      try {
        storage.setItem(key, String(value));
        return true;
      } catch {
        return false;
      }
    },

    async remove(key) {
      if (!available) return false;
      try {
        storage.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },

    async list() {
      if (!available) return [];
      const entries = [];
      try {
        const total = Number(storage.length) || 0;
        for (let i = 0; i < total; i += 1) {
          const key = storage.key(i);
          if (key == null) continue;
          if (prefix && !key.startsWith(prefix)) continue;
          entries.push({ key, value: storage.getItem(key) });
        }
      } catch {
        return [];
      }
      entries.sort((a, b) => a.key.localeCompare(b.key));
      return entries;
    }
  };
}

export function createCloudAdapter({ store } = {}) {
  if (!store) throw new Error('createCloudAdapter: store obrigatório');
  return {
    mode: 'cloud',
    available: true,
    get: (key) => store.get(key),
    set: (key, payload, expectedRevision = null) => store.set(key, payload, expectedRevision),
    remove: (key) => store.remove(key),
    list: () => store.list()
  };
}

export function createMemoryStore({ seed = [], now = () => new Date().toISOString() } = {}) {
  const docs = new Map();

  for (const item of seed) {
    if (!item || !item.key) continue;
    docs.set(item.key, {
      key: item.key,
      payload: clone(item.payload),
      revision: Number.isFinite(item.revision) ? item.revision : 1,
      updatedAt: item.updatedAt || now()
    });
  }

  const copy = (doc) => (doc ? { ...doc, payload: clone(doc.payload) } : null);

  return {
    mode: 'memory',

    async get(key) {
      return copy(docs.get(key) || null);
    },

    async set(key, payload, expectedRevision = null) {
      const current = docs.get(key) || null;

      if (expectedRevision == null) {
        if (current) return { ok: false, conflict: true, current: copy(current) };
        const doc = { key, payload: clone(payload), revision: 1, updatedAt: now() };
        docs.set(key, doc);
        return { ok: true, revision: doc.revision };
      }

      if (!current) return { ok: false, conflict: true, current: null };
      if (current.revision !== Number(expectedRevision)) {
        return { ok: false, conflict: true, current: copy(current) };
      }

      const doc = {
        key,
        payload: clone(payload),
        revision: current.revision + 1,
        updatedAt: now()
      };
      docs.set(key, doc);
      return { ok: true, revision: doc.revision };
    },

    async remove(key) {
      return docs.delete(key);
    },

    async list() {
      return [...docs.values()].map(copy);
    }
  };
}

export function createSupabaseStore({
  client,
  table = getSupabaseConfig().tables.progress,
  userId = null
} = {}) {
  if (!client) throw new Error('createSupabaseStore: client obrigatório');

  const columns = 'key,payload,revision,updated_at';
  const scope = (query) => (userId ? query.eq('user_id', userId) : query);

  const fail = (error, fallback) => {
    throw new Error(error?.message || fallback);
  };

  async function get(key) {
    let query = client.from(table).select(columns).eq('key', key);
    query = scope(query);
    const { data, error } = await query.maybeSingle();
    if (error) fail(error, 'Falha ao ler o progresso');
    if (!data) return null;
    return { key: data.key, payload: data.payload, revision: data.revision ?? 1 };
  }

  async function set(key, payload, expectedRevision = null) {
    if (expectedRevision == null) {
      const row = { key, payload, revision: 1, updated_at: new Date().toISOString() };
      if (userId) row.user_id = userId;
      const { data, error } = await client.from(table).insert(row).select(columns).maybeSingle();
      if (error) {
        const current = await get(key).catch(() => null);
        if (current) return { ok: false, conflict: true, current };
        fail(error, 'Falha ao criar o progresso');
      }
      return { ok: true, revision: data?.revision ?? 1 };
    }

    const revision = Number(expectedRevision) + 1;
    const patch = { payload, revision, updated_at: new Date().toISOString() };
    let query = client.from(table)
      .update(patch)
      .eq('key', key)
      .eq('revision', Number(expectedRevision));
    query = scope(query);
    const { data, error } = await query.select(columns);
    if (error) fail(error, 'Falha ao salvar o progresso');
    if (!Array.isArray(data) || data.length === 0) {
      const current = await get(key);
      return { ok: false, conflict: true, current };
    }
    return { ok: true, revision: data[0].revision ?? revision };
  }

  async function remove(key) {
    let query = client.from(table).delete().eq('key', key);
    query = scope(query);
    const { error } = await query;
    if (error) fail(error, 'Falha ao remover o progresso');
    return true;
  }

  async function list() {
    let query = client.from(table).select(columns).order('updated_at', { ascending: false });
    query = scope(query);
    const { data, error } = await query;
    if (error) fail(error, 'Falha ao listar o progresso');
    return (data || []).map((row) => ({
      key: row.key,
      payload: row.payload,
      revision: row.revision ?? 1
    }));
  }

  return { mode: 'supabase', get, set, remove, list };
}
