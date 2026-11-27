@echo off
title Setup dan Jalankan - Al-Mukhlis Website
color 0A

echo ========================================================
echo    Website Pondok Pesantren Al-Mukhlis
echo    Setup Database dan Jalankan Development Server
echo ========================================================
echo.

REM Add PostgreSQL to PATH
set PATH=%PATH%;C:\Program Files\PostgreSQL\17\bin;C:\Program Files\PostgreSQL\18\bin

REM Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js tidak terdeteksi!
    echo Silakan install Node.js v22
    pause
    exit /b 1
)

echo [OK] Node.js: 
node --version
echo.

REM Check PostgreSQL
where psql >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] PostgreSQL tidak terdeteksi!
    echo Pastikan PostgreSQL sudah terinstall
    pause
    exit /b 1
)

echo [OK] PostgreSQL: 
psql --version
echo.

REM Check PostgreSQL service
echo Memeriksa PostgreSQL service...
sc query postgresql-x64-17 | findstr "RUNNING" >nul
if %errorlevel% equ 0 (
    echo [OK] PostgreSQL 17 service berjalan
    goto db_check
)

sc query postgresql-x64-18 | findstr "RUNNING" >nul
if %errorlevel% equ 0 (
    echo [OK] PostgreSQL 18 service berjalan
    goto db_check
)

echo [WARNING] PostgreSQL service tidak berjalan!
echo.
echo Silakan jalankan START_POSTGRESQL.bat dengan "Run as administrator"
echo atau start service manual via services.msc
echo.
set /p continue="Lanjut saja? Service mungkin perlu distart manual (y/n): "
if /i not "%continue%"=="y" exit /b 1

:db_check
echo.
echo ========================================================
echo Setup Database
echo ========================================================
echo.

REM Check if database exists
set PGPASSWORD=postgres
psql -U postgres -lqt 2>nul | findstr /C:"al_mukhlis_cms" >nul
if %errorlevel% equ 0 (
    echo [OK] Database al_mukhlis_cms sudah ada
    goto run_servers
)

echo [INFO] Database belum ada, membuat database...
psql -U postgres -c "CREATE DATABASE al_mukhlis_cms;" 2>nul

if %errorlevel% equ 0 (
    echo [OK] Database al_mukhlis_cms berhasil dibuat!
) else (
    echo [WARNING] Gagal membuat database otomatis
    echo Password postgres mungkin berbeda atau service belum jalan
    echo.
    echo Silakan buat database manual:
    echo 1. Buka pgAdmin 4
    echo 2. Create database: al_mukhlis_cms
    echo.
    set /p continue="Database sudah dibuat manual? (y/n): "
    if /i not "%continue%"=="y" exit /b 1
)

:run_servers
echo.
echo ========================================================
echo Menjalankan Development Servers
echo ========================================================
echo.

REM Check if dependencies installed
if not exist "cms\node_modules" (
    echo [INFO] Installing CMS dependencies...
    cd cms
    call npm install
    cd ..
)

if not exist "frontend\node_modules" (
    echo [INFO] Installing Frontend dependencies...
    cd frontend
    call npm install
    cd ..
)

echo.
echo [OK] Dependencies ready
echo.
echo Menjalankan servers...
echo.
echo CMS (Strapi): http://localhost:1337/admin
echo Frontend (Astro): http://localhost:4321
echo.

REM Start CMS in new window
cd cms
start "Strapi CMS - Port 1337" cmd /k "title Strapi CMS && npm run develop"
cd ..

REM Wait a bit
timeout /t 2 /nobreak >nul

REM Start Frontend in new window
cd frontend
start "Astro Frontend - Port 4321" cmd /k "title Astro Frontend && npm run dev"
cd ..

echo.
echo ========================================================
echo [OK] Kedua server dijalankan di terminal terpisah!
echo ========================================================
echo.
echo CMS Admin: http://localhost:1337/admin
echo   - Buat akun admin pertama kali
echo.
echo Frontend: http://localhost:4321
echo   - Langsung bisa dilihat
echo.
echo Tekan Ctrl+C di masing-masing terminal untuk stop server
echo.
pause
