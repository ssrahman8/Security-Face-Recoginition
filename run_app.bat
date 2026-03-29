@echo off
cd /d "%~dp0"
echo ===================================================
echo   Secure Face Recognition System - Launcher
echo ===================================================
echo.
echo [Step 1] Checking/Installing Dependencies...
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to install dependencies.
    echo Please ensure you have Python and CMake installed.
    echo Dlib installation often requires Visual Studio C++ Build Tools.
    pause
    exit /b
)

echo.
echo [Step 2] Downloading Models (if needed)...
python download_models.py
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to download models.
    pause
    exit /b
)

echo.
echo [Step 3] Launching Application...
python main.py
pause
