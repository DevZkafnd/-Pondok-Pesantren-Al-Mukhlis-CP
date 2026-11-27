@echo off
title Al-Mukhlis Development Server Launcher
color 0A

echo ========================================================
echo    Website Pondok Pesantren Al-Mukhlis
echo    Development Server Launcher
echo ========================================================
echo.

REM Cek Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js tidak terdeteksi!
    echo Silakan install Node.js v22 dari: https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js terdeteksi: 
node --version
echo.

REM Cek PostgreSQL
where psql >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] PostgreSQL tidak terdeteksi!
    echo.
    echo Silakan install PostgreSQL terlebih dahulu.
    echo Baca panduan: docs\INSTALL_POSTGRESQL_WINDOWS.md
    echo.
    pause
    exit /b 1
)

echo [OK] PostgreSQL terdeteksi
echo.

REM Cek PostgreSQL service
sc query "postgresql-x64-17" | findstr "RUNNING" >nul
if %errorlevel% neq 0 (
    echo [WARNING] PostgreSQL service tidak berjalan
    echo Mencoba start service...
    net start postgresql-x64-17 >nul 2>nul
    if %errorlevel% neq 0 (
        echo [ERROR] Gagal start PostgreSQL service
        echo Silakan start manual via services.msc
        pause
        exit /b 1
    )
    echo [OK] PostgreSQL service berhasil distart
)

echo [OK] PostgreSQL service berjalan
echo.

echo ========================================================
echo Pilih server yang ingin dijalankan:
echo ========================================================
echo.
echo 1. CMS (Strapi) - Port 1337
echo 2. Frontend (Astro) - Port 4321
echo 3. Keduanya (CMS dan Frontend)
echo 4. Setup Database (buat database PostgreSQL)
echo 5. Keluar
echo.
set /p choice="Pilihan Anda (1-5): "

if "%choice%"=="1" goto run_cms
if "%choice%"=="2" goto run_frontend
if "%choice%"=="3" goto run_both
if "%choice%"=="4" goto setup_db
if "%choice%"=="5" goto end

echo [ERROR] Pilihan tidak valid
pause
exit /b 1

:setup_db
echo.
echo Menjalankan setup database...
echo.
call scripts\setup-database.bat
goto end

:run_cms
echo.
echo ========================================================
echo Menjalankan CMS (Strapi)...
echo ========================================================
echo.
echo URL: http://localhost:1337/admin
echo.
cd cms
start cmd /k "title Strapi CMS && npm run develop"
echo.
echo [INFO] CMS dijalankan di terminal baru
echo [INFO] Tekan Ctrl+C di terminal untuk stop
echo.
pause
goto end

:run_frontend
echo.
echo ========================================================
echo Menjalankan Frontend (Astro)...
echo ========================================================
echo.
echo URL: http://localhost:4321
echo.
cd frontend
start cmd /k "title Astro Frontend && npm run dev"
echo.
echo [INFO] Frontend dijalankan di terminal baru
echo [INFO] Tekan Ctrl+C di terminal untuk stop
echo.
pause
goto end

:run_both
echo.
echo ========================================================
echo Menjalankan CMS dan Frontend...
echo ========================================================
echo.
echo CMS: http://localhost:1337/admin
echo Frontend: http://localhost:4321
echo.

REM Start CMS
cd cms
start cmd /k "title Strapi CMS && npm run develop"
cd ..

REM Tunggu sebentar
timeout /t 2 /nobreak >nul

REM Start Frontend
cd frontend
start cmd /k "title Astro Frontend && npm run dev"
cd ..

echo.
echo [INFO] Kedua server dijalankan di terminal terpisah
echo [INFO] Tekan Ctrl+C di masing-masing terminal untuk stop
echo.
pause
goto end

:end
echo.
echo Terima kasih!
