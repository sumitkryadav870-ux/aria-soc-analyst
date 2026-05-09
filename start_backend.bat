@echo off
echo.
echo  ================================================
echo   ARIA - Autonomous SOC Analyst  [BACKEND]
echo  ================================================
echo.

cd /d "%~dp0backend"

IF NOT EXIST ".env" (
    echo [!] .env not found. Creating from example...
    copy .env.example .env
    echo [!] IMPORTANT: Edit backend\.env and add your GROQ_API_KEY
    echo     Get a FREE key at: https://console.groq.com
    echo.
)

IF NOT EXIST "venv" (
    echo [*] Creating Python virtual environment...
    python -m venv venv
)

echo [*] Activating virtual environment...
call venv\Scripts\activate.bat

echo [*] Installing dependencies...
pip install -r requirements.txt -q

echo.
echo [*] Starting ARIA backend on http://localhost:8000
echo [*] API docs at http://localhost:8000/docs
echo.
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

pause
