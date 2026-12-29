@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Please install Node.js 22 to run the Dentara preview.
 pause
 exit /b 1
)
set PORT=4173
curl.exe -fsS http://127.0.0.1:4173/ 2>nul | findstr /C:"Dentara Robotics" >nul
if not errorlevel 1 (
 start "" "http://127.0.0.1:4173/"
 exit /b 0
)
start "" /b node -e "setTimeout(()=>require('child_process').exec('start http://127.0.0.1:4173/'),1300)"
if not exist dist\index.html (call npm run build || exit /b 1)
node scripts/server.js
pause
