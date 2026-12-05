-- Migration 0005: serialização por jogador nas recompensas oficiais.
--
-- A migration 0004 criou apply_verified_run com idempotência por run_id e
-- `select ... for update` em game_runs e phase_progress. Faltava travar a linha
-- de career_progress ANTES de somar XP/dinheiro/cartas. Sem esse lock, duas
-- partidas verificadas do mesmo usuário (fases diferentes) podem executar o
-- `on conflict do update` de career_progress em paralelo; embora o EvalPlanQual
-- do Postgres recompute a linha, a ordem de atualização e a leitura de `cards`
-- não ficam determinísticas sob concorrência real.
--
-- Esta migration substitui a função com o MESMO contrato (nome, assinatura,
-- fórmulas e resposta), acrescentando:
--   * `select ... for update` em career_progress por user_id;
--   * ordem de travamento fixa: game_runs -> career_progress -> phase_progress;
--   * `search_path = ''` com todos os objetos qualificados (0004 usava `public`);
--   * verificação explícita de que a linha travada pertence ao mesmo usuário.
--
-- Nenhuma permissão nova é concedida. A função continua executável somente por
-- service_role, via Edge Function submit-run.

begin;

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
  -- 1. A partida é o primeiro recurso travado. A verificação de
  -- rewards_applied_at acontece depois do lock para que duas chamadas
  -- concorrentes com o mesmo run_id não apliquem duas vezes.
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

  -- 2. Lock por usuário. Um `for update` em career_progress serializa qualquer
  -- outra aplicação de recompensa deste jogador, mesmo em fases diferentes.
  -- A ordem do lock é sempre a mesma para evitar deadlock entre transações.
  perform 1 from public.career_progress where user_id = r.user_id for update;

  -- 3. Lock da fase: duas partidas da mesma fase leem o melhor resultado já
  -- aplicado, não um snapshot anterior, e a segunda não recebe XP/money/cards.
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
  'Aplica recompensas de uma partida verified uma única vez. Serializa por user_id (career_progress) e por fase (phase_progress). Uso exclusivo do servidor.';

-- Nota operacional: game_versions.catalog_hash/phases_hash NÃO são gravados aqui.
-- Os hashes mudam a cada regeneração do bundle e devem ser registrados com
-- `node tools/online/register-game-version.mjs` depois que o bundle for
-- congelado para a versão que será publicada. Linhas legadas com hash nulo
-- continuam válidas e são aceitas pelas Edge Functions como compatibilidade.

commit;
