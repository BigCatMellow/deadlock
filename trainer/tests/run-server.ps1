# Runs the practice server unattended for a fixed time, then stops that one process. Used by tests.
param([int]$Seconds = 60, [string]$Log, [int]$Port = 27167, [string]$Extra = '', [string]$Until = '', [string]$Map = 'dl_midtown')
$root = Split-Path $PSScriptRoot
. "$root\scripts\common.ps1"; $bin = "$(Get-ServerGame $root (Find-Deadlock))\bin\win64"
$env:DOTNET_ROOT = "$root\tools\dotnet"
$a = "-dedicated -console -insecure -allow_no_lobby_connect -nomaster -maxplayers 12 -ip 127.0.0.1 +hostport $Port +tv_citadel_auto_record 0 +spec_replay_enable 0 +tv_enable 0 +citadel_upload_replay_enabled 0 +sv_hibernate_when_empty 0 $Extra +map $Map"
$p = Start-Process "$bin\deadworks.exe" $a -WorkingDirectory $bin -RedirectStandardOutput $Log -RedirectStandardError "$Log.err" -NoNewWindow -PassThru # -WindowStyle Hidden does nothing together with a log: every server showed a window
$sw = [Diagnostics.Stopwatch]::StartNew()
while ($sw.Elapsed.TotalSeconds -lt $Seconds -and -not $p.HasExited) {
  Start-Sleep 1
  if ($Until -and (Test-Path $Log) -and (Select-String -Path $Log -Pattern $Until -Quiet)) { break }
}
if ($p.HasExited) { "exited by itself after $([int]$sw.Elapsed.TotalSeconds)s, code $($p.ExitCode)" } else { Stop-Process -Id $p.Id -Force; "stopped after $([int]$sw.Elapsed.TotalSeconds)s" }
