# Testa o Supabase local: RLS com dois usuários e checagem dos containers.
# Uso: powershell -NoProfile -ExecutionPolicy Bypass -File tools/homologacao/test-supabase-local.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $root

$db = docker ps --format '{{.Names}}' | Where-Object { $_ -like 'supabase_db_*' } | Select-Object -First 1
if (-not $db) {
  throw 'Supabase local não está rodando. Execute: npx supabase start'
}

Write-Host "Banco local: $db"
Get-Content 'supabase/tests/rls.sql' -Raw -Encoding UTF8 | docker exec -i $db psql -U postgres -d postgres -v ON_ERROR_STOP=1
if ($LASTEXITCODE -ne 0) { throw 'RLS falhou.' }

Get-Content 'supabase/tests/rewards.sql' -Raw -Encoding UTF8 | docker exec -i $db psql -U postgres -d postgres -v ON_ERROR_STOP=1
if ($LASTEXITCODE -ne 0) { throw 'Recompensas falharam.' }

Write-Host ''
Write-Host 'RLS local OK. Recompensas idempotentes OK.'
Write-Host 'Para testar OTP/Edge Functions:'
Write-Host '  1. npx supabase start'
Write-Host '  2. npx supabase functions serve --env-file .env.local'
Write-Host '  3. peça um código em POST /auth/v1/otp, leia no Mailpit e confirme em /auth/v1/verify.'
Write-Host '  4. chame /functions/v1/start-run e /functions/v1/submit-run com a bancada de referência.'
Write-Host ''
Write-Host 'Evidência: homologacao/evidencias/supabase-local.txt'
