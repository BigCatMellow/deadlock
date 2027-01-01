# Checks that the player's own settings always come back: after STOP, a crash, a locked file, another tool. About half a minute.
# Everything happens in a temporary folder with a stand-in game. Never touches the real Deadlock and never opens it.
param([string]$Case)
$root = Split-Path $PSScriptRoot
if (-not $Case) {
  $jobs = foreach ($n in 'stop', 'crash', 'normal', 'gap', 'othertool', 'locked', 'again') { Start-Job -Name $n { param($f, $n) powershell -NoProfile -ExecutionPolicy Bypass -File $f -Case $n 2>&1 | ForEach-Object { "$_" } } -ArgumentList $PSCommandPath, $n }
  [void]($jobs | Wait-Job -Timeout 100)
  $bad = 0
  foreach ($j in $jobs) { $out = @(Receive-Job $j); $out; if (-not ($out -match '^DONE') -or $out -match '^FAIL') { $bad++; if (-not ($out -match '^DONE')) { "FAIL  $($j.Name): did not finish" } } }
  $jobs | Remove-Job -Force
  "$bad failure(s)"; exit $bad
}
$ErrorActionPreference = 'Stop'
. "$root\scripts\common.ps1"; . "$root\scripts\client.ps1"
function Check($name, $ok) { if ($ok) { "PASS  ${Case}: $name" } else { "FAIL  ${Case}: $name" } }
function Wait-Until([scriptblock]$Ready, [int]$Seconds = 20) { $w = [Diagnostics.Stopwatch]::StartNew(); while (-not (& $Ready)) { if ($w.Elapsed.TotalSeconds -ge $Seconds) { return $false }; Start-Sleep -Milliseconds 200 }; $true }
# A space and brackets, as people do have those in folder names.
$t = Join-Path ([IO.Path]::GetTempPath()) "practice recovery [$Case] $PID"; $c = "$t\citadel"; $st = "$t\state"; $gi = "$c\gameinfo.gi"; $game = "practicegame$Case$PID"
[void][IO.Directory]::CreateDirectory($c); [IO.File]::Copy("$env:SystemRoot\System32\ping.exe", "$t\$game.exe")
$mine = "`"GameInfo`"`r`n{`r`n`tFileSystem`r`n`t{`r`n`t`tSearchPaths`r`n`t`t{`r`n`t`t`tGame`tcitadel/addons`r`n`t`t`tGame`tcitadel`r`n`t`t}`r`n`t}`r`n}`r`n"
[IO.File]::WriteAllText($gi, $mine)
function Get-Now { try { [IO.File]::ReadAllText($gi) } catch { '' } }
function Get-Helpers { @(Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains('recover.ps1') -and $_.CommandLine.Contains($t) }) }
# The practice window. $Wait: seconds between the swap and the game.
[IO.File]::WriteAllText("$t\practice.ps1", @'
param($Scripts, $C, $St, $Game, $Exe, [int]$Wait, [switch]$End)
. "$Scripts\common.ps1"; . "$Scripts\client.ps1"
$open = Start-Client $C $St @('citadel/practice_maps') { [IO.File]::WriteAllText("$St\launched", 'x'); Start-Sleep $Wait; Start-Process $Exe '-n 90 127.0.0.1' -WindowStyle Hidden } $Game
[IO.File]::WriteAllText("$St\open", "$open")
while (Get-Process $Game -ErrorAction SilentlyContinue) { Start-Sleep -Milliseconds 300 }
if ($End) { Start-Sleep 3; [IO.File]::WriteAllText("$St\before-end", "$(Test-Path -LiteralPath "$St\gameinfo.before")"); [void](Restore-GameInfo $C $St) } else { Start-Sleep 90 }
'@)
# Started by node in the same way as the app does it (app\main.js), so a STOP is the same STOP.
[IO.File]::WriteAllText("$t\app.js", @'
const { spawn } = require('child_process'), fs = require('fs'), [, , ps, file, st, ...rest] = process.argv;
const p = spawn(ps, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file, ...rest], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
p.stdout.resume(); p.stderr.on('data', d => fs.appendFileSync(st + '/../errors.txt', d)); p.on('close', () => { fs.writeFileSync(st + '/closed', 'x'); process.exit(); });
setInterval(() => { if (fs.existsSync(st + '/stop')) p.kill(); }, 100);
'@)
function Start-Practice([int]$Wait = 0, [string]$More = '') {
  [void][IO.Directory]::CreateDirectory($st); foreach ($f in 'launched', 'open', 'stop', 'closed') { [IO.File]::Delete("$st\$f") }
  $ps = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
  Start-Process node ("`"$t\app.js`" `"$ps`" `"$t\practice.ps1`" `"$st`" -Scripts `"$root\scripts`" -C `"$c`" -St `"$st`" -Game $game -Exe `"$t\$game.exe`" -Wait $Wait $More") -WindowStyle Hidden -PassThru
}
function Stop-Practice { [IO.File]::WriteAllText("$st\stop", 'x'); Check 'the app knows at once that the practice stopped' (Wait-Until { [IO.File]::Exists("$st\closed") } 4) }
function Close-Game { Get-Process $game -ErrorAction SilentlyContinue | Stop-Process -Force }
function Test-Back { Check 'the settings are back exactly, nothing is left over' (Wait-Until { (Get-Now) -ceq $mine -and -not (Test-Path -LiteralPath "$st\gameinfo.before") -and -not (Test-Path -LiteralPath "$st\gameinfo.session") }); Check 'the helper stops by itself' (Wait-Until { -not (Get-Helpers) } 12) }
$app = $null
try {
  $app = Start-Practice $(if ($Case -eq 'gap') { 6 } else { 0 }) $(if ($Case -eq 'normal') { '-End' } else { '' })
  if ($Case -eq 'gap') {
    Check 'the practice starts' (Wait-Until { [IO.File]::Exists("$st\launched") })
    Check 'the app does not put the settings back while the game is still opening' (-not (Restore-GameInfo $c $st 1) -and (Get-Now) -match 'practice_maps')
    Stop-Practice; Test-Back
  } else {
    Check 'the game opens with the practice settings' ((Wait-Until { [IO.File]::Exists("$st\open") }) -and (Get-Now) -match 'practice_maps')
    Check 'one helper is waiting' (@(Get-Helpers).Count -eq 1)
  }
  if ($Case -eq 'stop') {
    $hold = [IO.File]::Open($gi, 'Open', 'Read', 'Read'); Stop-Practice; Start-Sleep 3
    Check 'while the game is open nothing changes' ((Get-Now) -match 'practice_maps' -and (Test-Path -LiteralPath "$st\gameinfo.before"))
    $hold.Close(); Close-Game; Test-Back
  }
  if ($Case -eq 'crash') { Stop-Process -Id $app.Id -Force; Start-Sleep 2; Check 'the helper outlives the app' (@(Get-Helpers).Count -eq 1); Close-Game; Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains("$t\practice.ps1") } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Test-Back }
  if ($Case -eq 'normal') { Close-Game; Check 'the practice itself puts them back, so it can tell the player' ((Wait-Until { [IO.File]::Exists("$st\before-end") }) -and [IO.File]::ReadAllText("$st\before-end") -eq 'True'); Test-Back }
  if ($Case -eq 'othertool') {
    Stop-Practice; [IO.File]::WriteAllText($gi, 'other tool'); Close-Game
    Check 'the helper stops by itself' (Wait-Until { -not (Get-Helpers) })
    $k = @([IO.Directory]::GetFiles($st, 'gameinfo.kept-*')); Check 'a change by another tool is left alone, the old settings are kept' ((Get-Now) -eq 'other tool' -and $k.Count -eq 1 -and [IO.File]::ReadAllText($k[0]) -ceq $mine)
  }
  if ($Case -eq 'locked') {
    $hold = [IO.File]::Open($gi, 'Open', 'Read', 'Read'); Stop-Practice; Close-Game; Start-Sleep 8
    Check 'a file that stays locked keeps its backup' ((Test-Path -LiteralPath "$st\gameinfo.before") -and @(Get-Helpers).Count -eq 1)
    $hold.Close(); Test-Back
  }
  if ($Case -eq 'again') {
    $old = (Get-Helpers)[0].ProcessId; Stop-Practice; Close-Game; $app = Start-Practice
    Check 'a new practice starts right after' ((Wait-Until { [IO.File]::Exists("$st\open") }) -and (Get-Now) -match 'practice_maps')
    Check 'only the new helper is left, and it leaves the new practice alone' ((Wait-Until { $h = @(Get-Helpers); $h.Count -eq 1 -and $h[0].ProcessId -ne $old } 12) -and (Get-Now) -match 'practice_maps')
    Stop-Practice; Close-Game; Test-Back
  }
} finally {
  Close-Game; if ($app -and -not $app.HasExited) { Stop-Process -Id $app.Id -Force -ErrorAction SilentlyContinue }
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Contains($t) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  if ([IO.File]::Exists("$t\errors.txt")) { "FAIL  ${Case}: " + [IO.File]::ReadAllText("$t\errors.txt") }
  Start-Sleep -Milliseconds 500; Remove-Item -LiteralPath $t -Recurse -Force -ErrorAction SilentlyContinue
}
"DONE $Case"
