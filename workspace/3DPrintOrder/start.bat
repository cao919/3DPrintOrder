@echo off
echo Starting 3D Print Order System...

REM Get current directory
set "ROOT_DIR=%~dp0"
cd /d "%ROOT_DIR%"

REM Start backend service
echo Starting backend service...
start "Backend Service" cmd /k "cd /d "%ROOT_DIR%backend\3DPrintOrder.Api" && dotnet run --urls "http://localhost:5000""

REM Wait 3 seconds for backend to start
ping 127.0.0.1 -n 4 > nul

REM Start frontend service
echo Starting frontend service...
start "Frontend Service" cmd /k "cd /d "%ROOT_DIR%frontend" && python -m http.server 8080"

echo.
echo ========================================
echo System Started!
echo ========================================
echo Backend: http://localhost:5000
echo Frontend: http://localhost:8080
echo ========================================
echo.
echo Press any key to exit this window (services will continue running)...
pause > nul