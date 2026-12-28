# Reads my-progress.csv, which the practice server writes: when,what,score,words. One line per round.
$practices = [ordered]@{ pop = 'Orb doors'; aim = 'Aim'; dodge = 'Dodge school'; parry = 'Parry'; fakes = 'Parry with fakes'; trick = 'Fake punches'; combo = 'Hero combos'; fight = 'Fight or run?'; escape = 'Escape'
  tour = 'Map tour'; farm = 'Farm route'; wave = 'Endless waves'; save = 'Save a bullet'; push = 'Pushing'; urn = 'Urn run'; shop = 'Shopping'; run = 'Timed run'; lane = 'Orb lane'; duel = '1v1 lane'
  stay = 'One more building?'; team = 'Team fight'; back = 'Back for the wave'; chase = 'Finish or let go?'; hold = 'Hold your Guardian'; missing = 'Who is missing?'; items = 'Use your items'; boss = 'Mid Boss: now?'; ride = 'Zipline' }

function Get-Progress([string]$File, [datetime]$Now = (Get-Date)) {
  $all = if ($File -and (Test-Path -LiteralPath $File)) { @(Import-Csv -LiteralPath $File -Header When, What, Score, Words) } else { @() }
  $us = [Globalization.CultureInfo]::InvariantCulture
  foreach ($id in $practices.Keys) {
    # Steps and harder rivals can't be compared with each other, so only the kind you did last.
    $saved = ($all | Where-Object What -match "^$id(free)?(\d|easy|medium|hard)?$" | Select-Object -Last 1).What; if (-not $saved) { $saved = $id }
    $mine = @($all | Where-Object { $_.What -eq $saved -and $_.Score -match '^-?[\d.]+$' -and $_.When -match '^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$' })
    $row = [pscustomobject]@{ Id = $id; Name = $practices[$id]; Rounds = $mine.Count; Words = 'Not tried yet.'; Trend = 'none'; Verdict = ''; Days = $null; Off = 0.0 }
    if ($mine.Count) {
      $last = $mine[-1]; $row.Words = $last.Words
      $row.Days = ($Now.Date - [datetime]::ParseExact($last.When, 'yyyy-MM-dd HH:mm:ss', $us).Date).Days
      $row.Verdict = 'First time. Do it again to compare.'
      if ($mine.Count -gt 1) {
        $before = @($mine[0..($mine.Count - 2)] | Select-Object -Last 10 | ForEach-Object { [double]::Parse($_.Score, $us) })
        $usual = ($before | Measure-Object -Average).Average; $gain = [double]::Parse($last.Score, $us) - $usual
        if ($id -in 'run', 'combo') { $gain = -$gain } # seconds: less is better
        $size = [Math]::Max([Math]::Abs($usual), 1); $row.Off = $gain / $size
        if ([Math]::Abs($gain) -lt 0.02 * $size) { $row.Trend = 'same'; $row.Verdict = 'Same as usual' }
        elseif ($gain -gt 0) { $row.Trend = 'better'; $row.Verdict = 'Better than usual' }
        else { $row.Trend = 'worse'; $row.Verdict = 'Below your usual' }
      }
    }
    $row
  }
}

# New things first, then what you have left alone for days, then what went worst last time.
function Get-NextPractice($Rows) {
  $new = $Rows | Where-Object Rounds -eq 0 | Select-Object -First 1
  if ($new) { return [pscustomobject]@{ Id = $new.Id; Name = $new.Name; Reason = "You haven't tried it yet." } }
  $old = $Rows | Sort-Object Days -Descending | Select-Object -First 1
  if ($old.Days -ge 3) { return [pscustomobject]@{ Id = $old.Id; Name = $old.Name; Reason = "It's been $($old.Days) days." } }
  $low = $Rows | Sort-Object Off | Select-Object -First 1
  [pscustomobject]@{ Id = $low.Id; Name = $low.Name; Reason = $(if ($low.Trend -eq 'worse') { 'It went a bit below your usual last time.' } else { 'Keep it going.' }) }
}
