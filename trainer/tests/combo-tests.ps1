# Every hero does its starter combo once, with real button presses. Run it after changing Combos.cs or after a game update. About a minute.
param([switch]$NoBuild, [int]$Parts = 5, [string]$As = 'drill', [int]$Speed = 4)
$root = Split-Path $PSScriptRoot
$tmp = Join-Path ([IO.Path]::GetTempPath()) 'orb-trainer-tests'; [void](New-Item $tmp -ItemType Directory -Force)
if (-not $NoBuild) {
  & "$root\tools\dotnet\dotnet.exe" build "$root\src\OrbTrainer" -c Release --nologo -v quiet; if ($LASTEXITCODE) { exit 1 }
  & "$root\scripts\setup-server.ps1" | Out-Null
}
$jobs = foreach ($i in 0..($Parts - 1)) {
  Set-Content "$tmp\heroes$i-hero.txt" 'Haze' -NoNewline
  Start-Job { param($r, $t, $i, $n, $as, $sp) $env:PRACTICE_MODE = 'combo'; $env:ORB_SELFTEST = $as; $env:ORB_HEROES = "$i,$n"; $env:ORB_CHOICE_FILE = "$t\heroes$i-hero.txt"
    [void](& "$r\tests\run-server.ps1" -Seconds 75 -Port (27221 + $i) -Log "$t\heroes$i.log" -Extra "+sv_cheats 1 +host_timescale $sp" -Until 'heroes finished') } -ArgumentList $root, $tmp, $i, $Parts, $As, $Speed
}
$jobs | Wait-Job | Receive-Job
$seen = 0..($Parts - 1) | ForEach-Object { Select-String "$tmp\heroes$_.log" -Pattern 'TEST (hero (\w+) .*|heroes finished)' } | ForEach-Object { $_.Matches[0].Groups[1].Value }
$bad = @($seen -match 'STUCK'); $ok = @($seen -match ' ok$'); $bad | ForEach-Object { "      $_" }
"      $($ok.Count) heroes did their combo: $(($ok -replace 'hero (\w+) ok', '$1') -join ' ')"
$fine = -not $bad.Count -and $ok.Count -ge 40 -and @($seen -match 'finished').Count -eq $Parts
"$(if ($fine) { 'PASS' } else { 'FAIL' })  every hero can do its starter combo"
exit [int](-not $fine)
