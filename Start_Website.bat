@echo off
title HyperMoto 3D Showroom Launcher
cd /d "%~dp0"
echo ==========================================================
echo           Starting HyperMoto 3D Showroom
echo ==========================================================
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5001
echo.
echo Opening browser and launching servers...
echo.
call npm run dev:all
if %ERRORLEVEL% NEQ 0 (
  echo Server stopped or encountered an error.
  pause
)
