#!/usr/bin/env node
// Testa a conectividade pública do projeto Supabase configurado.
//
// Uso:
//   node tools/online/check-supabase.mjs
//   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_ANON_KEY=<publica> node tools/online/check-supabase.mjs
//   node tools/online/check-supabase.mjs --timeout 5000
//
// Lê supabase-config.js (gerado por configure-supabase.mjs) ou, se as duas
// variáveis de ambiente existirem, usa o ambiente. Faz GET em:
//   <url>/auth/v1/health
//   <url>/rest/v1/
// com apikey + Authorization da chave pública. Nunca envia e-mail, nunca grava
// e nunca imprime a chave. Sai com código 1 se não estiver configurado ou se
// algum endpoint falhar.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { validateSupabaseConfig } from '../../src/config/supabase-boot.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONFIG_FILE = join(ROOT, 'supabase-config.js');
const DEFAULT_TIMEOUT_MS = 10000;

const USAGE = `Uso:
  node tools/online/check-supabase.mjs [--timeout <ms>]

Lê supabase-config.js ou as variáveis SUPABASE_URL e SUPABASE_ANON_KEY
(as duas juntas). Sem configuração válida, sai com código 1.`;

function fail(message, code = 1) {
  console.error(`ERRO: ${message}`);
  process.exit(code);
}

function parseArgs(argv) {
  let timeout = DEFAULT_TIMEOUT_MS;
  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    if (current === '--help' || current === '-h') {
      console.log(USAGE);
      process.exit(0);
    }
    if (current === '--timeout') {
      const value = Number(argv[index + 1]);
      if (!Number.isFinite(value) || value <= 0) fail('--timeout precisa ser um número de milissegundos > 0');
      timeout = value;
      index += 1;
      continue;
    }
    if (current.startsWith('--timeout=')) {
      const value = Number(current.slice('--timeout='.length));
      if (!Number.isFinite(value) || value <= 0) fail('--timeout precisa ser um número de milissegundos > 0');
      timeout = value;
      continue;
    }
    fail(`argumento desconhecido: ${current}`);
  }
  return { timeout };
}

function fromEnvironment() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url && !anonKey) return null;
  if (!url || !anonKey) fail('defina SUPABASE_URL e SUPABASE_ANON_KEY juntas (ou nenhuma)');
  return { url, anonKey, source: 'ambiente' };
}

function fromFile() {
  if (!existsSync(CONFIG_FILE)) return null;
  const code = readFileSync(CONFIG_FILE, 'utf8');
  const sandbox = { window: {} };
  try {
    runInNewContext(code, sandbox, { timeout: 1000 });
  } catch {
    fail('supabase-config.js existe, mas não pôde ser lido como JavaScript');
  }
  const config = sandbox.window?.ONAIR_SUPABASE;
  if (!config || typeof config !== 'object') return null;
  const url = typeof config.url === 'string' ? config.url.trim() : '';
  const anonKey = typeof config.anonKey === 'string' ? config.anonKey.trim() : '';
  if (!url && !anonKey) return null;
  return { url, anonKey, source: 'supabase-config.js' };
}

async function probe(label, endpoint, anonKey, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`
      },
      signal: controller.signal
    });
    // Não precisamos do corpo (o OpenAPI do PostgREST pode ser grande).
    try {
      await response.body?.cancel();
    } catch {}
    return {
      label,
      ok: response.ok,
      status: response.status,
      detail: response.statusText || (response.ok ? 'OK' : 'falhou')
    };
  } catch (error) {
    const reason = error?.name === 'AbortError' ? `timeout de ${timeout} ms` : error?.message || String(error);
    return { label, ok: false, status: 0, detail: reason };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const { timeout } = parseArgs(process.argv.slice(2));

  if (typeof fetch !== 'function') {
    fail('este Node não tem fetch global; use Node 18 ou superior');
  }

  const config = fromEnvironment() || fromFile();
  if (!config) {
    fail('Supabase não configurado. Rode configure-supabase.mjs ou defina SUPABASE_URL/SUPABASE_ANON_KEY.');
  }

  const validation = validateSupabaseConfig(config);
  if (!validation.ok) fail(validation.error);

  console.log(`Projeto: ${validation.urlHost} (${config.source})`);
  console.log('Nenhum e-mail será enviado; apenas GET de saúde/API.');

  const base = validation.url.replace(/\/+$/, '');
  const results = [];

  results.push(await probe('auth/v1/health', `${base}/auth/v1/health`, validation.anonKey, timeout));
  results.push(await probe('rest/v1/', `${base}/rest/v1/`, validation.anonKey, timeout));

  for (const result of results) {
    const status = result.status ? String(result.status) : 'sem resposta';
    console.log(`${result.ok ? 'OK  ' : 'FALHA'} ${result.label} -> ${status} ${result.detail}`);
  }

  if (results.some((result) => !result.ok)) {
    console.error('Um ou mais endpoints falharam. Verifique URL, chave pública, projeto ativo e RLS/API.');
    process.exit(1);
  }

  console.log('OK: Auth e REST responderam. Isto não valida OTP, SMTP nem ranking.');
}

try {
  await main();
} catch (error) {
  console.error(`ERRO: ${error?.message ? error.message : String(error)}`);
  process.exit(1);
}
