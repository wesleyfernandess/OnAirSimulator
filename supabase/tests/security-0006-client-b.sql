-- AGENTE 4 — cliente B (sessão psql independente) do teste de concorrência real.
update public.test_0006_barrier set n = n + 1 where k = 'p1';
do $$ begin
  while (select n from public.test_0006_barrier where k = 'p1') < 2 loop
    perform pg_sleep(0.01);
  end loop;
end $$;
select pg_backend_pid() as client_b_pid, clock_timestamp() as p1_begun_at;

set role service_role;
-- Fase 1: run b0000002 (campaign/profissional), mesma fase/usuário do cliente A.
select public.apply_verified_run('b0000002-0000-4000-8000-000000000002') as client_b_p1;
reset role;

update public.test_0006_barrier set n = n + 1 where k = 'p2';
do $$ begin
  while (select n from public.test_0006_barrier where k = 'p2') < 2 loop
    perform pg_sleep(0.01);
  end loop;
end $$;
select pg_backend_pid() as client_b_pid, clock_timestamp() as p2_begun_at;

set role service_role;
-- Fase 2: MESMO run_id do cliente A; o perdedor deve ser already_applied.
select public.apply_verified_run('b0000003-0000-4000-8000-000000000003') as client_b_p2;
reset role;
