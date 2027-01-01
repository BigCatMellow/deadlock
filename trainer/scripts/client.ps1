# Opens the player's own Deadlock with exactly the add-ons one practice needs.
#
# The mod manager and the Deadworks launcher both rewrite gameinfo.gi and drop each other's lines, so whichever ran last
# breaks the other. This swaps in the right lines for one session. Deadlock keeps the file locked while it runs, so it can
# only be put back after Deadlock closes.

# Writes a file and waits until it is really on the disk, not just in Windows' memory.
function Write-Through([string]$File, [byte[]]$Bytes) {
  $f = [IO.File]::Create($File); try { $f.Write($Bytes, 0, $Bytes.Length); $f.Flush($true) } finally { $f.Close() }
}

# Only one program at a time may change the settings or put them back. Windows lets go of the lock when its owner stops, however that happens.
# Returns nothing if another one still has it after $Seconds.
function Lock-Settings([string]$State, [int]$Seconds) {
  [void][IO.Directory]::CreateDirectory($State); $t = [Diagnostics.Stopwatch]::StartNew()
  while ($true) {
    try { return [IO.File]::Open("$State\gameinfo.lock", 'OpenOrCreate', 'ReadWrite', 'None') }
    catch { if ($t.Elapsed.TotalSeconds -ge $Seconds) { return }; Start-Sleep -Milliseconds 200 }
  }
}

# Which practice changed the settings. Nothing if they are the player's own. Tries twice, as another program may have it open for a moment.
function Get-SettingsSession([string]$State) {
  try { [IO.File]::ReadAllText("$State\gameinfo.session") } catch { if (Test-Path -LiteralPath "$State\gameinfo.session") { Start-Sleep -Milliseconds 200; try { [IO.File]::ReadAllText("$State\gameinfo.session") } catch { } } }
}

# Swaps the whole file in one step, so a crash or power cut can never leave half a settings file (found by soma, 2026-12-28).
function Set-GameInfo([string]$Citadel, [byte[]]$Bytes) {
  $dir = "$Citadel\practice_maps"; [void][IO.Directory]::CreateDirectory($dir); $new = "$dir\gameinfo.new"
  Write-Through $new $Bytes
  [IO.File]::Replace($new, "$Citadel\gameinfo.gi", [NullString]::Value)
}

# Puts the player's own gameinfo.gi back. The backup is only deleted once that has worked. Returns whether it is done.
# If the file is not ours anymore (another tool, or damage), it is left alone and the backup stays as gameinfo.kept-<time>, in $script:kept.
# With $Session, only if that practice is still the one that changed it.
function Restore-GameInfo([string]$Citadel, [string]$State, [int]$Seconds = 20, [string]$Session) {
  $script:kept = $null
  if (-not (Test-Path -LiteralPath $State)) { return $true } # never practiced
  $lock = Lock-Settings $State $Seconds; if (-not $lock) { return $false }
  try { if ($Session -and (Get-SettingsSession $State) -ne $Session) { return $true }; Restore-Locked $Citadel $State $Seconds } finally { $lock.Close() }
}

# The same, for whoever already has the lock.
function Restore-Locked([string]$Citadel, [string]$State, [int]$Seconds = 20) {
  $gi = "$Citadel\gameinfo.gi"; $before = "$State\gameinfo.before"; $ours = "$State\gameinfo.ours"; $script:kept = $null
  if ((Test-Path -LiteralPath $before) -and (Test-Path -LiteralPath $ours)) {
    $t = [Diagnostics.Stopwatch]::StartNew()
    while ($true) {
      try {
        # Only if it is still our version: another tool may have written its own since.
        $now = [IO.File]::ReadAllText($gi)
        if ($now -eq [IO.File]::ReadAllText($before)) { break } # already back
        if ($now -ne [IO.File]::ReadAllText($ours)) { $k = "$State\gameinfo.kept-$(Get-Date -f yyyyMMdd-HHmmss)"; Copy-Item -LiteralPath $before -Destination $k -ErrorAction Stop; $script:kept = $k; break }
        Set-GameInfo $Citadel ([IO.File]::ReadAllBytes($before)); break
      } catch { if ($t.Elapsed.TotalSeconds -ge $Seconds) { return $false }; Start-Sleep -Milliseconds 500 }
    }
  }
  Remove-Item -LiteralPath $before, $ours, "$State\gameinfo.session" -ErrorAction SilentlyContinue
  $true
}

function Set-PracticeMap([string]$Citadel, [string]$VpkFile) {
  $dir = "$Citadel\practice_maps"
  if (Test-Path $dir) { Remove-Item "$dir\pak01_*.vpk" -Force }
  if (-not $VpkFile) { return }
  [void][IO.Directory]::CreateDirectory($dir)
  $stem = $VpkFile -replace '_dir\.vpk$', ''
  foreach ($f in Get-ChildItem "$([Management.Automation.WildcardPattern]::Escape($stem))_*.vpk") {
    $to = "$dir\pak01$($f.FullName.Substring($stem.Length))"
    try { [void](New-Item -ItemType HardLink -Path $to -Target $f.FullName -ErrorAction Stop) } catch { Copy-Item -LiteralPath $f.FullName $to }
  }
}

# Door layouts use the installed game's own images. Only the Looks samples need loose vectors.
# Deadlock must be closed.
function Set-DoorPictures([string]$Citadel, [string]$From) {
  $to = "$Citadel\practice_maps\panorama"
  if (-not (Test-Path -LiteralPath "$From\layout\orbtrainer\aim.vxml_c")) { throw 'Door layouts are missing.' }
  if (Test-Path $to) { Remove-Item $to -Recurse -Force }
  [void][IO.Directory]::CreateDirectory($to)
  Copy-Item -LiteralPath "$From\layout" -Destination $to -Recurse -ErrorAction Stop
  foreach ($name in 'disc_original', 'disc_repacked', 'reload_plain') {
    $sample = "$From\images\orbpopup\$name.vsvg_c"
    if (-not (Test-Path -LiteralPath $sample -PathType Leaf)) { continue }
    [void][IO.Directory]::CreateDirectory("$to\images\orbpopup")
    Copy-Item -LiteralPath $sample -Destination "$to\images\orbpopup" -ErrorAction Stop
  }
}

# The add-on that draws our words and cards in the game is made by Deadworks. The version for other people has its own copy (make-release.ps1);
# without one, the copy of the Deadworks launcher is used. Returns the folder Deadlock must look in, if any. Deadlock must be closed.
function Set-HudAddon([string]$Citadel, [string]$From) {
  $to = "$Citadel\practice_maps\deadworks"
  if (Test-Path -LiteralPath "$From\pak01_dir.vpk") {
    [void][IO.Directory]::CreateDirectory($to); Copy-Item -LiteralPath "$From\pak01_dir.vpk" $to -Force -ErrorAction Stop
    return 'citadel/practice_maps/deadworks'
  }
  if (Test-Path "$Citadel\deadworks_mods") { 'citadel/deadworks_mods' }
}

# Writes the list of commands Deadlock runs by itself after it starts. The engine's exec_async runs a file over time and
# understands "sleep <milliseconds>"; it needs sv_cheats 1, which only affects the player's own local game.
function Set-StartList([string]$Citadel, [string[]]$Lines) {
  $dir = "$Citadel\practice_maps\cfg"
  [void][IO.Directory]::CreateDirectory($dir)
  [IO.File]::WriteAllText("$dir\practice_run.cfg", ($Lines -join "`n") + "`n")
}

# Hideout first, then the map, a pause, and the map again: custom maps only work properly the second time they load.
function Get-MapList([string]$Map, [bool]$Cheats, [int]$Between = 10, [int]$First = 10) {
  "sleep $($First * 1000)"; "map $Map"; "sleep $($Between * 1000)"; "map $Map"
  if (-not $Cheats) { 'sleep 3000'; 'sv_cheats 0' }
}

# Starts the helper that puts the settings back if this window is gone by then (see recover.ps1). Without it, practice still works.
function Start-Recovery([string]$Citadel, [string]$State, [string]$Session, [string]$ProcessName) {
  $a = '-NoProfile -ExecutionPolicy Bypass -File "{0}" -Citadel "{1}" -State "{2}" -Session {3} -Owner {4} -Game "{5}"' -f "$PSScriptRoot\recover.ps1", $Citadel, $State, $Session, $PID, $ProcessName
  try { Start-Process "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" $a -WindowStyle Hidden -WorkingDirectory ([IO.Path]::GetTempPath()) }
  catch { Write-Warning "The recovery helper did not start: $_" }
}

# Swaps the settings in and starts the game. Returns whether it opened; if not, the settings are put back at once.
function Start-Client([string]$Citadel, [string]$State, [string[]]$Paths, [scriptblock]$Launch, [string]$ProcessName = 'deadlock', [int]$Timeout = 180) {
  $busy = 'The Deadlock settings file is in use. Close Deadlock and try again.'
  # Kept until the game is open. Before that nobody can see that a practice is starting, and would put the old settings back too early.
  $lock = Lock-Settings $State 20; if (-not $lock) { throw $busy }
  try {
    if (-not (Restore-Locked $Citadel $State)) { throw $busy }
    $gi = "$Citadel\gameinfo.gi"; $open = $false; $session = [guid]::NewGuid().ToString('N')
    $new = Get-GameInfoWith ([IO.File]::ReadAllText($gi)) $Paths; $bytes = (New-Object Text.UTF8Encoding $false).GetBytes($new)
    # On the disk before the swap, so even a power cut leaves the player's own settings to go back to.
    Write-Through "$State\gameinfo.before" ([IO.File]::ReadAllBytes($gi))
    Write-Through "$State\gameinfo.ours" $bytes
    Write-Through "$State\gameinfo.session" ([Text.Encoding]::ASCII.GetBytes($session))
    try {
      Start-Recovery $Citadel $State $session $ProcessName
      Set-GameInfo $Citadel $bytes
      & $Launch | Out-Null
      $t = [Diagnostics.Stopwatch]::StartNew()
      while (-not ($open = [bool](Get-Process $ProcessName -ErrorAction SilentlyContinue)) -and $t.Elapsed.TotalSeconds -lt $Timeout) { Start-Sleep -Milliseconds 500 }
    } finally { if (-not $open) { [void](Restore-Locked $Citadel $State) } }
  } finally { $lock.Close() }
  $open
}

# Waits until the game's own log (-condebug) shows $Pattern $Times times. The log starts fresh with every launch.
function Wait-ForLog([string]$Log, [datetime]$Since, [string]$Pattern, [int]$Times, [int]$Seconds) {
  $t = [Diagnostics.Stopwatch]::StartNew()
  while ($t.Elapsed.TotalSeconds -lt $Seconds) {
    if ((Test-Path $Log) -and (Get-Item $Log).LastWriteTime -gt $Since) {
      try {
        $f = [IO.File]::Open($Log, 'Open', 'Read', 'ReadWrite,Delete'); $r = New-Object IO.StreamReader $f
        try { $text = $r.ReadToEnd() } finally { $r.Close() }
        if ([regex]::Matches($text, $Pattern).Count -ge $Times) { return $true }
      } catch [IO.IOException] { }
    }
    Start-Sleep 1
  }
  $false
}
