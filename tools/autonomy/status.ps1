[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$lockPath = Join-Path $root 'supervisor.lock.json'
$statePath = Join-Path $root 'state.json'
$pidFile = Join-Path $root 'supervisor.pid'

Write-Host '=== SUPERVISOR ==='
if (Test-Path $lockPath) {
  $lock = Get-Content -Path $lockPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $proc = Get-Process -Id ([int]$lock.pid) -ErrorAction SilentlyContinue
  if ($proc) { Write-Host "ATIVO  pid=$($lock.pid)  desde=$($lock.startedAt)" }
  else { Write-Host "LOCK MORTO  pid=$($lock.pid) (pode iniciar outro)" }
} elseif (Test-Path $pidFile) {
  Write-Host "PID file presente, sem lock: $(Get-Content $pidFile -Raw)"
} else {
  Write-Host 'PARADO'
}

if (Test-Path $statePath) {
  $state = Get-Content -Path $statePath -Raw -Encoding UTF8 | ConvertFrom-Json
  Write-Host "Sessoes: $($state.sessions) | ultimo exit: $($state.lastExitCode) | running: $($state.running)"
  if ($state.lastError) { Write-Host "Ultimo erro: $($state.lastError)" }
}

$checkpointPath = Join-Path (Split-Path $root -Parent | Split-Path -Parent) 'homologacao\checkpoint.json'
if (Test-Path $checkpointPath) {
  $cp = Get-Content -Path $checkpointPath -Raw -Encoding UTF8 | ConvertFrom-Json
  Write-Host '=== CHECKPOINT ==='
  Write-Host "Tarefa atual: $($cp.currentTask) | proxima: $($cp.nextTask) | done: $($cp.done)"
  Write-Host "Commit: $($cp.lastCommit) | testes: $($cp.tests.node)"
  Write-Host "Atualizado: $($cp.updatedAt)"
}

$logDir = Join-Path $root 'logs'
if (Test-Path $logDir) {
  $latest = Get-ChildItem $logDir -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($latest) {
    Write-Host "=== ULTIMO LOG: $($latest.Name) ==="
    Get-Content $latest.FullName -Tail 12
  }
}
