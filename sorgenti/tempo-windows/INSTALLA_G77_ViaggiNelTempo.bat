@echo off
title G77 Viaggi nel Tempo - Installazione  (by Simone Gamba)
cd /d "%~dp0"
if not exist "G77_ViaggiNelTempo.exe" (
  echo  Prima creo il programma...
  call "%~dp0CREA_EXE_E_INSTALLER.bat"
)
if not exist "G77_ViaggiNelTempo.exe" (
  echo  Non trovo G77_ViaggiNelTempo.exe: installazione annullata.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installa.ps1"
timeout /t 4 >nul
