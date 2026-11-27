@echo off
echo Opening CMS Admin with clean cache...
start chrome --disable-cache --disable-application-cache --disable-offline-load-stale-cache --disk-cache-size=1 "http://localhost:1337/admin?_=%random%"
echo.
echo Chrome opened with cache disabled!
echo If you still see Prism error, run: CLEAR_BROWSER_CACHE.cmd
pause
