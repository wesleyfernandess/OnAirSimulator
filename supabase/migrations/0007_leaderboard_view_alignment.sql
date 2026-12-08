-- Migration 0007: alinhamento da view pública de ranking com a migration 0006.
--
-- D1 (decisão pendente de homologação): a 0006 trocou a PK de leaderboard_entries
-- para (season_id, user_id, phase_id, mode, difficulty, game_version_id), mas a
-- view criada na 0002 continua projetando apenas season/phase e calculando
-- rank() partition by (season_id, phase_id). Sem este ajuste, categorias
-- incomparáveis (modo, dificuldade e versão) aparecem duplicadas e disputam a
-- mesma posição. A projeção também não expõe as colunas que separam categorias.
--
-- Novas colunas são acrescentadas NO FIM da projeção porque o Postgres só
-- permite CREATE OR REPLACE VIEW acrescentando colunas ao final. Nenhuma coluna
-- sensível (e-mail, user_id, token, metadados de sessão) entra na view.
-- Modo diferente de 'campaign' não entra no ranking público.

begin;

-- D11: a 0001 revoga EXECUTE das funções usadas por check constraints;
-- sem este grant, inserts legítimos do cliente falham com 42501.
grant execute on function public.is_valid_bench(jsonb) to anon, authenticated;
grant execute on function public.is_valid_state(jsonb) to anon, authenticated;

create or replace view public.leaderboard
with (security_invoker = false)
as
select
  se.id                as season_id,
  se.name              as season_name,
  le.phase_id          as phase_id,
  p.handle             as handle,
  p.display_name       as display_name,
  p.avatar_key         as avatar_key,
  le.best_stars        as best_stars,
  le.best_profit       as best_profit,
  le.score             as score,
  rank() over (
    partition by le.season_id, le.phase_id, le.mode, le.difficulty, le.game_version_id
    order by le.score desc, le.best_stars desc, le.achieved_at asc, p.handle asc
  )                    as position,
  le.achieved_at       as achieved_at,
  le.mode              as mode,
  le.difficulty        as difficulty,
  le.game_version_id   as game_version_id
from public.leaderboard_entries le
join public.profiles p on p.id = le.user_id
join public.seasons se on se.id = le.season_id
where le.mode = 'campaign';

comment on view public.leaderboard is
  'Ranking público e seguro: categorias separadas por modo, dificuldade e versão; sem e-mail, user_id ou tokens.';

revoke all on table public.leaderboard from anon, authenticated;
grant select on table public.leaderboard to anon, authenticated;

commit;
