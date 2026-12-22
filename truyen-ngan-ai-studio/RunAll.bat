@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

title Truyen Ngan AI Studio - Chay Het (Server + Agent)

echo ==================================================
echo   TRUYEN NGAN AI STUDIO - KHOI DONG CA HAI
echo ==================================================

if not exist "node_modules\express\package.json" (
    echo Dang cai dat thu vien phu thuoc...
    call npm install --no-audit --no-fund
    if errorlevel 1 goto :npm_fail
)

echo.
echo [1/2] Khoi dong Backend Web tai http://localhost:3000 ...
start "" cmd /k "node server.js"

timeout /t 3 /nobreak >nul

echo [2/2] Khoi dong Agent Tu Dong (sinh video tu dong)...
start "" cmd /k "node agent-pipeline.js"

echo.
echo ==================================================
echo   DA KHOI DONG XONG CA HAI!
echo   - Cua so 1: Backend Web (Cong 3000)
echo   - Cua so 2: Agent Tu Dong
echo   - Truy cap: http://localhost:3000/agent-dashboard
echo ==================================================
echo.
echo Nhan phim bat ky de dong cua so dieu khien nay (ca 2 cua so con van chay).
pause >nul
exit /b 0

:npm_fail
echo [LOI] npm install that bai!
pause
exit /b 1
