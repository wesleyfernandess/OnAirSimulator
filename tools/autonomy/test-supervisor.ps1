[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$repo = Split-Path (Split-Path $root -Parent) -Parent
$testDir = Join-Path $repo 'homologacao\.test'
$logDir = Join-Path $root '.test\logs'
New-Item -ItemType Directory -Force -Path $testDir | Out-Null
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$checkpointPath = Join-Path $testDir 'checkpoint.json'
$backlogPath = Join-Path $testDir 'backlog.json'
$configPath = Join-Path $testDir 'config.test.json'

$now = (Get-Date).ToString('o')
[ordered]@{ version = 1; done = $false; mockStep = 0; updatedAt = $now; currentTask = 'AUTO-TEST'; nextTask = 'AUTO-TEST'; tests = @{ node = 'n/a' } } |
  ConvertTo-Json -Depth 10 | Set-Content -Path $checkpointPath -Encoding UTF8
[ordered]@{ version = 1; tasks = @() } | ConvertTo-Json -Depth 10 | Set-Content -Path $backlogPath -Encoding UTF8

$cfg = [ordered]@{
  repo = $repo
  branch = 'eddy/homologacao-expansao'
  checkpointFile = 'homologacao/.test/checkpoint.json'
  backlogFile = 'homologacao/.test/backlog.json'
  promptFile = 'tools/autonomy/resume-prompt.md'
  windowHours = 0.02
  maxSessions = 3
  cooldownSeconds = 1
  maxConsecutiveFailures = 2
  maxNoProgress = 2
  sessionTimeoutMinutes = 1
  logDir = '.test/logs'
  agent = [ordered]@{
    command = 'powershell'
    appendPrompt = $false
    args = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $root 'agent-mock.ps1'))
  }
}
$cfg | ConvertTo-Json -Depth 10 | Set-Content -Path $configPath -Encoding UTF8

$stopPath = Join-Path $root 'STOP'
if (Test-Path $stopPath) { Remove-Item $stopPath -Force }
$lockPath = Join-Path $root 'supervisor.lock.json'
if (Test-Path $lockPath) { Remove-Item $lockPath -Force }

Write-Host '=== TESTE DE CONTINUIDADE (mock, sem modelo) ==='
& (Join-Path $root 'supervisor.ps1') -ConfigPath $configPath
$exit = $LASTEXITCODE

$cp = Get-Content -Path $checkpointPath -Raw -Encoding UTF8 | ConvertFrom-Json
$statePath = Join-Path $root 'state.json'
$state = if (Test-Path $statePath) { Get-Content -Path $statePath -Raw -Encoding UTF8 | ConvertFrom-Json } else { $null }

Write-Host ''
Write-Host "mockStep=$($cp.mockStep) done=$($cp.done) sessions=$($state.sessions) exit=$exit"
if ($cp.mockStep -ge 2 -and $cp.done -eq $true) {
  Write-Host 'PASS: o supervisor executou duas sessoes e retomou pelo checkpoint.'
  exit 0
}
Write-Host 'FAIL: o supervisor nao executou a segunda sessao.'
exit 1
