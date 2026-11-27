@echo off
echo ================================================
echo Starting PostgreSQL Service
echo ================================================
echo.

REM Check if running as admin
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Memerlukan administrator privileges...
    echo [INFO] Silakan klik kanan file ini dan pilih "Run as administrator"
    echo.
    pause
    exit /b 1
)

echo [OK] Running as administrator
echo.

REM Try to start PostgreSQL service (try both version 17 and 18)
echo Mencoba start PostgreSQL service...

sc query postgresql-x64-17 >nul 2>&1
if %errorlevel% equ 0 (
    echo Found PostgreSQL 17 service
    net start postgresql-x64-17
    if %errorlevel% equ 0 (
        echo [OK] PostgreSQL 17 started successfully!
        goto success
    )
)

sc query postgresql-x64-18 >nul 2>&1
if %errorlevel% equ 0 (
    echo Found PostgreSQL 18 service
    net start postgresql-x64-18
    if %errorlevel% equ 0 (
        echo [OK] PostgreSQL 18 started successfully!
        goto success
    )
)

echo [ERROR] PostgreSQL service tidak ditemukan atau gagal start
echo.
pause
exit /b 1

:success
echo.
echo ================================================
echo PostgreSQL service berhasil dijalankan!
echo ================================================
echo.
echo Langkah selanjutnya:
echo 1. Jalankan: scripts\setup-database.bat
echo 2. Atau langsung: START_DEV.bat
echo.
pause
