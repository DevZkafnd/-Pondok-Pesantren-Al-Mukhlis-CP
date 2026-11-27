@echo off
echo ========================================
echo  Starting Strapi CMS - Al-Mukhlis
echo ========================================
echo.

cd cms

echo [1/3] Checking dependencies...
if not exist "node_modules\" (
    echo Dependencies not found! Installing...
    call npm install
    echo.
)

echo [2/3] Checking environment variables...
if not exist ".env" (
    echo ERROR: .env file not found!
    echo Please copy .env.example to .env and configure it.
    pause
    exit /b 1
)

echo [3/3] Starting CMS in development mode...
echo.
echo Admin Panel will be available at:
echo http://localhost:1337/admin
echo.
echo API will be available at:
echo http://localhost:1337/api
echo.
echo Press Ctrl+C to stop the server
echo.

call npm run dev
