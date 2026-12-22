@echo off

chcp 65001 >nul

setlocal EnableExtensions

title Truyen Ngan AI Studio - Server

cd /d "%~dp0"



echo ==================================================

echo   TRUYEN NGAN AI STUDIO - KHOI CHAY HE THONG

echo ==================================================

echo Thu muc hien tai: %CD%

echo.



if not exist "server.js" goto :no_server



where node >nul 2>&1

if errorlevel 1 goto :no_node



for /f "delims=" %%v in ('node -v') do echo Node.js: %%v



if exist "node_modules\express\package.json" goto :check_ffmpeg

echo.

echo Dang cai dat thu vien phu thuoc npm install...

call npm install --no-audit --no-fund

if errorlevel 1 goto :npm_fail



:check_ffmpeg

set "FF_EXE=node_modules\ffmpeg-static\ffmpeg.exe"

set "NEED_FF=0"

if not exist "%FF_EXE%" set "NEED_FF=1"

if exist "%FF_EXE%" (

  for %%A in ("%FF_EXE%") do (

    if %%~zA LSS 1000000 set "NEED_FF=1"

  )

)

if "%NEED_FF%"=="1" (

  if exist "node_modules\ffmpeg-static\install.js" (

    echo Dang tai lai FFmpeg hop le...

    if exist "%FF_EXE%" del /f /q "%FF_EXE%" >nul 2>&1

    node "node_modules\ffmpeg-static\install.js"

  )

)



echo.

echo Dang khoi dong server tai http://localhost:3000 ...

echo Neu bao cong 3000 dang ban, hay dong cua so Server cu roi chay lai.

echo.



start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"

node server.js

if errorlevel 1 (

  echo.

  echo [LOI] Server da dung voi ma loi %errorlevel%. Xem thong bao phia tren.

)

echo.

pause

exit /b 0



:no_server

echo [LOI] Khong tim thay server.js trong thu muc hien tai!

echo Hay giai nen toan bo tep ZIP ra mot thu muc truoc khi chay TruyenNganStudio.bat.

echo.

pause

exit /b 1



:no_node

echo [LOI] Khong tim thay Node.js trong PATH!

echo Vui long cai dat Node.js phien ban 18 tro len tai https://nodejs.org roi thu lai.

echo.

pause

exit /b 1



:npm_fail

echo.

echo [LOI] npm install that bai! Kiem tra ket noi mang roi thu lai.

echo.

pause

exit /b 1

