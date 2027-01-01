# Everything the app (app\) shows, as one piece of JSON: practices, heroes, your own maps, your last choices, your progress.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
$root = Split-Path $PSScriptRoot
. "$PSScriptRoot\common.ps1"
. "$PSScriptRoot\client.ps1"
. "$PSScriptRoot\progress.ps1"
$state = "$root\server"; $Maps = @(); $note = ''
try {
  $citadel = "$(Find-Deadlock)\game\citadel"
  if ((Test-Path -LiteralPath "$state\gameinfo.before") -and -not (Get-Process deadlock -ErrorAction SilentlyContinue)) { [void](Restore-GameInfo $citadel $state 2) } # the app was closed early last time
  $Maps = @(Get-InstalledMaps $citadel)
} catch { $note = "$_" }
. "$PSScriptRoot\practices.ps1"
function Get-Last($file, $else) { if (Test-Path $file) { (Get-Content $file -Raw).Trim() } else { $else } }
$rows = @(Get-Progress "$root\my-progress.csv")
$list = foreach ($id in $ours.Keys) {
  $icon = if ($drawings[$id]) { $drawings[$id] } elseif ($id -eq 'lane') { 'lane' } else { $pictures[$id] }
  @{ id = $id; title = $ours[$id]; text = $what[$id]; scene = $scenes[$id]; icon = $icon }
}
$own = foreach ($m in $Maps) { $pic = Get-MapPicture $m; @{ id = $m.Map; title = $m.Title; text = 'Your own map, from the mod manager.'; own = $true; picture = $(if ($pic) { "maps/$($m.Map).jpg" } else { '' }) } }
@{
  note = $note
  practices = @($list) + @($own | Where-Object { $_ })
  groups = @(foreach ($g in $groups.Keys) { if (@($groups[$g]).Count) { @{ name = $g; ids = @($groups[$g]) } } })
  heroes = @(Import-Csv "$root\assets\heroes.csv" -Header Id, Name | Sort-Object Name | ForEach-Object { @{ id = $_.Id; name = $_.Name } })
  last = @{ pick = (Get-Last "$root\my-pick.txt" 'Haze,Middle'); mode = (Get-Last "$state\last-mode.txt" 'lane'); orbs = (Get-Last "$state\last-orbs.txt" 'All,Off'); fakes = (Get-Last "$state\last-fakes.txt" 'off'); enemy = (Get-Last "$state\last-enemy.txt" 'mixed') }
  progress = $rows; next = (Get-NextPractice $rows)
} | ConvertTo-Json -Depth 6 -Compress
