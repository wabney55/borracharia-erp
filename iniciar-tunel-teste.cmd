@echo off
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\iniciar-tunel-teste.ps1"
if errorlevel 1 (
  echo.
  pause
)
