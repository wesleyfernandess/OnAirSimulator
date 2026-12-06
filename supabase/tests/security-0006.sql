-- AGENTE 4 — teste SQL pronto da migration 0006 (execução sequencial, sem psql paralelo).
--
-- Uso (PowerShell, Supabase local):
--   Get-Content supabase/tests/security-0006.sql | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
--
-- Cobre: A01 (chave separada por dificuldade), A02 (sandbox não pontua),
-- A03 (linha de carreira criada antes do lock), A04 (hashes obrigatórios),
-- idempotência por run_id e duas partidas da mesma fase.
-- A CONCORRÊNCIA REAL com duas sessões está em security-0006-setup.sql,
-- security-0006-client-{a,b}.sql, security-0006-verify.sql e no runner
-- security-0006-run.mjs. Este arquivo é o teste pronto para reexecução rápida.
--
-- Tudo acontece dentro de uma transação revertida no final: nenhum dado fica.

begin;

insert into auth.users (id, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, aud, role)
values ('a0000004-0000-4000-8000-000000000005', 'ag4-sql-0006@example.test', '',
        now(), '{}', '{}', 'authenticated', 'authenticated')
on conflict (id) do nothing;

insert into public.profiles (id, handle, display_name)
values ('a0000004-0000-4000-8000-000000000005', 'ag4_sql_0006', 'Agente 4 SQL')
on conflict (id) do nothing;

delete from public.leaderboard_entries where user_id = 'a0000004-0000-4000-8000-000000000005';
delete from public.game_runs where user_id = 'a0000004-0000-4000-8000-000000000005';
delete from public.phase_progress where user_id = 'a0000004-0000-4000-8000-000000000005';
delete from public.career_progress where user_id = 'a0000004-0000-4000-8000-000000000005';

insert into public.game_versions (id, engine_version, catalog_hash, phases_hash, is_active)
values ('v9.9.7', '9.9.7', repeat('c', 64), repeat('d', 64), true)
on conflict (id) do update
  set catalog_hash = excluded.catalog_hash, phases_hash = excluded.phases_hash, legacy = false;

do $$
declare
  uid uuid := 'a0000004-0000-4000-8000-000000000005';
  r1 uuid := 'c0000001-0000-4000-8000-000000000001';
  r2 uuid := 'c0000002-0000-4000-8000-000000000002';
  rs uuid := 'c0000003-0000-4000-8000-000000000003';
  out1 jsonb;
  out2 jsonb;
  outs jsonb;
  n integer;
  v_xp bigint;
  v_money bigint;
  v_cards integer;
begin
  if exists (select 1 from public.career_progress where user_id = uid) then
    raise exception 'A03: a linha de carreira já existia antes da RPC';
  end if;

  insert into public.game_runs
    (id, user_id, phase_id, game_version_id, mode, difficulty, status,
     idempotency_key, result, submitted_at, verified_at)
  values
    (r1, uid, 'f1-forum', 'v9.9.7', 'campaign', 'facil', 'verified',
     'ag4sql1-' || repeat('1', 24), '{"stars":3,"profit":1000,"on_air":true}', now(), now()),
    (r2, uid, 'f1-forum', 'v9.9.7', 'campaign', 'profissional', 'verified',
     'ag4sql2-' || repeat('2', 24), '{"stars":2,"profit":2000,"on_air":true}', now(), now()),
    (rs, uid, 'f3-culto', 'v9.9.7', 'sandbox', 'facil', 'verified',
     'ag4sqls-' || repeat('3', 24), '{"stars":3,"profit":99999,"on_air":true}', now(), now());

  out1 := public.apply_verified_run(r1);
  if (out1->>'ok')::boolean is not true then raise exception 'primeira aplicação falhou: %', out1; end if;
  if (out1->'rewards'->>'xp')::bigint <> 300 then raise exception 'XP da primeira: %', out1; end if;

  out2 := public.apply_verified_run(r1);
  if out2->>'reason' <> 'already_applied' then raise exception 'idempotência falhou: %', out2; end if;

  out2 := public.apply_verified_run(r2);
  if (out2->'rewards'->>'xp')::bigint <> 0
     or (out2->'rewards'->>'money')::bigint <> 1000 then
    raise exception 'segunda partida da mesma fase duplicou: %', out2;
  end if;

  outs := public.apply_verified_run(rs);
  if outs->>'reason' <> 'non_competitive_mode' then raise exception 'sandbox pontuou: %', outs; end if;

  select count(*) into n from public.career_progress where user_id = uid;
  if n <> 1 then raise exception 'A03: RPC não criou a linha de carreira'; end if;
  select xp, money, cards into v_xp, v_money, v_cards from public.career_progress where user_id = uid;
  if v_xp <> 300 or v_money <> 2000 or v_cards <> 2 then
    raise exception 'carreira final: xp=% money=% cards=%', v_xp, v_money, v_cards;
  end if;

  select count(*) into n from public.leaderboard_entries
    where user_id = uid and phase_id = 'f1-forum';
  if n <> 2 then raise exception 'A01: esperadas 2 linhas de ranking, vieram %', n; end if;
  if not exists (select 1 from public.leaderboard_entries
      where user_id = uid and phase_id = 'f1-forum' and difficulty = 'facil' and score = 3001000)
     -- A segunda partida heredA as 3 estrelas já registradas na fase: score usa bestStars.
     or not exists (select 1 from public.leaderboard_entries
      where user_id = uid and phase_id = 'f1-forum' and difficulty = 'profissional' and score = 3002000) then
    raise exception 'A01: linhas de dificuldade/score não conferem';
  end if;
  if exists (select 1 from public.leaderboard_entries where user_id = uid and phase_id = 'f3-culto') then
    raise exception 'A02: sandbox no ranking';
  end if;

  begin
    insert into public.game_versions (id, engine_version, legacy) values ('v9.9.6', '9.9.6', false);
    raise exception 'A04: versão nova sem hashes foi aceita';
  exception when check_violation then null;
  end;

  raise notice 'SECURITY_0006_SQL_OK xp=% money=% cards=% ranking=%', v_xp, v_money, v_cards, 2;
end $$;

rollback;
