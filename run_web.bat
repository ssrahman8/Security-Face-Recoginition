
@echo off
echo ===================================================
echo   Secure Face Recognition - Web App Launcher
echo ===================================================
echo.
echo [Step 1] Initializing...

REM Start Backend
echo Starting Backend (FastAPI)...
start "SecureFace Backend" cmd /k "python -m uvicorn api:app --reload --port 8000"

REM Start Frontend
echo Starting Frontend (React)...
cd frontend
start "SecureFace Frontend" cmd /k "npm run dev"

echo.
echo [INFO] Backend running on http://localhost:8000
echo [INFO] Frontend running on http://localhost:5173
echo.
echo App launched in separate windows.
pause
