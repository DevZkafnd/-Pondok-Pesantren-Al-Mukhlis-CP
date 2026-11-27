@echo off
echo ========================================
echo  Clear Chrome Browser Cache
echo ========================================
echo.

echo Closing Chrome...
taskkill /F /IM chrome.exe 2>nul
timeout /t 2 /nobreak >nul

echo.
echo Clearing Chrome cache...

set CHROME_CACHE="%LOCALAPPDATA%\Google\Chrome\User Data\Default\Cache"
set CHROME_CODE_CACHE="%LOCALAPPDATA%\Google\Chrome\User Data\Default\Code Cache"
set CHROME_GPU_CACHE="%LOCALAPPDATA%\Google\Chrome\User Data\Default\GPUCache"
set CHROME_STORAGE="%LOCALAPPDATA%\Google\Chrome\User Data\Default\Local Storage"
set CHROME_SESSION="%LOCALAPPDATA%\Google\Chrome\User Data\Default\Session Storage"

if exist %CHROME_CACHE% (
    echo Clearing Cache...
    rd /s /q %CHROME_CACHE% 2>nul
    mkdir %CHROME_CACHE% 2>nul
)

if exist %CHROME_CODE_CACHE% (
    echo Clearing Code Cache...
    rd /s /q %CHROME_CODE_CACHE% 2>nul
    mkdir %CHROME_CODE_CACHE% 2>nul
)

if exist %CHROME_GPU_CACHE% (
    echo Clearing GPU Cache...
    rd /s /q %CHROME_GPU_CACHE% 2>nul
    mkdir %CHROME_GPU_CACHE% 2>nul
)

if exist %CHROME_STORAGE% (
    echo Clearing Local Storage...
    rd /s /q %CHROME_STORAGE% 2>nul
    mkdir %CHROME_STORAGE% 2>nul
)

if exist %CHROME_SESSION% (
    echo Clearing Session Storage...
    rd /s /q %CHROME_SESSION% 2>nul
    mkdir %CHROME_SESSION% 2>nul
)

echo.
echo ✅ Browser cache cleared!
echo.
echo Opening Chrome with CMS Admin...
timeout /t 2 /nobreak >nul

start chrome --disable-cache --disable-application-cache --disable-offline-load-stale-cache "http://localhost:1337/admin"

echo.
echo ========================================
echo  Done! Chrome opened with no cache
echo ========================================
pause
