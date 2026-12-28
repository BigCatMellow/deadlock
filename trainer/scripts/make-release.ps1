# Makes the version for other people: release\Deadlock Practice\ and a zip of it. Nothing of this PC goes in: no picks, no progress,
# no server, no files of the game's own install. Build the plugin and run `node app/pack.mjs` first. The app finds everything in resources\.
param([Parameter(Mandatory)][string]$Version, [string]$Out)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot; if (-not $Out) { $Out = "$root\release" }
$dir = "$Out\Deadlock Practice"; $res = "$dir\resources"; $zip = "$Out\Deadlock-Practice-$Version.zip"
if (Test-Path $dir) { throw "There is already a folder $dir. Move it away first." }
if (-not (Test-Path "$root\program\Deadlock Practice.exe")) { throw 'Run node app/pack.mjs first.' }
[void][IO.Directory]::CreateDirectory($dir)
Copy-Item "$root\program\*" $dir -Recurse
Copy-Item "$root\app\*" "$res\app" -Include *.js, *.css, *.html, package.json -Force
# Only what git knows, so nothing private or left over can slip in.
Push-Location $root
try { $files = @(git -c core.quotepath=off ls-files assets scripts) | Where-Object { $_ -notmatch '^scripts/(make-|update\.ps1)' } } finally { Pop-Location }
foreach ($f in $files) { $to = "$res\$($f -replace '/', '\')"; [void][IO.Directory]::CreateDirectory((Split-Path $to)); Copy-Item -LiteralPath "$root\$f" $to }
[void][IO.Directory]::CreateDirectory("$res\src\OrbTrainer\bin\Release\net10.0"); [void][IO.Directory]::CreateDirectory("$res\tools\dotnet")
Copy-Item "$root\src\OrbTrainer\bin\Release\net10.0\OrbTrainer.dll" "$res\src\OrbTrainer\bin\Release\net10.0"
Copy-Item "$root\tools\deadworks" "$res\tools\deadworks" -Recurse
# What draws the words in the game: the file of the Deadworks launcher on this PC, unchanged (version 9). Its two scripts are GPL 3, so their license and source go along.
. "$PSScriptRoot\common.ps1"
$hud = "$(Find-Deadlock)\game\citadel\deadworks_mods\pak01_dir.vpk"
if ((Get-FileHash $hud).Hash -ne 'D688BA6850C8DB4FBE1D9ED36FEC56580EA8F831EC32F59FED9B1E0640242C76') { throw 'The Deadworks launcher has a newer add-on. Try it in the game, update docs\release and this number.' }
[void][IO.Directory]::CreateDirectory("$res\tools\deadworks-client"); Copy-Item $hud "$res\tools\deadworks-client"; Copy-Item "$root\docs\release\deadworks-client\*" "$res\tools\deadworks-client"
# The server only needs the .NET runtime, not the SDK.
foreach ($p in 'dotnet.exe', 'LICENSE.txt', 'ThirdPartyNotices.txt', 'host') { Copy-Item "$root\tools\dotnet\$p" "$res\tools\dotnet" -Recurse }
[void][IO.Directory]::CreateDirectory("$res\tools\dotnet\shared"); Copy-Item "$root\tools\dotnet\shared\Microsoft.NETCore.App" "$res\tools\dotnet\shared" -Recurse
Copy-Item "$root\docs\release\*.txt" $dir
if (Test-Path $zip) { Remove-Item $zip }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($dir, $zip, 'Optimal', $true)
"$zip  $([Math]::Round((Get-Item $zip).Length / 1MB)) MB"
