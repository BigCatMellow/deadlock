# Checks the launcher's file handling on a made-up game folder. Never touches the real one, never opens Deadlock.
$root = Split-Path $PSScriptRoot; . "$root\scripts\common.ps1"; . "$root\scripts\client.ps1"
$script:bad = 0
function Check($name, $ok) { if ($ok) { "PASS  $name" } else { "FAIL  $name"; $script:bad++ } }
$t = Join-Path ([IO.Path]::GetTempPath()) "practice-client-$PID"; $c = "$t\citadel"; $st = "$t\state"; [void](mkdir "$c\addons" -Force)
$real = [IO.File]::ReadAllText("$(Find-Deadlock)\game\citadel\gameinfo.gi"); $gi = "$c\gameinfo.gi"
$dmm = Get-GameInfoWith $real @('citadel/addons'); [IO.File]::WriteAllText($gi, $dmm)
$me = (Get-Process -Id $PID).ProcessName
$ok = Start-Client $c $st @('citadel/practice_maps') { $script:seen = [IO.File]::ReadAllText($gi) } $me
Check 'the game starts with only the add-on it needs' ($ok -and $seen -match 'Game\s+citadel/practice_maps' -and $seen -notmatch 'citadel/addons')
# Deadlock keeps the file locked while it runs.
$lock = [IO.File]::Open($gi, 'Open', 'Read', 'Read'); $early = Restore-GameInfo $c $st 1; $lock.Close()
Check 'while the game holds the file, the backup is kept' (-not $early -and (Test-Path "$st\gameinfo.before"))
$late = Restore-GameInfo $c $st
Check 'the settings file is put back exactly' ($late -and -not (Test-Path "$st\gameinfo.before") -and [IO.File]::ReadAllText($gi) -eq $dmm)
Check 'nothing else in the settings file differs' (($seen -replace '(?s)SearchPaths\s*\{.*?\n[ \t]*\}', '') -eq ($real -replace '(?s)SearchPaths\s*\{.*?\n[ \t]*\}', ''))
try { Start-Client $c $st @('citadel/x') { throw 'boom' } $me } catch { }
Check 'put back even if the launch fails' ([IO.File]::ReadAllText($gi) -eq $dmm)
Check 'a game that never opens is reported' (-not (Start-Client $c $st @('citadel/x') { } 'no-such-game' 1))
[void](Start-Client $c $st @('citadel/x') { [IO.File]::WriteAllText($gi, 'other tool') } $me)
[void](Restore-GameInfo $c $st)
Check 'a change by another tool is left alone, and the backup is kept' ([IO.File]::ReadAllText($gi) -eq 'other tool' -and $script:kept -and [IO.File]::ReadAllText($script:kept) -eq $dmm)
$ErrorActionPreference = 'Continue'; $in = "$t\Deadlock"; [void](mkdir "$in\game\Practice\scripts" -Force); Copy-Item "$root\scripts\setup-server.ps1", "$root\scripts\common.ps1" "$in\game\Practice\scripts"
$said = try { & "$in\game\Practice\scripts\setup-server.ps1" -Deadlock $in } catch { "$_" }
Check 'inside the Deadlock folder it refuses to copy itself' ("$said" -match 'inside the Deadlock folder' -and -not (Test-Path "$in\game\Practice\server"))
$dl = "$t\common\Deadlock"; $next = "$t\common\Deadlock Practice Server\game"
Check 'on the drive of Deadlock the server stays in the app folder' ((Get-ServerGame "$t\App" $dl) -eq "$t\App\server\game")
Check 'on another drive the server goes next to Deadlock' ((Get-ServerGame 'Q:\App' $dl) -eq $next)
function New-FakeServer($at) { [void](mkdir "$at\bin\win64" -Force); Set-Content "$at\bin\win64\deadworks.exe" x }
New-FakeServer "$t\App\server\game"; Set-Content "$t\App\server\last-mode.txt" lane; New-FakeServer $next
Remove-OldServer "$t\App\server\game" $next; Remove-OldServer $next $next
Check 'an old server goes, the choices and the server in use stay' (-not (Test-Path "$t\App\server\game") -and (Test-Path "$t\App\server\last-mode.txt") -and (Test-Path "$next\bin\win64\deadworks.exe"))
New-FakeServer "$t\else\game"; [void](mkdir "$t\B\server\game" -Force); Remove-OldServer "$t\else\game" $next; Remove-OldServer "$t\B\server\game" $next
Check 'a folder that is not ours is never removed' ((Test-Path "$t\else\game\bin\win64\deadworks.exe") -and (Test-Path "$t\B\server\game"))
Remove-OldServer $next "$t\App\server\game"
Check 'no empty folder is left next to Deadlock' (-not (Test-Path (Split-Path $next)))
[IO.File]::WriteAllText($gi, $dmm); $ours = Get-GameInfoWith $dmm @('citadel/x'); [void](mkdir $st -Force)
[IO.File]::WriteAllText("$st\gameinfo.before", $dmm); [IO.File]::WriteAllText("$st\gameinfo.ours", $ours); [IO.File]::WriteAllText($gi, $ours)
[void](Restore-GameInfo $c $st)
Check 'an interrupted run is cleaned up next time' ([IO.File]::ReadAllText($gi) -eq $dmm)
[IO.File]::WriteAllText("$c\addons\5_pak03_dir.vpk", 'one'); [IO.File]::WriteAllText("$c\addons\5_pak03_000.vpk", 'two'); [IO.File]::WriteAllText("$c\addons\5_pak04_dir.vpk", 'x')
Set-PracticeMap $c "$c\addons\5_pak03_dir.vpk"
Check 'only the chosen map is mounted, all its parts' (((Get-ChildItem "$c\practice_maps").Name -join ' ') -eq 'pak01_000.vpk pak01_dir.vpk')
Set-PracticeMap $c "$c\addons\5_pak04_dir.vpk"
Check 'the previous map is swapped out' (((Get-ChildItem "$c\practice_maps").Name -join ' ') -eq 'pak01_dir.vpk' -and (Get-Content "$c\practice_maps\pak01_dir.vpk" -Raw) -eq 'x')
Check 'the mod manager''s own files stay put' ((Get-ChildItem "$c\addons").Count -eq 3)
Set-StartList $c @(Get-MapList 'jump_school' $true)
Check 'the list loads the map twice with a pause, cheats stay on' ((Get-Content "$c\practice_maps\cfg\practice_run.cfg") -join '|' -eq 'sleep 10000|map jump_school|sleep 10000|map jump_school')
Check 'cheats go off again for maps that do not need them' ((@(Get-MapList 'x' $false 20) -join '|') -eq 'sleep 10000|map x|sleep 20000|map x|sleep 3000|sv_cheats 0')
Set-PracticeMap $c $null
Set-DoorPictures $c "$root\assets\client\panorama"; Set-Content "$c\practice_maps\panorama\old.txt" x; Set-DoorPictures $c "$root\assets\client\panorama"
$samples = (Get-ChildItem "$c\practice_maps\panorama\images\orbpopup" -File | Sort-Object Name).BaseName
Check 'only door layouts and the three Looks samples are installed, old files go' ((Test-Path "$c\practice_maps\panorama\layout\orbtrainer\aim.vxml_c") -and ($samples -join ',' -eq 'disc_original,disc_repacked,reload_plain') -and -not (Test-Path "$c\practice_maps\panorama\images\orbtrainer") -and -not (Test-Path "$c\practice_maps\panorama\old.txt"))
Check 'the orb lane mounts no map' (-not (Get-ChildItem "$c\practice_maps\*.vpk"))
$since = (Get-Date).AddSeconds(-5); $log = "$t\console.log"; $hold = [IO.File]::Open($log, 'Create', 'Write', 'ReadWrite'); $sw = New-Object IO.StreamWriter $hold; $sw.WriteLine('Loading map "a"'); $sw.Flush()
$one = Wait-ForLog $log $since 'Loading map "a"' 2 2; $sw.WriteLine('Loading map "a"'); $sw.Flush(); $two = Wait-ForLog $log $since 'Loading map "a"' 2 5; $sw.Close()
Check 'reads the log while the game writes it, counts both loads' (-not $one -and $two)
Check 'an old log does not count' (-not (Wait-ForLog $log (Get-Date).AddMinutes(1) 'Loading' 1 1))
$maps = @([pscustomobject]@{ Map = 'my_map'; Title = 'My Map'; Image = $null })
Check 'picker: choosing a map' ((& "$root\scripts\picker.ps1" -Snapshot "$t\a.png" -Maps $maps -Mode my_map) -eq 'my_map|')
Check 'picker: a map that is gone falls back to the lane' ((& "$root\scripts\picker.ps1" -Snapshot "$t\b.png" -Mode gone) -eq 'lane|Haze,Middle')
Check 'picker: the menu leads out of the progress page' ((& "$root\scripts\picker.ps1" -Snapshot "$t\k.png" -Mode aim -ShowProgress -TestClick move) -eq 'move|Haze,Middle')
Check 'picker: every practice has a line of text, a scene and a drawing' ((& { $src = Get-Content "$root\scripts\picker.ps1" -Raw; $ids = [regex]::Matches([regex]::Match($src, '(?s)\$ours = \[ordered\]@\{(.*?)\}').Groups[1].Value, "(\w+) = '") | ForEach-Object { $_.Groups[1].Value }
  foreach ($part in 'what', 'scenes') { $b = [regex]::Match($src, "(?s)\`$$part = @\{(.*?)\}").Groups[1].Value; $ids | Where-Object { $b -notmatch "\b$_ = '" } }
  foreach ($s in [regex]::Matches([regex]::Match($src, '\$scenes = @\{(.*?)\}').Groups[1].Value, "'(\w+)'")) { if (-not (Test-Path "$root\assets\ui\scene-$($s.Groups[1].Value).jpg")) { $s.Value } } }).Count -eq 0)
Check 'picker: movement school keeps the hero' ((& "$root\scripts\picker.ps1" -Snapshot "$t\c.png" -Maps $maps -Mode move -TestPick 'Orion,Left') -eq 'move|Orion,Left')
Check 'picker: the new modes keep how good they are' ((& "$root\scripts\picker.ps1" -Snapshot "$t\n.png" -Mode hold -Orbs 'All,Hard') -eq 'hold|Haze,Middle|All,Hard')
Check 'picker: the doors keep orb colour and rival' ((& "$root\scripts\picker.ps1" -Snapshot "$t\d.png" -Mode pop -Orbs 'Green,Hard') -eq 'pop|Haze,Middle|Green,Hard')
Check 'picker: endless waves always has a rival' ((& "$root\scripts\picker.ps1" -Snapshot "$t\g.png" -Mode wave) -eq 'wave|Haze,Middle|All,Easy')
Check 'picker: parry remembers the fakes' ((& "$root\scripts\picker.ps1" -Snapshot "$t\h.png" -Mode parry -Fakes on) -eq 'parry|Haze,Middle|on' -and (& "$root\scripts\picker.ps1" -Snapshot "$t\h.png" -Mode parry) -eq 'parry|Haze,Middle|off')
Check 'picker: dodge remembers who attacks, escape and urn have a level' ((& "$root\scripts\picker.ps1" -Snapshot "$t\i.png" -Mode dodge -Enemy Bebop) -eq 'dodge|Haze,Middle|Bebop' -and (& "$root\scripts\picker.ps1" -Snapshot "$t\i.png" -Mode escape) -eq 'escape|Haze,Middle|All,Easy' -and (& "$root\scripts\picker.ps1" -Snapshot "$t\i.png" -Mode urn -Orbs 'Green,Hard') -eq 'urn|Haze,Middle|Green,Hard')
$sp = "$t\shop.csv"; $done = & "$root\scripts\picker.ps1" -Snapshot "$t\j.png" -Mode shop -TestShop all -Progress $sp
Check 'shopping: ten questions, right and wrong counted and saved' ($done -eq 'shop 7 of 10' -and (Get-Content $sp) -match ',shop,70\.00,7 of 10 right')
. "$root\scripts\shop.ps1"; $rounds = @(1..30 | ForEach-Object { New-ShopRound })
Check 'shopping: always four different items, one of them right, none of the others good too' (-not ($rounds | Where-Object { $q = $_; @($q.Choices | Select-Object -Unique).Count -ne 4 -or $q.Item -notin $q.Choices -or @($q.Choices | Where-Object { $itemNames[$_] -in $q.Good }).Count }))
Check 'shopping: every item and hero has a picture and a reason' (-not ($questions | Where-Object { -not $itemWhy[$_.Item] -or -not (Test-Path "$root\assets\heroes\$($_.Hero).png") }) -and -not ($itemNames.Keys | Where-Object { -not (Test-Path "$root\assets\items\$_.png") }))
$d = (powershell -NoProfile -ExecutionPolicy Bypass -File "$root\scripts\app-data.ps1") | ConvertFrom-Json
Check 'app: every practice has a text, a scene and an icon, and is in the menu once' (-not ($d.practices | Where-Object { -not $_.own } | Where-Object { -not $_.text -or -not (Test-Path "$root\assets\ui\full-$($_.scene).jpg") -or -not (Test-Path "$root\assets\ui\nav-$($_.icon).png") -or @($d.groups.ids -eq $_.id).Count -ne 1 }))
Check 'app: every hero has a name plate, picture, backdrop, lettering and three voice lines' ($d.heroes.Count -ge 38 -and -not ($d.heroes | Where-Object { -not (Test-Path "$root\assets\hero-plates\$($_.id).jpg") -or -not (Test-Path "$root\assets\hero-art\$($_.id).webp") -or -not (Test-Path "$root\assets\hero-scene\$($_.id).webp") -or -not (Test-Path "$root\assets\hero-names\$($_.id).svg") -or @(Get-Item "$root\assets\hero-voice\$($_.id)-[123].mp3").Count -ne 3 }))
Check 'picker: every practice can be started' (-not ('room', 'warm', 'duel', 'aim', 'combo', 'trick', 'fight', 'tour', 'farm', 'push', 'back', 'items', 'ride', 'looks' | Where-Object { (& "$root\scripts\picker.ps1" -Snapshot "$t\e.png" -Mode $_) -ne "$_|Haze,Middle" }))
. "$root\scripts\progress.ps1"; $p = "$t\progress.csv"; $day = [datetime]'2026-05-10'
$none = @(Get-Progress "$t\nope.csv" $day)
Check 'progress: nothing yet' ($none.Count -eq 28 -and (Get-NextPractice $none).Reason -match "haven't tried")
Set-Content $p @('pop', 'aim', 'dodge', 'parry', 'fakes', 'trick', 'combo', 'fight', 'escape', 'tour', 'farm', 'wave', 'save1', 'push', 'urn', 'shop', 'run', 'lane', 'duel', 'stay', 'team', 'back', 'chase', 'hold', 'missing', 'items', 'boss', 'ride' | ForEach-Object { "2026-05-09 10:00:00,$_,50.00,old $_"; "2026-05-10 10:00:00,$_,$(if ($_ -eq 'parry') { 20 } elseif ($_ -eq 'aim') { '50.10' } else { 60 }).00,new $_".Replace('50.10.00', '50.10') })
$r = @(Get-Progress $p $day)
Check 'progress: better, worse and the same are told apart, less time is better' ((($r | ForEach-Object Trend) -join ' ') -eq 'better same better worse better better worse better better better better better better better better better worse better better better better better better better better better better better' -and $r[0].Words -eq 'new pop')
Check 'progress: the weakest comes next' ((Get-NextPractice $r).Id -eq 'parry')
Check 'progress: something left for days comes first' ((Get-NextPractice @(Get-Progress $p $day.AddDays(4))).Reason -match '4 days')
Add-Content $p '2026-05-10 11:00:00,pophard,20.00,hard one'
$hard = @(Get-Progress $p $day)[0]
Check 'progress: a harder rival is not compared with the easy one' ($hard.Words -eq 'hard one' -and $hard.Rounds -eq 1)
[void](& "$root\scripts\picker.ps1" -Snapshot "$t\f.png" -Progress $p -ShowProgress)
Check 'progress page draws' ((Get-Item "$t\f.png" -ErrorAction SilentlyContinue).Length -gt 3000)
Check 'picker draws without errors' ((Get-Item "$t\a.png", "$t\b.png" -ErrorAction SilentlyContinue | Where-Object Length -gt 3000).Count -eq 2)
Remove-Item $t -Recurse -Force
exit $script:bad
