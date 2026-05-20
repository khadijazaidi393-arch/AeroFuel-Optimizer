@echo off
echo ============================================
echo   AeroFuel Optimizer - Setup
echo ============================================
echo.

echo [1/3] Installing Node.js dependencies...
cd backend\node
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Node.js install failed. Make sure Node.js is installed.
    pause
    exit /b 1
)
cd ..\..

echo.
echo [2/3] Installing Python dependencies...
cd backend\python
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo ERROR: Python install failed. Make sure Python is installed.
    pause
    exit /b 1
)
cd ..\..

echo.
echo [3/3] Setting up environment file...
if not exist backend\node\.env (
    copy backend\node\.env.example backend\node\.env
    echo Created backend\node\.env - Edit it with your Supabase credentials
) else (
    echo backend\node\.env already exists, skipping
)

echo.
echo ============================================
echo   Setup Complete!
echo ============================================
echo.
echo Next steps:
echo 1. Edit backend\node\.env with your Supabase URL and key
echo    (or leave blank to use localStorage fallback)
echo 2. Run start.bat to launch the application
echo.
echo The app will be available at http://localhost:3000
echo.
pause
