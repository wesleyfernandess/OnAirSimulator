begin;
do $$
declare
  uid uuid := '7e7846a5-a977-4e70-9d18-b4988a322e54';
  rid uuid := gen_random_uuid();
  r1 jsonb;
  r2 jsonb;
  xp0 bigint;
  xp1 bigint;
  money1 bigint;
  stars1 int;
  plays1 int;
begin
  -- 0006: fixture legada precisa ser marcada explicitamente como legacy.
  insert into public.game_versions (id, engine_version, is_active, legacy) values ('v1.0.0','1.0.0',true,true) on conflict (id) do nothing;
  insert into public.profiles (id, handle, display_name) values (uid, 'otp_code', 'OTP Code') on conflict (id) do nothing;
  -- Isola o teste de qualquer partida/progresso deixado por QAs anteriores.
  delete from public.leaderboard_entries where user_id = uid and phase_id = 'f1-forum';
  delete from public.phase_progress where user_id = uid and phase_id = 'f1-forum';
  insert into public.career_progress (user_id, xp, money, cards) values (uid, 0, 0, 1)
    on conflict (user_id) do update set xp = 0, money = 0, cards = 1, updated_at = now();
  select xp into xp0 from public.career_progress where user_id = uid;

  insert into public.game_runs (id, user_id, phase_id, game_version_id, mode, status, idempotency_key, result, submitted_at, verified_at)
  values (rid, uid, 'f1-forum', 'v1.0.0', 'campaign', 'verified', 'qa-reward-' || replace(rid::text,'-',''), '{"stars":3,"profit":1000,"on_air":true,"cost":3000}', now(), now());

  r1 := public.apply_verified_run(rid);
  if (r1->>'ok')::boolean is not true then raise exception 'primeira aplicação falhou: %', r1; end if;
  if (r1->'rewards'->>'xp')::bigint <> 300 then raise exception 'xp esperado 300: %', r1; end if;
  if (r1->'rewards'->>'money')::bigint <> 1000 then raise exception 'money esperado 1000: %', r1; end if;
  if (r1->'rewards'->>'cards')::int <> 1 then raise exception 'carta esperada 1: %', r1; end if;

  r2 := public.apply_verified_run(rid);
  if (r2->>'applied')::boolean is not false then raise exception 'segunda aplicação não foi idempotente: %', r2; end if;

  select xp, money into xp1, money1 from public.career_progress where user_id = uid;
  if xp1 <> xp0 + 300 then raise exception 'xp duplicou: inicial %, final %', xp0, xp1; end if;
  if money1 <> 1000 then raise exception 'money final %', money1; end if;
  select best_stars, plays into stars1, plays1 from public.phase_progress where user_id = uid and phase_id = 'f1-forum';
  if stars1 <> 3 or plays1 <> 1 then raise exception 'fase errada: %/%', stars1, plays1; end if;
  if not exists (select 1 from public.leaderboard_entries where user_id = uid and phase_id = 'f1-forum' and score = 3001000) then
    raise exception 'leaderboard não gravado';
  end if;
  raise notice 'REWARDS_OK xp=% money=% stars=% plays=%', xp1, money1, stars1, plays1;
end $$;
rollback;
