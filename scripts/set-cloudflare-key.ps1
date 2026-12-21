# Reads the Cloudflare token from the clipboard (never printed), checks it, and saves it to Vercel and .env.local.
param([string]$AccountId, [string]$Root)
$ErrorActionPreference = "Stop"
Write-Host "`nIn the Cloudflare page, click 'Copy API Token', then paste it here and press Enter (it stays hidden)." -ForegroundColor Magenta
$sec = Read-Host -Prompt "Cloudflare API token" -AsSecureString
$b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
try { $token = ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($b)).Trim() } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
if ($token -notmatch '^[A-Za-z0-9_\-]{30,}$') { Write-Host "clipboard does not hold a token (length $($token.Length))"; exit 1 }

# check the token can use Workers AI on this account (what the site needs)
try {
  $v = Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/accounts/$AccountId/ai/models/search?per_page=1" -Headers @{ Authorization = "Bearer $token" }
  if (-not $v.success) { throw "not accepted" }
  Write-Host "token status: active (Workers AI works)" -ForegroundColor Green
} catch {
  Write-Host "Cloudflare did not accept this key for Workers AI. Copy the key again (the first box, starting cfut_) and re-run." -ForegroundColor Yellow
  exit 1
}

Set-Location $Root
$ErrorActionPreference = "Continue" # the Vercel CLI writes notices to stderr; don't treat them as failures
$envFile = Join-Path $Root ".env.local"
$lines = [IO.File]::ReadAllLines($envFile) | Where-Object { $_ -notmatch '^CLOUDFLARE_(ACCOUNT_ID|API_TOKEN)=' }
[IO.File]::WriteAllLines($envFile, @($lines) + "CLOUDFLARE_ACCOUNT_ID=$AccountId" + "CLOUDFLARE_API_TOKEN=$token")
Write-Host "saved to .env.local"
foreach ($pair in @(@("CLOUDFLARE_ACCOUNT_ID", $AccountId), @("CLOUDFLARE_API_TOKEN", $token))) {
  foreach ($target in "production", "preview") {
    $pair[1] | vercel env add $pair[0] $target --sensitive --yes --scope jerryrichman70-8727s-projects 2>&1 | Out-Null
    Write-Host "vercel $($pair[0]) $target exit $LASTEXITCODE"
  }
}

Set-Clipboard -Value " "
