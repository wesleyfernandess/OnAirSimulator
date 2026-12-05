// Boot da configuração pública do Supabase no navegador.
//
// Contrato público:
// - readSupabaseBoot({ win, doc }): lê a configuração, em ordem de prioridade:
//     1. window.ONAIR_SUPABASE (arquivo supabase-config.js);
//     2. <meta name="onair-supabase-url"> + <meta name="onair-supabase-anon-key">;
//     3. localStorage['onair-supabase-config'] (JSON; apenas QA local).
//   Devolve { url, anonKey, source } sem lançar. Fonte vazia é ignorada.
// - validateSupabaseConfig({ url, anonKey }): valida sem tocar na rede.
//   Devolve { ok: true, url, anonKey, urlHost } ou { ok: false, error }.
// - applySupabaseBoot({ win, doc }): valida e chama setSupabaseConfig.
//   Devolve { configured, source, urlHost } ou { configured: false, source, error }.
//   NUNCA devolve a chave e NUNCA lança por configuração inválida.
//
// Regras de segurança:
// - a chave permitida é a pública (anon/publishable), que vai para o navegador
//   por design e só concede o que a RLS autoriza;
// - service_role, sb_secret_* e personal access tokens (sbp_*) são recusados;
// - URL só aceita https, exceto http://localhost e http://127.0.0.1 para dev.
//
// Este módulo não faz rede, não lê arquivos e não depende do DOM no topo, então
// roda igual no navegador e em Node (testes/ferramentas).

import { setSupabaseConfig } from './supabase.js';

export const SUPABASE_BOOT_STORAGE_KEY = 'onair-supabase-config';

export const SUPABASE_BOOT_SOURCES = Object.freeze({
  GLOBAL: 'global',
  META: 'meta',
  LOCAL_STORAGE: 'localStorage',
  NONE: 'none'
});

const EMPTY = Object.freeze({ url: '', anonKey: '', source: SUPABASE_BOOT_SOURCES.NONE });

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeCandidate(value) {
  if (!value || typeof value !== 'object') return null;
  const url = text(value.url);
  const anonKey = text(value.anonKey) || text(value.anon_key) || text(value.publishableKey);
  if (!url && !anonKey) return null;
  return { url, anonKey };
}

function metaContent(doc, name) {
  try {
    const element = doc?.querySelector?.(`meta[name="${name}"]`);
    if (!element) return '';
    return text(element.getAttribute?.('content') ?? element.content);
  } catch {
    return '';
  }
}

function storageCandidate(win) {
  try {
    const storage = win?.localStorage || globalThis.localStorage;
    const raw = storage?.getItem?.(SUPABASE_BOOT_STORAGE_KEY);
    if (!raw) return null;
    return normalizeCandidate(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * Lê a configuração pública sem aplicar. Não lança.
 * @param {{ win?: any, doc?: any }} [options]
 * @returns {{ url: string, anonKey: string, source: string }}
 */
export function readSupabaseBoot({ win = globalThis.window, doc = globalThis.document } = {}) {
  try {
    const candidates = [
      { source: SUPABASE_BOOT_SOURCES.GLOBAL, value: normalizeCandidate(win?.ONAIR_SUPABASE) },
      {
        source: SUPABASE_BOOT_SOURCES.META,
        value: normalizeCandidate({
          url: metaContent(doc, 'onair-supabase-url'),
          anonKey: metaContent(doc, 'onair-supabase-anon-key')
        })
      },
      { source: SUPABASE_BOOT_SOURCES.LOCAL_STORAGE, value: storageCandidate(win) }
    ];

    let partial = null;
    for (const candidate of candidates) {
      if (!candidate.value) continue;
      if (candidate.value.url && candidate.value.anonKey) {
        return { ...candidate.value, source: candidate.source };
      }
      if (!partial) partial = { ...candidate.value, source: candidate.source };
    }
    return partial || { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

function isLocalDevUrl(parsed) {
  if (parsed.protocol !== 'http:') return false;
  return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
}

function jwtPayload(key) {
  const parts = key.split('.');
  if (parts.length !== 3) return null;
  try {
    if (typeof globalThis.atob !== 'function') return null;
    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    return JSON.parse(globalThis.atob(base64));
  } catch {
    return null;
  }
}

function isAdminKey(key) {
  if (/^sb_secret_/i.test(key)) return true;
  if (/^sbp_/i.test(key)) return true;
  if (/^service[_-]?role/i.test(key)) return true;
  const payload = jwtPayload(key);
  if (payload && typeof payload.role === 'string') {
    return payload.role.toLowerCase() === 'service_role';
  }
  return false;
}

/**
 * Valida URL e chave pública. Não toca na rede e não registra a chave.
 * @param {{ url?: string, anonKey?: string }} [config]
 * @returns {{ ok: true, url: string, anonKey: string, urlHost: string } | { ok: false, error: string }}
 */
export function validateSupabaseConfig({ url, anonKey } = {}) {
  const cleanUrl = text(url);
  const cleanKey = text(anonKey);

  if (!cleanUrl || !cleanKey) {
    return { ok: false, error: 'URL e chave pública do Supabase são obrigatórias' };
  }

  let parsed;
  try {
    parsed = new URL(cleanUrl);
  } catch {
    return { ok: false, error: 'URL do Supabase inválida' };
  }

  if (parsed.protocol !== 'https:' && !isLocalDevUrl(parsed)) {
    return {
      ok: false,
      error: 'A URL do Supabase precisa usar https (http só é aceito em localhost/127.0.0.1)'
    };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'A URL do Supabase não pode conter usuário ou senha' };
  }

  if (isAdminKey(cleanKey)) {
    return {
      ok: false,
      error: 'Chave administrativa recusada: use somente a chave pública (anon/publishable)'
    };
  }

  return { ok: true, url: cleanUrl, anonKey: cleanKey, urlHost: parsed.host };
}

/**
 * Aplica a configuração encontrada ao serviço. Não lança e não expõe a chave.
 * @param {{ win?: any, doc?: any }} [options]
 * @returns {{ configured: boolean, source: string, urlHost?: string, error?: string }}
 */
export function applySupabaseBoot(options = {}) {
  try {
    const boot = readSupabaseBoot(options);
    if (!boot.url && !boot.anonKey) {
      return {
        configured: false,
        source: boot.source,
        error: 'Supabase não configurado; seguindo em modo visitante'
      };
    }

    const validation = validateSupabaseConfig(boot);
    if (!validation.ok) {
      return { configured: false, source: boot.source, error: validation.error };
    }

    setSupabaseConfig({ url: validation.url, anonKey: validation.anonKey });
    return {
      configured: true,
      source: boot.source,
      urlHost: validation.urlHost
    };
  } catch (error) {
    return {
      configured: false,
      source: SUPABASE_BOOT_SOURCES.NONE,
      error: error?.message ? String(error.message) : 'Falha ao aplicar a configuração do Supabase'
    };
  }
}
