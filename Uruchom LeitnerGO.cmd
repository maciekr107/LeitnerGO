@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem Jesli aplikacja juz dziala, tylko ja otworz.
netstat -an | findstr ":8081 " | findstr LISTENING >nul && (start "" http://localhost:8081 & exit /b)
if not exist node_modules call npm ci
call npx expo start --web
pause
