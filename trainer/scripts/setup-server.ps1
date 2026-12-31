# Builds or refreshes the private practice server (in .\server, or next to Deadlock: see Get-ServerGame) from the Steam copy of Deadlock.
# Files over 4 MB are hardlinked (no extra disk space). Smaller ones are copied, because the
# server may write to them. Nothing in the Steam folder is modified.
param([string]$Deadlock)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
. "$PSScriptRoot\common.ps1"
if (-not $Deadlock) { $Deadlock = Find-Deadlock }
$dst = Get-ServerGame $root $Deadlock
$src = Join-Path $Deadlock 'game'
# Inside Deadlock's own folder the server would be copied into itself.
if ("$([IO.Path]::GetFullPath($dst))\".StartsWith("$([IO.Path]::GetFullPath($Deadlock).TrimEnd('\'))\", 'OrdinalIgnoreCase')) { throw 'Deadlock Practice is inside the Deadlock folder. Move it to a folder of its own, outside Deadlock.' }

# Mods, saved state and language packs are not needed by the server.
$skip = '^(citadel_[a-z]+\\|citadel\\(addons|deadworks_mods|deadworks_addons|practice_maps)\\|.*\.(log|mdmp|bak|soc)$|citadel\\(gameinfo\.gi|hero_presence_cache.*)$)'
# Files can only be shared (hardlinked) on the same NTFS drive as Deadlock. Anywhere else this is a full copy, so look before filling the drive.
if (-not (Test-Path "$dst\bin\win64\deadworks.exe")) {
  $here = New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($dst)); $there = New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($src))
  $all = 0L; $small = 0L
  foreach ($f in [IO.Directory]::EnumerateFiles($src, '*', 'AllDirectories')) { if ($f.Substring($src.Length + 1) -notmatch $skip) { $l = ([IO.FileInfo]$f).Length; $all += $l; if ($l -le 4MB) { $small += $l } } }
  $shared = $here.Name -eq $there.Name -and $here.DriveFormat -eq 'NTFS'
  $need = $(if ($shared) { $small } else { $all }) + 1GB
  if ($here.AvailableFreeSpace -lt $need) {
    throw "Deadlock Practice needs $([Math]::Ceiling($need / 1GB)) GB free on drive $($here.Name). $(if (-not $shared) { "Drive $($there.Name), where Deadlock is, is not an NTFS drive, so the full game has to be copied." })"
  }
}
# Sharing a file can still fail, and then it is copied. Never fill the drive that way.
$disk = New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($dst))
$n = 0; $wanted = @{}
foreach ($f in [IO.Directory]::EnumerateFiles($src, '*', 'AllDirectories')) {
  $rel = $f.Substring($src.Length + 1)
  if ($rel -match $skip) { continue }
  $wanted[$rel.ToLowerInvariant()] = $true
  $a = [IO.FileInfo]$f; $b = [IO.FileInfo](Join-Path $dst $rel)
  if ($b.Exists -and $b.Length -eq $a.Length -and $b.LastWriteTimeUtc -eq $a.LastWriteTimeUtc) { continue }
  [void][IO.Directory]::CreateDirectory($b.DirectoryName)
  if ($b.Exists) { $b.IsReadOnly = $false; $b.Delete() }
  $linked = $false
  if ($a.Length -gt 4MB) {
    try { [void](New-Item -ItemType HardLink -Path $b.FullName -Target $a.FullName); $linked = $true } catch { }
  }
  if (-not $linked) {
    if ($disk.AvailableFreeSpace -lt $a.Length + 1GB) { throw "Drive $($disk.Name) is almost full. Make room and try again." }
    [IO.File]::Copy($a.FullName, $b.FullName, $true)
  }
  $n++
}
# A game update can drop vpk parts; remove ours so old and new content never mix.
Get-ChildItem $dst -Recurse -Filter *.vpk | Where-Object { -not $wanted.ContainsKey($_.FullName.Substring($dst.Length + 1).ToLowerInvariant()) } | Remove-Item -Force

# Stock search paths, whatever tool last changed the player's own copy.
[IO.File]::WriteAllText("$dst\citadel\gameinfo.gi", (Get-GameInfoWith ([IO.File]::ReadAllText("$src\citadel\gameinfo.gi"))))

# Deadworks and the trainer go on top. Unchanged files are left alone, as a running server has them open.
function Copy-Changed($from, $to) {
  if ((Test-Path $to) -and (Get-FileHash $from).Hash -eq (Get-FileHash $to).Hash) { return }
  [void][IO.Directory]::CreateDirectory((Split-Path $to)); Copy-Item $from $to -Force
}
# Windows marks files from a downloaded zip, and copies keep that mark. A marked, unsigned deadworks.exe waits for an answer to a security
# warning before it starts. The player already said yes to this app, so take the mark off its own files, also in a server made by an older version.
Get-ChildItem "$root\tools", "$root\src" -Recurse -File | Unblock-File -ErrorAction SilentlyContinue
if (Test-Path "$dst\bin\win64\deadworks.exe") { Unblock-File "$dst\bin\win64\deadworks.exe" -ErrorAction SilentlyContinue }
$dw = "$root\tools\deadworks\game"
Get-ChildItem $dw -Recurse -File | ForEach-Object { Copy-Changed $_.FullName (Join-Path $dst $_.FullName.Substring($dw.Length + 1)) }
Copy-Changed "$root\src\OrbTrainer\bin\Release\net10.0\OrbTrainer.dll" "$dst\bin\win64\managed\plugins\OrbTrainer.dll"
# The new one is complete, so a server in an older place can go.
$place = "$root\server\server-place.txt"
Remove-OldServer "$root\server\game" $dst
if (Test-Path -LiteralPath $place) { Remove-OldServer ([IO.File]::ReadAllText($place).Trim()) $dst }
[void][IO.Directory]::CreateDirectory("$root\server"); [IO.File]::WriteAllText($place, $dst)
"Server folder ready ($n files refreshed)."
