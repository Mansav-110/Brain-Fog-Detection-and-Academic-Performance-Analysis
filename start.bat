@echo off
setlocal
title Brain Fog Analyzer - One-Click Launcher
cd /d "%~dp0"

echo.
echo ===== Brain Fog Analyzer =====

if not exist "node_modules\vite\bin\vite.js" (
    echo Installing or repairing dashboard dependencies. This only happens once unless files are missing...
    call npm.cmd install --no-audit --no-fund
    if errorlevel 1 goto :error
)

docker info >nul 2>&1
if not errorlevel 1 goto :docker_ready

echo Docker Desktop is not running. Starting it now...
if exist "C:\Program Files\Docker\Docker\Docker Desktop.exe" (
    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
) else (
    echo Docker Desktop was not found. Install it, open it, then run this file again.
    goto :error
)

set /a attempts=0
:wait_for_docker
timeout /t 2 /nobreak >nul
docker info >nul 2>&1
if not errorlevel 1 goto :docker_ready
set /a attempts+=1
if %attempts% GEQ 30 (
    echo Docker Desktop did not become ready within one minute.
    echo Open Docker Desktop, wait until it is running, and double-click start.bat again.
    goto :error
)
goto :wait_for_docker

:docker_ready
echo Starting PostgreSQL and FastAPI...
docker compose up -d --build
if errorlevel 1 goto :error

echo Starting the dashboard at http://localhost:5173...
start "Brain Fog Analyzer Dashboard" cmd /k "npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort"

timeout /t 5 /nobreak >nul
start "" http://localhost:5173
exit /b 0

:error
echo.
echo The project could not be started. Read the message above and try again.
pause
exit /b 1
