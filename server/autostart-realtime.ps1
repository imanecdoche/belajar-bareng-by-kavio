# Belajar Bareng by Kavio Academy — Auto-Start Realtime Server & Cloudflare Tunnel
# Runs silently on Windows boot/logon, keeps WebSocket (port 4080) and Cloudflare Tunnel alive,
# and automatically syncs the live WSS URL to app/public/ws-config.json (Vercel + APK).

$ErrorActionPreference = 'SilentlyContinue'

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
$mutex = New-Object System.Threading.Mutex($true, 'Global\BelajarBarengRealtimeAutoStart', [ref]$createdNew)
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
  if ($existing.Trim() -eq $json.Trim()) {
    Write-Log "ws-config.json already up to date ($wssUrl)"
    return
  }

  [System.IO.File]::WriteAllText($wsConfigPath, $json, (New-Object System.Text.UTF8Encoding($false)))
  Write-Log "Updated ws-config.json -> $wssUrl"

  if (Test-Path $gitExe) {
    try {
      Push-Location $repoRoot
      & $gitExe add 'app/public/ws-config.json' 2>&1 | Out-Null
      & $gitExe commit -m "chore(ws): auto-update tunnel url on reboot" -- 'app/public/ws-config.json' 2>&1 | Out-Null
      for ($attempt = 1; $attempt -le 5; $attempt++) {
        & $gitExe push origin main 2>&1 | Out-Null
        if ($LASTEXITCODE -eq 0) {
          Write-Log "Pushed new ws-config.json to origin main (attempt $attempt)"
          break
        }
        Write-Log "git push attempt $attempt failed, retrying in 10s..."
        Start-Sleep -Seconds 10
      }
    } catch {
      Write-Log "Git sync error: $_"
    } finally {
      Pop-Location
    }
  }
}

$cfProc = $null
$cfLog = Join-Path $logDir 'cloudflared.log'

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

  $tunnelUrl = $null
  for ($w = 0; $w -lt 45; $w++) {
    Start-Sleep -Seconds 1
    if ($proc.HasExited) { break }
    if (Test-Path $cfLog) {
      $content = Get-Content -Path $cfLog -Raw -ErrorAction SilentlyContinue
      if ($content -match 'https://[a-z0-9-]+\.trycloudflare\.com') {
        $tunnelUrl = $Matches[0]
        break
      }
    }
  }

  if ($tunnelUrl) {
    Write-Log "Tunnel active: $tunnelUrl"
    Sync-TunnelUrl $tunnelUrl
  } else {
    Write-Log 'Warning: Could not detect trycloudflare.com URL within 45s.'
  }
  return $proc
}

try {
  while ($true) {
    Ensure-WsServer
    Start-Sleep -Seconds 2

    if (-not $cfProc -or $cfProc.HasExited) {
      $cfProc = Start-Tunnel
    }
    Start-Sleep -Seconds 15
  }
} finally {
  if ($mutex) { $mutex.ReleaseMutex(); $mutex.Dispose() }
}
