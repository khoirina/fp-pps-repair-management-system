@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 22.13 atau lebih baru terlebih dahulu.
 pause
 exit /b 1
)
echo Buka http://localhost:3000 setelah server siap.
node server/index.js
pause
