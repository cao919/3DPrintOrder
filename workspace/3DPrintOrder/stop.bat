@echo off
echo Stopping 3D Print Order System...

REM Stop backend service (dotnet process)
echo Stopping backend service...
taskkill /f /fi "WINDOWTITLE eq Backend Service*" > nul 2>&1
taskkill /f /im dotnet.exe > nul 2>&1

REM Stop frontend service (python process)
echo Stopping frontend service...
taskkill /f /fi "WINDOWTITLE eq Frontend Service*" > nul 2>&1
taskkill /f /im python.exe > nul 2>&1

echo.
echo ========================================
echo System Stopped!
echo ========================================
echo.
echo Press any key to exit...
pause > nul