@echo off
rem Double-click this for the server controls. Buttons there open, restart and close the city.   
title Empire Climb city
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node is not installed on this computer, so the city cannot start.
  pause
  exit /b 1
)
node server\terminal.js            
if errorlevel 1 pause
