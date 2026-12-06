-- AGENTE 4 — verificações depois das duas sessões concorrentes.
-- Roda no mesmo container, como postgres, com ON_ERROR_STOP=1.
begin;
do $$
declare
  uid uuid := 'a0000004-0000-4000-8000-000000000006';
  n integer;
  v_xp bigint;
  v_money bigint;
  v_cards integer;
  v_plays integer;
  v_best_profit bigint;
begin
  -- A03: a linha existe e foi criada pela própria RPC antes do lock.
  select count(*) into n from public.career_progress where user_id = uid;
  if n <> 1 then raise exception 'carreira: esperada 1 linha, veio %', n; end if;

  -- A01/A02: totais só com campanha; sem duplicação sob concorrência.
  select xp, money, cards into v_xp, v_money, v_cards
    from public.career_progress where user_id = uid;
  -- Dinheiro é DELTA sobre o melhor lucro já registrado: max(1000,2000) + 500.
  -- A ordem das duas sessões muda o repasse por run, mas não o total.
  if v_xp <> 500 then raise exception 'XP final: esperado 500, veio %', v_xp; end if;
  if v_money <> 2500 then raise exception 'Dinheiro final: esperado 2500, veio %', v_money; end if;
  -- A linha nova nasce com 1 carta; somente a partida de 3 estrelas acrescenta 1.
  if v_cards <> 2 then raise exception 'Cartas finais: esperadas 2 (1 inicial + 1), veio %', v_cards; end if;

  -- Duas partidas da mesma fase: plays=2, melhor lucro=2000 (sem ordem fixa).
  select plays, best_profit into v_plays, v_best_profit
    from public.phase_progress where user_id = uid and phase_id = 'f1-forum';
  if v_plays <> 2 then raise exception 'plays: esperado 2, veio %', v_plays; end if;
  if v_best_profit <> 2000 then raise exception 'best_profit: esperado 2000, veio %', v_best_profit; end if;

  -- A01: duas linhas de ranking separadas por dificuldade, com a mesma chave anterior.
  select count(*) into n from public.leaderboard_entries
    where season_id = 's1' and user_id = uid and phase_id = 'f1-forum';
  if n <> 2 then raise exception 'ranking: esperadas 2 linhas, vieram %', n; end if;
  if not exists (select 1 from public.leaderboard_entries
      where user_id = uid and phase_id = 'f1-forum' and mode = 'campaign'
        and difficulty = 'facil' and game_version_id = 'v9.9.9' and score = 3002000) then
    raise exception 'linha facil/score 3002000 ausente';
  end if;
  if not exists (select 1 from public.leaderboard_entries
      where user_id = uid and phase_id = 'f1-forum' and mode = 'campaign'
        and difficulty = 'profissional' and game_version_id = 'v9.9.9' and score = 2002000) then
    raise exception 'linha profissional/score 2002000 ausente';
  end if;

  -- Mesmo run_id disputado por duas sessões: aplicado uma única vez.
  select count(*) into n from public.game_runs
    where id = 'b0000003-0000-4000-8000-000000000003' and rewards_applied_at is not null;
  if n <> 1 then raise exception 'run repetido: esperada 1 aplicação, veio %', n; end if;
  if not exists (select 1 from public.leaderboard_entries
      where user_id = uid and phase_id = 'f2-podcast' and difficulty = 'normal' and score = 2000500) then
    raise exception 'ranking do run repetido ausente ou duplicado';
  end if;

  -- A02: sandbox não pontua, não gera carta e não entra no ranking.
  if exists (select 1 from public.game_runs
      where id = 'b0000004-0000-4000-8000-000000000004' and rewards_applied_at is not null) then
    raise exception 'sandbox recebeu recompensa';
  end if;
  if exists (select 1 from public.leaderboard_entries where user_id = uid and phase_id = 'f3-culto') then
    raise exception 'sandbox entrou no ranking';
  end if;

  -- Privilégios: a RPC continua exclusiva da service_role.
  if has_function_privilege('anon', 'public.apply_verified_run(uuid,text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.apply_verified_run(uuid,text)', 'EXECUTE') then
    raise exception 'apply_verified_run executável pelo cliente';
  end if;
  if not has_function_privilege('service_role', 'public.apply_verified_run(uuid,text)', 'EXECUTE') then
    raise exception 'service_role perdeu o acesso à RPC';
  end if;

  -- A04: versão nova sem hashes é recusada; legada continua válida.
  begin
    insert into public.game_versions (id, engine_version, legacy)
    values ('v9.9.8', '9.9.8', false);
    raise exception 'versão nova sem hashes foi aceita';
  exception when check_violation then null;
  end;
  if not exists (select 1 from public.game_versions where id = 'v9.9.9'
                   and not legacy and catalog_hash is not null and phases_hash is not null) then
    raise exception 'versão competitiva com hashes não foi registrada';
  end if;

  raise notice 'CONCURRENCY_0006_OK xp=% money=% cards=% plays=% ranking_f1=%',
    v_xp, v_money, v_cards, v_plays, 2;
end $$;
rollback;

-- Limpeza: nada de dados de teste fica no banco local.
delete from auth.users where id = 'a0000004-0000-4000-8000-000000000006';
delete from public.game_versions where id = 'v9.9.9';
drop table if exists public.test_0006_barrier;
select 'VERIFY_AND_CLEANUP_OK' as result;
