// Segurança/qualidade da frente online: venue anti-cheat, versionamento,
// serialização de recompensas, categorias de ranking e higiene de segredos.
//
// Node puro, sem Deno, sem rede e sem projeto Supabase. A função Edge é TS de
// Deno, então o teste usa um DUBLÊ do guard de venue/versão com o MESMO algoritmo
// e valida estaticamente que o código embarcado contém esse algoritmo. O teste
// comportamental usa o bundle oficial (_shared) e o verifySubmission real.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => readFileSync(join(root, relative), 'utf8');
const sharedDir = join(root, 'supabase', 'functions', '_shared');
const bundleUrl = pathToFileURL(join(sharedDir, 'index.js')).href + '?sec=' + Date.now();
const verifyUrl = pathToFileURL(join(sharedDir, 'verify.js')).href + '?sec=' + Date.now();
const engine = await import(bundleUrl);
const { verifySubmission } = await import(verifyUrl);
const manifest = JSON.parse(read('supabase/functions/_shared/manifest.json'));

const submit = read('supabase/functions/submit-run/index.ts');
const start = read('supabase/functions/start-run/index.ts');
const migration5 = read('supabase/migrations/0005_rewards_serialization.sql');
const securitySql = read('supabase/tests/security.sql');
const securityDoc = read('docs/online/security.md');
const rewardsDoc = read('docs/online/rewards.md');
const rankingsSource = read('src/services/rankings.js');

const clone = (value) => JSON.parse(JSON.stringify(value));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

// Dublê do guard de submit-run (mesmo algoritmo, dados oficiais do bundle).
function venueGuard(phase, bench, catalog) {
  const phaseVenue = Array.isArray(phase?.venue) ? phase.venue : [];
  const allowed = new Set(phaseVenue.length > 0 ? phaseVenue : ['local-tomada', 'local-internet']);
  for (const device of bench.devices) {
    const def = catalog[device.type];
    if (def && def.fixed === true && !allowed.has(device.type)) {
      return { error: 'unexpected_venue_equipment', phase_id: phase.id, type: device.type };
    }
  }
  return null;
}

// Dublê da checagem de hashes (mesma regra: null = legado; presente = exato).
function versionHashes(row, expected) {
  const catalogHash = row?.catalog_hash ?? null;
  const phasesHash = row?.phases_hash ?? null;
  const ok =
    (catalogHash == null || catalogHash === expected.catalog) &&
    (phasesHash == null || phasesHash === expected.phases);
  return {
    ok,
    legacy: catalogHash == null && phasesHash == null,
    mismatch: !ok,
  };
}

function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (/\.(js|mjs|ts|html|json|sql)$/.test(entry.name)) files.push(full);
  }
  return files;
}

test('submit-run: guard de venue e checagem de hash estão no código embarcado', () => {
  assert.match(submit, /function validateVenueEquipment\(phase, bench\)/);
  assert.match(submit, /unexpected_venue_equipment/);
  assert.match(submit, /DEFAULT_VENUE = \['local-tomada', 'local-internet'\]/);
  assert.match(submit, /CATALOG\[type\]/);
  assert.match(submit, /def\.fixed === true/);
  assert.match(submit, /ALL_PHASES\.find\(\(item\) => item\.id === run\.phase_id\)/);
  assert.match(submit, /function checkVersionHashes\(versionRow\)/);
  assert.match(submit, /CATALOG_SHA256/);
  assert.match(submit, /PHASES_SHA256/);
  assert.match(submit, /version_mismatch/);
  assert.match(submit, /compatibilidade histórica/i);
  assert.match(start, /CATALOG_SHA256/);
  assert.match(start, /PHASES_SHA256/);
  assert.match(start, /version_mismatch/);
});

test('venue: equipamento fixo extra da fase é rejeitado mesmo com motor aprovando', () => {
  const phase = engine.ALL_PHASES.find((item) => item.id === 'f1-forum');
  assert.ok(phase, 'f1-forum existe no bundle');
  const reference = engine.REFERENCES[phase.id]();

  assert.equal(venueGuard(phase, reference, engine.CATALOG), null);

  const extra = clone(reference);
  extra.devices.push({ uid: 'extra-telao', type: 'local-telao' });
  const verdict = venueGuard(phase, extra, engine.CATALOG);
  assert.deepEqual(verdict, {
    error: 'unexpected_venue_equipment',
    phase_id: 'f1-forum',
    type: 'local-telao',
  });

  // A lacuna real: o verifySubmission sozinho aceita o fixo extra.
  const engineVerdict = verifySubmission({ phase_id: phase.id }, extra, 'normal');
  assert.equal(engineVerdict.verified, true, 'o guard de venue é necessário');

  // Equipamento comum (não fixo) nunca é confundido com venue.
  const ordinary = clone(reference);
  ordinary.devices.push({ uid: 'cam-extra', type: 'cam-fixa' });
  assert.equal(venueGuard(phase, ordinary, engine.CATALOG), null);
});

test('venue: fases com venue explícito e com venue vazio usam a tabela oficial', () => {
  const explicit = engine.ALL_PHASES.find(
    (item) => Array.isArray(item.venue) && item.venue.length > 0 && !item.venue.includes('local-telao'),
  );
  assert.ok(explicit, 'existe fase com venue explícito');
  const bench = { devices: [{ uid: 'x', type: 'local-telao' }], cables: [] };
  assert.equal(venueGuard(explicit, bench, engine.CATALOG).error, 'unexpected_venue_equipment');

  const empty = engine.ALL_PHASES.find((item) => Array.isArray(item.venue) && item.venue.length === 0);
  assert.ok(empty, 'existe fase com venue vazio');
  assert.equal(venueGuard(empty, bench, engine.CATALOG).error, 'unexpected_venue_equipment');
});

test('versionamento: hashes do manifest batem com o bundle e rejeitam divergência', () => {
  const expected = { catalog: manifest.hashes.catalog, phases: manifest.hashes.phases };
  assert.equal(engine.CATALOG_SHA256, expected.catalog);
  assert.equal(engine.PHASES_SHA256, expected.phases);
  assert.equal(
    sha256(readFileSync(join(root, manifest.modules['data/equipment.js'].source))),
    expected.catalog,
  );

  assert.deepEqual(versionHashes({ catalog_hash: expected.catalog, phases_hash: expected.phases }, expected), {
    ok: true, legacy: false, mismatch: false,
  });
  assert.equal(versionHashes({ catalog_hash: null, phases_hash: null }, expected).legacy, true);
  assert.equal(versionHashes({ catalog_hash: '0'.repeat(64), phases_hash: expected.phases }, expected).mismatch, true);
  assert.equal(versionHashes({ catalog_hash: expected.catalog, phases_hash: 'f'.repeat(64) }, expected).mismatch, true);
});

test('versionamento: ferramenta registra hashes do bundle sem credenciais', () => {
  const script = join(root, 'tools', 'online', 'register-game-version.mjs');
  assert.ok(existsSync(script));
  const sql = execFileSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
  assert.match(sql, /insert into public\.game_versions/);
  assert.match(sql, new RegExp(manifest.hashes.catalog));
  assert.match(sql, new RegExp(manifest.hashes.phases));
  assert.doesNotMatch(sql, /eyJ[A-Za-z0-9_-]{20,}/);
  assert.doesNotMatch(sql, /service_role/i);
});

test('recompensas: 0005 serializa por user_id e mantém idempotência por run_id', () => {
  assert.match(migration5, /create or replace function public\.apply_verified_run\(p_run_id uuid, p_season_id text default 's1'\)/);
  assert.match(migration5, /set search_path = ''/);
  assert.match(migration5, /from public\.game_runs where id = p_run_id for update/);
  assert.match(migration5, /from public\.career_progress where user_id = r\.user_id for update/);
  assert.match(migration5, /from public\.phase_progress[\s\S]*?for update/);
  assert.match(migration5, /rewards_applied_at is not null/);
  assert.match(migration5, /'already_applied'/);
  assert.match(migration5, /least\(3, public\.career_progress\.cards \+ v_cards\)/);
  assert.match(migration5, /grant execute on function public\.apply_verified_run\(uuid, text\) to service_role/);
  assert.match(migration5, /revoke all on function public\.apply_verified_run\(uuid, text\) from public, anon, authenticated/);
  assert.match(migration5, /game_version_hashes|hashes nulos|hash nulo/i);
});

test('segurança SQL: duas personas, anon, grants e duas partidas da mesma fase', () => {
  assert.match(securitySql, /'11111111-1111-4111-8111-111111111111'/);
  assert.match(securitySql, /'22222222-2222-4222-8222-222222222222'/);
  assert.match(securitySql, /set local role authenticated/);
  assert.match(securitySql, /set local role anon/);
  assert.match(securitySql, /has_function_privilege\('anon'/);
  assert.match(securitySql, /has_function_privilege\('service_role'/);
  assert.match(securitySql, /public\.leaderboard_entries/);
  assert.match(securitySql, /public\.apply_verified_run\(r1\)/);
  assert.match(securitySql, /public\.apply_verified_run\(r2\)/);
  assert.match(securitySql, /plays1 <> 2/);
  assert.match(securitySql, /rollback;/);
});

test('ranking: categorias previstas, custo técnico separado e origem oficial', async () => {
  const rankings = await import(pathToFileURL(join(root, 'src', 'services', 'rankings.js')).href);
  assert.ok(rankings.RANKING_CATEGORIES.tecnico.available);
  assert.equal(rankings.RANKING_CATEGORIES.tecnico.cost, 'catalog-bill');
  assert.equal(rankings.RANKING_CATEGORIES.empresarial.available, false);
  assert.equal(rankings.RANKING_CATEGORIES.empresarial.cost, 'finance-closing');
  assert.notEqual(rankings.RANKING_COST_MODE.technical, rankings.RANKING_COST_MODE.business);

  assert.throws(() => rankings.assertOfficialRankingSource('localStorage'), /unofficial_ranking_source/);
  assert.doesNotThrow(() => rankings.assertOfficialRankingSource(rankings.OFFICIAL_RANKING_SOURCE));
  await assert.rejects(() => rankings.fetchLeaderboard({ category: 'empresarial', client: {} }), /ranking_category_unavailable/);
  await assert.rejects(() => rankings.fetchLeaderboard({ category: 'fabricado', client: {} }), /unsupported_ranking_category/);
  await assert.rejects(() => rankings.fetchLeaderboard({ source: 'localStorage', client: {} }), /unofficial_ranking_source/);
  await assert.rejects(() => rankings.fetchLeaderboard({ orderBy: 'xp', client: {} }), /unsupported_order_by/);

  const calls = [];
  const client = {
    from(table) {
      calls.push(table);
      const query = {
        select() {
          return query;
        },
        order() {
          return query;
        },
        async range() {
          return {
            data: [{ handle: 'a', score: 10, xp: 999999, user_id: 'alheio' }],
            error: null,
          };
        },
      };
      return query;
    },
  };
  const rows = await rankings.fetchLeaderboard({ client });
  assert.equal(calls[0], 'leaderboard');
  assert.equal(rows.length, 1);
  assert.deepEqual(Object.keys(rows[0]), ['handle', 'score']);
  assert.doesNotMatch(rankingsSource, /\blocalStorage\s*\./i, 'rankings não pode ler localStorage');
});

test('documentação cobre chaves, RLS, search_path, retenção/exportação/exclusão e limitações', () => {
  for (const pattern of [
    /service_role/i, /anon|publishable/i, /row level security|RLS/i,
    /search_path/i, /security definer/i, /Retenção|retenção/i,
    /exportação/i, /exclusão/i, /localStorage/i, /venue/i, /version_mismatch/i,
  ]) {
    assert.match(securityDoc, pattern, `segurança não cobre ${pattern}`);
  }
  assert.match(rewardsDoc, /apply_verified_run/);
  assert.match(rewardsDoc, /catalog-bill/);
  assert.match(rewardsDoc, /finance-closing/);
  assert.match(rewardsDoc, /compatibilidade histórica/i);
});

test('segredos: nenhuma chave real em fontes versionadas', () => {
  const files = [
    ...walk(join(root, 'src')),
    ...walk(join(root, 'supabase', 'functions')),
    ...walk(join(root, 'tools', 'online')),
    join(root, 'index.html'),
    join(root, 'supabase-config.js'),
    join(root, 'supabase-config.example.js'),
  ];
  const text = files.filter((file) => existsSync(file)).map((file) => readFileSync(file, 'utf8')).join('\n');
  assert.doesNotMatch(text, /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/, 'JWT real encontrado');
  assert.doesNotMatch(text, /sb_secret_[A-Za-z0-9]{16,}/, 'sb_secret real encontrado');
  assert.doesNotMatch(text, /sb_publishable_[A-Za-z0-9]{20,}/, 'chave publicável real encontrada');
  assert.doesNotMatch(text, /service[_-]?role[_-]?key\s*[:=]\s*['"][^'"]{10,}['"]/i, 'service role hardcoded');
  assert.doesNotMatch(text, /postgres(?:ql)?:\/\/[^\s'"]+:[^\s'"]+@/i, 'connection string com senha');
  assert.match(read('supabase-config.js'), /ONAIR_SUPABASE\s*=\s*null/);
});
