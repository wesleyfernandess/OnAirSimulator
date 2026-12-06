// AGENTE 4 — orquestra o teste de CONCORRÊNCIA REAL da migration 0006.
// Abre DUAS sessões psql independentes no Postgres local do Supabase CLI.
// Uso: node supabase/tests/security-0006-run.mjs
// Não cria projeto hospedado, não usa credenciais externas e não edita migrations.
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const CONTAINER = process.env.ONAIR_TEST_DB_CONTAINER || 'supabase_db_OnAirSimulator';
const PSQL = ['exec', '-i', CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres',
  '-v', 'ON_ERROR_STOP=1', '-At'];

function show(label, result) {
  const out = (result.stdout || '').trim();
  const err = (result.stderr || '').trim();
  console.log(`\n--- ${label} (exit ${result.status}) ---`);
  if (out) console.log(out);
  if (err) console.log(`[stderr] ${err}`);
  if (result.status !== 0) throw new Error(`${label} falhou com exit ${result.status}`);
  return { out, err };
}

function sequential(label, file) {
  return show(label, spawnSync('docker', PSQL, { input: read(file), encoding: 'utf8' }));
}

function client(label, file) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', PSQL);
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (status) => resolve(show(label, { status, stdout, stderr })));
    child.stdin.end(read(file));
  });
}

const setup = sequential('SETUP (usuário sem career_progress + 4 runs)', 'security-0006-setup.sql');
if (!setup.out.includes('SETUP_OK')) throw new Error('setup não confirmou SETUP_OK');
if (!/SETUP_OK\|0\|\d+/.test(setup.out)) throw new Error('career_progress não estava vazia no início');

// Barreira interna: nenhuma sessão entra na RPC antes das duas chegarem.
const [a, b] = await Promise.all([
  client('CLIENTE A (facil + run repetido + sandbox)', 'security-0006-client-a.sql'),
  client('CLIENTE B (profissional + run repetido)', 'security-0006-client-b.sql'),
]);

const pids = [a, b].map((r) => {
  const line = r.out.split('\n').find((l) => /^\d+\|/.test(l));
  return line ? line.split('|')[0] : null;
});
if (!pids[0] || !pids[1] || pids[0] === pids[1]) {
  throw new Error(`as duas sessões precisam ter PIDs distintos: ${JSON.stringify(pids)}`);
}
console.log(`\nPIDs distintos confirmados: A=${pids[0]} B=${pids[1]}`);

const combined = `${a.out}\n${b.out}`;
if (!combined.includes('non_competitive_mode')) throw new Error('sandbox não foi rejeitado');
const applied = (combined.match(/"applied": true/g) || []).length;
if (applied < 3) throw new Error(`aplicações concorrentes insuficientes: ${applied}`);
if (!combined.includes('already_applied')) throw new Error('mesmo run_id foi aplicado duas vezes');

const verify = sequential('VERIFY + CLEANUP', 'security-0006-verify.sql');
if (!verify.err.includes('CONCURRENCY_0006_OK')) throw new Error('verificação não emitiu CONCURRENCY_0006_OK');
if (!verify.out.includes('VERIFY_AND_CLEANUP_OK')) throw new Error('limpeza não confirmada');

console.log('\nCONCURRENCY_0006_E2E_OK');
