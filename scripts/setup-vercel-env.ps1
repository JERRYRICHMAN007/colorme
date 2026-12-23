# Sets the private settings the live site needs on Vercel (admin login, session secret, Gemini key).
# Run from the project folder:   powershell -ExecutionPolicy Bypass -File scripts\setup-vercel-env.ps1
# Everything you type stays on your computer and goes straight to Vercel; nothing is printed or saved in the repo.
param(
  [string]$Project = "colorme",
  [string]$Scope = ""
)
$ErrorActionPreference = "Stop"
$VercelArgs = @("--project", $Project)
if ($Scope) { $VercelArgs += @("--scope", $Scope) }

function Read-Secret([string]$prompt) {
  $s = Read-Host -Prompt $prompt -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

function Set-VercelEnv([string]$name, [string]$value) {
  foreach ($target in "production", "preview") {
    $value | vercel env add $name --environment $target --sensitive @VercelArgs --yes *> $null
    if ($LASTEXITCODE -ne 0) {
      throw "Could not set $name ($target). If it already exists, delete it in Vercel (Project > Settings > Environment Variables) and run this again."
    }
  }
  Write-Host "  set $name" -ForegroundColor Green
}

Write-Host "`nColor Me: live site settings for Vercel project '$Project'`n" -ForegroundColor Magenta

# 1. Admin login
$email = (Read-Host -Prompt "Admin email (what you'll sign in with)").Trim().ToLower()
if ($email -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$') { throw "That doesn't look like an email address." }
do {
  $pw = Read-Secret "Admin password (12+ characters, typing is hidden)"
  $pw2 = Read-Secret "Type the password again"
  if ($pw -ne $pw2) { Write-Host "  Passwords don't match, try again." -ForegroundColor Yellow }
  elseif ($pw.Length -lt 12) { Write-Host "  Use at least 12 characters." -ForegroundColor Yellow }
} until ($pw -eq $pw2 -and $pw.Length -ge 12)

# scrypt hash in the same format the site checks (salt:hash). The password is passed via an env var, not the command line.
$env:CM_SETUP_PW = $pw
$hash = node -e "const c=require('crypto');const s=c.randomBytes(16).toString('hex');process.stdout.write(s+':'+c.scryptSync(process.env.CM_SETUP_PW,s,64).toString('hex'))"
Remove-Item Env:CM_SETUP_PW
$pw = $null; $pw2 = $null
$secret = node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))"

Write-Host "`nSaving admin login on Vercel..."
Set-VercelEnv "ADMIN_EMAIL" $email
Set-VercelEnv "ADMIN_PASSWORD_HASH" $hash
Set-VercelEnv "SESSION_SECRET" $secret

# 2. Gemini key (optional now, can be re-run later)
$gem = Read-Secret "`nGemini API key from aistudio.google.com/apikey (press Enter to skip)"
if ($gem) {
  Set-VercelEnv "GEMINI_API_KEY" $gem.Trim()
  # also use it for local testing
  $envFile = Join-Path (Get-Location) ".env.local"
  if (Test-Path $envFile) {
    $lines = Get-Content $envFile | Where-Object { $_ -notmatch '^GEMINI_API_KEY=' }
    $lines + "GEMINI_API_KEY=$($gem.Trim())" | Set-Content $envFile -Encoding ascii
    Write-Host "  added GEMINI_API_KEY to .env.local" -ForegroundColor Green
  }
}
$gem = $null

Write-Host "`nDone. Redeploy the site so it picks these up." -ForegroundColor Magenta
