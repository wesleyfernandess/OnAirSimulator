[CmdletBinding()]
param([switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
Set-Location $root

$pidFile = Join-Path $root 'homologacao\server.pid'
$portFile = Join-Path $root 'homologacao\server.port'

if (Test-Path $pidFile) {
  $oldPid = [int](Get-Content $pidFile -Raw)
  if (Get-Process -Id $oldPid -ErrorAction SilentlyContinue) {
    $oldPort = if (Test-Path $portFile) { Get-Content $portFile -Raw } else { '?' }
    Write-Host "Servidor ja esta rodando em http://127.0.0.1:$oldPort/homologacao/index.html"
    if (-not $NoBrowser) { Start-Process "http://127.0.0.1:$oldPort/homologacao/index.html" }
    exit 0
  }
  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw 'Node.js nao encontrado no PATH.' }
Write-Host 'Gerando homologacao/data.json a partir do codigo...'
& node tools/homologacao/build-data.mjs
if ($LASTEXITCODE -ne 0) { throw 'Falha ao gerar data.json.' }

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = $listener.LocalEndpoint.Port
$listener.Stop()

$python = Get-Command python -ErrorAction SilentlyContinue
if ($python) {
  $serverArgs = @('-m', 'http.server', "$port", '--bind', '127.0.0.1')
  $serverExe = $python.Source
} else {
  $py = Get-Command py -ErrorAction SilentlyContinue
  if (-not $py) { throw 'Python nao encontrado no PATH.' }
  $serverArgs = @('-3', '-m', 'http.server', "$port", '--bind', '127.0.0.1')
  $serverExe = $py.Source
}

$server = Start-Process -FilePath $serverExe -ArgumentList $serverArgs -WorkingDirectory $root -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 1
if ($server.HasExited) { throw 'O servidor local encerrou logo apos iniciar.' }

$server.Id | Set-Content -Path $pidFile -Encoding ASCII
$port | Set-Content -Path $portFile -Encoding ASCII
$url = "http://127.0.0.1:$port/homologacao/index.html"
Write-Host ''
Write-Host "OnAirSimulator homologacao: $url"
Write-Host "Jogo direto:                 http://127.0.0.1:$port/index.html"
Write-Host "Servidor PID:                $($server.Id)"
Write-Host 'Para encerrar:               PARAR-ONAIR-HOMOLOGACAO.bat'
if (-not $NoBrowser) { Start-Process $url }
