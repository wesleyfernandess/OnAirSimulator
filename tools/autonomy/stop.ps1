[CmdletBinding()]
param([switch]$Force)

$ErrorActionPreference = 'Stop'
$stopPath = Join-Path $PSScriptRoot 'STOP'
New-Item -ItemType File -Force -Path $stopPath | Out-Null
Write-Host "Sinal de parada criado: $stopPath"

$pidFile = Join-Path $PSScriptRoot 'supervisor.pid'
$lockFile = Join-Path $PSScriptRoot 'supervisor.lock.json'
$supPid = $null

if (Test-Path $pidFile) { $supPid = [int](Get-Content -Path $pidFile -Raw) }
elseif (Test-Path $lockFile) {
  $lock = Get-Content -Path $lockFile -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($lock.pid) { $supPid = [int]$lock.pid }
}

if ($supPid) {
  $proc = Get-Process -Id $supPid -ErrorAction SilentlyContinue
  if ($proc) {
    if ($Force) {
      Write-Host "Encerrando supervisor e processos filhos (PID $supPid)..."
      & taskkill.exe /PID $supPid /T /F | Out-Null
    } else {
      Write-Host "O supervisor encerra depois da sessao atual. Use -Force para interromper agora."
    }
  } else {
    Write-Host "Processo do supervisor nao esta ativo."
  }
} else {
  Write-Host "Nenhum supervisor registrado."
}

if (Test-Path $pidFile) { Remove-Item $pidFile -Force -ErrorAction SilentlyContinue }
