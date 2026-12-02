@echo off
cd /d "%~dp0"
node "%~dp0scripts\download-cloudflared.mjs" %*
if errorlevel 1 (
  echo.
  echo Nao foi possivel preparar o cloudflared. Leia a mensagem acima.
  pause
)
