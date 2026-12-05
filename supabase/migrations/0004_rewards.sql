-- Migration 0004: recompensas oficiais idempotentes por partida verificada.
--
-- A Edge Function submit-run verifica a bancada com o motor oficial e grava
-- game_runs.status = 'verified'. Esta função aplica XP, dinheiro, cartas,
-- phase_progress e leaderboard UMA única vez por run_id, dentro de uma transação.
--
-- Segurança:
--   * security definer com search_path fixo;
--   * execute revogado de anon/authenticated;
--   * somente service_role (Edge Function) chama a função.
--
-- Fórmulas (espelham src/engine/graph.js applyResult):
--   XP    = max(0, stars - best_stars_anterior) * 100
--   money = max(0, profit - best_profit_anterior) quando on_air
--   carta = 1 se stars >= 3, ainda não havia 3 estrelas e cards < 3
--   score = best_stars * 1000000 + max(best_profit, 0)

begin;

alter table public.game_runs
  add column if not exists rewards_applied_at timestamptz,
  add column if not exists rewards jsonb check (rewards is null or jsonb_typeof(rewards) = 'object');

comment on column public.game_runs.rewards_applied_at is
  'Quando a rotina transacional apply_verified_run aplicou as recompensas. NULL = pendente.';
comment on column public.game_runs.rewards is
  'Resumo idempotente do que foi aplicado: xp, money, cards, phase e leaderboard.';

create or replace function public.apply_verified_run(p_run_id uuid, p_season_id text default 's1')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.game_runs%rowtype;
  prev public.phase_progress%rowtype;
  v_stars integer;
  v_profit bigint;
  v_on_air boolean;
  v_xp bigint;
  v_money bigint;
  v_cards integer;
  v_best_stars integer;
  v_best_profit bigint;
  v_score bigint;
  v_rewards jsonb;
begin
  select * into r from public.game_runs where id = p_run_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'run_not_found');
  end if;

  if r.status <> 'verified' then
    return jsonb_build_object('ok', false, 'reason', 'run_not_verified', 'status', r.status);
  end if;

  if r.rewards_applied_at is not null then
    return jsonb_build_object('ok', true, 'applied', false, 'reason', 'already_applied', 'rewards', r.rewards);
  end if;

  v_stars := greatest(0, least(3, coalesce((r.result->>'stars')::integer, 0)));
  v_profit := greatest(0, coalesce((r.result->>'profit')::bigint, 0));
  v_on_air := coalesce((r.result->>'on_air')::boolean, false);

  select * into prev
  from public.phase_progress
  where user_id = r.user_id and phase_id = r.phase_id
  for update;

  v_xp := greatest(0, v_stars - coalesce(prev.best_stars, 0)) * 100;
  v_money := case when v_on_air then greatest(0, v_profit - coalesce(prev.best_profit, 0)) else 0 end;
  v_cards := case when v_stars >= 3 and coalesce(prev.best_stars, 0) < 3 then 1 else 0 end;
  v_best_stars := greatest(v_stars, coalesce(prev.best_stars, 0));
  v_best_profit := case when v_on_air then greatest(v_profit, coalesce(prev.best_profit, 0)) else coalesce(prev.best_profit, 0) end;
  v_score := (v_best_stars::bigint * 1000000) + v_best_profit;

  insert into public.career_progress (user_id, version, xp, money, cards)
  values (r.user_id, 2, v_xp, v_money, least(3, 1 + v_cards))
  on conflict (user_id) do update
    set xp = public.career_progress.xp + v_xp,
        money = public.career_progress.money + v_money,
        cards = least(3, public.career_progress.cards + v_cards),
        updated_at = now();

  insert into public.phase_progress (user_id, phase_id, best_stars, best_profit, plays, first_cleared_at, last_played_at)
  values (r.user_id, r.phase_id, v_best_stars, v_best_profit, 1, case when v_stars > 0 then now() else null end, now())
  on conflict (user_id, phase_id) do update
    set best_stars = greatest(public.phase_progress.best_stars, excluded.best_stars),
        best_profit = greatest(public.phase_progress.best_profit, excluded.best_profit),
        plays = public.phase_progress.plays + 1,
        first_cleared_at = coalesce(public.phase_progress.first_cleared_at, excluded.first_cleared_at),
        last_played_at = now(),
        updated_at = now();

  insert into public.leaderboard_entries (season_id, user_id, phase_id, run_id, best_stars, best_profit, score)
  values (p_season_id, r.user_id, r.phase_id, r.id, v_best_stars, v_best_profit, v_score)
  on conflict (season_id, user_id, phase_id) do update
    set run_id = case when excluded.score >= public.leaderboard_entries.score then excluded.run_id else public.leaderboard_entries.run_id end,
        best_stars = greatest(public.leaderboard_entries.best_stars, excluded.best_stars),
        best_profit = greatest(public.leaderboard_entries.best_profit, excluded.best_profit),
        score = greatest(public.leaderboard_entries.score, excluded.score),
        updated_at = now();

  v_rewards := jsonb_build_object(
    'xp', v_xp,
    'money', v_money,
    'cards', v_cards,
    'stars', v_stars,
    'bestStars', v_best_stars,
    'bestProfit', v_best_profit,
    'score', v_score,
    'season', p_season_id
  );

  update public.game_runs
  set rewards_applied_at = now(), rewards = v_rewards
  where id = r.id;

  return jsonb_build_object('ok', true, 'applied', true, 'rewards', v_rewards);
exception
  when others then
    -- A transação inteira reverte; o chamador recebe o motivo sem detalhes sensíveis.
    return jsonb_build_object('ok', false, 'reason', 'apply_failed', 'sqlstate', SQLSTATE);
end;
$$;

revoke all on function public.apply_verified_run(uuid, text) from public, anon, authenticated;
grant execute on function public.apply_verified_run(uuid, text) to service_role;

comment on function public.apply_verified_run(uuid, text) is
  'Aplica recompensas de uma partida verified uma única vez. Uso exclusivo do servidor.';

commit;
