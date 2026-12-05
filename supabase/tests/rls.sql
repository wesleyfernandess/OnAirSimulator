-- Teste local de RLS com dois usuários. Rodar contra o Supabase local, não em produção.
-- Uso: Get-Content supabase/tests/rls.sql | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
begin;

insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
values
  ('11111111-1111-4111-8111-111111111111', 'rls-a@example.test', '', now(), '{}', '{}', 'authenticated', 'authenticated'),
  ('22222222-2222-4222-8222-222222222222', 'rls-b@example.test', '', now(), '{}', '{}', 'authenticated', 'authenticated')
on conflict (id) do nothing;

insert into public.profiles (id, handle, display_name)
values
  ('11111111-1111-4111-8111-111111111111', 'rls_a', 'Jogador A'),
  ('22222222-2222-4222-8222-222222222222', 'rls_b', 'Jogador B')
on conflict (id) do nothing;

insert into public.career_progress (user_id, xp, money)
values
  ('11111111-1111-4111-8111-111111111111', 100, 10),
  ('22222222-2222-4222-8222-222222222222', 200, 20)
on conflict (user_id) do update set xp = excluded.xp, money = excluded.money;

insert into public.player_progress (user_id, key, payload)
values
  ('11111111-1111-4111-8111-111111111111', 'progress', '{"owner":"a"}'::jsonb),
  ('22222222-2222-4222-8222-222222222222', 'progress', '{"owner":"b"}'::jsonb)
on conflict (user_id, key) do update set payload = excluded.payload;

-- Usuário A: enxerga apenas a própria carreira.
set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);

do $$
declare n int;
begin
  select count(*) into n from public.career_progress;
  if n <> 1 then raise exception 'RLS carreira: A viu % linhas (esperado 1)', n; end if;
  select count(*) into n from public.player_progress;
  if n <> 1 then raise exception 'RLS player_progress: A viu % linhas (esperado 1)', n; end if;
  if exists (select 1 from public.career_progress where user_id = '22222222-2222-4222-8222-222222222222') then
    raise exception 'RLS carreira: A conseguiu ler B';
  end if;
end $$;

-- A não pode alterar a carreira de B.
do $$
declare changed int;
begin
  update public.career_progress set xp = 999 where user_id = '22222222-2222-4222-8222-222222222222';
  get diagnostics changed = row_count;
  if changed <> 0 then raise exception 'RLS update: A alterou B'; end if;
exception when insufficient_privilege then
  null;
end $$;

-- A não pode inserir ranking oficial diretamente.
do $$
begin
  insert into public.leaderboard_entries (season_id, phase_id, user_id, best_stars, best_profit, score)
  values ('s1', 'f1-forum', '11111111-1111-4111-8111-111111111111', 3, 9999, 9999);
  raise exception 'RLS ranking: A conseguiu inserir ranking oficial';
exception when insufficient_privilege then
  null;
end $$;

-- Anônimo não enxerga carreira.
reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare n int;
begin
  select count(*) into n from public.career_progress;
  if n <> 0 then raise exception 'RLS anon: viu % linhas de carreira', n; end if;
exception when insufficient_privilege then
  null;
end $$;

reset role;
rollback;
select 'RLS_OK' as result;
