# Lets you pick what to practice. Everything but the custom maps runs on a small server on this PC that stops when Deadlock closes.
# Custom maps from the mod manager open straight in Deadlock.
# -Pick 'practice|Hero,Lane|options' comes from the app (app\), which has its own window. Its lines get their colour in front.
param([switch]$NoGame, [int]$StopAfter = 0, [int]$Port = 27067, [string]$Pick)
$ErrorActionPreference = 'Stop'
if ($Pick) {
  [Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
  function Write-Host($Text, $ForegroundColor) { [Console]::Out.WriteLine("$ForegroundColor|$("$Text".Trim() -replace '\s*\r?\n\s*', ' ')"); [Console]::Out.Flush() }
}
$root = Split-Path $PSScriptRoot
. "$PSScriptRoot\common.ps1"
. "$PSScriptRoot\client.ps1"
$deadlock = Find-Deadlock; $citadel = "$deadlock\game\citadel"
$bin = "$(Get-ServerGame $root $deadlock)\bin\win64"
$state = "$root\server"
$what = 'The orb lane'
$ours = @{ room = 'The practice room'; lane = 'The orb lane'; duel = 'The 1v1 lane'; move = 'The movement school'; pop = 'The orb doors'; aim = 'The aim practice'; parry = 'The parry practice'; combo = 'The combo practice'; wave = 'The endless waves'; save = 'Save a bullet'; dodge = 'Dodge school'; trick = 'Fake punches'; fight = 'Fight or run'; escape = 'The escape practice'; tour = 'The map tour'; farm = 'The farm route'; push = 'The pushing practice'; urn = 'The urn run'; stay = 'One more building'; team = 'The team fight'; back = 'Back for the wave'; chase = 'Finish or let go'; hold = 'Hold your Guardian'; missing = 'Who is missing'; items = 'Use your items'; boss = 'The Mid Boss'; ride = 'The zipline practice'; looks = 'The popups'; warm = 'The warm-up' }

function Wait-Closed($What) {
  if (-not (Get-Process deadlock -ErrorAction SilentlyContinue)) { return }
  Write-Host "`n  Please close Deadlock. $What will open by itself after that." -ForegroundColor Cyan
  while (Get-Process deadlock -ErrorAction SilentlyContinue) { Start-Sleep 1 }
  Start-Sleep 3
}

# Opens Deadlock with those folders. Deadlock then works through the list by itself; its log tells us whether it did.
function Open-Deadlock([string[]]$Paths, [string[]]$List, [string]$ByHand, [string]$Pattern, [int]$Times) {
  try { Set-Clipboard $ByHand } catch { }
  Set-StartList $citadel $List
  $steam = (Get-ItemProperty 'HKCU:\Software\Valve\Steam').SteamExe
  Write-Host '  Opening Deadlock. It goes to the hideout first, then on by itself. No need to touch anything.'
  $since = Get-Date
  if (-not (Start-Client $citadel $state $Paths { Start-Process $steam '-applaunch 1422450 -console -condebug +sv_cheats 1 +exec_async practice_run' })) {
    Write-Host '  Deadlock did not open within 3 minutes.' -ForegroundColor Yellow; return
  }
  if (Wait-ForLog "$citadel\console.log" $since $Pattern $Times 90) { Write-Host '  You are in. Have fun!' -ForegroundColor Green }
  else {
    Write-Host "`n  It didn't go there on its own. Press F7 in Deadlock, paste (Ctrl+V) and press Enter:`n" -ForegroundColor Yellow
    Write-Host "      $ByHand" -ForegroundColor Cyan
    if ($Times -gt 1) { Write-Host "`n  Once the map is up, do the same again." -ForegroundColor Yellow }
  }
}

function Close-Practice {
  if (Get-Process deadlock -ErrorAction SilentlyContinue) { return }
  if (Restore-GameInfo $citadel $state) {
    if ($script:kept) { Write-Host "  Another program changed Deadlock's settings file (gameinfo.gi) while you practiced, so it was left alone. Your old one is kept here: $script:kept" -ForegroundColor Yellow }
    else { Write-Host '  Your normal Deadlock settings are back.' }
  }
  else { Write-Host '  Your normal Deadlock settings could not be put back yet. Open this again in a few minutes and it will be done.' -ForegroundColor Yellow }
}

# Join-Lane already waited for the game. If it never opened, return to cleanup.
function Wait-PracticeServer($Server, [bool]$WithoutGame, [int]$Limit) {
  if (-not $WithoutGame -and -not (Get-Process deadlock -ErrorAction SilentlyContinue)) { return }
  Write-Host '  Leave this window open. It stops when you close Deadlock.'
  $watch = [Diagnostics.Stopwatch]::StartNew()
  do {
    if ($Limit -and $watch.Elapsed.TotalSeconds -ge $Limit) { return }
    if ($Server.WaitForExit(2000)) {
      Write-Host "  The practice server stopped unexpectedly (code $($Server.ExitCode))." -ForegroundColor Yellow
      # The game still holds gameinfo.gi. Stay alive so finally can put it back.
      if (-not $WithoutGame -and (Get-Process deadlock -ErrorAction SilentlyContinue)) {
        Write-Host '  Close Deadlock and leave this window open to restore your settings.' -ForegroundColor Yellow
        while (Get-Process deadlock -ErrorAction SilentlyContinue) { Start-Sleep 1 }
      }
      return
    }
  } while ($WithoutGame -or (Get-Process deadlock -ErrorAction SilentlyContinue))
}

function Join-Lane {
  $cmd = "connect 127.0.0.1:$Port"
  if ($NoGame) { "  (test) would open Deadlock and run: $cmd"; return }
  Wait-Closed $what
  Set-PracticeMap $citadel $null
  Set-DoorPictures $citadel "$root\assets\client\panorama"
  Open-Deadlock @(Set-HudAddon $citadel "$root\tools\deadworks-client"; 'citadel/practice_maps') @('sleep 10000', $cmd) $cmd "Connected to '127\.0\.0\.1:$Port'" 1
}

function Play-Map($Map) {
  Wait-Closed $Map.Title
  # Looked up again, as the mod manager renames files when you switch mods on or off.
  $now = Get-InstalledMaps $citadel | Where-Object Map -eq $Map.Map | Select-Object -First 1
  if (-not $now) { Write-Host "  $($Map.Title) is no longer installed." -ForegroundColor Yellow; return }
  Set-PracticeMap $citadel $now.File
  $between = if ((Get-Item -LiteralPath $now.File).Length -gt 20MB) { 20 } else { 10 } # big maps take longer to load
  Open-Deadlock @('citadel/practice_maps') @(Get-MapList $now.Map $now.Cheats $between) "map $($now.Map)" "Loading map `"$($now.Map)`"" 2
  Write-Host '  Leave this window open. It closes when you close Deadlock.'
  while (Get-Process deadlock -ErrorAction SilentlyContinue) { Start-Sleep 2 }
  Close-Practice
}

# The normal game, with the player's own mods and settings: nothing of ours, and nothing to put back later.
function Open-Normal {
  if (Get-Process deadlock -ErrorAction SilentlyContinue) { Write-Host '  Deadlock is already open.' -ForegroundColor Yellow; return }
  if (Test-Path -LiteralPath "$state\gameinfo.before") { Write-Host '  Deadlock still has the practice settings, so it was not opened. Try again in a moment.' -ForegroundColor Yellow; return }
  if ($NoGame) { Write-Host '  (test) would open the normal Deadlock.'; return }
  Write-Host '  Opening your normal Deadlock...'
  Start-Process (Get-ItemProperty 'HKCU:\Software\Valve\Steam').SteamExe '-applaunch 1422450'
  $t = [Diagnostics.Stopwatch]::StartNew()
  while ($t.Elapsed.TotalSeconds -lt 180) { if (Get-Process deadlock -ErrorAction SilentlyContinue) { Write-Host '  Deadlock is open. Have fun!' -ForegroundColor Green; return }; Start-Sleep -Milliseconds 500 }
  Write-Host '  Deadlock did not open within 3 minutes. Is Steam updating it?' -ForegroundColor Yellow
}

Write-Host "`n  DEADLOCK PRACTICE`n" -ForegroundColor Green
$choice = "$root\my-pick.txt"
if (-not $NoGame -and (Test-Path -LiteralPath "$state\gameinfo.before")) { Close-Practice } # the last window was closed early
if ($Pick -eq 'normal|') { Open-Normal; return }
$last = if (Test-Path $choice) { (Get-Content $choice -Raw).Trim() } else { 'Haze,Middle' }
if (-not $NoGame -or $Pick) {
  if (-not $Pick) { Write-Host '  Pick what to practice in the window that just opened.' }
  $maps = @(Get-InstalledMaps $citadel)
  $modeFile = "$state\last-mode.txt"
  $mode = if (Test-Path $modeFile) { Get-Content $modeFile -Raw } else { 'lane' }
  $orbFile = "$state\last-orbs.txt"; $orbs = if (Test-Path $orbFile) { (Get-Content $orbFile -Raw).Trim() } else { 'All,Off' }
  $fakes = if (Test-Path "$state\last-fakes.txt") { (Get-Content "$state\last-fakes.txt" -Raw).Trim() } else { 'off' }
  $enemy = if (Test-Path "$state\last-enemy.txt") { (Get-Content "$state\last-enemy.txt" -Raw).Trim() } else { 'mixed' }
  $progress = "$root\my-progress.csv"
  if (-not $Pick) { $pick = & "$PSScriptRoot\picker.ps1" -Last $last -Maps $maps -Mode $mode -Orbs $orbs -Fakes $fakes -Enemy $enemy -Progress $progress }
  if (-not $pick) { Write-Host '  Nothing picked, so nothing started.'; return }
  $mode, $pick, $orbs = $pick -split '\|'
  [void][IO.Directory]::CreateDirectory($state); Set-Content $modeFile $mode -NoNewline
  if (-not $ours.ContainsKey($mode)) { Play-Map ($maps | Where-Object Map -eq $mode | Select-Object -First 1); return }
  Set-Content $choice $pick -NoNewline
  $env:PRACTICE_MODE = $mode; $env:PRACTICE_SCHOOL_FILE = "$root\my-school.txt"; $env:PRACTICE_PROGRESS_FILE = $progress
  if ($mode -eq 'parry') { Set-Content "$state\last-fakes.txt" $orbs -NoNewline; $env:PRACTICE_FAKES = $orbs }
  elseif ($mode -eq 'dodge') { Set-Content "$state\last-enemy.txt" $orbs -NoNewline; $env:PRACTICE_ENEMY = $orbs }
  elseif ($orbs) { Set-Content $orbFile $orbs -NoNewline; $env:PRACTICE_ORBS, $env:PRACTICE_RIVAL, $env:PRACTICE_DOORS = $orbs -split ',' }
  $what = $ours[$mode]
}

# A lane left over from before would still have the old picks. Replace it, but only if it is ours.
$old = Get-NetUDPEndpoint -LocalPort $Port -ErrorAction SilentlyContinue | Select-Object -First 1
if ($old) {
  $op = Get-Process -Id $old.OwningProcess
  if ($op.Path -notin "$bin\deadworks.exe", "$root\server\game\bin\win64\deadworks.exe") { Write-Host "  Another program ($($op.ProcessName)) is using port $Port. Close it and try again." -ForegroundColor Yellow; return }
  Write-Host '  Closing the old one...'; Stop-Process -Id $op.Id -Force; [void]$op.WaitForExit(15000)
}

# Ties the server to this window, so it also stops when the window is closed with the X.
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class KillWithMe {
  [DllImport("kernel32.dll")] static extern IntPtr CreateJobObject(IntPtr a, string n);
  [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr j, int c, IntPtr i, int l);
  [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr j, IntPtr p);
  static IntPtr job;
  public static bool Add(IntPtr process) {
    job = CreateJobObject(IntPtr.Zero, null);
    IntPtr info = Marshal.AllocHGlobal(144); for (int i = 0; i < 144; i++) Marshal.WriteByte(info, i, 0);
    Marshal.WriteInt32(info, 16, 0x2000); // JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    bool ok = SetInformationJobObject(job, 9, info, 144) && AssignProcessToJobObject(job, process);
    Marshal.FreeHGlobal(info); return ok;
  }
}
"@
$first = -not (Test-Path "$bin\deadworks.exe")
Write-Host $(if ($first) { '  Getting everything ready. Only the first time takes a while...' } else { '  Checking game files...' })
& "$PSScriptRoot\setup-server.ps1" | Out-Null

$ready = "$root\server\ready.txt"
Remove-Item $ready -ErrorAction SilentlyContinue
$env:DOTNET_ROOT = "$root\tools\dotnet"; $env:ORB_READY_FILE = $ready; $env:PRACTICE_LOG = "$root\server\last-hero.log"; Remove-Item $env:PRACTICE_LOG -ErrorAction SilentlyContinue; $env:ORB_CHOICE_FILE = $choice
$a = "-dedicated -console -insecure -allow_no_lobby_connect -nomaster -maxplayers 12 -ip 127.0.0.1 +hostport $Port +tv_citadel_auto_record 0 +spec_replay_enable 0 +tv_enable 0 +citadel_upload_replay_enabled 0 +sv_hibernate_when_empty 0 +sv_cheats 1 +map dl_midtown" # an empty server falls asleep, and then never loads the drills' map a second time
Write-Host "  Starting $($what.ToLower())..."
$server = Start-Process "$bin\deadworks.exe" $a -WorkingDirectory $bin -WindowStyle $(if ($env:ORB_APP) { 'Hidden' } else { 'Minimized' }) -PassThru
if (-not [KillWithMe]::Add($server.Handle)) { Write-Host '  Note: closing this window may leave it running.' }
try {
  $t = [Diagnostics.Stopwatch]::StartNew()
  while (-not (Test-Path $ready)) {
    if ($server.HasExited) {
      if ($server.ExitCode -eq 78) { Write-Host "`n  Deadlock was updated and Deadworks doesn't match it yet.`n  $(if (Test-Path "$root\tools\dotnet\sdk") { "Run 'Update Orb Trainer.bat'. If that doesn't help, try again in a day or two." } else { 'Look for a newer version of Deadlock Practice. If there is none yet, try again in a day or two.' })" -ForegroundColor Yellow }
      else { Write-Host "`n  The server stopped by itself (code $($server.ExitCode))." -ForegroundColor Yellow }
      return
    }
    if ($t.Elapsed.TotalSeconds -gt 90) { Write-Host '  The server did not get ready in 90 seconds.' -ForegroundColor Yellow; return }
    Start-Sleep -Milliseconds 300
  }
  Write-Host "  Ready in $([int]$t.Elapsed.TotalSeconds) seconds."
  Join-Lane
  Wait-PracticeServer $server $NoGame $StopAfter
} finally {
  if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  Remove-Item $ready -ErrorAction SilentlyContinue
  Write-Host '  Stopped.'
  if (-not $NoGame) { Close-Practice }
}
