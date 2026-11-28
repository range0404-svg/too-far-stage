@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title 너무도 먼 연출 실행기
set "PORT=8765"
set "URL=http://localhost:%PORT%"
set "PF86=%ProgramFiles(x86)%"

rem ---- 1) local server (server\local_server.ps1) : start only when port 8765 is not listening yet ----
netstat -ano | findstr /R /C:":%PORT% *0\.0\.0\.0:0" /C:":%PORT% *\[::\]:0" >nul
if not errorlevel 1 goto server_ready
echo [너먼연] 로컬 서버를 시작합니다 (포트 %PORT%) ...
start "너먼연 서버 - 이 창을 닫으면 서버가 꺼집니다" /min powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server\local_server.ps1" -Root "%~dp0." -Port %PORT%
rem wait 1.5 s, then keep checking /api/health for up to 8 s more
powershell -NoProfile -Command "Start-Sleep -Milliseconds 1500; for ($i = 0; $i -lt 16; $i++) { try { if ((Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 '%URL%/api/health').StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Milliseconds 500 }; exit 1"
if errorlevel 1 echo [너먼연] 서버 응답이 늦습니다. 창이 열린 뒤 잠시 후 새로고침해 주세요.
goto open_app
:server_ready
echo [너먼연] 로컬 서버가 이미 실행 중입니다 (포트 %PORT%).

rem ---- 2) app window: Chrome or Edge in --app mode (no address bar / tabs), else the default browser ----
:open_app
set "BROWSER="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%PF86%\Google\Chrome\Application\chrome.exe" set "BROWSER=%PF86%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%PF86%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%PF86%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"

if defined BROWSER goto launch_app
start "" "%URL%"
goto done
:launch_app
start "" "%BROWSER%" --app=%URL%

:done
endlocal
exit /b 0
