@echo off
setlocal EnableDelayedExpansion
title BoardPrep Database Setup
cd /d "%~dp0"

rem ==================================================================================
rem  BoardPrep Database Setup (db-setup.bat)
rem  Runs the .mjs scripts in database\ in order: migrate.mjs -> policies.mjs -> seed.mjs
rem  Reads DATABASE_URL from root .env or in-memory environment variables.
rem ==================================================================================

rem ---- 1. Check Node.js
where node >nul 2>nul
if errorlevel 1 (
  echo [db-setup] Error: Node.js is not installed.
  echo Install the LTS version from https://nodejs.org and run this file again.
  if not defined BOARDPREP_NO_PAUSE pause
  exit /b 1
)

if not exist "%~dp0database\package.json" (
  echo [db-setup] Error: Could not find the database folder.
  if not defined BOARDPREP_NO_PAUSE pause
  exit /b 1
)

rem ---- 2. Install database packages if needed
pushd "%~dp0database"
if not exist "node_modules" (
  echo [db-setup] Installing database packages...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [db-setup] Error: Database package installation failed.
    popd
    if not defined BOARDPREP_NO_PAUSE pause
    exit /b 1
  )
)

rem ---- 3. Run migrate.mjs, policies.mjs, and seed.mjs in order
for %%S in (migrate.mjs policies.mjs seed.mjs) do (
  echo.
  echo ------------------------------------------------------------
  echo [db-setup] Running %%S ...
  echo ------------------------------------------------------------
  set "TMP_LOG=%TEMP%\boardprep_db_%%~nS.log"
  node "%%S" > "!TMP_LOG!" 2>&1
  set "EXIT_CODE=!errorlevel!"
  type "!TMP_LOG!"

  if "!EXIT_CODE!"=="0" (
    echo [db-setup] %%S completed.
  ) else if "!EXIT_CODE!"=="2" (
    echo [db-setup] DATABASE_URL is not set in root .env or in-memory environment. Skipping remaining steps.
    if exist "!TMP_LOG!" del /q "!TMP_LOG!" >nul 2>nul
    popd
    if not defined BOARDPREP_NO_PAUSE pause
    exit /b 0
  ) else (
    findstr /I /C:"already exists" /C:"duplicate key" "!TMP_LOG!" >nul 2>nul
    if not errorlevel 1 (
      echo [db-setup] Notice: "already exists" encountered in %%S. Moving on to the next process...
    ) else (
      echo [db-setup] Warning: %%S exited with code !EXIT_CODE!. Moving on to the next process...
    )
  )
  if exist "!TMP_LOG!" del /q "!TMP_LOG!" >nul 2>nul
)

popd
echo.
echo ============================================================
echo [db-setup] All database setup processes finished.
echo ============================================================
if not defined BOARDPREP_NO_PAUSE pause
exit /b 0
