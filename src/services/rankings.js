// Ranking online paginado, com fallback visitante.
//
// Contrato público:
// - fetchLeaderboard({ client?, page?, pageSize?, limit?, seasonId?, phaseId?,
//                      orderBy?, ascending?, table? }):
//     Promise<Array>. Sem cliente/configuração devolve [] sem tocar na rede.
//     Paginação 1-based; pageSize/limit limitados a 100. `orderBy` padrão é
//     `score`, a coluna da view pública `public.leaderboard`.
// - createRankingsService({ client?, table? }): { list(options?) } reutilizável.
//
// Dependência externa: tabela de leaderboard (colunas e RLS definidas no backend)
// e cliente Supabase. A UI nunca deve montar query: chama este serviço.
// Erros reais de consulta são lançados (Error) para a UI mostrar; o modo
// visitante é o único caso que devolve lista vazia silenciosamente.

import { getClient } from './client.js';
import { getSupabaseConfig } from '../config/supabase.js';

const clampPage = (value) => {
  const number = Math.trunc(Number(value));
  return Number.isFinite(number) && number > 0 ? number : 1;
};

const clampSize = (value) => {
  const number = Math.trunc(Number(value));
  if (!Number.isFinite(number) || number <= 0) return 20;
  return Math.min(100, number);
};

export async function fetchLeaderboard(options = {}) {
  const {
    page = 1,
    orderBy = 'score',
    ascending = false,
    table = getSupabaseConfig().tables.leaderboard
  } = options;

  // `limit` é aceito como apelido de pageSize para a UI de ranking.
  const pageSize = options.pageSize ?? options.limit ?? 20;

  const client = options.client || await getClient(options);
  if (!client) return [];

  const size = clampSize(pageSize);
  const current = clampPage(page);
  const from = (current - 1) * size;
  const to = from + size - 1;

  let query = client.from(table).select('*');
  if (options.seasonId) query = query.eq('season_id', options.seasonId);
  if (options.phaseId) query = query.eq('phase_id', options.phaseId);

  const { data, error } = await query
    .order(orderBy, { ascending })
    .range(from, to);

  if (error) throw new Error(error.message || 'Falha ao consultar o ranking');
  return Array.isArray(data) ? data : [];
}

export function createRankingsService({ client = null, table = null } = {}) {
  return {
    list(options = {}) {
      return fetchLeaderboard({
        ...options,
        client: options.client || client,
        table: options.table || table || getSupabaseConfig().tables.leaderboard
      });
    }
  };
}
