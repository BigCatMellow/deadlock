# Boots two real servers side by side (about a minute) and checks the trainer's behaviour.
$root = Split-Path $PSScriptRoot
$tmp = Join-Path ([IO.Path]::GetTempPath()) 'orb-trainer-tests'; [void](New-Item $tmp -ItemType Directory -Force)
& "$root\tools\dotnet\dotnet.exe" build "$root\src\OrbTrainer" -c Release --nologo -v quiet; if ($LASTEXITCODE) { exit 1 }
& "$root\scripts\setup-server.ps1" | Out-Null
Set-Content "$tmp\bot.txt" 'Inferno,Left' -NoNewline; Set-Content "$tmp\join.txt" 'Wraith,Middle' -NoNewline
$jobs = foreach ($m in @(@('bot', 27167), @('join', 27168))) {
  Start-Job { param($r, $t, $mode, $port) $env:ORB_SELFTEST = $mode; $env:ORB_CHOICE_FILE = "$t\$mode.txt"
    & "$r\tests\run-server.ps1" -Seconds 60 -Port $port -Log "$t\$mode.log" -Extra '+sv_cheats 1 +host_timescale 10' } -ArgumentList $root, $tmp, $m[0], $m[1]
}
# The movement school runs next to them, on its own servers.
$school = Start-Job { param($r) & "$r\tests\school-tests.ps1" -NoBuild; "SCHOOLBAD $LASTEXITCODE" } -ArgumentList $root
$jobs | Wait-Job | Receive-Job
$script:bad = 0
function Check($name, $ok) { if ($ok) { "PASS  $name" } else { "FAIL  $name"; $script:bad++ } }
$lines = @(Select-String "$tmp\bot.log" -Pattern 'TEST orbs=(\d+) denies=(\d+) denied=(\d+) claims=(\d+) gameDenies=(\d+) .*clock=(\d+) .*mine=(\d+) enemy=(\d+) troopers=(\d+)v(\d+) .*guardians=(\S+)')
Check 'lane produced readings' ($lines.Count -ge 5)
if ($lines.Count) {
  $g = $lines[-1].Matches[0].Groups; $n = 1..10 | ForEach-Object { [int]$g[$_].Value }
  "      last reading: orbs $($n[0]), denies $($n[1]), denied $($n[2]), game clock $($n[5])s"
  Check 'denies match the game''s own count' ($n[1] -eq $n[4])
  Check 'every orb claimed is an orb or a deny, never both' ($n[0] + $n[1] -eq $n[3])
  Check 'all three counters moved' ($n[0] -gt 0 -and $n[1] -gt 0 -and $n[2] -gt 0)
  Check 'still 2v2' ($n[6] -eq 2 -and $n[7] -eq 2)
  $late = $lines | Select-Object -Last 8 | ForEach-Object { [int]$_.Matches[0].Groups[9].Value + [int]$_.Matches[0].Groups[10].Value }
  Check 'waves still coming at the end' (($late | Measure-Object -Sum).Sum -gt 0)
  Check 'guardians undamaged' ($g[11].Value -eq '5500/5500')
}
# The game's own debug lines say how every orb ended. Ours must agree, orb by orb.
foreach ($m in 'bot', 'join') {
  $game = @{}; $ours = @{}; $word = @{ CLAIM_SECURE = 'Secured'; CLAIM_DENY = 'Denied'; EXPIRE = 'Popped' }
  foreach ($h in Select-String "$tmp\$m.log" -Pattern 'ORB (\d+) - (CLAIM_SECURE|CLAIM_DENY|EXPIRE)(?: by (\d+))?', 'TEST ORB (\d+) (\w+) by (-?\d+)') {
    $g = $h.Matches[0].Groups; $id = $g[1].Value
    if ($h.Line -match 'TEST ORB') { $ours[$id] += @("$($g[2].Value) $($g[3].Value)") }
    else { $game[$id] += @("$($word[$g[2].Value]) $(if ($g[3].Success) { $g[3].Value } else { '-1' })") }
  }
  $n = 0; $gameSaid = @(); $weSaid = @()
  foreach ($id in $game.Keys) { for ($i = 0; $i -lt $game[$id].Count; $i++) { $n++; $o = "$(@($ours[$id])[$i])"; if ($game[$id][$i] -ne $o) { $gameSaid += $game[$id][$i]; $weSaid += $o } } }
  # Two orbs that end in the same instant can be told apart wrongly. The counts are right then, so only what is left over is wrong.
  $left = [Collections.Generic.List[string]]$weSaid; $wrong = 0; foreach ($x in $gameSaid) { if (-not $left.Remove($x)) { $wrong++ } }
  $mixed = $gameSaid.Count - $wrong
  "      $m`: $n orbs, $mixed mixed up in a tie, $wrong labelled differently from the game"
  Check "how every orb ended matches the game ($m)" ($n -ge 20 -and $wrong -le 1 -and $mixed -le 4) # the very last orb can be cut off by the end of the test
}
if ($lines.Count -and $lines[-1].Line -match 'popped=(\d+) mate=(\d+) missed=(\d+)\+(\d+) percent=(\d+) speed=(\S+)') {
  "      popped $($Matches[1]), teammate $($Matches[2]), missed $($Matches[3]) shot + $($Matches[4]) popped, denied $($Matches[5])%, speed $($Matches[6])s"
  Check 'the new counters moved' ([int]$Matches[1] -gt 0 -and [int]$Matches[3] + [int]$Matches[4] -gt 0)
  Check 'speed is believable' ([double]$Matches[6] -ge 0 -and [double]$Matches[6] -lt 1.2)
} else { Check 'the new counters are reported' $false }
Check 'a hero swapped to Haze while joining is put right' ([bool](Select-String "$tmp\join.log" -Pattern 'TEST swapped to Haze' -Quiet) -and (Select-String "$tmp\join.log" -Pattern '\[Hero\] playing (\w+)' | Select-Object -Last 1).Matches.Groups[1].Value -eq 'Wraith')
Check 'player joins with the picked hero' ([bool](Select-String "$tmp\join.log" -Pattern 'mine=2 enemy=2 .*hero=Wraith hp=[1-9]' -Quiet))
function InLane($log, $lane, $lo, $hi) { # each hero's median position, since heroes also go home to heal or respawn
  $r = @(Select-String $log -Pattern "lane=$lane at=\[([^\]]*)\]" | Where-Object { ($_.Matches[0].Groups[1].Value -split ' ').Count -eq 4 })
  if ($r.Count -lt 3) { return $false }
  # Only while they are out in the lanes: on the way back from base (far from the river) they can be anywhere.
  $mid = foreach ($i in 0..3) {
    $x = @($r | ForEach-Object { ,(($_.Matches[0].Groups[1].Value -split ' ')[$i] -split ':') } | Where-Object { [Math]::Abs([int]$_[1]) -lt 4500 } | ForEach-Object { [int]$_[0] } | Sort-Object)
    if ($x.Count -lt 2) { [int]::MaxValue } else { $x[[int][Math]::Floor($x.Count / 2)] }
  }
  "      $lane lane, usual x of each hero: $($mid -join ', ')" | Out-Host
  $waves = @($r | Where-Object { $_.Line -match 'troopers=[1-9]\d*v[1-9]' })
  -not ($mid | Where-Object { $_ -lt $lo -or $_ -gt $hi }) -and $waves.Count -gt 0
}
Check 'picked left lane: everyone and the waves are there' (InLane "$tmp\bot.log" 'Left' -9999 -5000)
Check 'changing to the right lane works mid-game' (InLane "$tmp\join.log" 'Right' 5000 9999)
Check 'the lane change is remembered' ((Get-Content "$tmp\join.txt" -Raw) -eq 'Wraith,Right')
Check 'picker returns what was clicked' ((& "$root\scripts\picker.ps1" -Snapshot "$tmp\picker.png" -TestPick 'Orion,Left') -eq 'lane|Orion,Left')
Check 'bots leave when the player does' ([bool](Select-String "$tmp\join.log" -Pattern 'after leaving: players=0 bots=0 slot=-1' -Quiet))
Check 'no plugin warnings or errors' (-not (Select-String "$tmp\*.log" -Pattern '\[OrbTrainer\] WARNING|Exception' -Quiet))
& "$PSScriptRoot\client-tests.ps1"; $script:bad += $LASTEXITCODE
$out = @($school | Wait-Job | Receive-Job); $out | Where-Object { $_ -notmatch '^SCHOOLBAD' }
if ("$($out[-1])" -match '^SCHOOLBAD (\d+)$') { $script:bad += [int]$Matches[1] } else { 'FAIL  the movement school tests did not finish'; $script:bad++ }
exit $script:bad
