# Shared by the other scripts.
function Find-Deadlock {
  $steam = (Get-ItemProperty 'HKCU:\Software\Valve\Steam').SteamPath
  $libs = [regex]::Matches((Get-Content "$steam\steamapps\libraryfolders.vdf" -Raw), '"path"\s+"([^"]+)"') | ForEach-Object { $_.Groups[1].Value -replace '\\\\', '\' }
  $found = $libs | ForEach-Object { "$_\steamapps\common\Deadlock" } | Where-Object { Test-Path "$_\game\citadel\steam.inf" } | Select-Object -First 1
  if (-not $found) { throw 'Could not find Deadlock. Is it installed through Steam?' }
  $found
}

# Where the server's copy of the game goes. Files can only be shared (hardlinked) on Deadlock's own drive. So with the app on another drive,
# the server goes next to Deadlock, and nobody needs room for a second full game. A drive that is not NTFS cannot share files at all.
function Get-ServerGame([string]$Root, [string]$Deadlock) {
  $drive = [IO.Path]::GetPathRoot($Deadlock)
  if ([IO.Path]::GetPathRoot($Root) -ne $drive -and (New-Object IO.DriveInfo $drive).DriveFormat -eq 'NTFS') { return "$(Split-Path $Deadlock)\Deadlock Practice Server\game" }
  "$Root\server\game"
}

# Removes a server left in another place: a full copy made by an older version, or one from before Deadlock moved to another drive.
# Only a folder this app made itself, and never one that is running. It can be made again, so a file that will not go is no reason to stop.
function Remove-OldServer([string]$Game, [string]$Now) {
  if (-not $Game -or $Game -eq $Now -or $Game -notmatch '\\(server|Deadlock Practice Server)\\game$' -or -not (Test-Path -LiteralPath "$Game\bin\win64\deadworks.exe")) { return }
  if (Get-Process deadworks -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$([Management.Automation.WildcardPattern]::Escape($Game))\*" }) { return }
  Remove-Item -LiteralPath $Game -Recurse -Force -ErrorAction SilentlyContinue
  $up = Split-Path $Game
  if ((Split-Path $up -Leaf) -eq 'Deadlock Practice Server' -and -not (Get-ChildItem -LiteralPath $up -Force -ErrorAction SilentlyContinue)) { Remove-Item -LiteralPath $up -Force -ErrorAction SilentlyContinue }
}

# Returns gameinfo.gi text whose search paths are the stock ones plus $Extra folders in front. Whatever the mod manager
# or the Deadworks launcher put there is left out. "Mod" and "Write" must be named, or the first extra folder becomes both.
function Get-GameInfoWith([string]$Text, [string[]]$Extra = @()) {
  $rx = [regex]'(?s)(\bSearchPaths\s*\{)(.*?)(\n[ \t]*\})'
  if ($rx.Matches($Text).Count -ne 1) { throw 'gameinfo.gi does not look the way this script expects. Nothing was changed.' }
  $lines = @('Game_UILanguage citadel_*LANGUAGE*', 'Game_LowViolence citadel_lv') + @($Extra | ForEach-Object { "Game $_" }) + @('Mod citadel', 'Write citadel', 'Game citadel', 'Game core')
  $body = ($lines | ForEach-Object { "`r`n`t`t`t" + ($_ -replace ' ', "`t") }) -join ''
  $rx.Replace($Text, { param($m) $m.Groups[1].Value + $body + "`r" + $m.Groups[3].Value }, 1)
}

# The maps inside a mod file: reads only the vpk's table of contents.
function Get-VpkMaps([string]$Path) {
  $f = [IO.File]::Open($Path, 'Open', 'Read', 'ReadWrite, Delete')
  try {
    $r = New-Object IO.BinaryReader $f
    if ($r.ReadUInt32() -ne 0x55aa1234) { return }
    $ver = $r.ReadUInt32(); $size = $r.ReadUInt32(); if ($ver -eq 2) { [void]$r.ReadBytes(16) }
    $d = $r.ReadBytes($size)
  } finally { $f.Close() }
  $script:i = 0
  function Next { $j = [Array]::IndexOf($d, [byte]0, $script:i); $s = [Text.Encoding]::UTF8.GetString($d, $script:i, $j - $script:i); $script:i = $j + 1; $s }
  while ($ext = Next) { while ($dir = Next) { while ($name = Next) {
    $script:i += 18 + [BitConverter]::ToUInt16($d, $script:i + 4)
    if ($ext -eq 'vpk' -and $dir -eq 'maps') { $name }
  } } }
}

# Every custom map the mod manager has, switched on or not: Map, Title, File, Image, and what its author
# says you must do by hand (Cheats: sv_cheats 1), read from the map's own page text.
function Get-InstalledMaps([string]$Citadel) {
  $dir = "$Citadel\addons"; if (-not (Test-Path $dir)) { return }
  $ids = @{}; $mods = @{}
  try {
    $j = Get-Content "$dir\.dmm.json" -Raw -ErrorAction Stop | ConvertFrom-Json
    foreach ($m in $j.mods.PSObject.Properties) { foreach ($v in @($m.Value.currentVpks) + @($m.Value.disabledVpks)) { if ($v) { $ids[$v] = $m.Name } } }
    $s = [IO.File]::ReadAllText("$env:APPDATA\dev.stormix.deadlock-mod-manager\state.json") | ConvertFrom-Json
    $c = $s.'local-config'; if ($c -is [string]) { $c = $c | ConvertFrom-Json }
    foreach ($m in $c.state.localMods) { $mods["$($m.remoteId)"] = $m }
  } catch { } # only costs us the nice names and pictures
  foreach ($file in Get-ChildItem $dir -Filter *_dir.vpk) {
    foreach ($map in Get-VpkMaps $file.FullName) {
      $m = $mods["$($ids[$file.Name])"]
      $about = if ($m) { [Net.WebUtility]::HtmlDecode(($m.description -replace '<[^>]+>', ' ')) -replace '\s+', ' ' } else { '' }
      $title = if ($m) { ($m.name -replace '\s*\(.*\)\s*$', '' -replace '\s+Map$', '') } else { (Get-Culture).TextInfo.ToTitleCase(($map -replace '_', ' ')) }
      [pscustomobject]@{ Map = $map; Title = $title; File = $file.FullName; Image = $(if ($m) { @($m.images)[0] }); Cheats = $about -match 'sv_cheats\s+1' }
    }
  }
}
