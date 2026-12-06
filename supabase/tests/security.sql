-- Teste local de segurança/recompensas contra o Supabase local. NÃO rodar em produção.
-- Uso (PowerShell):
--   Get-Content supabase/tests/security.sql | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
--
-- Cobre: dois usuários + anon, grants mínimos, funções privilegiadas com
-- search_path fixo, view pública sem PII, idempotência por run_id e o caso de
-- duas partidas verificadas da mesma fase / do mesmo usuário.
-- A concorrência real (duas sessões) deve ser repetida no QA hospedado; aqui a
-- serialização é provada pela ordem de lock e pelo resultado sequencial.
-- O anti-cheat de venue/versão vive na Edge Function (TS/Deno) e é testado em
-- Node por tests/supabase-security.test.mjs com o bundle oficial + dublê.

begin;

insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
values
  ('11111111-1111-4111-8111-111111111111', 'security-a@example.test', '', now(), '{}', '{}', 'authenticated', 'authenticated'),
  ('22222222-2222-4222-8222-222222222222', 'security-b@example.test', '', now(), '{}', '{}', 'authenticated', 'authenticated')
on conflict (id) do nothing;

insert into public.profiles (id, handle, display_name)
values
  ('11111111-1111-4111-8111-111111111111', 'security_a', 'Jogador A'),
  ('22222222-2222-4222-8222-222222222222', 'security_b', 'Jogador B')
on conflict (id) do nothing;

-- A partir da 0006, versões novas sem hashes só existem se marcadas como legadas.
insert into public.game_versions (id, engine_version, is_active, legacy)
values ('v1.0.0', '1.0.0', true, true)
on conflict (id) do nothing;

insert into public.career_progress (user_id, xp, money, cards)
values
  ('11111111-1111-4111-8111-111111111111', 0, 0, 1),
  ('22222222-2222-4222-8222-222222222222', 0, 0, 1)
on conflict (user_id) do update set xp = 0, money = 0, cards = 1;

insert into public.player_progress (user_id, key, payload)
values
  ('11111111-1111-4111-8111-111111111111', 'progress', '{"owner":"a"}'::jsonb),
  ('22222222-2222-4222-8222-222222222222', 'progress', '{"owner":"b"}'::jsonb)
on conflict (user_id, key) do update set payload = excluded.payload;

-- ---------------------------------------------------------------------------
-- 1. Personas e isolamento (RLS)
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

do $$
declare n int;
begin
  select count(*) into n from public.career_progress;
  if n <> 1 then raise exception 'RLS carreira: A viu % linhas', n; end if;
  select count(*) into n from public.player_progress;
  if n <> 1 then raise exception 'RLS player_progress: A viu % linhas', n; end if;
  if exists (select 1 from public.career_progress where user_id = '22222222-2222-4222-8222-222222222222') then
    raise exception 'RLS carreira: A leu B';
  end if;
end $$;

do $$
declare changed int;
begin
  update public.career_progress set xp = 999 where user_id = '22222222-2222-4222-8222-222222222222';
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'RLS update: A alterou a carreira de B'; end if;
exception when insufficient_privilege then null;
end $$;

do $$
begin
  insert into public.leaderboard_entries (season_id, phase_id, user_id, best_stars, best_profit, score)
  values ('s1', 'f1-forum', '11111111-1111-4111-8111-111111111111', 3, 9999, 9999);
  raise exception 'RLS ranking: A inseriu ranking oficial direto';
exception when insufficient_privilege then null;
end $$;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
declare n int;
begin
  select count(*) into n from public.career_progress;
  if n <> 0 then raise exception 'RLS anon: viu % linhas de carreira', n; end if;
exception when insufficient_privilege then null;
end $$;

do $$
begin
  perform 1 from public.leaderboard limit 1;
exception when insufficient_privilege then
  raise exception 'view pública leaderboard deveria ser legível por anon';
end $$;

reset role;

-- ---------------------------------------------------------------------------
-- 2. Grants mínimos e funções privilegiadas (como superuser)
-- ---------------------------------------------------------------------------

do $$
declare t text;
begin
  for t in select unnest(array[
    'career_progress', 'phase_progress', 'mode_progress', 'game_runs',
    'leaderboard_entries', 'player_achievements'
  ]) loop
    if has_table_privilege('authenticated', 'public.' || t, 'INSERT')
       or has_table_privilege('authenticated', 'public.' || t, 'UPDATE')
       or has_table_privilege('authenticated', 'public.' || t, 'DELETE') then
      raise exception 'grant indevido de escrita em %', t;
    end if;
    if has_table_privilege('anon', 'public.' || t, 'SELECT') then
      raise exception 'anon não deveria ler %', t;
    end if;
  end loop;

  if not has_table_privilege('anon', 'public.leaderboard', 'SELECT') then
    raise exception 'anon deveria ler a view leaderboard';
  end if;
  if has_table_privilege('anon', 'public.leaderboard_entries', 'SELECT') then
    raise exception 'anon não deveria ler a tabela base do ranking';
  end if;

  if not has_function_privilege('service_role', 'public.apply_verified_run(uuid,text)', 'EXECUTE') then
    raise exception 'service_role deveria executar apply_verified_run';
  end if;
  if has_function_privilege('anon', 'public.apply_verified_run(uuid,text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.apply_verified_run(uuid,text)', 'EXECUTE') then
    raise exception 'apply_verified_run não pode ser executada pelo cliente';
  end if;

  if not exists (
    select 1 from pg_proc p
    where p.oid = 'public.apply_verified_run(uuid,text)'::regprocedure
      and p.prosecdef
      and p.proconfig::text like '%search_path%'
  ) then
    raise exception 'apply_verified_run precisa ser security definer com search_path fixo';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Idempotência e duas partidas da mesma fase (lock por user_id)
-- ---------------------------------------------------------------------------

do $$
declare
  uid uuid := '11111111-1111-4111-8111-111111111111';
  r1 uuid := 'aaaaaaa1-1111-4111-8111-111111111111';
  r2 uuid := 'aaaaaaa2-1111-4111-8111-111111111111';
  r3 uuid := 'aaaaaaa3-1111-4111-8111-111111111111';
  out1 jsonb;
  out2 jsonb;
  out3 jsonb;
  out4 jsonb;
  xp1 bigint;
  money1 bigint;
  cards1 int;
  plays1 int;
  score1 bigint;
begin
  insert into public.game_runs (id, user_id, phase_id, game_version_id, mode, status, idempotency_key, result, submitted_at, verified_at)
  values
    (r1, uid, 'f1-forum', 'v1.0.0', 'campaign', 'verified', 'sec-run-1-' || replace(r1::text,'-',''), '{"stars":3,"profit":1000,"on_air":true}', now(), now()),
    (r2, uid, 'f1-forum', 'v1.0.0', 'campaign', 'verified', 'sec-run-2-' || replace(r2::text,'-',''), '{"stars":3,"profit":900,"on_air":true}', now(), now()),
    (r3, uid, 'f2-podcast', 'v1.0.0', 'campaign', 'verified', 'sec-run-3-' || replace(r3::text,'-',''), '{"stars":3,"profit":2000,"on_air":true}', now(), now());

  -- Mesmo run_id duas vezes: a segunda não applied.
  out1 := public.apply_verified_run(r1);
  out2 := public.apply_verified_run(r1);
  if (out1->>'ok')::boolean is not true or (out1->'rewards'->>'xp')::bigint <> 300 then
    raise exception 'primeira recompensa falhou: %', out1;
  end if;
  if (out2->>'applied')::boolean is not false or out2->>'reason' <> 'already_applied' then
    raise exception 'idempotência por run_id falhou: %', out2;
  end if;

  -- Segunda partida da MESMA fase: plays incrementa, XP/dinheiro/cards não duplicam.
  out2 := public.apply_verified_run(r2);
  if (out2->>'applied')::boolean is not true then raise exception 'segunda partida não aplicada: %', out2; end if;
  if (out2->'rewards'->>'xp')::bigint <> 0
     or (out2->'rewards'->>'money')::bigint <> 0
     or (out2->'rewards'->>'cards')::int <> 0 then
    raise exception 'segunda partida da fase duplicou recompensa: %', out2;
  end if;

  -- Outra fase do MESMO usuário: o lock por user_id serializa. Como é uma fase
  -- nova, XP/carta são devidos nela; o que não pode acontecer é recontar a fase
  -- anterior nem duplicar o replay.
  out3 := public.apply_verified_run(r3);
  if (out3->>'applied')::boolean is not true then raise exception 'terceira partida não aplicada: %', out3; end if;
  if (out3->'rewards'->>'xp')::bigint <> 300 or (out3->'rewards'->>'money')::bigint <> 2000 then
    raise exception 'terceira partida calculou errado: %', out3;
  end if;

  -- Repetir a terceira também é idempotente.
  out4 := public.apply_verified_run(r3);
  if out4->>'reason' <> 'already_applied' then raise exception 'replay falhou: %', out4; end if;

  select xp, money, cards into xp1, money1, cards1
  from public.career_progress where user_id = uid;
  select plays into plays1
  from public.phase_progress where user_id = uid and phase_id = 'f1-forum';
  select score into score1
  from public.leaderboard_entries where user_id = uid and phase_id = 'f1-forum';

  if xp1 <> 600 or money1 <> 3000 or cards1 <> 3 then
    raise exception 'carreira final errada: xp=% money=% cards=%', xp1, money1, cards1;
  end if;
  if plays1 <> 2 then raise exception 'plays deveria ser 2, veio %', plays1; end if;
  if score1 <> 3001000 then raise exception 'score técnico mudou sem melhor resultado: %', score1; end if;

  raise notice 'SECURITY_OK xp=% money=% cards=% plays=% score=%', xp1, money1, cards1, plays1, score1;
end $$;

rollback;
select 'SECURITY_OK' as result;
