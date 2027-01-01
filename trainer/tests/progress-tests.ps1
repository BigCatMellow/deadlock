# Checks that no round is ever lost, also when my-progress.csv is open in another program. A few seconds, no game.
# -Dotnet: another .NET SDK than the one setup puts in tools\dotnet.
param([string]$Dotnet = "$(Split-Path $PSScriptRoot)\tools\dotnet\dotnet.exe")
$t = Join-Path ([IO.Path]::GetTempPath()) "practice-progress-$PID"; [void][IO.Directory]::CreateDirectory($t)
[void][IO.Directory]::CreateDirectory("$t\tests\progress"); [void][IO.Directory]::CreateDirectory("$t\src\OrbTrainer")
Copy-Item "$PSScriptRoot\progress\*.cs", "$PSScriptRoot\progress\*.csproj" "$t\tests\progress"; Copy-Item "$(Split-Path $PSScriptRoot)\src\OrbTrainer\Progress.cs" "$t\src\OrbTrainer"
$env:PRACTICE_PROGRESS_FILE = "$t\my-progress.csv"; $env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'
& $Dotnet run --project "$t\tests\progress"; $bad = $LASTEXITCODE
Remove-Item $t -Recurse -Force -ErrorAction SilentlyContinue
exit $bad
