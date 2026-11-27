@echo off
setlocal
title Al-Mukhlis - Dev Launcher (CMS + Frontend)

cd /d "%~dp0"

echo ========================================================
echo   Website Pondok Pesantren Al-Mukhlis
echo   Jalankan CMS (Strapi) + Frontend (Astro)
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js tidak terdeteksi. Install Node.js v22 dulu.
  pause
  exit /b 1
)

powershell -NoProfile -Command "if (-not (Test-NetConnection -ComputerName localhost -Port 5432 -InformationLevel Quiet -WarningAction SilentlyContinue)) { Write-Host '[WARNING] PostgreSQL (port 5432) belum aktif. Start service PostgreSQL dulu.' }" 2>nul

if not exist "cms\node_modules" (
  echo [SETUP] Install dependencies CMS...
  pushd cms && call npm install && popd
)
if not exist "frontend\node_modules" (
  echo [SETUP] Install dependencies Frontend...
  pushd frontend && call npm install && popd
)

echo.
echo Menjalankan 2 server di terminal terpisah:
echo   - CMS (BE)  : http://localhost:1337/admin
echo   - Frontend  : http://localhost:4321
echo.

start "Al-Mukhlis CMS (Strapi :1337)" cmd /k "cd cms && npm run develop"
start "Al-Mukhlis Frontend (Astro :4321)" cmd /k "cd frontend && npm run dev"

echo Selesai. Tutup jendela masing-masing untuk stop.
endlocal
