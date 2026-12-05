// Prova estática de que a recompensa oficial existe nos dois lados:
// migration 0004 com RPC idempotente + Edge Function chamando a RPC.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const migration = readFileSync(`${root}/supabase/migrations/0004_rewards.sql`, 'utf8');
const fn = readFileSync(`${root}/supabase/functions/submit-run/index.ts`, 'utf8');
const testSql = readFileSync(`${root}/supabase/tests/rewards.sql`, 'utf8');

test('rewards: migration 0004 existe e cria a RPC com grants restritos', () => {
  assert.ok(existsSync(`${root}/supabase/migrations/0004_rewards.sql`));
  assert.match(migration, /create or replace function public\.apply_verified_run/);
  assert.match(migration, /security definer/);
  assert.match(migration, /set search_path = public/);
  assert.match(migration, /revoke all on function public\.apply_verified_run\(uuid, text\) from public, anon, authenticated/);
  assert.match(migration, /grant execute on function public\.apply_verified_run\(uuid, text\) to service_role/);
  assert.match(migration, /rewards_applied_at/);
});

test('rewards: fórmula e idempotência estão na RPC', () => {
  assert.match(migration, /v_stars - coalesce\(prev\.best_stars, 0\)\) \* 100/);
  assert.match(migration, /greatest\(0, v_profit - coalesce\(prev\.best_profit, 0\)\)/);
  assert.match(migration, /rewards_applied_at is not null/);
  assert.match(migration, /'already_applied'/);
  assert.match(migration, /leaderboard_entries/);
});

test('rewards: submit-run chama a RPC e devolve rewards, não só pending', () => {
  assert.match(fn, /admin\.rpc\('apply_verified_run', \{ p_run_id: runId \}\)/);
  assert.match(fn, /rewards_pending: reward\.pending/);
  assert.match(fn, /rewards: reward\.rewards/);
  assert.doesNotMatch(fn, /XP, dinheiro e leaderboard ainda não são gravados/);
});

test('rewards: teste SQL local cobre primeira aplicação e duplicata', () => {
  assert.match(testSql, /apply_verified_run\(rid\)/);
  assert.match(testSql, /r2->>'applied'\)::boolean is not false/);
  assert.match(testSql, /xp1 <> xp0 \+ 300/);
  assert.match(testSql, /rollback/);
});
