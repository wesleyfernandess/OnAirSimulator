-- Migration 0006: integridade competitiva das recompensas e do ranking.
--
-- Corrige quatro achados da auditoria de 2026-12-05:
--   A01: a chave da leaderboard passa a separar modo, dificuldade e versão;
--   A02: modos de treino nunca entram no ranking/recompensa;
--   A03: a linha de career_progress é criada antes do lock e há advisory lock
--        determinístico por usuário, mesmo em primeiro acesso;
--   A04: versões novas exigem hashes; apenas versões explicitamente legadas
--        (marcadas aqui) permanecem isentas.
--
-- Contrato preservado: apply_verified_run(uuid, text) continua com o mesmo nome,
-- assinatura, fórmulas de XP/dinheiro/cartas e resposta JSON.

begin;

-- A dificuldade passa a ser decidida no início da partida, não na submissão.
alter table public.game_runs
  add column if not exists difficulty text not null default 'normal'
    check (difficulty in ('facil', 'normal', 'profissional'));

-- Versões criadas antes do manifest são legadas; versões novas precisam de hashes.
alter table public.game_versions add column if not exists legacy boolean not null default false;
update public.game_versions set legacy = true where catalog_hash is null and phases_hash is null;
alter table public.game_versions
  add constraint game_versions_competitive_hashes
  check (legacy or (catalog_hash is not null and phases_hash is not null));

-- Categorias incomparáveis deixam de competir pela mesma linha.
alter table public.leaderboard_entries
  add column if not exists mode text not null default 'campaign'
    check (mode in ('campaign', 'sandbox', 'academy', 'sos')),
  add column if not exists difficulty text not null default 'normal'
    check (difficulty in ('facil', 'normal', 'profissional')),
  add column if not exists game_version_id text not null default 'legacy';

alter table public.leaderboard_entries drop constraint if exists leaderboard_entries_pkey;
alter table public.leaderboard_entries
  add constraint leaderboard_entries_pkey
  primary key (season_id, user_id, phase_id, mode, difficulty, game_version_id);

create or replace function public.apply_verified_run(p_run_id uuid, p_season_id text default 's1')
returns jsonb
language plpgsql
security definer
set search_path = ''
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

  -- Somente campanha é competitiva. Sandbox/Academia/SOS ficam registrados,
  -- mas não geram XP, dinheiro, cartas nem entrada de ranking.
  if r.mode <> 'campaign' then
    return jsonb_build_object('ok', false, 'reason', 'non_competitive_mode', 'mode', r.mode);
  end if;

  -- Garante a linha ANTES de qualquer lock (A03) e usa também um lock
  -- determinístico por usuário, independente da existência da linha.
  insert into public.career_progress (user_id)
  values (r.user_id)
  on conflict (user_id) do nothing;
  perform pg_advisory_xact_lock(hashtextextended(r.user_id::text, 0));
  perform 1 from public.career_progress where user_id = r.user_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'career_lock_failed');
  end if;

  select * into prev
  from public.phase_progress
  where user_id = r.user_id and phase_id = r.phase_id
  for update;

  v_stars := greatest(0, least(3, coalesce((r.result->>'stars')::integer, 0)));
  v_profit := greatest(0, coalesce((r.result->>'profit')::bigint, 0));
  v_on_air := coalesce((r.result->>'on_air')::boolean, false);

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

  insert into public.leaderboard_entries
    (season_id, user_id, phase_id, run_id, best_stars, best_profit, score, mode, difficulty, game_version_id)
  values
    (p_season_id, r.user_id, r.phase_id, r.id, v_best_stars, v_best_profit, v_score,
     r.mode, r.difficulty, r.game_version_id)
  on conflict (season_id, user_id, phase_id, mode, difficulty, game_version_id) do update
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
    return jsonb_build_object('ok', false, 'reason', 'apply_failed', 'sqlstate', SQLSTATE);
end;
$$;

revoke all on function public.apply_verified_run(uuid, text) from public, anon, authenticated;
grant execute on function public.apply_verified_run(uuid, text) to service_role;

comment on function public.apply_verified_run(uuid, text) is
  'Recompensas oficiais: somente campaign, serializadas por user_id (linha + advisory lock). Ranking separado por modo, dificuldade e versão.';

commit;
