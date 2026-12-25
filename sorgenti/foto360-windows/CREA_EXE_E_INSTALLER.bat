@echo off
setlocal
title G77 Foto 360 - Crea exe e installer  (by Simone Gamba)
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  =====================================================
echo     G77 Foto 360  -  creazione programma per Windows
echo     by Simone Gamba
echo  =====================================================
echo.
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" goto :nocsc
if exist "..\..\foto360\index.html" (
  xcopy /e /i /y /q "..\..\foto360" "web\foto360" >nul
  xcopy /e /i /y /q "..\..\lib\three.js" "web\lib\" >nul
  copy /y "..\..\lib\aggiorna.js" "web\lib\" >nul
)
if not exist "ia\realesrgan-ncnn-vulkan.exe" "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0scarica_ia.ps1"
echo  [1/2] Creo G77_Foto360.exe con l'icona G77...
"%CSC%" /nologo /target:winexe /optimize+ /out:G77_Foto360.exe /win32icon:G77_Foto360.ico "/resource:G77_Foto360.png,G77_Foto360.png" "/resource:G77_Foto360.ico,G77_Foto360.ico" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Core.dll G77Foto360.cs Scena.cs
if errorlevel 1 goto :errore
echo        OK: G77_Foto360.exe
set "ISCC="
if exist "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if exist "%ProgramFiles%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles%\Inno Setup 6\ISCC.exe"
if exist "%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" set "ISCC=%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"
if not defined ISCC goto :noinno
echo  [2/2] Creo l'installer...
"%ISCC%" /Q G77_Foto360_Setup.iss
if errorlevel 1 goto :errore
echo        OK: Output\G77_Foto360_Setup.exe
goto :fine
:noinno
echo  [2/2] Inno Setup non e' installato: per installare usa
echo        INSTALLA_G77_Foto360.bat (icona su Desktop e menu Start).
goto :fine
:nocsc
echo  ERRORE: non trovo il compilatore di .NET Framework 4 (csc.exe).
goto :fine
:errore
echo  ERRORE: leggi il messaggio qui sopra.
:fine
echo.
pause
endlocal
