# Script to start both Backend and Frontend servers

Write-Host "🚀 Démarrage des serveurs..." -ForegroundColor Green
Write-Host ""

# Kill any existing processes
Write-Host "🛑 Arrêt des processus existants..." -ForegroundColor Yellow
Get-Process python -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Start Backend
Write-Host "📦 Démarrage du Backend (Uvicorn sur port 8000)..." -ForegroundColor Cyan
Set-Location "c:\Users\mikha\projet-sigl-v2\backend"
Start-Process -NoNewWindow -FileName "python" -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload" -PassThru | Out-Null
Start-Sleep -Seconds 3

# Start Frontend
Write-Host "🎨 Démarrage du Frontend (Vite sur port 5173)..." -ForegroundColor Cyan
Set-Location "c:\Users\mikha\projet-sigl-v2\frontend"
Start-Process -NoNewWindow -FileName "npm" -ArgumentList "run", "dev" -PassThru | Out-Null

Write-Host ""
Write-Host "✅ Serveurs en cours de démarrage..." -ForegroundColor Green
Write-Host "📱 Frontend: http://localhost:5173" -ForegroundColor Blue
Write-Host "🔌 Backend: http://localhost:8000/docs" -ForegroundColor Blue
Write-Host ""
Write-Host "💡 Tip: Naviguez vers le profil (👤 Profil) pour voir la page stylisée!" -ForegroundColor Magenta
