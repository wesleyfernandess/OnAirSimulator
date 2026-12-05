#!/usr/bin/env node
// Gera supabase-config.js com a URL e a chave PÚBLICA do Supabase.
//
// Uso:
//   node tools/online/configure-supabase.mjs --url https://<ref>.supabase.co --anon-key <publica>
//   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_ANON_KEY=<publica> node tools/online/configure-supabase.mjs
//   node tools/online/configure-supabase.mjs --check
//
// --check só valida (não grava). Sem --check, grava supabase-config.js na raiz.
// Recusa service_role, sb_secret_* e personal access tokens (sbp_*).
// A chave pública é pública por design; nunca grave a service_role neste arquivo.

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSupabaseConfig } from '../../src/config/supabase-boot.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUTPUT = join(ROOT, 'supabase-config.js');

const USAGE = `Uso:
  node tools/online/configure-supabase.mjs --url <https://...> --anon-key <chave-publica>
  node tools/online/configure-supabase.mjs --check

Também aceita as variáveis de ambiente SUPABASE_URL e SUPABASE_ANON_KEY.
--check valida sem gravar. A chave precisa ser anon/publishable; service_role,
sb_secret_* e sbp_* são recusadas.`;

function fail(message) {
  console.error(`ERRO: ${message}`);
  console.error(USAGE);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { check: false, help: false, url: '', anonKey: '' };

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];

    if (current === '--check') {
      args.check = true;
      continue;
    }
    if (current === '--help' || current === '-h') {
      args.help = true;
      continue;
    }
    if (current === '--url' || current === '--anon-key') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) fail(`faltou o valor de ${current}`);
      if (current === '--url') args.url = value;
      else args.anonKey = value;
      index += 1;
      continue;
    }
    if (current.startsWith('--url=')) {
      args.url = current.slice('--url='.length);
      continue;
    }
    if (current.startsWith('--anon-key=')) {
      args.anonKey = current.slice('--anon-key='.length);
      continue;
    }
    fail(`argumento desconhecido: ${current}`);
  }

  return args;
}

function generatedFile(url, anonKey) {
  return `// Gerado por tools/online/configure-supabase.mjs — NÃO edite à mão.
//
// A chave abaixo é a chave PÚBLICA (anon/publishable). Ela é enviada a todo
// navegador por design e só permite o que a RLS do banco autoriza. NUNCA
// coloque aqui service_role, sb_secret_* ou um personal access token (sbp_*):
// essas credenciais ignoram a RLS e dão acesso administrativo.
//
// Este arquivo é público. A versão versionada no repositório fica com null;
// o workflow manual do GitHub Pages gera esta versão apenas no runner.
window.ONAIR_SUPABASE = {
  url: ${JSON.stringify(url)},
  anonKey: ${JSON.stringify(anonKey)}
};
`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    console.log(USAGE);
    return;
  }

  const url = (args.url || process.env.SUPABASE_URL || '').trim();
  const anonKey = (args.anonKey || process.env.SUPABASE_ANON_KEY || '').trim();

  if (!url || !anonKey) {
    fail('informe --url e --anon-key (ou SUPABASE_URL e SUPABASE_ANON_KEY)');
  }

  const validation = validateSupabaseConfig({ url, anonKey });
  if (!validation.ok) fail(validation.error);

  if (args.check) {
    console.log(`OK: configuração pública válida para ${validation.urlHost}`);
    console.log('--check: nada foi gravado.');
    return;
  }

  writeFileSync(OUTPUT, generatedFile(validation.url, validation.anonKey), 'utf8');
  console.log(`OK: supabase-config.js gerado para ${validation.urlHost}`);
  console.log('A chave gravada é pública. Não faça commit desta versão preenchida: o repositório deve manter null.');
}

try {
  main();
} catch (error) {
  console.error(`ERRO: ${error?.message ? error.message : String(error)}`);
  process.exit(1);
}
