# Bots play every drill with real button presses, each on its own server at the same time. About a minute.
param([switch]$NoBuild, [string[]]$Only = @('doors', 'nonstop', 'coachleft', 'coachhigh', 'coachearly', 'coachnone', 'coachcamera', 'rival', 'aim', 'parry', 'fakes', 'combo', 'wave', 'wavehard', 'waveright', 'wavemiddle', 'wavehide', 'waveclose', 'waveagain', 'save', 'savehard', 'warm', 'djoin', 'duel', 'dodge', 'trick', 'fight', 'escape', 'escapehard', 'tour', 'farm', 'push', 'urn', 'stay', 'team', 'back', 'chase', 'hold', 'missing', 'items', 'boss', 'ride', 'switch', 'room', 'maps', 'start'))
$Only = $Only -split ','
$root = Split-Path $PSScriptRoot
$tmp = Join-Path ([IO.Path]::GetTempPath()) 'orb-trainer-tests'; [void](New-Item $tmp -ItemType Directory -Force)
if (-not $NoBuild) {
  & "$root\tools\dotnet\dotnet.exe" build "$root\src\OrbTrainer" -c Release --nologo -v quiet; if ($LASTEXITCODE) { exit 1 }
  & "$root\scripts\setup-server.ps1" | Out-Null
}
# name, port, mode, self test, hero, extra settings, stop when, speed
$all = @(
  @('doors', 27211, 'pop', 'drill', 'Haze', @{}, 'round over', 2), @('rival', 27212, 'pop', 'drill', 'Haze', @{ PRACTICE_ORBS = 'green'; PRACTICE_RIVAL = 'medium' }, 'round over', 2),
  @('nonstop', 27257, 'pop', 'drill', 'Haze', @{ PRACTICE_ORBS = 'green'; PRACTICE_RIVAL = 'easy'; PRACTICE_DOORS = 'Nonstop' }, 'TEST nonstop [4-9]0 orbs', 2),
  @('coachleft', 27240, 'pop', 'drill', 'Haze', @{ ORB_COACH = 'left' }, 'round over', 3), @('coachhigh', 27241, 'pop', 'drill', 'Haze', @{ ORB_COACH = 'high' }, 'round over', 3),
  @('coachearly', 27242, 'pop', 'drill', 'Haze', @{ ORB_COACH = 'early' }, 'round over', 3), @('coachnone', 27243, 'pop', 'drill', 'Haze', @{ ORB_COACH = 'none' }, 'round over', 3),
  @('coachcamera', 27244, 'pop', 'drill', 'Haze', @{ ORB_COACH = 'camera' }, 'round over', 3),
  @('aim', 27213, 'aim', 'drill', 'Haze', @{}, 'round over', 3), @('parry', 27214, 'parry', 'drill', 'Haze', @{}, 'round over', 2),
  @('fakes', 27209, 'parry', 'drill', 'Haze', @{ PRACTICE_FAKES = 'on' }, 'round over', 2),
  @('wave', 27219, 'wave', 'drill', 'Haze', @{}, 'TEST waves 10 ', 3), @('wavehard', 27220, 'wave', 'drill', 'Haze', @{ PRACTICE_RIVAL = 'hard' }, 'TEST waves 10 ', 3),
  @('waveright', 27235, 'wave', 'drill', 'Haze', @{ ORB_WAVE_LANE = '1' }, 'TEST waves 10 ', 3), @('wavemiddle', 27236, 'wave', 'drill', 'Haze', @{ ORB_WAVE_LANE = '2' }, 'TEST waves 10 ', 3),
  @('wavehide', 27237, 'wave', 'drill', 'Haze', @{ ORB_WAVE_SPOT = 'hide' }, 'TEST waves 8 ', 3), @('waveclose', 27238, 'wave', 'drill', 'Haze', @{ ORB_WAVE_SPOT = 'close' }, 'TEST waves 8 ', 3), @('waveagain', 27239, 'wave', 'drill', 'Haze', @{ ORB_WAVE_SPOT = 'again' }, 'TEST again after the middle', 3),
  @('save', 27245, 'save', 'drill', 'Haze', @{}, 'TEST save step 4', 6), @('savehard', 27246, 'save', 'drill', 'Haze', @{ ORB_SAVE_STEP = '4' }, 'round over', 3),
  @('combo', 27215, 'combo', 'drill', 'Haze', @{}, 'round over', 2), @('warm', 27216, 'warm', 'drill', 'Haze', @{}, 'warm-up done', 5),
  @('djoin', 27217, 'parry', 'drilljoin', 'Lash', @{}, 'TEST joined', 3), @('duel', 27218, 'duel', 'bot', 'Haze,Left', @{}, 'nothing', 10),
  @('dodge', 27221, 'dodge', 'drill', 'Haze', @{}, 'round over', 3), @('trick', 27222, 'trick', 'drill', 'Haze', @{}, 'round over', 3), @('fight', 27223, 'fight', 'drill', 'Haze', @{}, 'round over', 3),
  @('escape', 27224, 'escape', 'drill', 'Haze', @{}, 'round over', 5), @('escapehard', 27225, 'escape', 'drill', 'Haze', @{ PRACTICE_RIVAL = 'hard' }, 'round over', 5), @('tour', 27226, 'tour', 'drill', 'Haze', @{}, 'round over', 6),
  @('farm', 27227, 'farm', 'drill', 'Haze', @{}, 'round over', 6), @('push', 27228, 'push', 'drill', 'Haze', @{}, 'round over', 9), @('urn', 27229, 'urn', 'drill', 'Haze', @{}, 'round over', 8),
  @('stay', 27247, 'stay', 'drill', 'Haze', @{}, 'round over', 5), @('team', 27248, 'team', 'drill', 'Haze', @{}, 'round over', 7), @('back', 27249, 'back', 'drill', 'Haze', @{}, 'round over', 6), @('chase', 27250, 'chase', 'drill', 'Haze', @{}, 'round over', 4), @('hold', 27251, 'hold', 'drill', 'Haze', @{}, 'round over', 5), @('missing', 27252, 'missing', 'drill', 'Haze', @{}, 'round over', 5), @('items', 27253, 'items', 'drill', 'Haze', @{}, 'round over', 4), @('boss', 27254, 'boss', 'drill', 'Haze', @{}, 'round over', 6),
  @('ride', 27255, 'ride', 'drill', 'Haze', @{}, 'round over', 5),
  @('looks', 27256, 'looks', 'drill', 'Haze', @{}, 'TEST looks round 1', 2),
  @('switch', 27230, 'pop', 'drillswitch', 'Haze', @{}, 'switch done', 8),
  @('room', 27231, 'room', 'drillroom', 'Haze', @{}, 'room done', 6), @('maps', 27232, 'room', 'drillmaps', 'Haze', @{}, 'trips done', 5))
$jobs = foreach ($m in $all | Where-Object { $_[0] -in $Only }) {
  $n = $m[0]; Remove-Item "$tmp\$n-progress.csv", "$tmp\$n-school.txt", "$tmp\$n-school.txt.ghost" -ErrorAction SilentlyContinue
  Set-Content "$tmp\$n-hero.txt" $m[4] -NoNewline
  if ($n -eq 'doors') { Set-Content "$tmp\$n-progress.csv" '2026-01-01 10:00:00,pop,10.00,old round' }
  Start-Job { param($r, $t, $m) $n = $m[0]; $env:PRACTICE_MODE = $m[2]; $env:ORB_SELFTEST = $m[3]; $env:ORB_CHOICE_FILE = "$t\$n-hero.txt"; $env:PRACTICE_PROGRESS_FILE = "$t\$n-progress.csv"; $env:PRACTICE_SCHOOL_FILE = "$t\$n-school.txt"
    foreach ($k in $m[5].Keys) { Set-Item "env:$k" $m[5][$k] }
    "$n $(& "$r\tests\run-server.ps1" -Seconds 60 -Port $m[1] -Log "$t\$n.log" -Extra "+sv_cheats 1 +host_timescale $($m[7])" -Until $m[6])" } -ArgumentList $root, $tmp, $m
}
# The player's own start script, only without the game. The other tests start the server their own way.
if ('start' -in $Only) { $start = foreach ($m in 'room', 'aim') { Start-Job { param($r, $m) $env:PRACTICE_MODE = $m; $env:ORB_SELFTEST = ''; "$m $(& "$r\scripts\start.ps1" -NoGame -StopAfter 1 -Port $(if ($m -eq 'room') { 27233 } else { 27234 }) *>&1)" } -ArgumentList $root, $m; Start-Sleep 12 } }
$jobs | Wait-Job | Receive-Job
$script:bad = 0
function Check($name, $ok) { if ($ok) { "PASS  $name" } else { "FAIL  $name"; $script:bad++ } }
function Log($n) { @(Get-Content "$tmp\$n.log" -ErrorAction SilentlyContinue | Where-Object { $_ -match '\[(Drills|School|OrbTrainer)\]' } | ForEach-Object { $_ -replace '.*\[(Drills|School|OrbTrainer)\] ', '' }) }
function Over($n) { $l = Log $n | Where-Object { $_ -match '^round over' } | Select-Object -First 1; if ($l) { "      $l" | Out-Host }; "$l" }
if ('start' -in $Only) { $o = @($start | Wait-Job | Receive-Job); Check 'start: the real start script gets the server ready' (@($o -match 'Ready in \d+ seconds').Count -eq 2)
  Check 'start: the game commands the drills use are allowed' ((Get-Content "$root\scripts\start.ps1" -Raw) -match '\+sv_cheats 1 \+map') }
if ('doors' -in $Only) {
  $l = Log doors; $o = Over doors; $orbs = @($l -cmatch '^TEST orb'); $me = @($orbs -match ' me ')
  "      $($orbs.Count) orbs, $($me.Count) hit, height when hit or gone $((($orbs | ForEach-Object { [int]($_ -replace '.*height ', '') }) | Measure-Object -Minimum -Maximum | ForEach-Object { "$($_.Minimum) to $($_.Maximum)" }))"
  Check 'doors: orbs come up, both colours, and can be hit' ($orbs.Count -ge 20 -and $me.Count -ge 12 -and @($me -match 'team 2').Count -and @($me -match 'team 3').Count)
  Check 'doors: an orb left alone counts as missed' ([bool]($orbs -match 'nobody'))
  Check 'doors: the result is saved and compared with last time' ($o -match 'Better than usual' -and @(Get-Content "$tmp\doors-progress.csv").Count -eq 2)
}
foreach ($n in @('coachleft', 'Left', 'shooting left of it'), @('coachhigh', 'High', 'shooting over it'), @('coachearly', 'Early', 'shooting too early'), @('coachnone', 'NoShot', 'not shooting')) { if ($n[0] -in $Only) {
  $l = Log $n[0]; $o = Over $n[0]; $m = @($l -match '^TEST miss'); $right = @($m -match "^TEST miss $($n[1]) ").Count
  Check "$($n[0]): the coach names the mistake ($right of $($m.Count))" ($m.Count -ge 8 -and $right -ge 0.8 * $m.Count -and $o -match "Most misses: $($n[2])")
} }
if ('coachcamera' -in $Only) {
  $l = Log coachcamera; $null = Over coachcamera; $off = @($l -match '^TEST hit off' | ForEach-Object { [int]($_ -replace '.*off ', '') })
  Check "coachcamera: the crosshair is read from the player's camera ($($off.Count) hits, $(($off | Measure-Object -Maximum).Maximum) off at most)" ($off.Count -ge 5 -and ($off | Measure-Object -Maximum).Maximum -le 5)
}
if ('nonstop' -in $Only) {
  $l = Log nonstop; $last = "$(@($l -match '^TEST nonstop')[-1])"; "      $last"; $saved = @(Get-Content "$tmp\nonstop-progress.csv" -ErrorAction SilentlyContinue)
  Check 'nonstop: orbs keep coming past the end of a round, you hit some, and no round ends it' ($last -match 'orbs: Hit [1-9]' -and -not ($l -match '^round over|WARNING'))
  $over = @($l -match '^TEST lit' | ForEach-Object { [int]($_ -replace '.*wall ', '') } | Measure-Object -Minimum -Maximum)[0]; Check "nonstop: every orb is above the wall when it lights up ($($over.Minimum) to $($over.Maximum), $($over.Count) orbs)" ($over.Count -ge 30 -and $over.Minimum -ge 12)
  Check 'nonstop: one line, under its own name' ($saved.Count -eq 1 -and $saved[0] -match ',popfreeeasy,')
}
if ('rival' -in $Only) {
  $l = Log rival; $o = Over rival
  Check 'doors, green only: the rival gets some and so do you' ($o -match 'Hit [1-9]' -and $o -match 'Rival got [1-9]')
  Check 'doors, green only: an orange one counts as wrong' ($o -match '[1-9]\d* wrong colour' -and $l -match 'orb team 3 Denied me')
  Check 'doors, green only: the rival leaves orange alone' (-not ($l -match 'orb team 3 \w+ rival'))
}
if ('aim' -in $Only) { $o = Over aim; $m = [regex]::Match($o, '(\d+) percent hit, (\d+) percent of hits to the head, (\d+) down'); Check 'aim: hits, misses, headshots and targets are counted' ($m.Success -and [int]$m.Groups[1].Value -in 10..95 -and [int]$m.Groups[2].Value -in 3..90 -and [int]$m.Groups[3].Value -gt 2) }
if ('parry' -in $Only) {
  $l = Log parry; $o = Over parry; $l -match 'TEST punch' | ForEach-Object { "      $_" }
  Check 'parry: ten punches, good parries count' ($o -match '(\d+) of 10 parried' -and [int]$Matches[1] -in 4..9)
  Check 'parry: too early is said, and that punch lands' ([bool]($l -match 'early: You parried too early'))
}
$won = @{}
foreach ($n in 'wave', 'wavehard', 'waveright', 'wavemiddle') { if ($n -in $Only) {
  $l = Log $n; $w = @($l -match '^TEST waves'); if ($w) { "      $($w[-1])" }
  $m = [regex]::Match("$($w | Select-Object -Last 1)", 'Shot (\d+) of (\d+) green, denied (\d+) of (\d+) orange'); $c = 1..4 | ForEach-Object { [int]$m.Groups[$_].Value }
  # Both sides hold each other: soldiers from both, all the time, and never a crowd.
  $crowd = @($w | Select-Object -Skip 1 | Where-Object { $_ -match 'mine (\d+).* theirs (\d+)' -and ([int]$Matches[1] -lt 1 -or [int]$Matches[1] -gt 16 -or [int]$Matches[2] -lt 1 -or [int]$Matches[2] -gt 16) })
  Check "$n`: waves keep coming for both sides, and meet below the stairs" ($w.Count -ge 8 -and -not $crowd.Count -and "$($w[-1])" -match 'mine \d+ front (\d+)' -and [int]$Matches[1] -in 300..1700)
  Check "$n`: green and orange orbs come up, and can be shot and denied" ($c[0] -ge 2 -and $c[2] -ge 3 -and $c[1] + $c[3] -ge 15)
  $theirs = @($l -match '^TEST orb team 3'); $won[$n] = @($theirs -match 'rival').Count / [Math]::Max(1, $theirs.Count)
  Check "$n`: saved while you play" ((Get-Content "$tmp\$n-progress.csv" -ErrorAction SilentlyContinue) -match ',wave,\d')
} }
if ('wave' -in $Only) {
  $l = Log wave; $w = "$(@($l -match '^TEST waves')[-1])"
  Check 'wave: a good place gives clear shots, and a miss there is said to be too slow' ($w -match 'clear shot at (\d+) of (\d+)' -and [int]$Matches[1] -ge 0.7 * [int]$Matches[2] -and $l -match 'TEST why Slow' -and $l -match 'light GOOD SPOT')
  Check 'wave: the rival goes after somebody who stands still' ($w -match 'aimed ([\d.]+) s' -and [double]$Matches[1] -gt 15)
}
if ('wavehide' -in $Only) {
  $l = Log wavehide; $w = "$(@($l -match '^TEST waves')[-1])"; $y = @($l -match '^TEST why')
  Check 'wavehide: behind a wall no orb is a clear shot, and the wall is named' ($w -match 'clear shot at (\d+) of (\d+)' -and [int]$Matches[2] -ge 8 -and [int]$Matches[1] -le 0.2 * [int]$Matches[2] -and @($y -match 'Wall').Count -ge 0.8 * $y.Count)
  Check 'wavehide: the light says you can''t see, never that it is good' ($l -match "light YOU CAN'T SEE" -and -not ($l -match '^TEST waves [1-5] .*light GOOD SPOT')) # later the fight can move past the wall, and then you do see it
}
if ('waveagain' -in $Only) { $a = @((Log waveagain) -match '^TEST again'); $a | ForEach-Object { "      $_" }
  Check 'waveagain: starting over goes on to the next lane, with you in it' ("$($a | ForEach-Object { ($_ -split ' ')[4] })" -eq 'left right middle' -and -not ($a | Where-Object { [int]([regex]::Match($_, 'me (\d+)').Groups[1].Value) -notin 700..1600 })) }
if ('waveclose' -in $Only) { $l = Log waveclose; Check 'waveclose: near the Guardian the light says danger, and it really hurts' ($l -match 'light DANGER: TOO CLOSE' -and $l -match 'TEST guardian hits' -and $l -match 'downs [1-9]') }
if ($won.ContainsKey('wave') -and $won.ContainsKey('wavehard')) { Check "wave: the hard rival gets more of its orbs ($([int](100 * $won.wavehard))%) than the easy one ($([int](100 * $won.wave))%)" ($won.wavehard -gt $won.wave) }
if ('save' -in $Only) {
  $l = Log save; $o = @($l -match '^round over'); $o | ForEach-Object { "      $_" }
  $l -match '^TEST save step' | ForEach-Object { "      $_" }
  $clips = @($l -match '^TEST clip' | ForEach-Object { [int]($_ -split ' ')[2] } | Select-Object -Unique)
  Check "save: the bullets left are read from the gun ($($clips.Count) different counts)" ($clips.Count -ge 5 -and ($clips | Measure-Object -Maximum).Maximum -le 100)
  Check 'save: four steps, and HARDER goes to the next one' ((@($l -match '^TEST step \d go' | ForEach-Object { ($_ -split ' ')[2] }) -join ' ') -eq '1 2 3 4')
  Check 'save: orange orbs come up in every step, also without a rival' (@($o -match 'of [1-9]\d* orange').Count -ge 3)
  Check 'save: without a rival you lose no green ones' (-not ($o[0..1] | Where-Object { $_ -notmatch 'Kept (\d+) of \1 green' }))
  Check 'save: running dry when an orb comes up is noticed' ([bool]($l -match '^TEST save step \d full \d+ empty [1-9]'))
  Check 'save: few soldiers in the first step' (-not ($l[0..($l.IndexOf("$($l -match '^TEST step 2 go')"))] -match '^TEST waves \d+ mine (\d+)' | Where-Object { $_ -match 'mine (\d+).*theirs (\d+)' -and [Math]::Max([int]$Matches[1], [int]$Matches[2]) -gt 4 }))
  Check 'save: it says when to reload' ([bool]($l -match "word 'RELOAD'"))
  Check 'save: every step has its own line in the progress' (((Get-Content "$tmp\save-progress.csv" | ForEach-Object { ($_ -split ',')[1] }) -join ' ') -match '^save1 save2 save3')
}
if ('savehard' -in $Only) { $l = Log savehard; $o = Over savehard
  Check 'savehard: no words at all in the last step' (-not ($l -match "^TEST clip.*word '[A-Z0-9]"))
  Check 'savehard: the rival takes some of your green ones' ($o -match 'Kept (\d+) of (\d+) green' -and [int]$Matches[1] -lt [int]$Matches[2]) }
if ('fakes' -in $Only) {
  $l = Log fakes; $o = Over fakes; $l -match 'TEST punch' | ForEach-Object { "      $_" }
  $n = @{}; foreach ($k in 'parried', 'ignored', 'fooled', 'tricked', 'hit', 'early') { $n[$k] = @($l -match "TEST punch \d+ $k`:").Count }
  Check 'fakes: three pure fakes that never land, five real punches parried' ($n.ignored + $n.fooled -eq 3 -and $n.parried -ge 5 -and $n.hit + $n.early -eq 0)
  Check 'fakes: the second punch beats a parry of the first, or is parried by waiting' ($n.tricked + $n.parried -eq 7)
  Check 'fakes: saved on its own line' ((Get-Content "$tmp\fakes-progress.csv") -match ',fakes,.*fooled')
}
if ('combo' -in $Only) { $l = Log combo; $o = Over combo; Check 'combo: five in a row is a round' ($o -match 'Haze: [\d.]+ s on average'); Check 'combo: a wrong ability starts it over' ([bool]($l -match 'TEST wrong')) }
if ('warm' -in $Only) {
  $l = Log warm; $w = $l -match 'warm-up done' | Select-Object -First 1; "      $w"
  Check 'warm-up: all four parts, one after the other' ($w -match 'Doors.*\| Aim.*\| Parry.*\| Run: [\d.]+ s')
  Check 'warm-up: every part is saved' (((Get-Content "$tmp\warm-progress.csv" | ForEach-Object { ($_ -split ',')[1] }) -join ' ') -eq 'pop aim parry run run')
  $gap = @($l | Select-String 'TEST gap (\S+) at light \d+, ghost (-?\d+) away'); $far = @($gap | ForEach-Object { [int]$_.Matches[0].Groups[2].Value } | Measure-Object -Maximum -Minimum)[0]
  Check 'ghost: your best run runs along on the second lap, and is saved' ($gap.Count -ge 5 -and $far.Minimum -ge 0 -and $far.Maximum -lt 150 -and (Test-Path "$tmp\warm-school.txt.ghost"))
  Check 'warm-up: the best time of the run is kept' ((Get-Content "$tmp\warm-school.txt" -Raw -ErrorAction SilentlyContinue) -match '^0,\d')
}
if ('djoin' -in $Only) { $j = "$((Log djoin) -match 'TEST joined' | Select-Object -First 1)"; "      $j"; Check 'drills: you join as your hero, in place, with all abilities, and it names the move' ($j -match 'joined Lash team 2 off by (\d+) unlocked 4 keys When it winds up, parry\.' -and [int]$Matches[1] -lt 600) }
if ('duel' -in $Only) {
  $r = @((Log duel) -match 'TEST orbs='); $last = "$($r[-1])"; "      $($last -replace ' popped.*', '')"
  Check '1v1: just the two of you, and fights are counted' ($last -match 'kills=(\d+) deaths=(\d+)' -and [int]$Matches[1] + [int]$Matches[2] -gt 0 -and $last -match 'mine=1 enemy=1')
  Check '1v1: the session is one line in your progress' (@(Get-Content "$tmp\duel-progress.csv" -ErrorAction SilentlyContinue).Count -eq 1)
}
if ('dodge' -in $Only) {
  $l = Log dodge; $o = Over dodge; $d = @($l -match 'TEST dodge'); $d | ForEach-Object { "      $_" }
  Check 'dodge: ten turns, some dodged and some hit' ($d.Count -eq 10 -and @($d -match ' dodged ').Count -ge 4 -and @($d -match ' hit ').Count -ge 2)
}
if ('trick' -in $Only) {
  $l = Log trick; $o = Over trick; $n = @{}; foreach ($k in 'landed', 'parried', 'wasted') { $n[$k] = @($l -match "TEST trick $k").Count }
  Check 'trick: fakes fool it, plain punches get parried, and it adds up' ($n.landed -ge 3 -and $n.parried -ge 2 -and $n.wasted -ge 3 -and $o -match "$($n.landed) heavy punches landed, $($n.parried) parried")
}
if ('fight' -in $Only) {
  $l = Log fight; $o = Over fight; $c = @($l -match 'TEST choice'); $c | ForEach-Object { "      $_" }
  Check 'fight: ten choices, right, wrong and too slow are told apart' ($c.Count -eq 10 -and @($c -match 'Good choice').Count -eq 7 -and @($c -match 'Not this time').Count -eq 2 -and @($c -match 'Too slow').Count -eq 1)
  Check 'fight: the reason fits the answer' (-not ($c | Where-Object { ($_ -match 'sum -') -ne ($_ -cmatch ' Run: ') }))
}
foreach ($n in 'escape', 'escapehard') { if ($n -in $Only) {
  $l = Log $n; $o = Over $n; $e = @($l -match 'TEST escape'); $e | ForEach-Object { "      $_" }
  Check "$n`: six tries, and standing still gets you caught" ($e.Count -eq 6 -and $e[3] -match 'caught')
  if ($n -eq 'escape') { Check 'escape: you can get home' (@($e -match ' away ').Count -ge 2) }
} }
if ('tour' -in $Only) { $l = Log tour; $o = Over tour; $p = @($l -match 'TEST place'); $p | ForEach-Object { "      $_" }; Check 'map: eight places, with and without help' ($p.Count -eq 8 -and @($p -match 'Found it').Count -ge 1 -and @($p -match 'with help').Count -ge 1) }
if ('farm' -in $Only) { $l = Log farm; $o = Over farm; $paid = @($l -match 'TEST paid'); $sum = ($paid | ForEach-Object { [int]($_ -replace '.*paid (\d+).*', '$1') } | Measure-Object -Sum).Sum; "      paid $($paid.Count) times, $(($paid | ForEach-Object { $_ -replace '.*\d ', '' } | Group-Object | ForEach-Object { "$($_.Name) $($_.Count)" }) -join ', ')"; Check 'farm: creeps and boxes pay, and it adds up' ($sum -gt 200 -and $o -match " $sum souls" -and $paid -match 'NeutralTrooperKill' -and @($paid -notmatch 'NeutralTrooperKill').Count) }
if ('push' -in $Only) { $l = Log push; $o = Over push; $l -match 'TEST push' | ForEach-Object { "      $_" }; Check 'push: going in alone is warned about, and the Guardian can be taken' ($l -match 'push alone' -and $l -match 'push guardian') }
if ('urn' -in $Only) { $l = Log urn; $o = Over urn; $l -match 'TEST urn' | ForEach-Object { "      $_" }; Check 'urn: comes down again each time, also if you start over with it in your hands' ($l -match 'starts over' -and @($l -match 'picked up').Count -eq 3 -and $o -match 'of 2'); Check 'urn: can be delivered' ([bool]($l -cmatch 'TEST urn \d delivered')) }
if ('stay' -in $Only -or 'boss' -in $Only) { foreach ($n in 'stay', 'boss' | Where-Object { $_ -in $Only }) {
  $l = Log $n; $o = Over $n; $l -match "TEST $n" | ForEach-Object { "      $_" }
  Check "$n`: six turns, you can take it and get out, and you can leave a bad one" (@($l -match "TEST $n \d ").Count -eq 6 -and $l -match 'GOT IT AND GOT OUT' -and $l -match 'GOOD, YOU LEFT')
} }
if ('boss' -in $Only) { $l = Log boss; Check 'boss: it really dies, a heavy punch takes a crystal, and forgetting them is wrong' ($l -match 'crystal [1-3] of 3' -and $l -match 'YOU LEFT THE CRYSTALS' -and $l -match 'crystal stolen' -and (Select-String "$tmp\boss.log" -Pattern 'pop TOO LIGHT' -Quiet)); Check 'boss: it comes back, and the bonus never adds up' (@($l -match 'taken at').Count -ge 2 -and -not ($l -match 'boss bonus \d+ ([4-9]|\d\d)')) }
if ('team' -in $Only) { $l = Log team; $o = Over team; $l -match 'TEST team' | ForEach-Object { "      $_" }; Check 'team: six fights, won, and left when there are too many' (@($l -match 'TEST team \d ').Count -eq 6 -and $l -match 'YOU WON' -and $l -match 'GOOD, YOU LEFT') }
if ('back' -in $Only) { $l = Log back; $o = Over back; $l -match 'TEST back' | ForEach-Object { "      $_" }; Check 'back: on time and late are told apart, and camps pay' ($o -match 'On time for [2-4] of 5 waves, [1-9]\d+ souls' -and $l -match 'late 1' -and $l -match 'back paid \d+ (?!.*LaneTrooper)') }
if ('chase' -in $Only) { $l = Log chase; $o = Over chase; $l -match 'TEST chase' | ForEach-Object { "      $_" }; Check 'chase: eight turns: kill, let go and too deep' (@($l -match 'TEST chase \d ').Count -eq 8 -and $l -match 'GOT THEM' -and $l -match 'YOU LET GO' -and $l -match 'TOO DEEP') }
if ('hold' -in $Only) { $l = Log hold; $o = Over hold; Check 'hold: they really push, and you can keep it' ($o -match '^round over: hold \d' -and $o -match ' ([1-9]\d?)( percent|%) of your' -and $o -match ' [1-9]\d* soldiers') }
if ('ride' -in $Only) { $l = Log ride; $o = Over ride; $l -match 'TEST ride' | ForEach-Object { "      $_" }; Check 'ride: you can grab it, drop at the light, and walking is told apart' (@($l -match 'TEST ride \d ').Count -eq 6 -and @($l -match 'RIGHT ON THE SPOT').Count -ge 3 -and $l -match 'ON FOOT') }
if ('missing' -in $Only) { $l = Log missing; $o = Over missing; $l -match 'TEST missing \d' | ForEach-Object { "      $_" }; Check 'missing: safe at home, caught up front, and sometimes they come back' (@($l -match 'TEST missing \d ').Count -eq 6 -and $l -match 'right SAFE' -and $l -match 'FROM THE SIDE' -and @($l -match 'TEST missing Gone').Count -eq 7) }
if ('items' -in $Only) { $l = Log items; $o = Over items; $l -match 'TEST items (hit|\d)' | ForEach-Object { "      $_" }; Check 'items: right, wrong and too late, for all four' (@($l -match 'TEST items \d+ ').Count -eq 12 -and $l -match 'BETTER: ' -and $l -match 'TOO LATE' -and @('HEALING NOVA', 'METAL SKIN', 'COLD FRONT', 'ETHEREAL SHIFT' | Where-Object { $l -match "YES: $_" }).Count -eq 4); Check 'items: Abrams really charges' ([bool]($l -match 'hit by citadel_ability_bull_charge')) }
if ('looks' -in $Only) { $p = @(Get-Content "$tmp\looks.log" | Where-Object { $_ -match '\[PlayHud\]' }); Check 'looks: every place is shown, and it goes round' ((Log looks) -match 'looks round 1' -and [bool]($p -match 'board 5 cards, 13 cues, 11 pops') -and @($p -match 'tags ').Count -ge 21 -and @($p -match '\] pop ').Count -ge 11 -and @($p -match 'card ').Count -ge 5 -and @($p -match 'word ').Count -ge 8) }
if ('switch' -in $Only) {
  $s = @((Log switch) -match 'TEST switch \w+ \w+ live'); $s | ForEach-Object { "      $_" }
  Check 'switching: every practice starts after another one, and bots don''t pile up' ($s.Count -eq 24 -and @($s -match ' Go ').Count -eq 24 -and -not ($s | Where-Object { [regex]::Match($_, 'bots (\d+)').Groups[1].Value -as [int] -ne ([int][regex]::Match($_, 'players (\d+)').Groups[1].Value - 1) }))
}
if ('room' -in $Only) {
  $l = Log room; $s = @($l -match 'TEST room .* started '); $s | ForEach-Object { "      $_" }; $h = "$($l -match 'TEST room hero now')"; "      $h"
  $want = 'pop wave save aim dodge parry trick combo fight escape tour farm push urn stay team back chase hold missing items boss ride pop'
  Check 'room: every light starts its own practice' ((($s | ForEach-Object { [regex]::Match($_, 'started (\w+)').Groups[1].Value }) -join ' ') -eq $want -and $s[-1] -match 'mode warm')
  Check 'room: holding reload works every time' (-not ($l -match 'room key did nothing'))
  $pics = @($l | Where-Object { $_ -match 'TEST picture (\S+)' } | ForEach-Object { [regex]::Match($_, 'TEST picture (\S+)').Groups[1].Value } | Select-Object -Unique)
  Check "room: every picture has its file ($($pics.Count) seen)" ($pics.Count -gt 40 -and -not ($pics | Where-Object { -not (Test-Path "$root\assets\client\panorama\layout\orbtrainer\$_.vxml_c") }))
  Check 'room: every hero and shop item has a picture file' (-not ((Get-Content "$root\assets\heroes.csv" | Where-Object { $_ } | ForEach-Object { "hero_$($_.Split(',')[0].ToLower())" }) + (Get-ChildItem "$root\assets\items\*.png").BaseName | Where-Object { -not (Test-Path "$root\assets\client\panorama\layout\orbtrainer\$_.vxml_c") }))
  Check 'room: every light can be walked to' (-not ($l -match 'can''t reach')); $l -match 'can''t reach' | ForEach-Object { "      $_" }
  Check 'room: hero doors have their picture' ([bool]($l -match 'TEST heroes doors 16 of 16 pictures 16 of 16 blue 8 first <46, 150, 18\d> solid None .*last <46, 150, 18\d> solid None'))
  Check 'room: the shopping quiz counts and is saved' (@($l -match 'TEST shop \d+ right').Count -eq 7 -and @($l -match 'TEST shop \d+ wrong').Count -eq 3 -and (Get-Content "$tmp\room-progress.csv") -match ',shop,70.00,7 of 10 right')
  Check 'room: you can change your hero, and no bots are left behind' ($h -match 'now Bebop, bots 0' -and (Get-Content "$tmp\room-hero.txt" -Raw) -match '^Bebop,')
}
if ('maps' -in $Only) {
  $t = @((Log maps) -match 'TEST trip in'); $t | ForEach-Object { "      $($_ -replace ' signs.*')" }
  $room = @($t -match 'in room '); $lane = @($t -match 'in lane '); $duel = @($t -match 'in duel '); $move = @($t -match 'in move ')
  Check 'room: to the lane, 1v1 and movement school and back, each time clean' ((($t | ForEach-Object { [regex]::Match($_, 'in (\w+)').Groups[1].Value }) -join ' ') -eq 'room lane room duel room move room lane move duel room' -and
    @($lane -match 'players 4 .*bot match true waves true').Count -eq 2 -and @($duel -match 'players 2 .*bot match true waves true').Count -eq 2 -and @($lane + $duel -match 'troopers [1-9]').Count -ge 3 -and
    @($move -match 'players 1 .*troopers 0 .*bot match true waves false').Count -eq 2 -and @($room -match 'players 1 .*troopers 0 .*bot match false waves false off \d{1,2} lights 7').Count -eq 5)
  # A player's game can't follow a map load: it ends up on the home screen. The one load is before anybody is in.
  Check 'room: the map is never loaded again on the way' (@(Select-String "$tmp\maps.log" -Pattern 'Host activate: Changelevel').Count -eq 1 -and -not (Select-String "$root\src\OrbTrainer\*.cs" -Pattern 'ChangeMap' | Where-Object { $_.Path -notmatch 'Drills.cs' }))
  Check 'room: a fresh hero each time, and all twelve towers unhurt' (@($t -match 'hero Haze hp [1-9]\d* souls [67]\d\d ').Count -eq 11 -and @($t -match 'towers 12 ').Count -eq 11)
  Check 'room: a full-size open door for each, that you can run through' (@($t -match 'doors 7 of 7 pictures 7 of 7 blue 4 first <46, 150, 18\d> solid None').Count -eq 5)
  Check 'room: the names stand up straight, face you and sit over their lights' (@($t -match 'signs 7 of 7').Count -eq 5)
}
$Only = @($Only -ne 'start') # that one has no log
# The screens: every round has a goal before it, short words during it, and one thing to do after it.
$pages = @{}; foreach ($n in $Only) { $pages[$n] = @(Get-Content "$tmp\$n.log" -ErrorAction SilentlyContinue | Where-Object { $_ -match '\[PlayHud\]' } | ForEach-Object { $_ -replace '.*\[PlayHud\] ', '' }) }
$rounds = @($Only | Where-Object { $_ -notmatch '^(wave|room|maps|switch|djoin|duel)' })
foreach ($n in $rounds) { $pages[$n] -match '^after' | Select-Object -First 1 | ForEach-Object { "      $n $_" } }
$none = @($rounds | Where-Object { -not ($pages[$_] -match '^before \S') -or -not ($pages[$_] -match '^page During') -or -not ($pages[$_] -match '^after \S') })
$none = @($none | Where-Object { $_ -notin 'looks', 'nonstop' }) # they never end, so they have no result
Check "screens: before, during and after every round ($($rounds.Count) practices) $none" (-not $none.Count)
$words = @($pages.Values | ForEach-Object { $_ } | Where-Object { $_ -match '^word ' } | ForEach-Object { $_.Substring(5) } | Select-Object -Unique)
Check "screens: what to do now is short ($($words.Count) different: $(($words | Select-Object -First 60) -join ', '))" (-not ($words | Where-Object { $_.Length -gt 26 }))
$cards = @($pages.Values | ForEach-Object { $_ } | Where-Object { $_ -match '^card ' } | ForEach-Object { $_.Substring(5) } | Select-Object -Unique)
$wide = @($cards | Where-Object { $c = $_ -split ' \| '; $c[0].Length -gt 20 -or $c[1].Length -gt 24 })
Check "screens: the card's title and line fit ($($cards.Count) different) $($wide -join '; ')" ($cards.Count -and -not $wide.Count)
$pops = @($pages.Values | ForEach-Object { $_ } | Where-Object { $_ -match '^pop ' } | ForEach-Object { $_.Substring(4) } | Select-Object -Unique)
Check "screens: what went wrong is short ($($pops -join ', '))" (-not ($pops | Where-Object { $_.Length -gt 16 }))
Check 'drills: no warnings or errors' (-not ($Only | Where-Object { Select-String "$tmp\$_.log" -Pattern '\] WARNING|Exception|could not' -Quiet }))
$Only | ForEach-Object { Select-String "$tmp\$_.log" -Pattern '\] WARNING|Exception|could not' | Select-Object -First 3 | ForEach-Object { "      $($_.Filename): $($_.Line)" } }
exit $script:bad
