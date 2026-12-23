# Saves the Gmail app passwords and WhatsApp (CallMeBot) keys for order alerts on Vercel.
# Run from the project folder:   powershell -ExecutionPolicy Bypass -File scripts\set-notify-secrets.ps1
# What you type is hidden, goes straight to Vercel and is never printed or saved in the repo.
# Press Enter to skip anything you don't have yet; run it again later to fill it in.
# The project folder is linked to Vercel (.vercel/project.json), so no project or team name is needed.
# Email addresses and phone numbers are asked for each time, so they are never stored in this public repo.
param(
  [string]$Project = "",
  [string]$Scope = ""
)
$ErrorActionPreference = "Stop"

$VercelArgs = @()
if ($Project) { $VercelArgs += @("--project", $Project) }
if ($Scope) { $VercelArgs += @("--scope", $Scope) }

function Read-List([string]$prompt) {
  (Read-Host -Prompt $prompt).Split(",;") | ForEach-Object { $_.Trim() } | Where-Object { $_ }
}

function Read-Secret([string]$prompt) {
  $s = Read-Host -Prompt $prompt -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

function Set-VercelEnv([string]$name, [string]$value) {
  foreach ($target in "production", "preview") {
    vercel env rm $name $target --yes @VercelArgs *> $null
    $value | vercel env add $name $target --sensitive --yes @VercelArgs *> $null
    if ($LASTEXITCODE -ne 0) { throw "Could not save $name ($target) on Vercel. Delete it in Vercel (Project > Settings > Environment Variables) and run this again." }
  }
  Write-Host "  saved $name" -ForegroundColor Green
}

Write-Host "`nColor Me: order alert settings`n" -ForegroundColor Magenta

# 1. Gmail app passwords (myaccount.google.com/apppasswords, needs 2-Step Verification on)
$Gmails = @(Read-List "Gmail addresses that send the alerts, main first, separated by commas (Enter to skip)")
$gmail = @()
foreach ($g in $Gmails) {
  $pw = (Read-Secret "Gmail app password for $g (16 letters, Enter to skip)") -replace '\s', ''
  if ($pw) {
    if ($pw.Length -ne 16) { Write-Host "  That isn't 16 letters; skipped $g." -ForegroundColor Yellow }
    else { $gmail += "$g=$pw" }
  }
  $pw = $null
}
if ($gmail.Count) { Set-VercelEnv "GMAIL_ACCOUNTS" ($gmail -join ";") } else { Write-Host "  no Gmail passwords given, email left as it is" -ForegroundColor Yellow }

# 2. WhatsApp keys from CallMeBot (each person activates it on their own phone first)
$Phones = @(Read-List "WhatsApp numbers for alerts, international form like 233XXXXXXXXX, separated by commas (Enter to skip)" | ForEach-Object { $_ -replace '\D', '' })
$wa = @()
foreach ($ph in $Phones) {
  $k = (Read-Secret "CallMeBot WhatsApp key for +$ph (Enter to skip)").Trim()
  if ($k) { $wa += "$ph=$k" }
  $k = $null
}
if ($wa.Count) { Set-VercelEnv "WHATSAPP_ALERTS" ($wa -join ";") } else { Write-Host "  no WhatsApp keys given, WhatsApp left as it is" -ForegroundColor Yellow }

$gmail = $null; $wa = $null
Write-Host "`nDone. Tell Claude, so it redeploys the site; then use 'Send test alert' on the admin Orders page." -ForegroundColor Magenta
