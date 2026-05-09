@echo off
echo.
echo  ================================================
echo   ARIA - Autonomous SOC Analyst
echo  ================================================
echo.

echo [*] Starting backend on http://localhost:8000 ...
start "ARIA Backend" cmd /k "cd /d "%~dp0backend" && venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000"

timeout /t 2 /nobreak >nul

echo [*] Starting frontend on http://localhost:5173 ...
start "ARIA Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo  Both services are starting in separate windows.
echo  Backend : http://localhost:8000
echo  Frontend: http://localhost:5173
echo  API Docs: http://localhost:8000/docs
echo.
pause
