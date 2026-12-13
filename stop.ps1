# Shoda Shop: hammasini to'xtatish
param([switch]$Quiet)
Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
foreach ($port in 4000, 3000, 5173) {
  Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}
# Oynalarni yopish
Get-Process powershell -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like 'Shoda - *' } |
  Stop-Process -Force -ErrorAction SilentlyContinue
if (-not $Quiet) { Write-Host "Shoda Shop to'xtatildi."; Start-Sleep -Seconds 2 }
