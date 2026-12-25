@echo off
title G77 Foto 360 - Installazione  (by Simone Gamba)
cd /d "%~dp0"
if not exist "G77_Foto360.exe" (
  echo  Prima creo il programma...
  call "%~dp0CREA_EXE_E_INSTALLER.bat"
)
if not exist "G77_Foto360.exe" (
  echo  Non trovo G77_Foto360.exe: installazione annullata.
  pause
  exit /b 1
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0installa.ps1"
timeout /t 4 >nul
