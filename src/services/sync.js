// Sincronização do progresso local com a nuvem.
//
// Contrato público:
// - SYNC_STATUS: cloud | saving | local | offline | error
// - createSyncEngine({ localAdapter?, cloudStore?, resolveCloudStore?, debounceMs?,
//                      isOnline?, setTimer?, clearTimer?, slot?, now? })
//     initialize()                     lê a nuvem; nunca sobrescreve carreira local
//     queueSave()                      agenda um save com debounce (single-flight)
//     flush()                          cancela o timer e salva agora
//     saveNow({ force? })              save idempotente, revisão otimista
//     migrate({ confirm, strategy? })  migração EXPLÍCITA do localStorage
//     resolveConflict('local'|'cloud') decisão explícita em conflito de revisão
//     loadRemote()                     baixa sem aplicar
//     getStatus() / onStatus(cb)       status para a UI
//     getRevision() / getConflict() / isReady() / isDirty()
//     dispose()
// - getSyncEngine(): instância compartilhada com localStorage + Supabase.
// - resetSyncEngineForTests()
//
// Regras de segurança:
// - sem nuvem configurada, status fica 'local' e nada é enviado;
// - progresso local só sobe com migrate({ confirm: true }) quando já existe
//   documento na nuvem ou carreira local;
// - saveNow usa a revisão lida em initialize/migrate; em divergência devolve
//   conflito e NÃO sobrescreve até resolveConflict ser chamado;
// - nenhuma chamada Supabase aparece na UI: a UI fala com este serviço.
//
// Dependência externa: projeto Supabase, tabela de progresso, RLS e sessão de
// usuário (src/services/auth.js). Tudo opcional para o modo visitante.

import { getClient } from './client.js';
import { getSession } from './auth.js';
import { getSupabaseConfig } from '../config/supabase.js';
import { createLocalAdapter, createSupabaseStore } from './storage.js';
import {
  buildCloudPayload,
  hasMeaningfulProgress,
  normalizeSnapshot,
  parseCloudPayload,
  readAdapterSnapshot,
  snapshotFingerprint,
  snapshotFromEntries,
  writeSnapshotToAdapter
} from './progress.js';

export const SYNC_STATUS = Object.freeze({
  CLOUD: 'cloud',
  SAVING: 'saving',
  LOCAL: 'local',
  OFFLINE: 'offline',
  ERROR: 'error'
});

const errorText = (error) => (error?.message ? error.message : String(error || 'erro desconhecido'));

function safeFingerprint(snapshot) {
  try {
    return snapshotFingerprint(snapshot);
  } catch {
    return '';
  }
}

export function createSyncEngine({
  localAdapter = createLocalAdapter(),
  cloudStore = null,
  resolveCloudStore = null,
  debounceMs = 800,
  isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  slot = getSupabaseConfig().progressSlot,
  now = () => new Date().toISOString()
} = {}) {
  let status = SYNC_STATUS.LOCAL;
  let revision = null;
  let ready = false;
  let dirty = false;
  let timer = null;
  let inflight = null;
  let conflict = null;
  let remoteDoc = null;
  let resolvedStore = null;
  let lastFingerprint = null;
  let lastReason = null;
  const listeners = new Set();

  function setStatus(next, meta = {}) {
    lastReason = meta.reason || null;
    if (status === next) return;
    status = next;
    for (const listener of [...listeners]) {
      try {
        listener(status, meta);
      } catch {
        // Um ouvinte quebrado não pode derrubar o save.
      }
    }
  }

  function onStatus(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  async function storeOrNull() {
    if (cloudStore) return cloudStore;
    if (typeof resolveCloudStore !== 'function') return null;
    try {
      resolvedStore = await resolveCloudStore();
      return resolvedStore || null;
    } catch {
      return null;
    }
  }

  const localSnapshot = () => readAdapterSnapshot(localAdapter);

  function cancelTimer() {
    if (timer == null) return;
    clearTimer(timer);
    timer = null;
  }

  function makeConflict(kind, local, remoteSnapshot, remoteRevision) {
    return {
      kind,
      at: now(),
      remoteRevision: remoteRevision ?? null,
      local: normalizeSnapshot(local),
      remote: remoteSnapshot ? normalizeSnapshot(remoteSnapshot) : null,
      options: ['local', 'cloud']
    };
  }

  async function applyRemoteSnapshot(remoteSnapshot, remoteRevision) {
    await writeSnapshotToAdapter(remoteSnapshot, localAdapter, { replace: true });
    revision = remoteRevision ?? null;
    lastFingerprint = safeFingerprint(remoteSnapshot);
    ready = true;
    dirty = false;
    conflict = null;
    setStatus(SYNC_STATUS.CLOUD, { reason: 'remote-applied' });
    return {
      ok: true,
      status,
      revision,
      applied: 'cloud'
    };
  }

  async function initialize() {
    conflict = null;
    remoteDoc = null;
    const store = await storeOrNull();
    if (!store) {
      ready = false;
      revision = null;
      setStatus(SYNC_STATUS.LOCAL, { reason: 'visitor' });
      return { ok: false, mode: 'visitor', status, revision: null, reason: 'visitor' };
    }

    let doc;
    try {
      doc = await store.get(slot);
    } catch (error) {
      ready = false;
      setStatus(SYNC_STATUS.ERROR, { reason: 'load-failed' });
      return { ok: false, mode: 'cloud', status, error: errorText(error) };
    }

    const local = await localSnapshot();
    remoteDoc = doc || null;

    if (doc) {
      revision = doc.revision;
      const remoteSnapshot = parseCloudPayload(doc.payload);

      if (!hasMeaningfulProgress(local)) {
        await applyRemoteSnapshot(remoteSnapshot, doc.revision);
        return { ok: true, mode: 'cloud', status, revision, applied: true, snapshot: remoteSnapshot };
      }

      if (safeFingerprint(local) === safeFingerprint(remoteSnapshot)) {
        lastFingerprint = safeFingerprint(local);
        ready = true;
        dirty = false;
        setStatus(SYNC_STATUS.CLOUD, { reason: 'in-sync' });
        return { ok: true, mode: 'cloud', status, revision, applied: false, snapshot: remoteSnapshot };
      }

      ready = false;
      conflict = makeConflict('diverged', local, remoteSnapshot, doc.revision);
      setStatus(SYNC_STATUS.ERROR, { reason: 'conflict' });
      return { ok: false, mode: 'cloud', status, revision, conflict };
    }

    // Nuvem sem documento.
    revision = null;
    if (!hasMeaningfulProgress(local)) {
      ready = true;
      dirty = false;
      setStatus(SYNC_STATUS.LOCAL, { reason: 'cloud-empty' });
      return { ok: true, mode: 'cloud', status, revision: null, applied: false };
    }

    // Carreira/bench local existe e a nuvem está vazia: só migra de forma explícita.
    ready = false;
    setStatus(SYNC_STATUS.LOCAL, { reason: 'migration-required' });
    return { ok: false, mode: 'cloud', status, revision: null, reason: 'migration-required' };
  }

  async function saveNow({ force = false } = {}) {
    cancelTimer();

    if (conflict) {
      setStatus(SYNC_STATUS.ERROR, { reason: 'conflict' });
      return { ok: false, status, reason: 'conflict', conflict };
    }

    const store = await storeOrNull();
    if (!store) {
      setStatus(SYNC_STATUS.LOCAL, { reason: 'visitor' });
      return { ok: false, mode: 'visitor', status, reason: 'visitor' };
    }

    if (!ready && !force) {
      setStatus(SYNC_STATUS.LOCAL, { reason: 'migration-required' });
      return { ok: false, mode: 'cloud', status, reason: 'migration-required' };
    }

    if (!isOnline()) {
      dirty = true;
      setStatus(SYNC_STATUS.OFFLINE, { reason: 'offline' });
      return { ok: false, mode: 'offline', status, reason: 'offline' };
    }

    const local = await localSnapshot();
    if (!hasMeaningfulProgress(local)) {
      dirty = false;
      setStatus(SYNC_STATUS.LOCAL, { reason: 'empty' });
      return { ok: true, status, skipped: 'empty', revision };
    }

    const fingerprint = safeFingerprint(local);
    if (!force && fingerprint === lastFingerprint && revision != null) {
      dirty = false;
      setStatus(SYNC_STATUS.CLOUD, { reason: 'unchanged' });
      return { ok: true, status, skipped: 'unchanged', revision };
    }

    if (inflight) {
      dirty = true;
      return inflight;
    }

    setStatus(SYNC_STATUS.SAVING, { reason: 'save' });

    inflight = (async () => {
      try {
        const payload = buildCloudPayload(local, { savedAt: now() });
        const result = await store.set(slot, payload, revision);

        if (result?.ok) {
          revision = result.revision;
          lastFingerprint = fingerprint;
          dirty = false;
          conflict = null;
          setStatus(SYNC_STATUS.CLOUD, { reason: 'saved' });
          return { ok: true, mode: 'cloud', status, revision };
        }

        if (result?.conflict) {
          const current = result.current || null;
          remoteDoc = current;
          revision = current?.revision ?? revision;
          ready = false;
          conflict = makeConflict(
            'revision',
            local,
            current ? parseCloudPayload(current.payload) : null,
            current?.revision ?? null
          );
          dirty = true;
          setStatus(SYNC_STATUS.ERROR, { reason: 'conflict' });
          return { ok: false, mode: 'cloud', status, reason: 'conflict', conflict };
        }

        throw new Error(result?.error || 'falha ao salvar');
      } catch (error) {
        dirty = true;
        setStatus(SYNC_STATUS.ERROR, { reason: 'save-failed', error: errorText(error) });
        return { ok: false, mode: 'cloud', status, error: errorText(error) };
      } finally {
        inflight = null;
      }
    })();

    return inflight;
  }

  function queueSave() {
    dirty = true;
    cancelTimer();
    timer = setTimer(async () => {
      timer = null;
      await saveNow().catch(() => {});
    }, debounceMs);
    return timer;
  }

  function flush() {
    cancelTimer();
    return saveNow();
  }

  async function migrate({ confirm = false, strategy = null, entries = null } = {}) {
    const store = await storeOrNull();
    if (!store) {
      setStatus(SYNC_STATUS.LOCAL, { reason: 'visitor' });
      return { ok: false, mode: 'visitor', status, reason: 'visitor' };
    }

    if (!confirm) {
      return { ok: false, mode: 'cloud', status, reason: 'confirmation-required' };
    }

    const local = Array.isArray(entries) ? snapshotFromEntries(entries) : await localSnapshot();
    if (!hasMeaningfulProgress(local)) {
      return { ok: false, mode: 'cloud', status, reason: 'nothing-to-migrate' };
    }

    let doc = null;
    try {
      doc = await store.get(slot);
    } catch (error) {
      setStatus(SYNC_STATUS.ERROR, { reason: 'load-failed' });
      return { ok: false, mode: 'cloud', status, error: errorText(error) };
    }

    let remoteSnapshot = null;
    if (doc) {
      remoteSnapshot = parseCloudPayload(doc.payload);
      revision = doc.revision;

      if (hasMeaningfulProgress(remoteSnapshot)) {
        if (strategy === 'cloud') {
          return applyRemoteSnapshot(remoteSnapshot, doc.revision);
        }
        if (strategy !== 'local') {
          conflict = makeConflict('migration', local, remoteSnapshot, doc.revision);
          setStatus(SYNC_STATUS.ERROR, { reason: 'conflict' });
          return {
            ok: false,
            mode: 'cloud',
            status,
            reason: 'conflict',
            remoteRevision: doc.revision,
            options: ['local', 'cloud']
          };
        }
        // strategy 'local': sobrescrita explícita, com revisão correta.
      }
    }

    setStatus(SYNC_STATUS.SAVING, { reason: 'migrate' });
    try {
      const payload = buildCloudPayload(local, { savedAt: now() });
      const result = await store.set(slot, payload, doc ? doc.revision : null);

      if (result?.ok) {
        revision = result.revision;
        lastFingerprint = safeFingerprint(local);
        ready = true;
        dirty = false;
        conflict = null;
        remoteDoc = { key: slot, payload, revision };
        setStatus(SYNC_STATUS.CLOUD, { reason: 'migrated' });
        return { ok: true, mode: 'cloud', status, revision, migrated: true };
      }

      if (result?.conflict) {
        const current = result.current || null;
        remoteDoc = current;
        revision = current?.revision ?? revision;
        ready = false;
        conflict = makeConflict(
          'revision',
          local,
          current ? parseCloudPayload(current.payload) : null,
          current?.revision ?? null
        );
        setStatus(SYNC_STATUS.ERROR, { reason: 'conflict' });
        return { ok: false, mode: 'cloud', status, reason: 'conflict', conflict };
      }

      throw new Error(result?.error || 'falha ao migrar');
    } catch (error) {
      setStatus(SYNC_STATUS.ERROR, { reason: 'migrate-failed', error: errorText(error) });
      return { ok: false, mode: 'cloud', status, error: errorText(error) };
    }
  }

  async function resolveConflict(choice) {
    if (!conflict) {
      return { ok: false, status, reason: 'no-conflict' };
    }

    if (choice === 'cloud') {
      if (!conflict.remote) return { ok: false, status, reason: 'no-remote' };
      return applyRemoteSnapshot(conflict.remote, conflict.remoteRevision ?? revision);
    }

    if (choice === 'local') {
      const remoteRevision = conflict.remoteRevision ?? revision;
      conflict = null;
      ready = true;
      revision = remoteRevision;
      dirty = true;
      return saveNow({ force: true });
    }

    return { ok: false, status, reason: 'invalid-choice' };
  }

  async function loadRemote() {
    const store = await storeOrNull();
    if (!store) return { ok: false, mode: 'visitor', snapshot: null, revision: null };
    try {
      const doc = await store.get(slot);
      remoteDoc = doc || null;
      return {
        ok: true,
        mode: 'cloud',
        revision: doc?.revision ?? null,
        snapshot: doc ? parseCloudPayload(doc.payload) : null
      };
    } catch (error) {
      return { ok: false, mode: 'cloud', error: errorText(error) };
    }
  }

  function dispose() {
    cancelTimer();
    listeners.clear();
  }

  return {
    initialize,
    queueSave,
    flush,
    saveNow,
    migrate,
    resolveConflict,
    loadRemote,
    getStatus: () => status,
    getStatusReason: () => lastReason,
    onStatus,
    getRevision: () => revision,
    getConflict: () => conflict,
    isReady: () => ready,
    isDirty: () => dirty,
    dispose
  };
}

async function defaultResolveCloudStore() {
  const client = await getClient();
  if (!client) return null;
  const session = await getSession({ client });
  const userId = session?.session?.user?.id || session?.user?.id || null;
  if (!userId) return null;
  return createSupabaseStore({ client, userId });
}

let sharedEngine = null;

export function getSyncEngine(options = {}) {
  if (!sharedEngine) {
    sharedEngine = createSyncEngine({
      localAdapter: createLocalAdapter(),
      resolveCloudStore: defaultResolveCloudStore,
      ...options
    });
  }
  return sharedEngine;
}

export function resetSyncEngineForTests() {
  if (sharedEngine) sharedEngine.dispose();
  sharedEngine = null;
}
