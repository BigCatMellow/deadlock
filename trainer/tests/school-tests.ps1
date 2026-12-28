# Bots go through the movement school with real button presses: one does every lesson, one does the timed run,
# and one starts out on a zipline, which must let go.
# About a minute. -NoBuild when run-tests.ps1 has just built everything.
param([switch]$NoBuild, [string[]]$Only = @('school', 'schoolpro', 'schoolrun', 'schoolzip', 'schooljoin', 'schooldemo', 'schooldemotwo'))
$root = Split-Path $PSScriptRoot
$tmp = Join-Path ([IO.Path]::GetTempPath()) 'orb-trainer-tests'; [void](New-Item $tmp -ItemType Directory -Force)
if (-not $NoBuild) {
  & "$root\tools\dotnet\dotnet.exe" build "$root\src\OrbTrainer" -c Release --nologo -v quiet; if ($LASTEXITCODE) { exit 1 }
  & "$root\scripts\setup-server.ps1" | Out-Null
}
$jobs = foreach ($m in @(@('school', 27191), @('schoolrun', 27192), @('schoolzip', 27193), @('schooljoin', 27194), @('schoolpro', 27195), @('schooldemo', 27196), @('schooldemotwo', 27197)) | Where-Object { $_[0] -in $Only }) {
  Remove-Item "$tmp\$($m[0]).txt" -ErrorAction SilentlyContinue
  Set-Content "$tmp\$($m[0])-hero.txt" 'Wraith,Left' -NoNewline
  if ($m[0] -eq 'schooljoin') { Set-Content "$tmp\schooljoin.txt" '4,0.00' -NoNewline } # was at lesson 5 last time
  Start-Job { param($r, $t, $mode, $port) $env:PRACTICE_MODE = 'move'; $env:ORB_SELFTEST = $mode; $env:ORB_CHOICE_FILE = "$t\$mode-hero.txt"; $env:PRACTICE_SCHOOL_FILE = "$t\$mode.txt"
    & "$r\tests\run-server.ps1" -Seconds $(if ($mode -eq 'schoolzip') { 45 } else { 60 }) -Port $port -Log "$t\$mode.log" -Extra '+sv_cheats 1 +host_timescale 3' -Until $(if ($mode -eq 'schoolzip') { 'TEST passed Dash ' } elseif ($mode -eq 'schooljoin') { 'TEST joined' } else { 'TEST finished' }) } -ArgumentList $root, $tmp, $m[0], $m[1]
}
$jobs | Wait-Job | Receive-Job
$script:bad = 0
function Check($name, $ok) { if ($ok) { "PASS  $name" } else { "FAIL  $name"; $script:bad++ } }
$log = Get-Content "$tmp\school.log", "$tmp\schoolpro.log" | Where-Object { $_ -match '\[School\]' } | ForEach-Object { $_ -replace '.*\[School\] ', '' }
foreach ($m in 'Dash', 'Slide', 'DashSlide', 'SlideJump', 'DashJump', 'DoubleJump', 'AirDash', 'WallJump', 'Climb', 'Chain', 'SlideHops', 'InstantAirDash', 'DownDash', 'LongDashJump', 'AirTurn', 'TwoWallJumps', 'FastClimb', 'ClimbSlide') {
  $l = $log | Where-Object { $_ -match "^TEST passed $m in (\d+) tries" } | Select-Object -First 1
  Check "lesson can be passed: $m $(if ($l) { "($($l -replace '.* in ', ''))" })" ([bool]$l)
}
Check 'a dash jump pressed too early says so' ([bool]($log -match 'missed: Too early'))
Check 'a dash jump pressed too late says so' ([bool]($log -match 'missed: Too late'))
# The timing bar must agree with the game: a try that works is green all the way.
$beats = @($log -match '^TEST beat ')
Check 'the timing bar says early and late when the game does' (($beats -match '^TEST beat DashJump try 1: Jump .* early') -and ($beats -match '^TEST beat DashJump try 2: Jump .* late') -and ($beats -match '^TEST beat InstantAirDash try 1: Dash .* late'))
foreach ($m in 'DashSlide', 'SlideJump', 'DashJump', 'Chain', 'SlideHops', 'InstantAirDash', 'DownDash', 'LongDashJump', 'AirTurn') {
  $late = @($beats -match "^TEST beat $m try [3-9]:")
  Check "the timing bar is green for a good $m" ($late.Count -ge 2 -and -not ($late -match 'early|late$'))
}
# The bot that shows the moves: two turns each, and it must really do the move every time.
$demo = foreach ($f in 'schooldemo', 'schooldemotwo') { Get-Content "$tmp\$f.log" | Where-Object { $_ -match 'TEST demo' } }; $doing = ''; $done = @{}
foreach ($l in $demo) { if ($l -match 'TEST demo did (\w+)') { if ($Matches[1] -eq $doing) { $done[$doing]++ } } elseif ($l -match 'TEST demo (\w+)') { $doing = $Matches[1]; $done[$doing] = 0 } }
Check "the bot shows every move right, twice ($($done.Count) moves)" ($done.Count -eq 18 -and -not ($done.Values | Where-Object { $_ -lt 2 }))
$done.GetEnumerator() | Where-Object Value -lt 2 | ForEach-Object { "      $($_.Key): $($_.Value)" }
Check 'the timing bar sees how long slide is held' ([bool]($log -match '^TEST bar Chain: Slide held (0\.[5-9]|1\.)'))
Check 'the timing bar calls no key wrong in a good try' (-not ($beats -match ' wrong$'))
Check 'the pro moves say what went wrong' (($log -match 'missed: The dash came') -and ($log -match 'missed: Good dash jump, but from the ground') -and ($log -match 'missed: Good turn, but'))
Check 'a down dash does not count as an air dash' (-not (($log -join '|') -match 'did DownDash\|TEST did AirDash|did AirDash\|TEST did DownDash'))
$runs = @(Select-String "$tmp\schoolrun.log" -Pattern 'TEST run ([\d.]+) best ([\d.]+)')
if ($runs) { "      just running the loop: $(($runs | ForEach-Object { $_.Matches[0].Groups[1].Value }) -join ' s, ') s" }
Check 'the timed run can be finished, and starts again by itself' ($runs.Count -ge 2)
$said = [double][regex]::Match((Get-Content "$root\src\OrbTrainer\MovementSchool.cs" -Raw), 'JustRunning = ([\d.]+)').Groups[1].Value
Check "just running takes what the panel says ($said s), so sprinting works" ($runs.Count -and [Math]::Abs([double]$runs[0].Matches[0].Groups[1].Value - $said) -lt 1.5)
Check 'the best time is saved' ((Get-Content "$tmp\schoolrun.txt" -Raw -ErrorAction SilentlyContinue) -match '^0,(?!0\.00)\d+\.\d+$')
$zip = Get-Content "$tmp\schoolzip.log" -ErrorAction SilentlyContinue | Where-Object { $_ -match '\[School\]' }
Check 'a hero that starts on a zipline still gets to the lesson' ([bool]($zip -match 'TEST passed Dash in [345] tries'))
$join = [regex]::Match((Get-Content "$tmp\schooljoin.log" -Raw -ErrorAction SilentlyContinue), 'TEST joined Wraith team 2 off by (\d+) lesson 1 players 1')
Check 'a player joins with the picked hero, alone, at the first lesson' ($join.Success -and [int]$join.Groups[1].Value -lt 60)
$joined = Get-Content "$tmp\schooljoin.log" -Raw -ErrorAction SilentlyContinue
Check 'the lessons name the move, not a key' ($joined -match 'keys Run and dash\. Run fast, then hold slide\.' -and $joined -cnotmatch 'TEST joined.*(SHIFT|CTRL|SPACE|MOUSE|[Pp]ress )')
Check 'no errors in the movement school' (-not (Select-String "$tmp\school*.log" -Pattern '\] WARNING|Exception|could not' -Quiet))
exit $script:bad
