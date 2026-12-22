# Saves the Gmail app passwords and WhatsApp (CallMeBot) keys for order alerts on Vercel.
# Run from the project folder:   powershell -ExecutionPolicy Bypass -File scripts\set-notify-secrets.ps1
# What you type is hidden, goes straight to Vercel and is never printed or saved in the repo.
# Press Enter to skip anything you don't have yet; run it again later to fill it in.
param(
  [string]$Project = "colorme",
  [string]$Scope = "jerryrichman70-8727s-projects"
)
$ErrorActionPreference = "Stop"

$Gmails = @("jerryrichman07@gmail.com", "sussanbrown644@gmail.com")   # first is the main sender, second the backup
$Phones = [ordered]@{ "Jerry" = "233545549845"; "Sussan" = "233554463082" }

function Read-Secret([string]$prompt) {
  $s = Read-Host -Prompt $prompt -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

function Set-VercelEnv([string]$name, [string]$value) {
  foreach ($target in "production", "preview") {
    vercel env rm $name $target --yes --project $Project --scope $Scope *> $null
    $value | vercel env add $name $target --sensitive --yes --project $Project --scope $Scope *> $null
    if ($LASTEXITCODE -ne 0) { throw "Could not save $name ($target) on Vercel. Delete it in Vercel (Project > Settings > Environment Variables) and run this again." }
  }
  Write-Host "  saved $name" -ForegroundColor Green
}

Write-Host "`nColor Me: order alert settings`n" -ForegroundColor Magenta

# 1. Gmail app passwords (myaccount.google.com/apppasswords, needs 2-Step Verification on)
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
$wa = @()
foreach ($p in $Phones.GetEnumerator()) {
  $k = (Read-Secret "CallMeBot WhatsApp key for $($p.Key) (+$($p.Value)) (Enter to skip)").Trim()
  if ($k) { $wa += "$($p.Value)=$k" }
  $k = $null
}
if ($wa.Count) { Set-VercelEnv "WHATSAPP_ALERTS" ($wa -join ";") } else { Write-Host "  no WhatsApp keys given, WhatsApp left as it is" -ForegroundColor Yellow }

$gmail = $null; $wa = $null
Write-Host "`nDone. Tell Claude, so it redeploys the site; then use 'Send test alert' on the admin Orders page." -ForegroundColor Magenta
