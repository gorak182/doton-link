@echo off
setlocal
cd /d "%~dp0"
if not exist "runtime\node.exe" (
  echo Download the Windows x64 release ZIP, not the source archive.
  echo Descarga el ZIP de la version Windows x64 en Releases.
  pause
  exit /b 1
)
"runtime\node.exe" install.mjs
if errorlevel 1 (
  echo Installation failed. No se pudo instalar.
  pause
  exit /b 1
)
echo Installed. Open Doton Link from Start.
echo Instalado. Abre Doton Link desde Inicio.
pause
