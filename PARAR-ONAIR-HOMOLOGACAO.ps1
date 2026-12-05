[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$pidFile = Join-Path $root 'homologacao\server.pid'
$portFile = Join-Path $root 'homologacao\server.port'

if (-not (Test-Path $pidFile)) {
  Write-Host 'Nenhum servidor de homologacao registrado.'
  exit 0
}
$serverPid = [int](Get-Content $pidFile -Raw)
$proc = Get-Process -Id $serverPid -ErrorAction SilentlyContinue
if ($proc) {
  Stop-Process -Id $serverPid -Force
  Write-Host "Servidor encerrado (PID $serverPid)."
} else {
  Write-Host 'O processo do servidor ja nao estava ativo.'
}
Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
Remove-Item $portFile -Force -ErrorAction SilentlyContinue
