[CmdletBinding()]
param(
  [string]$ConfigPath,
  [switch]$Foreground
)

$ErrorActionPreference = 'Stop'
if (-not $ConfigPath) { $ConfigPath = Join-Path $PSScriptRoot 'config.json' }
if (-not (Test-Path $ConfigPath)) {
  throw "Config not found: $ConfigPath. Copie config.opencode.example.json para config.json."
}
$config = Get-Content -Path $ConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
$repo = [string]$config.repo
if (-not (Test-Path $repo)) { throw "Repo not found: $repo" }

$stopPath = Join-Path $PSScriptRoot 'STOP'
if (Test-Path $stopPath) { Remove-Item $stopPath -Force }

$lockPath = Join-Path $PSScriptRoot 'supervisor.lock.json'
if (Test-Path $lockPath) {
  $lock = Get-Content -Path $lockPath -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($lock.pid) {
    $proc = Get-Process -Id ([int]$lock.pid) -ErrorAction SilentlyContinue
    if ($proc) { throw "Supervisor already running (PID $($lock.pid)). Use status.ps1 ou stop.ps1." }
  }
  Remove-Item $lockPath -Force
}

Write-Host "Branch: $($config.branch)"
Write-Host "Agente: $($config.agent.command)"
Write-Host "Janela: $($config.windowHours)h | sessoes: $($config.maxSessions) | timeout: $($config.sessionTimeoutMinutes)m"

if ($Foreground) {
  & (Join-Path $PSScriptRoot 'supervisor.ps1') -ConfigPath $ConfigPath
  exit $LASTEXITCODE
}

$logDir = Join-Path $PSScriptRoot ([string]$config.logDir)
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$stdout = Join-Path $logDir 'supervisor-console.out.log'
$stderr = Join-Path $logDir 'supervisor-console.err.log'

$procArgs = @(
  '-NoProfile', '-ExecutionPolicy', 'Bypass',
  '-File', (Join-Path $PSScriptRoot 'supervisor.ps1'),
  '-ConfigPath', $ConfigPath
)
$proc = Start-Process -FilePath 'powershell.exe' -ArgumentList $procArgs `
  -WorkingDirectory $repo -WindowStyle Hidden -PassThru `
  -RedirectStandardOutput $stdout -RedirectStandardError $stderr

$proc.Id | Set-Content -Path (Join-Path $PSScriptRoot 'supervisor.pid') -Encoding ASCII
Start-Sleep -Seconds 2
Write-Host "Supervisor iniciado em background (PID $($proc.Id))."
Write-Host "Status: .\status.ps1"
Write-Host "Parar:  .\stop.ps1"
Write-Host "Log:    $stdout"
