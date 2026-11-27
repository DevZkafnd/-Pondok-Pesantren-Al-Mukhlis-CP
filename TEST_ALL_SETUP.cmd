@echo off
echo ========================================
echo  Testing CMS Setup - Al-Mukhlis
echo ========================================
echo.

cd cms

echo [Test 1] Testing Database Connection...
echo ----------------------------------------
node test-db.js
if errorlevel 1 (
    echo.
    echo ERROR: Database test failed!
    echo Please check PostgreSQL configuration.
    echo.
    pause
    exit /b 1
)

echo.
echo.
echo [Test 2] Testing R2 Storage Connection...
echo ----------------------------------------
node test-r2.js

echo.
echo.
echo ========================================
echo  All Tests Completed!
echo ========================================
echo.
echo Next steps:
echo 1. If all tests passed, run: START_CMS.cmd
echo 2. Open browser: http://localhost:1337/admin
echo 3. Create admin user (first time only)
echo.
pause
