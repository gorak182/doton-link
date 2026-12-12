@echo off
setlocal
cd /d "%~dp0"
if exist "runtime\node.exe" (
  "runtime\node.exe" app.mjs --open
) else (
  node app.mjs --open
)
if errorlevel 1 pause
