-- AGENTE 4 — preparação do teste de CONCORRÊNCIA REAL da migration 0006.
-- Somente banco LOCAL (Supabase CLI). Nenhuma credencial externa é usada.
-- Executado por security-0006-run.mjs; também pode ser rodado manualmente:
--   Get-Content supabase/tests/security-0006-setup.sql | docker exec -i supabase_db_OnAirSimulator psql -U postgres -d postgres -v ON_ERROR_STOP=1
--
-- Cenário: usuário recém-criado SEM linha de career_progress (A03), duas partidas
-- campaign verificadas da MESMA fase com dificuldades diferentes (A01), um run
-- repetido para disputa de idempotência e um run sandbox (A02).

begin;

insert into auth.users (id, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, aud, role)
values ('a0000004-0000-4000-8000-000000000006', 'ag4-race-0006@example.test', '',
        now(), '{}', '{}', 'authenticated', 'authenticated')
on conflict (id) do nothing;

insert into public.profiles (id, handle, display_name)
values ('a0000004-0000-4000-8000-000000000006', 'ag4_race_0006', 'Agente 4 Race')
on conflict (id) do nothing;

-- Residuos de uma execução anterior não podem falsear o teste.
delete from public.leaderboard_entries where user_id = 'a0000004-0000-4000-8000-000000000006';
delete from public.game_runs where user_id = 'a0000004-0000-4000-8000-000000000006';
delete from public.phase_progress where user_id = 'a0000004-0000-4000-8000-000000000006';

-- A trigger de novo usuário cria career_progress; removemos a linha de propósito
-- para provar que a RPC 0006 cria a linha ANTES do lock.
delete from public.career_progress where user_id = 'a0000004-0000-4000-8000-000000000006';

-- Versão competitiva (hashes completos) e versão legada já marcada pela 0006.
insert into public.game_versions (id, engine_version, catalog_hash, phases_hash, is_active)
values ('v9.9.9', '9.9.9', repeat('a', 64), repeat('b', 64), true)
on conflict (id) do update
  set catalog_hash = excluded.catalog_hash,
      phases_hash = excluded.phases_hash,
      legacy = false;

insert into public.game_runs
  (id, user_id, phase_id, game_version_id, mode, difficulty, status,
   idempotency_key, result, submitted_at, verified_at)
values
  ('b0000001-0000-4000-8000-000000000001', 'a0000004-0000-4000-8000-000000000006',
   'f1-forum', 'v9.9.9', 'campaign', 'facil', 'verified',
   'ag4-r1-' || repeat('1', 24), '{"stars":3,"profit":1000,"on_air":true}', now(), now()),
  ('b0000002-0000-4000-8000-000000000002', 'a0000004-0000-4000-8000-000000000006',
   'f1-forum', 'v9.9.9', 'campaign', 'profissional', 'verified',
   'ag4-r2-' || repeat('2', 24), '{"stars":2,"profit":2000,"on_air":true}', now(), now()),
  ('b0000003-0000-4000-8000-000000000003', 'a0000004-0000-4000-8000-000000000006',
   'f2-podcast', 'v9.9.9', 'campaign', 'normal', 'verified',
   'ag4-r3-' || repeat('3', 24), '{"stars":2,"profit":500,"on_air":true}', now(), now()),
  ('b0000004-0000-4000-8000-000000000004', 'a0000004-0000-4000-8000-000000000006',
   'f3-culto', 'v9.9.9', 'sandbox', 'facil', 'verified',
   'ag4-rs-' || repeat('4', 24), '{"stars":3,"profit":99999,"on_air":true}', now(), now());

-- Barreira: as duas sessões só entram na RPC depois que AMBAS chegaram.
drop table if exists public.test_0006_barrier;
create table public.test_0006_barrier (k text primary key, n integer not null default 0);
insert into public.test_0006_barrier (k, n) values ('p1', 0), ('p2', 0);

commit;

select 'SETUP_OK' as result,
       (select count(*) from public.career_progress
         where user_id = 'a0000004-0000-4000-8000-000000000006') as career_rows_before,
       (select count(*) from public.game_runs
         where user_id = 'a0000004-0000-4000-8000-000000000006') as verified_runs;
