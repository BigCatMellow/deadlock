# Downloads the newest Deadworks release and rebuilds the trainer against it.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$rel = Invoke-RestMethod 'https://api.github.com/repos/Deadworks-net/deadworks/releases/latest'
$asset = $rel.assets | Where-Object name -like 'deadworks-*.zip' | Select-Object -First 1
if (-not $asset) { throw 'The latest Deadworks release has no download.' }
$new = "$root\tools\deadworks-new"
if (Test-Path $new) { Remove-Item $new -Recurse -Force }
Invoke-WebRequest $asset.browser_download_url -OutFile "$root\tools\deadworks.zip" -UseBasicParsing
Expand-Archive "$root\tools\deadworks.zip" $new
Remove-Item "$root\tools\deadworks.zip"
if (-not (Test-Path "$new\game\bin\win64\deadworks.exe")) { throw 'The download does not look right. Nothing was changed.' }
if (Test-Path "$root\tools\deadworks") { Remove-Item "$root\tools\deadworks" -Recurse -Force }
Rename-Item $new deadworks
$env:DOTNET_CLI_TELEMETRY_OPTOUT = 1
& "$root\tools\dotnet\dotnet.exe" build "$root\src\OrbTrainer" -c Release --nologo -v quiet
if ($LASTEXITCODE) { throw 'The trainer no longer builds against the new Deadworks.' }
& "$PSScriptRoot\setup-server.ps1"
"Updated to Deadworks $($rel.tag_name)."
