@echo off
rem Double-click this if you forgot your dashboard password. Then you can choose a new one.
title Reset dashboard password
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node is not installed on this computer, so this cannot run.
  pause
  exit /b 1
)
echo This makes your old dashboard password stop working, so you can choose a new one.
echo To keep the old one, just close this window.
echo.
pause
echo.
node server\reset-password.js
echo.
pause
