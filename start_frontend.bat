@echo off
echo.
echo  ================================================
echo   ARIA - Autonomous SOC Analyst  [FRONTEND]
echo  ================================================
echo.

cd /d "%~dp0frontend"

IF NOT EXIST "node_modules" (
    echo [*] Installing Node.js dependencies...
    npm install
)

echo.
echo [*] Starting ARIA frontend on http://localhost:5173
echo.
npm run dev

pause
