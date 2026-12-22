@echo off
title G77 Viaggi Astrali VR - Installazione  (by Simone Gamba)
cd /d "%~dp0"
if not exist "G77_ViaggiAstraliVR.exe" (
  echo  Prima creo il programma...
  call "%~dp0CREA_EXE_E_INSTALLER.bat"
)
if not exist "G77_ViaggiAstraliVR.exe" (
  echo  Non trovo G77_ViaggiAstraliVR.exe: installazione annullata.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0installa.ps1"
timeout /t 4 >nul
