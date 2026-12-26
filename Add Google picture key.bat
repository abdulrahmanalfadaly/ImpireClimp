@echo off
rem Double-click this to put in the Google key for the picture maker. The key stays on this computer.
title Add Google picture key
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node is not installed on this computer, so this cannot run.
  pause
  exit /b 1
)
node pictures\make.js key
echo.
pause
