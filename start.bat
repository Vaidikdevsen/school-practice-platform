@echo off
setlocal enabledelayedexpansion
title BoardPrep
set "ROOT=%~dp0"
cd /d "%ROOT%"

rem ---- 1. Node.js 20 or newer check
where node >nul 2>nul
if errorlevel 1 (
    echo Node.js is not installed.
    echo Install the LTS version from https://nodejs.org and run this file again.
    pause
    exit /b 1
)

for /f "tokens=1 delims=." %%v in ('node -p process.versions.node') do set "NODEMAJOR=%%v"
if not defined NODEMAJOR (
    echo Could not determine the installed Node.js version.
    pause
    exit /b 1
)
if %NODEMAJOR% LSS 20 (
    echo Node.js 20 or newer is needed. You have version %NODEMAJOR%.
    echo Install the LTS version from https://nodejs.org and run this file again.
    pause
    exit /b 1
)

rem ---- 2. If node_modules are not downloaded yet, run setup.bat
if not exist "%ROOT%webapp\node_modules" (
    echo [BoardPrep] node_modules not found. Running setup.bat...
    call "%ROOT%setup.bat"
    if errorlevel 1 (
        echo Setup failed. Fix the error above and try again.
        pause
        exit /b 1
    )
)

rem ---- 3. Environment check: root .env or in-memory variables
if exist "%ROOT%webapp\.env" del /f /q "%ROOT%webapp\.env" >nul 2>nul
if exist "%ROOT%webapp\.env.local" del /f /q "%ROOT%webapp\.env.local" >nul 2>nul

if not exist "%ROOT%.env" (
    if not defined NEXT_PUBLIC_SUPABASE_URL if not defined SUPABASE_URL (
        echo [BoardPrep] Warning: Root .env is missing and no in-memory variables were found. Copy .env.example to .env and fill in your keys.
    )
)

rem ---- 4. Build step - skipped if run as: start.bat dev
if /i "%~1"=="dev" (
    rem Local demo shortcut 009. Server-only, checked at run time. Not baked into the build.
    set BOARDPREP_DEMO_LOGIN=1
    echo [BoardPrep] Demo login ^(009^) is ENABLED for this dev run. Do not expose this server to the internet.
    echo Starting in DEV mode...
    goto findport
)

echo Building BoardPrep...
pushd "%ROOT%webapp"
call npm run build
if errorlevel 1 (
    echo [BoardPrep] Build failed or cache corrupted. Clearing cache and retrying...
    if exist .next rd /s /q .next
    call npm run build
)
if errorlevel 1 (
    echo Build failed. Try running: start.bat dev
    popd
    pause
    exit /b 1
)
popd

rem ---- 5. Port allocation 3000-3010
:findport
if not defined PORT set PORT=3000
:nextport
netstat -ano | findstr /R /C:":!PORT! .*LISTENING" >nul
if errorlevel 1 goto portfree
set /a PORT+=1
if !PORT! GTR 3010 (
    echo No free port found between 3000 and 3010.
    pause
    exit /b 1
)
goto nextport

:portfree
echo.
echo ==============================================================
echo  BoardPrep starting at: http://localhost:!PORT!
echo  Press Ctrl+C in this window to stop the server.
echo ==============================================================
echo.

rem ---- 6. Open browser when site is ready
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 90;$i++){ try { (New-Object Net.Sockets.TcpClient('127.0.0.1',!PORT!)).Close(); Start-Process 'http://localhost:!PORT!'; break } catch { Start-Sleep 1 } }"

rem ---- 7. Run Unified Next.js Server
cd /d "%ROOT%webapp"
if /i "%~1"=="dev" (
    call npm run dev -- -p !PORT!
) else (
    call npm run start -- -p !PORT!
)

pause
exit /b 0
