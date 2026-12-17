# Belajar Bareng by Kavio Academy — Auto-Start Realtime Server & Cloudflare Tunnel
# Runs silently on Windows boot/logon, keeps WebSocket (port 4080) and Cloudflare Tunnel alive,
# and automatically syncs the live WSS URL to app/public/ws-config.json (Vercel + APK).

param([int]$ExistingTunnelPid = 0)
$ErrorActionPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$repoRoot = 'd:\FATIH DATA\Kavio Academy\KAVIO PROJECT\Belajar Bareng by Kavio Academy'
$serverDir = Join-Path $repoRoot 'server'
$logDir = Join-Path $serverDir 'logs'
$cloudflaredExe = Join-Path $serverDir 'bin\cloudflared.exe'
$wsConfigPath = Join-Path $repoRoot 'app\public\ws-config.json'
$nodeExe = 'C:\Program Files\nodejs\node.exe'
$gitExe = 'C:\Program Files\Git\cmd\git.exe'

New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$mainLog = Join-Path $logDir 'autostart.log'

function Write-Log($msg) {
  $ts = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
  Add-Content -Path $mainLog -Value "[$ts] $msg" -Encoding UTF8
}

# Single-instance mutex so duplicate boots/triggers never clash
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, 'Local\BelajarBarengRealtimeAutoStart', [ref]$createdNew)
if (-not $createdNew) {
  Write-Log 'Another autostart instance is already running. Exiting.'
  exit 0
}

Write-Log '=== Belajar Bareng AutoStart started ==='

function Ensure-WsServer {
  $listening = Get-NetTCPConnection -LocalPort 4080 -State Listen -ErrorAction SilentlyContinue
  if ($listening) {
    return
  }
  Write-Log 'Starting WebSocket server (server/index.js) on port 4080...'
  $wsOut = Join-Path $logDir 'ws-stdout.log'
  $wsErr = Join-Path $logDir 'ws-stderr.log'
  Start-Process -FilePath $nodeExe `
    -ArgumentList 'index.js' `
    -WorkingDirectory $serverDir `
    -WindowStyle Hidden `
    -RedirectStandardOutput $wsOut `
    -RedirectStandardError $wsErr
}

function Sync-TunnelUrl($httpsUrl) {
  if (-not $httpsUrl) { return }
  $wssUrl = $httpsUrl -replace '^https://', 'wss://'
  $json = "{`n  `"wsUrl`": `"$wssUrl`"`n}`n"

  $existing = ''
  if (Test-Path $wsConfigPath) {
    $existing = Get-Content -Path $wsConfigPath -Raw -Encoding UTF8
  }
  if ($existing.Trim() -ne $json.Trim()) {
    [System.IO.File]::WriteAllText($wsConfigPath, $json, (New-Object System.Text.UTF8Encoding($false)))
    Write-Log "Updated ws-config.json -> $wssUrl"
    $script:pendingPush = $true
  }
  if (-not $script:pendingPush) { return }

  if (Test-Path $gitExe) {
    try {
      Push-Location $repoRoot
      & $gitExe add 'app/public/ws-config.json' 2>&1 | Out-Null
      if ($LASTEXITCODE -ne 0) { throw 'Cannot stage ws-config.json' }
      & $gitExe diff --cached --quiet -- 'app/public/ws-config.json'
      if ($LASTEXITCODE -eq 1) {
        & $gitExe commit -m "chore(ws): refresh tunnel url" -- 'app/public/ws-config.json' 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Cannot commit ws-config.json' }
      }
      & $gitExe push origin main 2>&1 | Out-Null
      if ($LASTEXITCODE -ne 0) { throw 'Push failed, retrying on next health check' }
      $script:pendingPush = $false
      Write-Log 'Pushed new ws-config.json to origin main'
    } catch {
      Write-Log "Git sync error: $_"
    } finally {
      Pop-Location
    }
  }
}

$cfProc = $null
$cfLog = Join-Path $logDir 'cloudflared.log'
$pendingPush = $false

function Get-TunnelUrl {
  $lines = Get-Content -LiteralPath $cfLog -TotalCount 60
  if (($lines -join ' ') -match 'https://[a-z0-9-]+\.trycloudflare\.com') { return $Matches[0] }
}

function Test-TunnelRevoked {
  $events = @(Get-Content -LiteralPath $cfLog -Tail 60 |
    Where-Object { $_ -match 'Registered tunnel connection|Unauthorized: Tunnel not found' })
  return ($events.Count -ge 2 -and $events[-1] -match 'Tunnel not found' -and $events[-2] -match 'Tunnel not found')
}

function Get-ServerHealth($url) {
  try {
    $health = Invoke-RestMethod -Uri "$url/health" -TimeoutSec 8 -MaximumRedirection 0 -ErrorAction Stop
    if ($health.ok -eq $true -and $null -ne $health.rooms) { return $health }
  } catch {}
}

function Start-Tunnel {
  if (-not (Test-Path $cloudflaredExe)) {
    Write-Log "cloudflared.exe not found at $cloudflaredExe"
    return $null
  }
  # Wait for internet connectivity after PC boot (up to 60s)
  for ($i = 0; $i -lt 12; $i++) {
    try {
      $dns = [System.Net.Dns]::GetHostAddresses('trycloudflare.com')
      if ($dns.Count -gt 0) { break }
    } catch {}
    Start-Sleep -Seconds 5
  }

  if (Test-Path $cfLog) { Remove-Item $cfLog -Force -ErrorAction SilentlyContinue }
  $cfOut = Join-Path $logDir 'cloudflared-out.log'
  if (Test-Path $cfOut) { Remove-Item $cfOut -Force -ErrorAction SilentlyContinue }
  Write-Log 'Starting Cloudflare Tunnel -> http://localhost:4080'
  $proc = Start-Process -FilePath $cloudflaredExe `
    -ArgumentList 'tunnel', '--url', 'http://localhost:4080' `
    -WorkingDirectory $serverDir `
    -WindowStyle Hidden `
    -RedirectStandardOutput $cfOut `
    -RedirectStandardError $cfLog `
    -PassThru

  return $proc
}

if ($ExistingTunnelPid -gt 0) {
  $existing = Get-Process -Id $ExistingTunnelPid
  if ($existing.Path -eq $cloudflaredExe) { $cfProc = $existing }
}

$failures = 0
$nextCheck = [DateTime]::MinValue
$healthyUrl = ''
try {
  while ($true) {
    Ensure-WsServer
    Start-Sleep -Seconds 2

    if (-not $cfProc -or $cfProc.HasExited) {
      $cfProc = Start-Tunnel
      $failures = 0
      $healthyUrl = ''
      $nextCheck = [DateTime]::MinValue
      Start-Sleep -Seconds 6
    }
    if ($cfProc -and [DateTime]::UtcNow -ge $nextCheck) {
      $url = Get-TunnelUrl
      $local = Get-ServerHealth 'http://127.0.0.1:4080'
      if ($url -and (Get-ServerHealth $url)) {
        if ($healthyUrl -ne $url -or $failures) { Write-Log "Public health OK: $url" }
        $healthyUrl = $url
        $failures = 0
        Sync-TunnelUrl $url
        $nextCheck = [DateTime]::UtcNow.AddSeconds(60)
      } elseif ($local) {
        $failures++
        Write-Log "Public health failed ($failures): $url"
        # Do not rotate for a short DNS delay, an offline PC, or a busy classroom.
        $revoked = Test-TunnelRevoked
        if ($revoked -or ($failures -ge 10 -and $local.rooms -eq 0)) {
          try {
            [void](Invoke-WebRequest -UseBasicParsing -Uri 'https://bbkavio.vercel.app/ws-config.json' -TimeoutSec 8 -ErrorAction Stop)
            Write-Log "Recreating unreachable tunnel (revoked=$revoked)"
            if (-not $cfProc.HasExited) { $cfProc.Kill() }
          } catch { Write-Log 'Waiting for internet connectivity before tunnel restart' }
        }
      }
    }
    Start-Sleep -Seconds 15
  }
} finally {
  if ($mutex) { $mutex.ReleaseMutex(); $mutex.Dispose() }
}
