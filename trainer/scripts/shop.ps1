# The shopping quiz: what is going wrong, and which item helps most. The questions are in assets\shop.json, which the practice room in
# the game uses too. "also" is what else helps: from the counter table at thebackdash.com (April 2026), plus items here that do the same
# kind of thing. None of those is ever shown as a wrong answer. What items do is from deadlock.wiki (December 2026).
$shop = Get-Content "$(Split-Path $PSScriptRoot)\assets\shop.json" -Raw | ConvertFrom-Json
$itemNames = @{}; $itemWhy = @{}
foreach ($i in $shop.items) { $itemNames[$i.id] = $i.name; if ($i.why) { $itemWhy[$i.id] = $i.why } }
$questions = @($shop.questions)

# Ten different questions, each with three wrong answers that aren't good against that hero.
function New-ShopRound([int]$Count = 10) {
  foreach ($q in $questions | Get-Random -Count $Count) {
    $wrong = @($itemNames.Keys | Where-Object { $_ -ne $q.Item -and $_ -notin $q.Also } | Get-Random -Count 3)
    $also = @($q.Also | Where-Object { $_ -ne $q.Item } | ForEach-Object { $itemNames[$_] })
    [pscustomobject]@{ Hero = $q.Hero; Problem = $q.Problem; Item = $q.Item; Why = $itemWhy[$q.Item]; Also = @($also | Select-Object -First 3); Good = $also; Choices = @($wrong + $q.Item | Get-Random -Count 4) }
  }
}
