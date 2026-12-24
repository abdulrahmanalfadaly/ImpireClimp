@echo off
rem Double-click this to play with people on your home Wi-Fi. Press Enter in this window to stop.
title Empire Climb city
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node is not installed on this computer, so the city cannot start.
  pause
  exit /b 1
)
node server\server.js --lan --enter
echo.
echo The city is closed. Nobody can join until you start it again.
pause
