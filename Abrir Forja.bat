@echo off
title Forja - servidor do app
cd /d "%~dp0"

rem Se o servidor ja estiver rodando, so abre o navegador
powershell -NoProfile -Command "try { Invoke-WebRequest http://localhost:8081 -UseBasicParsing -TimeoutSec 2 | Out-Null; exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  start "" http://localhost:8081
  exit /b
)

echo Iniciando o Forja... o navegador abre sozinho em alguns segundos.
echo Para abrir no celular: instale o Expo Go e escaneie o QR code abaixo.
echo Feche esta janela para desligar o app.
echo.
call npx expo start --web --port 8081
pause
