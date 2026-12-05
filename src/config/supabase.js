// Configuração do modo online (Supabase).
//
// Contrato público:
// - SUPABASE_CONFIG: valores padrão, congelados. Vazio = modo visitante.
// - getSupabaseConfig(): cópia da configuração em uso.
// - setSupabaseConfig(partial): troca valores em memória (o boot da UI pode chamar
//   uma vez, por exemplo lendo meta tags). Não persiste nada.
// - resetSupabaseConfig(): volta ao padrão (útil em testes).
//
// Dependência externa: a URL do projeto e a chave pública (anon/publishable).
// Sem esses dois valores, src/services/client.js devolve null e todo o jogo
// continua funcionando no modo visitante, com o progresso só no localStorage.
//
// Este arquivo não contém credencial alguma. Nunca coloque aqui chave
// administrativa: qualquer valor neste arquivo vai para o navegador.

const DEFAULTS = Object.freeze({
  url: '',
  anonKey: '',
  // SDK oficial por CDN, versão fixada. Sem npm e sem build.
  sdkUrl: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm',
  tables: Object.freeze({
    progress: 'player_progress',
    leaderboard: 'leaderboard'
  }),
  // Slot lógico do documento único de progresso do jogador.
  progressSlot: 'progress'
});

export const SUPABASE_CONFIG = DEFAULTS;

let current = cloneConfig(DEFAULTS);

function cloneConfig(config) {
  return { ...config, tables: { ...config.tables } };
}

export function getSupabaseConfig() {
  return cloneConfig(current);
}

export function setSupabaseConfig(partial = {}) {
  if (!partial || typeof partial !== 'object') return getSupabaseConfig();
  current = {
    ...current,
    ...partial,
    tables: { ...current.tables, ...(partial.tables || {}) }
  };
  return getSupabaseConfig();
}

export function resetSupabaseConfig() {
  current = cloneConfig(DEFAULTS);
  return getSupabaseConfig();
}
