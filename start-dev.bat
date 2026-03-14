@echo off
setlocal
cd /d "%~dp0"

echo [1/3] Checking dependencies...
if not exist node_modules (
  echo [2/3] Installing dependencies from npmmirror...
  call npm.cmd install --registry=https://registry.npmmirror.com --no-audit --no-fund
  if errorlevel 1 (
    echo Install failed.
    pause
    exit /b 1
  )
) else (
  echo [2/3] Dependencies already installed.
)

echo [3/3] Starting full stack dev servers...
start "paper-reading-assistant" cmd /c "timeout /t 5 >nul && start http://localhost:5173"
call npm.cmd run dev:all