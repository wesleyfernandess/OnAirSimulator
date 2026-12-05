# Agente mock para provar o loop do supervisor sem consumir modelo.
# Le o checkpoint, incrementa mockStep e encerra. O supervisor inicia outra sessao.
$ErrorActionPreference = 'Stop'
$checkpointPath = $env:ONAIR_CHECKPOINT_FILE
if (-not $checkpointPath -or -not (Test-Path $checkpointPath)) {
  throw "ONAIR_CHECKPOINT_FILE ausente ou inexistente: $checkpointPath"
}

$cp = Get-Content -Path $checkpointPath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($null -eq $cp.PSObject.Properties['mockStep']) {
  $cp | Add-Member -NotePropertyName mockStep -NotePropertyValue 0
}
if ($null -eq $cp.PSObject.Properties['lastSession']) {
  $cp | Add-Member -NotePropertyName lastSession -NotePropertyValue 0
}
$cp.mockStep = [int]$cp.mockStep + 1
$cp.updatedAt = (Get-Date).ToString('o')
$cp.lastSession = [int]$env:ONAIR_SESSION
if ($cp.mockStep -ge 2) { $cp.done = $true }

$json = $cp | ConvertTo-Json -Depth 20
[System.IO.File]::WriteAllText($checkpointPath, $json, (New-Object System.Text.UTF8Encoding($false)))

$logDir = Join-Path $PSScriptRoot 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
Add-Content -Path (Join-Path $logDir 'mock-agent.log') -Value ("[{0}] session={1} step={2}" -f (Get-Date).ToString('o'), $env:ONAIR_SESSION, $cp.mockStep) -Encoding UTF8
Start-Sleep -Milliseconds 250
exit 0
