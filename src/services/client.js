// Cliente Supabase opcional e preguiçoso.
//
// Contrato público:
// - isConfigured(config?): true só quando url e anonKey (chave pública) existem.
// - getClient({ config?, client?, factory? }): devolve o cliente Supabase ou null
//   no modo visitante. Nenhum import de CDN acontece antes desta chamada.
// - __resetClientForTests(): limpa o cache do módulo.
//
// Dependência externa: config.url + config.anonKey e acesso ao CDN para carregar
// o SDK oficial na versão fixada em src/config/supabase.js. Sem configuração,
// getClient() resolve null e o jogo segue 100% local.
//
// O cliente recebido em `client` é usado sem cache e sem tocar na rede, o que
// permite testar auth/progress/rankings com um dublê.

import { getSupabaseConfig } from '../config/supabase.js';

let cachedClient = null;
let cachedFingerprint = '';

const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;

export function isConfigured(config = getSupabaseConfig()) {
  return Boolean(
    config &&
    typeof config === 'object' &&
    nonEmpty(config.url) &&
    nonEmpty(config.anonKey)
  );
}

function fingerprintOf(config) {
  return `${config.url}|${config.anonKey}|${config.sdkUrl}`;
}

export async function getClient({ config = getSupabaseConfig(), client = null, factory = null } = {}) {
  if (client) return client;
  if (!isConfigured(config)) return null;

  const fingerprint = fingerprintOf(config);
  if (cachedClient && cachedFingerprint === fingerprint) return cachedClient;

  if (typeof factory === 'function') {
    const created = await factory(config);
    cachedClient = created || null;
    cachedFingerprint = created ? fingerprint : '';
    return cachedClient;
  }

  // Import dinâmico: o modo visitante nunca baixa o SDK e os testes em Node
  // nunca tentam importar uma URL https.
  const sdk = await import(config.sdkUrl);
  const createClient = sdk.createClient || sdk.default?.createClient;
  if (typeof createClient !== 'function') {
    throw new Error('SDK do Supabase carregado sem createClient');
  }

  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
  cachedFingerprint = fingerprint;
  return cachedClient;
}

export function __resetClientForTests() {
  cachedClient = null;
  cachedFingerprint = '';
}
