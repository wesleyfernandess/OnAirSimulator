import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const migration = read('supabase/migrations/0006_competitive_integrity.sql');
const start = read('supabase/functions/start-run/index.ts');
const submit = read('supabase/functions/submit-run/index.ts');

test('recompensas: linha de carreira criada antes do lock e advisory lock por usuario', () => {
  const upsert = migration.indexOf('insert into public.career_progress (user_id)');
  const advisory = migration.indexOf('perform pg_advisory_xact_lock');
  const rowLock = migration.indexOf('from public.career_progress where user_id = r.user_id for update');
  assert.ok(upsert >= 0 && advisory > upsert && rowLock > advisory);
  assert.match(migration, /if not found then\s*return jsonb_build_object\('ok', false, 'reason', 'career_lock_failed'\)/);
});

test('recompensas: apenas campanha gera XP, dinheiro e cartas', () => {
  assert.match(migration, /if r\.mode <> 'campaign' then/);
  assert.match(migration, /'reason', 'non_competitive_mode'/);
  assert.match(submit, /if \(run\.mode !== 'campaign'\)/);
  assert.match(submit, /non_competitive_mode/);
});

test('ranking: chave separa modo, dificuldade, versao e temporada', () => {
  assert.match(migration, /primary key \(season_id, user_id, phase_id, mode, difficulty, game_version_id\)/);
  assert.match(migration, /on conflict \(season_id, user_id, phase_id, mode, difficulty, game_version_id\)/);
  assert.match(migration, /alter table public\.game_runs\s+add column if not exists difficulty/);
});

test('dificuldade vinculada ao inicio da partida', () => {
  assert.match(start, /const DIFFICULTIES = new Set\(\['facil', 'normal', 'profissional'\]\)/);
  assert.match(start, /'difficulty'/);
  assert.match(start, /invalid_difficulty/);
  assert.match(submit, /if \(run\.difficulty && run\.difficulty !== difficulty\)/);
  assert.match(submit, /difficulty_mismatch/);
});

test('versoes competitivas exigem hashes completos', () => {
  assert.match(migration, /check \(legacy or \(catalog_hash is not null and phases_hash is not null\)\)/);
  assert.match(start, /missing_version_hashes/);
  assert.match(submit, /const missing = !versionRow\?\.legacy/);
  assert.match(submit, /legacy/);
});
