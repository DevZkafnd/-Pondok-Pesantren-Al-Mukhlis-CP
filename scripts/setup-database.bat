@echo off
echo ================================================
echo Setup Database PostgreSQL - Al-Mukhlis CMS
echo ================================================
echo.

REM Cek apakah psql tersedia
where psql >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] PostgreSQL tidak terdeteksi!
    echo.
    echo Silakan install PostgreSQL terlebih dahulu:
    echo https://www.enterprisedb.com/downloads/postgres-postgresql-downloads
    echo.
    echo Atau baca panduan: docs\INSTALL_POSTGRESQL_WINDOWS.md
    echo.
    pause
    exit /b 1
)

echo [OK] PostgreSQL terdeteksi
echo.

REM Cek apakah database sudah ada
echo Memeriksa database al_mukhlis_cms...
psql -U postgres -lqt | findstr /C:"al_mukhlis_cms" >nul
if %errorlevel% equ 0 (
    echo [INFO] Database al_mukhlis_cms sudah ada
    echo.
    set /p recreate="Hapus dan buat ulang database? (y/n): "
    if /i "%recreate%"=="y" (
        echo Menghapus database lama...
        psql -U postgres -c "DROP DATABASE IF EXISTS al_mukhlis_cms;"
        echo [OK] Database lama dihapus
    ) else (
        echo [INFO] Menggunakan database yang sudah ada
        echo.
        pause
        exit /b 0
    )
)

echo.
echo Membuat database baru...
psql -U postgres -c "CREATE DATABASE al_mukhlis_cms;"

if %errorlevel% equ 0 (
    echo [OK] Database al_mukhlis_cms berhasil dibuat!
) else (
    echo [ERROR] Gagal membuat database
    echo.
    pause
    exit /b 1
)

echo.
echo ================================================
echo Setup selesai! Database siap digunakan.
echo ================================================
echo.
echo Langkah selanjutnya:
echo 1. Pastikan file cms\.env sudah dikonfigurasi
echo 2. Jalankan: cd cms
echo 3. Jalankan: npm run develop
echo.
pause
