@echo off
setlocal
title BoardPrep Docker
set "ROOT=%~dp0"
cd /d "%ROOT%"

echo [BoardPrep] Starting the app and Cloudflare Quick Tunnel with watch enabled...
docker compose up --build --watch
exit /b %ERRORLEVEL%
