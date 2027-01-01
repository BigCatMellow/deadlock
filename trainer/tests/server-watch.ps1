# Test only the wait and restore functions. Never run the launcher or touch Steam.
$ErrorActionPreference = 'Stop'
. "$PSScriptRoot\..\scripts\client.ps1"
$tokens = $null; $errors = $null
$tree = [Management.Automation.Language.Parser]::ParseFile(
  (Resolve-Path "$PSScriptRoot\..\scripts\start.ps1").Path, [ref]$tokens, [ref]$errors)
if ($errors) { throw $errors[0] }
foreach ($name in 'Wait-PracticeServer', 'Close-Practice') {
  $definition = $tree.Find({ param($node)
    $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq $name
  }, $false)
  . ([scriptblock]::Create($definition.Extent.Text))
}
function Get-Process($Name, $ErrorAction) {
  if ($Name -ne 'deadlock') { throw 'Unexpected process check' }
  if ($script:open) { return $true }
}
function Write-Host($Text, $ForegroundColor) { $script:messages += $Text }
function Start-Sleep($Seconds) {
  if ($script:waited) { throw 'Unexpected second wait' }
  $script:waited = $true
  $script:open = $false
}
$messages = @(); $waited = $false; $open = $false; $calls = 0
$fake = [PSCustomObject]@{ ExitCode = 17 }
$fake | Add-Member ScriptMethod WaitForExit {
  if (++$script:calls -gt 1) { throw 'Unexpected polling' }
  return $true
}
Wait-PracticeServer $fake ([switch]$false) 0
if ($calls -or $messages.Count) { throw 'Missing game should go straight to cleanup' }
$state = $citadel = Join-Path ([IO.Path]::GetTempPath()) ("practice-watch-" + [guid]::NewGuid())
[void][IO.Directory]::CreateDirectory($state)
try {
  [IO.File]::WriteAllText("$state\gameinfo.before", 'original')
  [IO.File]::WriteAllText("$state\gameinfo.ours", 'practice')
  [IO.File]::WriteAllText("$state\gameinfo.gi", 'practice')
  $open = $true
  try { Wait-PracticeServer $fake $false 0 } finally { Close-Practice }
  if (-not $waited -or $open -or $calls -ne 1 -or -not ($messages -match 'code 17')) { throw 'Server crash not reported or game not awaited' }
  if ([IO.File]::ReadAllText("$state\gameinfo.gi") -ne 'original') { throw 'Settings not restored' }
  $calls = 0; $waited = $false
  Wait-PracticeServer $fake ([switch]$true) 4
  if ($calls -ne 1 -or $waited) { throw 'NoGame should monitor only the server' }
  'Passed missing game, server crash, settings restoration and NoGame'
} finally {
  Remove-Item -LiteralPath "$state\gameinfo.gi"
  Remove-Item -LiteralPath "$state\practice_maps"
  Remove-Item -LiteralPath $state -Recurse -Force
}
