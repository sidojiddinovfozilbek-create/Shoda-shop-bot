# Shoda Shop: hammasini ishga tushirish (Cloudflare Tunnel + backend/bot + mini app + admin)
# Ishlatish: "Shoda Shop - ishga tushirish.bat" faylini ikki marta bosing.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$envFile = Join-Path $root 'backend\.env'

Write-Host "=== Shoda Shop ishga tushmoqda ===" -ForegroundColor Cyan

# 1) Eski nusxalarni to'xtatish
& (Join-Path $root 'stop.ps1') -Quiet

# 2) Cloudflare Tunnel (hisobsiz, oraliq sahifasiz): cloudflared tunnel --url http://localhost:3000
$cloudflared = Join-Path $root 'tools\cloudflared\cloudflared.exe'
if (-not (Test-Path $cloudflared)) {
  $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
  if ($cmd) { $cloudflared = $cmd.Source }
}
if (-not (Test-Path $cloudflared)) {
  Write-Host "cloudflared topilmadi. README.md dagi o'rnatish qadamlarini bajaring." -ForegroundColor Red
  Read-Host "Yopish uchun Enter"
  exit 1
}
Write-Host "[1/4] Cloudflare Tunnel..."
$log = Join-Path $root 'tools\cloudflared\cloudflared.log'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null
if (Test-Path $log) { Remove-Item $log -Force }
Start-Process -FilePath $cloudflared -ArgumentList 'tunnel', '--url', 'http://localhost:3000', '--no-autoupdate' -WindowStyle Hidden `
  -RedirectStandardError $log
$url = $null
for ($i = 0; $i -lt 60 -and -not $url; $i++) {
  Start-Sleep -Milliseconds 500
  if (Test-Path $log) {
    $m = [regex]::Match((Get-Content $log -Raw), 'https://[a-z0-9-]+\.trycloudflare\.com')
    if ($m.Success) { $url = $m.Value }
  }
}
if (-not $url) {
  Write-Host "Tunnel ishga tushmadi (internetni tekshiring). Log: tools\cloudflared\cloudflared.log" -ForegroundColor Red
  Read-Host "Yopish uchun Enter"
  exit 1
}
Write-Host "      $url" -ForegroundColor Green

# 3) WEBAPP_URL ni .env ga yozish
$utf8 = New-Object System.Text.UTF8Encoding($false)
$text = [IO.File]::ReadAllText($envFile)
$text = [regex]::Replace($text, '(?m)^WEBAPP_URL=.*$', "WEBAPP_URL=$url")
[IO.File]::WriteAllText($envFile, $text, $utf8)

# 4) Backend + bot, Mini App (production), Admin
function Start-Part($title, $dir, $cmd) {
  $c = "`$Host.UI.RawUI.WindowTitle = '$title'; Set-Location '$dir'; $cmd"
  Start-Process powershell -ArgumentList '-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', $c -WindowStyle Minimized
}
Write-Host "[2/4] Backend va bot..."
Start-Part 'Shoda - backend' (Join-Path $root 'backend') 'npm start'
Write-Host "[3/4] Mini App (yig'ilmoqda, ~30 soniya)..."
Start-Part 'Shoda - miniapp' (Join-Path $root 'miniapp') 'npm run prod'
Write-Host "[4/4] Admin panel..."
Start-Part 'Shoda - admin' (Join-Path $root 'admin') 'npm run dev'

# Mini App tayyor bo'lishini kutish
for ($i = 0; $i -lt 120; $i++) {
  Start-Sleep -Seconds 1
  try { Invoke-WebRequest 'http://localhost:3000/' -UseBasicParsing -TimeoutSec 2 | Out-Null; break } catch {}
}

Write-Host ""
Write-Host "=== Tayyor ===" -ForegroundColor Green
Write-Host "Telefon: Telegram'da botni oching -> /start -> 'Dona' yoki 'Optom' tugmasi"
Write-Host "Mini App manzili: $url"
Write-Host "Admin panel:      http://localhost:5173"
Write-Host ""
Write-Host "To'xtatish uchun: 'Shoda Shop - to'xtatish.bat'"
Start-Process 'http://localhost:5173'
Start-Sleep -Seconds 8
