@echo off
setlocal
cd /d "%~dp0"
if not exist "scripts\preview-demo.mjs" (
  echo Extract all files from the ZIP first, then run this file from the extracted folder.
  pause
  exit /b 1
)
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install Node.js 22.13 or newer and try again.
  pause
  exit /b 1
)
node scripts\preview-demo.mjs --open
if errorlevel 1 pause
