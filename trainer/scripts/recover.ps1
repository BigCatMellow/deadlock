# Puts the player's own gameinfo.gi back when the practice that changed it is no longer there to do it: stopped with STOP, closed with the X, or crashed.
# Start-Client starts one hidden copy for every practice, before the settings change. It stops by itself as soon as there is nothing left to do.
param([Parameter(Mandatory)][string]$Citadel, [Parameter(Mandatory)][string]$State, [Parameter(Mandatory)][string]$Session, [int]$Owner, [string]$Game = 'deadlock', [int]$GiveUp = 600)
$ErrorActionPreference = 'Stop'
# Holds on to this very process, so another one that gets the same number later is not taken for it.
$practice = Get-Process -Id $Owner -ErrorAction SilentlyContinue; if ($practice) { [void]$practice.Handle }
. "$PSScriptRoot\client.ps1"
$tries = [Diagnostics.Stopwatch]::StartNew()
# Gone: the settings are back. Another name in it: a newer practice has its own helper.
while ((Get-SettingsSession $State) -eq $Session) {
  # A practice that still runs puts the settings back itself, and tells the player.
  if (($practice -and -not $practice.HasExited) -or (Get-Process $Game -ErrorAction SilentlyContinue)) { $tries.Restart(); Start-Sleep 1; continue }
  if (Restore-GameInfo $Citadel $State 5 $Session) { break }
  if ($tries.Elapsed.TotalSeconds -ge $GiveUp) { break } # the app tries again when it opens
  Start-Sleep 1
}
