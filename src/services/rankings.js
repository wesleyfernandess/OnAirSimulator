// Ranking online paginado, com fallback visitante.
//
// Contrato público:
// - fetchLeaderboard({ client?, page?, pageSize?, limit?, seasonId?, phaseId?,
//                      orderBy?, ascending?, table? }):
//     Promise<Array>. Sem cliente/configuração devolve [] sem tocar na rede.
//     Paginação 1-based; pageSize/limit limitados a 100. `orderBy` padrão é
//     `score`, a coluna da view pública `public.leaderboard`.
// - createRankingsService({ client?, table? }): { list(options?) } reutilizável.
// - RANKING_CATEGORIES / RANKING_COST_MODE / assertOfficialRankingSource: contrato
//   das categorias oficiais e da origem permitida.
//
// Dependência externa: tabela de leaderboard (colunas e RLS definidas no backend)
// e cliente Supabase. A UI nunca deve montar query: chama este serviço.
// Erros reais de consulta são lançados (Error) para a UI mostrar; o modo
// visitante é o único caso que devolve lista vazia silenciosamente.
//
// Regra de oficialidade: NENHUM resultado de localStorage é oficial. Este módulo
// não lê localStorage; só consulta a view pública do Supabase com a chave pública.
// Linhas são filtradas pelas colunas da projeção oficial, para que um campo
// injetado por um cliente/adapter não apareça como placar validado.

import { getClient } from './client.js';
import { getSupabaseConfig } from '../config/supabase.js';

// Categorias previstas pela issue #16: ranking técnico (mesmo custo padronizado
// do catálogo oficial) e resultado empresarial (fechamento financeiro validado
// no servidor). A categoria empresarial ainda não tem RPC pública: falha fechada.
export const RANKING_CATEGORIES = Object.freeze({
  tecnico: Object.freeze({
    id: 'tecnico',
    label: 'Ranking técnico',
    source: 'public.leaderboard',
    cost: 'catalog-bill',
    available: true,
  }),
  empresarial: Object.freeze({
    id: 'empresarial',
    label: 'Resultado empresarial',
    source: 'rpc:finance-closing-verified',
    cost: 'finance-closing',
    available: false,
  }),
});

// Custo técnico é padronizado: vem de bill(CATALOG) no motor do servidor.
// Custo empresarial (receita, desgaste, margem) é apuração separada e NÃO entra
// no score técnico nem pode ser enviado pelo navegador.
export const RANKING_COST_MODE = Object.freeze({
  technical: 'catalog-bill',
  business: 'finance-closing',
});

export const OFFICIAL_RANKING_SOURCE = 'supabase-public-leaderboard-view';

const OFFICIAL_RANKING_FIELDS = Object.freeze([
  'season_id',
  'season_name',
  'phase_id',
  'handle',
  'display_name',
  'avatar_key',
  'best_stars',
  'best_profit',
  'score',
  'position',
  'achieved_at',
]);

const ALLOWED_ORDER_BY = new Set(OFFICIAL_RANKING_FIELDS);

export function assertOfficialRankingSource(source) {
  if (source != null && source !== OFFICIAL_RANKING_SOURCE) {
    throw new Error('unofficial_ranking_source');
  }
  return true;
}

function sanitizeRankingRow(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
  const clean = {};
  for (const field of OFFICIAL_RANKING_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(row, field)) clean[field] = row[field];
  }
  return clean;
}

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
    category = 'tecnico',
    source = OFFICIAL_RANKING_SOURCE,
    table = getSupabaseConfig().tables.leaderboard
  } = options;

  const selected = RANKING_CATEGORIES[category];
  if (!selected) throw new Error('unsupported_ranking_category');
  if (!selected.available) throw new Error('ranking_category_unavailable');
  assertOfficialRankingSource(source);
  if (!ALLOWED_ORDER_BY.has(orderBy)) throw new Error('unsupported_order_by');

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
  if (!Array.isArray(data)) return [];
  return data.map(sanitizeRankingRow).filter(Boolean);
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
