# Makes Windows back up the live Color Me database every day (free, runs on this computer).
# Run from the project folder:   powershell -ExecutionPolicy Bypass -File scripts\schedule-backup.ps1
# Remove it again:               powershell -ExecutionPolicy Bypass -File scripts\schedule-backup.ps1 -Remove
# If the computer is off or asleep at that time, the backup runs as soon as it is on again.
# Each run adds a line to backups\backup.log.
param(
  [string]$At = "21:00",
  [switch]$Remove
)
$ErrorActionPreference = "Stop"
$Name = "Color Me live database backup"

if ($Remove) {
  Unregister-ScheduledTask -TaskName $Name -Confirm:$false
  Write-Host "Removed the daily backup."
  exit 0
}

$Project = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$Node = (Get-Command node).Source
New-Item -ItemType Directory -Force (Join-Path $Project "backups") | Out-Null

# cmd keeps a short log of each run next to the backups
$cmd = "/c cd /d `"$Project`" && echo %date% %time% >> backups\backup.log && `"$Node`" --no-warnings scripts\backup.mjs >> backups\backup.log 2>&1"
$action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument $cmd -WorkingDirectory $Project
$trigger = New-ScheduledTaskTrigger -Daily -At $At
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
Register-ScheduledTask -TaskName $Name -Action $action -Trigger $trigger -Settings $settings -Description "Copies the live Turso database to $Project\backups" -Force | Out-Null
Write-Host "Daily backup set for $At. Run it now with:  Start-ScheduledTask -TaskName '$Name'"
