@echo off
cd /d "%~dp0"
set "COOKIE_SECURE=true"
set "PORT=3001"

echo Preparando a versao de producao do RodoERP...
call npm run db:deploy
if errorlevel 1 (
  echo.
  echo Nao foi possivel atualizar o banco. Confira a DATABASE_URL e tente novamente.
  pause
  exit /b 1
)

call npm run build
if errorlevel 1 (
  echo.
  echo A compilacao falhou. Leia o erro acima e tente novamente.
  pause
  exit /b 1
)

echo.
echo RodoERP de producao iniciado em http://localhost:3001
echo Mantenha esta janela aberta enquanto o sistema estiver em uso.
call npm start
