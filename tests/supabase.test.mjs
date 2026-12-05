// Verificação estática da fundação Supabase.
// Não substitui `supabase db reset` nem integração real; garante que o contrato
// mínimo (migrations, RLS, ranking seguro, functions e ausência de segredos) existe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const path = (relative) => join(root, relative);
const read = (relative) => readFileSync(path(relative), 'utf8');

const FILES = {
  initial: 'supabase/migrations/0001_initial.sql',
  rls: 'supabase/migrations/0002_rls.sql',
  startRun: 'supabase/functions/start-run/index.ts',
  submitRun: 'supabase/functions/submit-run/index.ts',
  schemaDoc: 'docs/online/schema.md',
  readme: 'supabase/README.md',
};

const initial = read(FILES.initial);
const rls = read(FILES.rls);
const startRun = read(FILES.startRun);
const submitRun = read(FILES.submitRun);
const schemaDoc = read(FILES.schemaDoc);
const readme = read(FILES.readme);
const allText = Object.values(FILES).map((p) => read(p)).join('\n');

const CORE_TABLES = [
  'profiles',
  'career_progress',
  'phase_progress',
  'bench_saves',
  'mode_progress',
  'game_versions',
  'game_runs',
  'leaderboard_entries',
  'saved_designs',
];

const OPTIONAL_TABLES = [
  'achievements',
  'player_achievements',
  'seasons',
  'daily_challenges',
  'classes',
  'class_members',
  'reports',
];

const declaredTables = [...initial.matchAll(/create table public\.([a-z_]+)/gi)].map((m) => m[1]);

const policyFor = (table, command) =>
  new RegExp(
    `create policy\\s+"?[a-z0-9_]+"?\\s+on public\\.${table}\\s+for ${command}\\b`,
    'i',
  );

test('supabase: arquivos da fundação existem e não estão vazios', () => {
  for (const relative of Object.values(FILES)) {
    assert.ok(existsSync(path(relative)), `arquivo ausente: ${relative}`);
    assert.ok(read(relative).trim().length > 200, `arquivo vazio/curto: ${relative}`);
  }
});

test('supabase: migrations declaram todas as tabelas centrais', () => {
  for (const table of CORE_TABLES) {
    assert.ok(
      declaredTables.includes(table),
      `tabela central ausente em 0001: ${table}`,
    );
    assert.match(
      initial,
      new RegExp(`create table public\\.${table}\\b`, 'i'),
      `create table ausente: ${table}`,
    );
  }
  assert.ok(declaredTables.length >= CORE_TABLES.length, 'poucas tabelas declaradas');
});

test('supabase: tabelas opcionais, se declaradas, também são coerentes', () => {
  for (const table of OPTIONAL_TABLES) {
    if (!declaredTables.includes(table)) continue;
    assert.match(
      initial,
      new RegExp(`create table public\\.${table}\\b[\\s\\S]*?;`, 'i'),
      `tabela opcional malformada: ${table}`,
    );
    assert.match(
      rls,
      new RegExp(`alter table public\\.${table} enable row level security`, 'i'),
      `RLS ausente em tabela opcional: ${table}`,
    );
  }
});

test('supabase: RLS está habilitado em todas as tabelas públicas', () => {
  assert.ok(declaredTables.length >= 15, 'esperava as tabelas centrais + opcionais');
  for (const table of declaredTables) {
    assert.match(
      rls,
      new RegExp(`alter table public\\.${table} enable row level security;`, 'i'),
      `RLS não habilitado: ${table}`,
    );
  }
});

test('supabase: chaves estrangeiras e constraints centrais existem', () => {
  assert.match(initial, /references auth\.users \(id\)/i);
  assert.match(initial, /references public\.profiles \(id\)/i);
  assert.match(initial, /references public\.game_versions \(id\)/i);
  assert.match(initial, /references public\.seasons \(id\)/i);
  assert.match(initial, /primary key \(user_id, phase_id\)/i);
  assert.match(initial, /unique \(user_id, idempotency_key\)/i);
  assert.match(initial, /check \(best_stars between 0 and 3\)/i);
  assert.match(initial, /check \(xp >= 0\)/i);
  assert.match(initial, /check \(money >= 0\)/i);
  assert.match(initial, /generated always as .*xp \/ 250/i);
  assert.match(initial, /create unique index game_runs_submit_key_idx/i);
});

test('supabase: JSONB é validado e limitado', () => {
  assert.match(initial, /function public\.is_valid_bench\(p_bench jsonb\)/i);
  assert.match(initial, /jsonb_typeof\(p_bench->'devices'\) = 'array'/i);
  assert.match(initial, /pg_column_size\(p_bench\) <= 262144/i);
  assert.match(initial, /check \(public\.is_valid_bench\(bench\)\)/i);
  assert.match(initial, /function public\.is_valid_state\(p_state jsonb\)/i);
  assert.match(initial, /jsonb_typeof\(payload\) = 'object'/i);
  assert.match(initial, /jsonb_typeof\(result\) = 'object'/i);
});

test('supabase: usuário tem policy de leitura isolada', () => {
  const ownReadTables = [
    'profiles',
    'career_progress',
    'phase_progress',
    'mode_progress',
    'player_achievements',
    'game_runs',
    'bench_saves',
    'saved_designs',
    'reports',
  ];
  for (const table of ownReadTables) {
    assert.match(rls, policyFor(table, 'select'), `policy select ausente: ${table}`);
  }
  assert.match(rls, /\(select auth\.uid\(\)\) = id/i);
  assert.match(rls, /\(select auth\.uid\(\)\) = user_id/i);
  assert.match(rls, /reporter_id = \(select auth\.uid\(\)\)/i);
});

test('supabase: escrita oficial de XP/dinheiro/resultado/ranking é bloqueada', () => {
  const serverOnly = [
    'career_progress',
    'phase_progress',
    'mode_progress',
    'game_runs',
    'leaderboard_entries',
    'player_achievements',
  ];
  for (const table of serverOnly) {
    for (const command of ['insert', 'update', 'delete', 'all']) {
      assert.doesNotMatch(
        rls,
        new RegExp(
          `create policy[^;]+on public\\.${table}[^;]+for ${command}\\b`,
          'i',
        ),
        `cliente não deve escrever em ${table} (${command})`,
      );
    }
  }

  assert.match(rls, /revoke all on table public\.leaderboard_entries from anon, authenticated;/i);
  assert.doesNotMatch(
    rls,
    /grant\s+(?:select\s*,\s*)?(?:insert|update|delete)[^;]*on table public\.leaderboard_entries/i,
  );
  assert.match(
    rls,
    /grant update \(display_name, avatar_key, locale\) on table public\.profiles to authenticated;/i,
  );
  assert.doesNotMatch(
    rls,
    /grant update on table public\.profiles to authenticated;/i,
  );
});

test('supabase: bancada e design pertencem ao próprio usuário', () => {
  for (const table of ['bench_saves', 'saved_designs']) {
    for (const command of ['select', 'insert', 'update', 'delete']) {
      assert.match(rls, policyFor(table, command), `policy ${command} ausente: ${table}`);
    }
  }
  assert.match(rls, /bench_saves_insert_own[\s\S]*?with check \(\(select auth\.uid\(\)\) = user_id\)/i);
  assert.match(rls, /saved_designs_update_own[\s\S]*?with check \(\(select auth\.uid\(\)\) = user_id\)/i);
});

test('supabase: ranking público usa projeção segura sem dados privados', () => {
  assert.match(rls, /create or replace view public\.leaderboard/i);
  assert.match(rls, /security_invoker = false/i);
  assert.match(rls, /grant select on table public\.leaderboard to anon, authenticated;/i);

  const view = rls.match(/create or replace view public\.leaderboard[\s\S]*?;/i)?.[0] || '';
  assert.ok(view.length > 200, 'view leaderboard não encontrada');

  const projection = view.match(/select([\s\S]*?)from public\.leaderboard_entries/i)?.[1] || '';
  assert.ok(projection.length > 50, 'projeção da view não encontrada');
  assert.doesNotMatch(projection, /email|e-mail|user_id|auth\.users|password/i);
  assert.doesNotMatch(view, /auth\.users|email|e-mail|password/i);
  assert.match(projection, /p\.handle/i);
  assert.match(projection, /p\.display_name/i);
  assert.match(projection, /le\.score/i);
  assert.match(view, /rank\(\) over/i);
});

test('supabase: turmas não criam recursão de RLS', () => {
  assert.match(rls, /function public\.is_class_owner\(p_class_id uuid\)/i);
  assert.match(rls, /function public\.is_class_member\(p_class_id uuid\)/i);
  assert.match(rls, /security definer/i);
  assert.match(rls, /set search_path = ''/i);
  assert.match(rls, /grant execute on function public\.is_class_owner\(uuid\) to authenticated;/i);
  assert.match(rls, /grant execute on function public\.is_class_member\(uuid\) to authenticated;/i);
});

test('supabase: start-run valida autenticação, payload, versão e idempotência', () => {
  assert.match(startRun, /Deno\.serve\(/);
  assert.match(startRun, /createClient\(/);
  assert.match(startRun, /auth\.getUser\(\)/);
  assert.match(startRun, /Authorization/);
  assert.match(startRun, /missing_bearer_token/);
  assert.match(startRun, /phase_id/);
  assert.match(startRun, /game_version/);
  assert.match(startRun, /idempotency_key/);
  assert.match(startRun, /game_versions/);
  assert.match(startRun, /unsupported_game_version/);
  assert.match(startRun, /status: 'started'/);
  assert.match(startRun, /user\.id/);
  assert.match(startRun, /Deno\.env\.get\('SUPABASE_SERVICE_ROLE_KEY'\)/);
  assert.doesNotMatch(startRun, /x-user-id/i);
  assert.doesNotMatch(startRun, /body\.(?:stars|xp|money|score|result)\b/i);
});

test('supabase: submit-run valida auth, propriedade, payload, versão e idempotência', () => {
  assert.match(submitRun, /Deno\.serve\(/);
  assert.match(submitRun, /createClient\(/);
  assert.match(submitRun, /auth\.getUser\(\)/);
  assert.match(submitRun, /Authorization/);
  assert.match(submitRun, /missing_bearer_token/);
  assert.match(submitRun, /validateBench/);
  assert.match(submitRun, /run\.user_id !== user\.id/);
  assert.match(submitRun, /game_version_mismatch/);
  assert.match(submitRun, /expires_at/);
  assert.match(submitRun, /status: 'submitted'/);
  assert.match(submitRun, /submit_key: idempotencyKey/);
  assert.match(submitRun, /verified: false/);
  assert.match(submitRun, /engine_bundle_not_embedded/);
  assert.match(submitRun, /unexpected_fields/);
  assert.match(submitRun, /Deno\.env\.get\('SUPABASE_SERVICE_ROLE_KEY'\)/);
  assert.doesNotMatch(submitRun, /body\.(?:stars|xp|money|score|result)\b/i);
  assert.doesNotMatch(submitRun, /x-user-id/i);
});

test('supabase: nenhum segredo, URL real ou credencial hardcoded', () => {
  assert.doesNotMatch(allText, /eyJ[A-Za-z0-9_-]{10,}/);
  assert.doesNotMatch(allText, /sk-[A-Za-z0-9]{20,}/);
  assert.doesNotMatch(allText, /postgres(?:ql)?:\/\/[^\s'"]+:[^\s'"]+@/i);
  assert.doesNotMatch(allText, /['"]https:\/\/[a-z0-9]{15,}\.supabase\.co['"]/i);
  assert.doesNotMatch(
    allText,
    /SUPABASE_(?:URL|ANON_KEY|SERVICE_ROLE_KEY)\s*[:=]\s*['"]https?:/i,
  );
  assert.doesNotMatch(allText, /service[_-]?role[_-]?key\s*[:=]\s*['"][^'"]{10,}/i);
});

test('supabase: documentação cobre local, hospedado, motor e OTP/SMTP', () => {
  assert.match(schemaDoc, /O que está implementado localmente/i);
  assert.match(schemaDoc, /depende de Supabase local ou hospedado/i);
  assert.match(schemaDoc, /OTP/i);
  assert.match(schemaDoc, /SMTP/i);
  assert.match(schemaDoc, /engine_bundle_not_embedded/i);
  assert.match(schemaDoc, /RLS/i);
  assert.match(readme, /Limitações atuais/i);
  assert.match(readme, /engine_bundle_not_embedded/i);
  assert.match(readme, /OTP\/SMTP/i);
  assert.match(readme, /npx supabase start/i);
});
