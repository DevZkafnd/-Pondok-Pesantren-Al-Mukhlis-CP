@echo off
echo ========================================
echo  Starting Al-Mukhlis Web Project
echo ========================================
echo.

echo [1/3] Starting CMS...
cd cms
start "CMS Strapi" cmd /k "npm run dev"
cd ..
timeout /t 5 /nobreak >nul

echo [2/3] Starting Frontend...
cd frontend
start "Frontend Astro" cmd /k "npm run dev"
cd ..
timeout /t 10 /nobreak >nul

echo [3/3] Opening browsers with clean cache...
echo.

echo Opening CMS Admin...
start chrome --disable-cache --disable-application-cache --disable-offline-load-stale-cache "http://localhost:1337/admin?_=%random%"

timeout /t 3 /nobreak >nul

echo Opening Frontend...
start chrome --disable-cache --disable-application-cache --disable-offline-load-stale-cache "http://localhost:4321?_=%random%"

echo.
echo ========================================
echo  All services started!
echo ========================================
echo.
echo CMS Admin: http://localhost:1337/admin
echo Frontend:  http://localhost:4321
echo.
echo Press any key to exit (services will keep running)
pause
