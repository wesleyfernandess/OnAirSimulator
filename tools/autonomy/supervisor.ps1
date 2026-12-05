[CmdletBinding()]
param(
  [string]$ConfigPath,
  [switch]$Once
)

$ErrorActionPreference = 'Stop'
if (-not $ConfigPath) { $ConfigPath = Join-Path $PSScriptRoot 'config.json' }
$scriptRoot = $PSScriptRoot

function Write-JsonFile {
  param([string]$Path, $Object)
  $dir = Split-Path $Path -Parent
  if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $json = $Object | ConvertTo-Json -Depth 20
  [System.IO.File]::WriteAllText($Path, $json, (New-Object System.Text.UTF8Encoding($false)))
}

function Read-JsonFile {
  param([string]$Path)
  if (-not (Test-Path $Path)) { return $null }
  return (Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json)
}

function Write-Log {
  param([string]$Message)
  $line = "[{0}] {1}" -f (Get-Date).ToString('o'), $Message
  Add-Content -Path $script:logPath -Value $line -Encoding UTF8
  Write-Host $line
}

if (-not (Test-Path $ConfigPath)) { throw "Config not found: $ConfigPath" }
$config = Read-JsonFile $ConfigPath
$repo = [string]$config.repo
if (-not (Test-Path $repo)) { throw "Repo not found: $repo" }
Set-Location $repo

$logDir = Join-Path $scriptRoot ([string]$config.logDir)
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$script:logPath = Join-Path $logDir ("supervisor-{0}.log" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))

$lockPath = Join-Path $scriptRoot 'supervisor.lock.json'
$stopPath = Join-Path $scriptRoot 'STOP'
$statePath = Join-Path $scriptRoot 'state.json'
$checkpointPath = Join-Path $repo ([string]$config.checkpointFile)
$backlogPath = Join-Path $repo ([string]$config.backlogFile)
$promptPath = Join-Path $repo ([string]$config.promptFile)

if (-not (Test-Path $checkpointPath)) { throw "Checkpoint not found: $checkpointPath" }
if (-not (Test-Path $promptPath)) { throw "Prompt not found: $promptPath" }

if (Test-Path $lockPath) {
  $existing = Read-JsonFile $lockPath
  if ($existing -and $existing.pid) {
    $proc = Get-Process -Id ([int]$existing.pid) -ErrorAction SilentlyContinue
    if ($proc) { throw "Supervisor already running (PID $($existing.pid))" }
  }
  Remove-Item $lockPath -Force
}

$state = [ordered]@{
  running       = $true
  pid           = $PID
  branch        = [string]$config.branch
  startedAt     = (Get-Date).ToString('o')
  endedAt       = $null
  sessions      = 0
  lastSessionAt = $null
  lastExitCode  = $null
  lastError     = $null
  checkpoint    = [string]$config.checkpointFile
}
Write-JsonFile $statePath $state
Write-JsonFile $lockPath ([ordered]@{ pid = $PID; startedAt = (Get-Date).ToString('o'); branch = [string]$config.branch })

$checkpoint = Read-JsonFile $checkpointPath
if ($checkpoint.done -eq $true) {
  Write-Log 'Checkpoint already marked done; nothing to do.'
  $state.running = $false; $state.endedAt = (Get-Date).ToString('o'); Write-JsonFile $statePath $state
  Remove-Item $lockPath -Force -ErrorAction SilentlyContinue
  exit 0
}

# Wrapper isolates the agent process so the supervisor can enforce a timeout
# even if the CLI hangs waiting for login, trust or network.
$wrapperPath = Join-Path $scriptRoot '.run-agent.ps1'
$wrapper = @'
$ErrorActionPreference = 'Stop'
$agent = $env:ONAIR_AGENT_COMMAND
$parsed = $env:ONAIR_AGENT_ARGS_JSON | ConvertFrom-Json
if ($parsed -is [System.Array]) { $argv = [string[]]$parsed } else { $argv = [string[]]@([string]$parsed) }
& $agent @argv
$code = $LASTEXITCODE
if ($null -eq $code) { $code = 0 }
exit $code
'@
[System.IO.File]::WriteAllText($wrapperPath, $wrapper, (New-Object System.Text.UTF8Encoding($false)))

$deadline = (Get-Date).AddHours([double]$config.windowHours)
$session = 0
$failures = 0
$noProgress = 0
$lastUpdated = [string]$checkpoint.updatedAt
$maxSessions = [int]$config.maxSessions
$maxFailures = [int]$config.maxConsecutiveFailures
$maxNoProgress = [int]$config.maxNoProgress
$cooldown = [int]$config.cooldownSeconds
$timeoutMinutes = [int]$config.sessionTimeoutMinutes

Write-Log ("Supervisor started. branch={0} windowHours={1} maxSessions={2} timeout={3}m" -f $config.branch, $config.windowHours, $maxSessions, $timeoutMinutes)

try {
  while ($true) {
    if (Test-Path $stopPath) { Write-Log 'STOP file found; stopping.'; break }
    if ((Get-Date) -ge $deadline) { Write-Log 'Window expired; stopping.'; break }
    if ($maxSessions -gt 0 -and $session -ge $maxSessions) { Write-Log 'Max sessions reached; stopping.'; break }

    $session++
    $checkpoint = Read-JsonFile $checkpointPath
    if ($checkpoint.done -eq $true) { Write-Log 'Checkpoint marked done; stopping.'; break }

    $state.sessions = $session
    $state.lastSessionAt = (Get-Date).ToString('o')
    Write-JsonFile $statePath $state

    $prompt = Get-Content -Path $promptPath -Raw -Encoding UTF8
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $sessionLog = Join-Path $logDir ("session-{0}-{1}.out.log" -f $stamp, $session)
    $sessionErr = Join-Path $logDir ("session-{0}-{1}.err.log" -f $stamp, $session)

    $env:ONAIR_PROMPT_FILE = $promptPath
    $env:ONAIR_CHECKPOINT_FILE = $checkpointPath
    $env:ONAIR_BACKLOG_FILE = $backlogPath
    $env:ONAIR_SESSION = [string]$session
    $env:ONAIR_REPO = $repo

    $arguments = @()
    foreach ($arg in $config.agent.args) { $arguments += [string]$arg }
    if ($config.agent.appendPrompt -eq $true) { $arguments += $prompt }

    $env:ONAIR_AGENT_COMMAND = [string]$config.agent.command
    $env:ONAIR_AGENT_ARGS_JSON = ($arguments | ConvertTo-Json -Compress)

    Write-Log ("Session {0} starting ({1})." -f $session, $stamp)
    $proc = Start-Process -FilePath 'powershell.exe' `
      -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $wrapperPath) `
      -WorkingDirectory $repo -PassThru -NoNewWindow `
      -RedirectStandardOutput $sessionLog -RedirectStandardError $sessionErr

    $proc | Wait-Process -Timeout ($timeoutMinutes * 60) -ErrorAction SilentlyContinue
    if (-not $proc.HasExited) {
      Write-Log ("Session {0} timed out after {1} minutes; killing process tree." -f $session, $timeoutMinutes)
      & taskkill.exe /PID $proc.Id /T /F *> $null
      $exitCode = 124
    } else {
      $exitCode = [int]$proc.ExitCode
    }

    if (Test-Path $sessionLog) { Get-Content -Path $sessionLog -Tail 8 -ErrorAction SilentlyContinue | ForEach-Object { Write-Host ("  " + $_) } }
    if (Test-Path $sessionErr) {
      $errTail = Get-Content -Path $sessionErr -Tail 4 -ErrorAction SilentlyContinue
      if ($errTail) { Write-Log ("stderr: " + ($errTail -join ' | ')) }
    }

    $state.lastExitCode = $exitCode
    $newCheckpoint = Read-JsonFile $checkpointPath
    $newUpdated = if ($newCheckpoint) { [string]$newCheckpoint.updatedAt } else { '' }

    if ($newCheckpoint -and $newCheckpoint.done -eq $true) {
      Write-Log 'Checkpoint marked done; stopping.'
      break
    }

    if ($newUpdated -and $newUpdated -ne $lastUpdated) {
      $noProgress = 0
      $lastUpdated = $newUpdated
    } else {
      $noProgress++
      Write-Log ("No checkpoint progress ({0}/{1})." -f $noProgress, $maxNoProgress)
    }

    if ($exitCode -ne 0) {
      $failures++
      $state.lastError = "exit $exitCode"
      Write-Log ("Session failed with exit {0}; failures {1}/{2}." -f $exitCode, $failures, $maxFailures)
      if ($failures -ge $maxFailures) { Write-Log 'Max consecutive failures reached.'; break }
      $backoff = [Math]::Min(300, 15 * $failures)
      Start-Sleep -Seconds $backoff
      continue
    }

    $failures = 0
    if ($noProgress -ge $maxNoProgress) { Write-Log 'Max no-progress reached; stopping.'; break }
    if ($Once) { Write-Log 'Once requested; stopping after one session.'; break }
    Start-Sleep -Seconds $cooldown
  }
}
finally {
  $state.running = $false
  $state.endedAt = (Get-Date).ToString('o')
  Write-JsonFile $statePath $state
  if (Test-Path $lockPath) { Remove-Item $lockPath -Force -ErrorAction SilentlyContinue }
  Write-Log 'Supervisor stopped.'
}
