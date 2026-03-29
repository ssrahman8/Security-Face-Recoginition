@echo off
cd /d "%~dp0"
echo ===================================================
echo   Secure Face Recognition System - Full Stack Launcher
echo ===================================================

echo.
echo [Step 1] Checking Backend Dependencies...
pip install -r requirements.txt

echo.
echo [Step 2] Downloading Models (if needed)...
python download_models.py

echo.
echo [Step 3] Starting Backend Server (FastAPI)...
start "SecureFace Backend" cmd /k "python api.py"

echo.
echo [Step 4] Starting Frontend (React/Vite)...
cd frontend
if not exist node_modules (
    echo Installing frontend dependencies...
    call npm install
)
start "SecureFace Frontend" cmd /k "npm run dev"

echo.
echo System launched! 
echo Backend running on http://localhost:8000
echo Frontend running on http://localhost:5173 (usually)
echo.
pause
