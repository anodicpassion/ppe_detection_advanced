@echo off
echo Starting PPE Detection System...
echo.

REM Start Backend Server
echo Starting Backend Server on port 5500...
start "PPE Backend" cmd /k "cd /d %~dp0 && python app.py"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Start Frontend Server
echo Starting Frontend Server on port 3000...
start "PPE Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Both servers are starting...
echo Backend: http://localhost:5500
echo Frontend: http://localhost:3000
echo.
pause