@echo off
setlocal
title G77 Viaggi nel Tempo - Crea exe e installer  (by Simone Gamba)
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  =====================================================
echo     G77 Viaggi nel Tempo  -  creazione programma per Windows
echo     by Simone Gamba
echo  =====================================================
echo.
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" goto :nocsc
echo  [1/2] Creo G77_ViaggiNelTempo.exe con l'icona G77...
"%CSC%" /nologo /target:winexe /optimize+ /out:G77_ViaggiNelTempo.exe /win32icon:G77_ViaggiNelTempo.ico "/resource:G77_ViaggiNelTempo.png,G77_ViaggiNelTempo.png" "/resource:G77_ViaggiNelTempo.ico,G77_ViaggiNelTempo.ico" /r:System.Windows.Forms.dll /r:System.Drawing.dll G77ViaggiNelTempo.cs
if errorlevel 1 goto :errore
echo        OK: G77_ViaggiNelTempo.exe
set "ISCC="
if exist "%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if exist "%ProgramFiles%\Inno Setup 6\ISCC.exe" set "ISCC=%ProgramFiles%\Inno Setup 6\ISCC.exe"
if exist "%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe" set "ISCC=%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"
if not defined ISCC goto :noinno
echo  [2/2] Creo l'installer...
"%ISCC%" /Q G77_ViaggiNelTempo_Setup.iss
if errorlevel 1 goto :errore
echo        OK: Output\G77_ViaggiNelTempo_Setup.exe
goto :fine
:noinno
echo  [2/2] Inno Setup non e' installato: per installare usa
echo        INSTALLA_G77_ViaggiNelTempo.bat (icona su Desktop e menu Start).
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
