#!/usr/bin/env node
// Gera o SQL que registra uma versão oficial do motor com os hashes do bundle.
//
// Uso:
//   node tools/online/register-game-version.mjs
//   node tools/online/register-game-version.mjs --id 1.0.0 --notes "release ..."
//   node tools/online/register-game-version.mjs --out supabase/seed-game-version.sql
//
// Lê `supabase/functions/_shared/manifest.json` (gerado por
// tools/homologacao/build-edge-engine.mjs) e imprime um INSERT ... ON CONFLICT
// DO UPDATE para `public.game_versions`. Não conecta ao banco, não envia rede
// e não lê credenciais: o operador aplica o SQL com a CLI/DB autorizada.
//
// As Edge Functions start-run/submit-run comparam esses hashes com
// CATALOG_SHA256/PHASES_SHA256 do bundle embarcado. hashes nulos em linhas
// antigas são aceitos como compatibilidade histórica; esta ferramenta serve para
// migrar uma versão já registrada para hashes concretos quando o bundle for
// congelado para publicação.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MANIFEST = join(ROOT, 'supabase', 'functions', '_shared', 'manifest.json');
const VERSION_ID = /^v?[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.]+)?$/;
const SHA256 = /^[a-f0-9]{64}$/;

function fail(message) {
  console.error(`ERRO: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { id: '1.0.0', notes: '', out: null, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    if (current === '--help' || current === '-h') {
      args.help = true;
      continue;
    }
    if (['--id', '--notes', '--out'].includes(current)) {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) fail(`faltou o valor de ${current}`);
      args[current.slice(2)] = value;
      index += 1;
      continue;
    }
    if (current.startsWith('--id=')) args.id = current.slice('--id='.length);
    else if (current.startsWith('--notes=')) args.notes = current.slice('--notes='.length);
    else if (current.startsWith('--out=')) args.out = current.slice('--out='.length);
    else fail(`argumento desconhecido: ${current}`);
  }
  return args;
}

function sqlFor({ id, notes }) {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const catalog = manifest.hashes?.catalog;
  const phases = manifest.hashes?.phases;
  const engine = manifest.hashes?.engine;
  const bundle = manifest.hashes?.bundle;

  if (!SHA256.test(catalog || '') || !SHA256.test(phases || '')) {
    fail('manifest.json sem hashes válidos: rode node tools/homologacao/build-edge-engine.mjs');
  }
  if (!VERSION_ID.test(id)) fail(`id de versão inválido: ${id}`);

  const comment = notes || `bundle ${manifest.bundle_version} (${bundle})`;
  const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;

  return [
    '-- Gerado por tools/online/register-game-version.mjs. Sem credenciais.',
    `-- bundle=${manifest.bundle_version} sha256=${bundle}`,
    `insert into public.game_versions (id, engine_version, catalog_hash, phases_hash, notes, is_active)`,
    `values (${quote(id)}, ${quote(engine || manifest.bundle_version)}, ${quote(catalog)}, ${quote(phases)}, ${quote(comment)}, true)`,
    'on conflict (id) do update',
    '  set engine_version = excluded.engine_version,',
    '      catalog_hash = excluded.catalog_hash,',
    '      phases_hash = excluded.phases_hash,',
    '      notes = excluded.notes,',
    '      is_active = true;',
    '',
  ].join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Uso: node tools/online/register-game-version.mjs [--id 1.0.0] [--notes "..."] [--out arquivo.sql]');
    return;
  }
  const sql = sqlFor(args);
  if (args.out) {
    writeFileSync(join(ROOT, args.out), sql, 'utf8');
    console.log(`SQL gravado em ${args.out} (nenhuma conexão foi feita).`);
    return;
  }
  process.stdout.write(sql);
}

try {
  main();
} catch (error) {
  fail(error?.message ? error.message : String(error));
}
