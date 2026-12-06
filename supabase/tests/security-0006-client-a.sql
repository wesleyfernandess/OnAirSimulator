-- AGENTE 4 — cliente A (sessão psql independente) do teste de concorrência real.
update public.test_0006_barrier set n = n + 1 where k = 'p1';
do $$ begin
  while (select n from public.test_0006_barrier where k = 'p1') < 2 loop
    perform pg_sleep(0.01);
  end loop;
end $$;
select pg_backend_pid() as client_a_pid, clock_timestamp() as p1_begun_at;

set role service_role;
-- Fase 1: run b0000001 (campaign/facil) em paralelo ao run do cliente B.
select public.apply_verified_run('b0000001-0000-4000-8000-000000000001') as client_a_p1;
reset role;

update public.test_0006_barrier set n = n + 1 where k = 'p2';
do $$ begin
  while (select n from public.test_0006_barrier where k = 'p2') < 2 loop
    perform pg_sleep(0.01);
  end loop;
end $$;
select pg_backend_pid() as client_a_pid, clock_timestamp() as p2_begun_at;

set role service_role;
-- Fase 2: MESMO run_id do cliente B; só uma aplicação pode vencer.
select public.apply_verified_run('b0000003-0000-4000-8000-000000000003') as client_a_p2;
-- Fase 3: modo sandbox não pode gerar recompensa nem ranking.
select public.apply_verified_run('b0000004-0000-4000-8000-000000000004') as client_a_sandbox;
reset role;
