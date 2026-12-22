@echo off
chcp 65001 >nul
setlocal EnableExtensions

title Truyen Ngan AI Studio - Agent Tu Dong Chay Nen
cd /d "%~dp0"

echo ==================================================
echo   TRUYEN NGAN AI STUDIO - AGENT CHAY NEN
echo ==================================================
echo Thu muc: %CD%

if not exist "node_modules\express\package.json" (
    echo Chua cai dat thu vien. Dang npm install...
    call npm install --no-audit --no-fund
    if errorlevel 1 goto :npm_fail
)

:loop
echo.
echo [%date% %time%] Khoi dong Agent Worker...
node agent-pipeline.js
echo [%date% %time%] Agent Worker da dung (ma loi %errorlevel%). Khoi dong lai sau 10 giay...
timeout /t 10 /nobreak >nul
goto :loop

:npm_fail
echo [LOI] npm install that bai! Kiem tra ket noi mang.
pause
exit /b 1
