@echo off
echo ============================================
echo   AeroFuel Optimizer - Starting...
echo ============================================
echo.

echo Starting Python Calc Engine (port 5000)...
start "Python Calc Engine" cmd /k "cd backend\python && python calc_engine.py"

timeout /t 3 /nobreak >nul

echo Starting Node.js API Server (port 3000)...
start "Node API Server" cmd /k "cd backend\node && npm start"

echo.
echo ============================================
echo   Both services starting...
echo ============================================
echo   Python Calc Engine: http://localhost:5000
echo   Node API + Frontend: http://localhost:3000
echo.
echo Opening browser...
timeout /t 4 /nobreak >nul
start http://localhost:3000

echo.
echo Press any key to close this window.
echo (The servers will keep running in their own windows)
pause >nul
