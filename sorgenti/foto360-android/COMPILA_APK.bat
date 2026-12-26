@echo off
setlocal EnableExtensions EnableDelayedExpansion
title G77 Foto 360 - Compila APK  (by Simone Gamba)
chcp 65001 >nul
cd /d "%~dp0"
set "DIR=%~dp0"
echo.
echo  =====================================================
echo     G77 Foto 360  -  creazione APK per Meta Quest 3S
echo     by Simone Gamba
echo  =====================================================
echo.

rem ---------- 1. Java di Android Studio ----------
set "JBR="
if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\javac.exe" set "JBR=%ProgramFiles%\Android\Android Studio\jbr"
if not defined JBR if exist "%LOCALAPPDATA%\Programs\Android Studio\jbr\bin\javac.exe" set "JBR=%LOCALAPPDATA%\Programs\Android Studio\jbr"
if not defined JBR if exist "%ProgramFiles%\Android\Android Studio Preview\jbr\bin\javac.exe" set "JBR=%ProgramFiles%\Android\Android Studio Preview\jbr"
if not defined JBR if exist "D:\Android\Android Studio\jbr\bin\javac.exe" set "JBR=D:\Android\Android Studio\jbr"
if not defined JBR if defined JAVA_HOME if exist "%JAVA_HOME%\bin\javac.exe" set "JBR=%JAVA_HOME%"
if not defined JBR (
  for /d %%D in ("%ProgramFiles%\Android\*") do if exist "%%~D\jbr\bin\javac.exe" set "JBR=%%~D\jbr"
)
if not defined JBR goto :nojava
set "JAVA_HOME=%JBR%"
set "PATH=%JBR%\bin;%PATH%"
echo  Java:        %JBR%

rem ---------- 2. Android SDK ----------
set "SDK="
if defined ANDROID_HOME if exist "%ANDROID_HOME%\build-tools" set "SDK=%ANDROID_HOME%"
if not defined SDK if defined ANDROID_SDK_ROOT if exist "%ANDROID_SDK_ROOT%\build-tools" set "SDK=%ANDROID_SDK_ROOT%"
if not defined SDK if exist "%LOCALAPPDATA%\Android\Sdk\build-tools" set "SDK=%LOCALAPPDATA%\Android\Sdk"
if not defined SDK if exist "D:\Android\Sdk\build-tools" set "SDK=D:\Android\Sdk"
if not defined SDK if exist "%ProgramFiles%\Android\Sdk\build-tools" set "SDK=%ProgramFiles%\Android\Sdk"
if not defined SDK goto :nosdk
set "BT="
for /f "delims=" %%B in ('dir /b /ad /o:n "%SDK%\build-tools" 2^>nul') do (
  if exist "%SDK%\build-tools\%%B\aapt2.exe" if exist "%SDK%\build-tools\%%B\d8.bat" if exist "%SDK%\build-tools\%%B\apksigner.bat" set "BT=%SDK%\build-tools\%%B"
)
set "JAR="
for /f "delims=" %%A in ('dir /b /ad /o:n "%SDK%\platforms" 2^>nul') do (
  if exist "%SDK%\platforms\%%A\android.jar" set "JAR=%SDK%\platforms\%%A\android.jar"
)
if not defined BT goto :nobt
if not defined JAR goto :noplat
echo  SDK:         %SDK%
echo  Build-tools: %BT%
echo  Piattaforma: %JAR%
echo.

if not exist "%DIR%app\src\main\assets\web\foto360\index.html" if exist "%DIR%..\..\foto360\index.html" (
  xcopy /e /i /y /q "%DIR%..\..\foto360" "%DIR%app\src\main\assets\web\foto360" >nul
  xcopy /i /y /q "%DIR%..\..\lib\three.js" "%DIR%app\src\main\assets\web\lib\" >nul
  copy /y "%DIR%..\..\lib\aggiorna.js" "%DIR%app\src\main\assets\web\lib\" >nul
)
set "B=%DIR%build_apk"
if exist "%B%" rmdir /s /q "%B%"
mkdir "%B%\gen" "%B%\classes" "%B%\dex"
if not exist "%DIR%PRONTI" mkdir "%DIR%PRONTI"

echo  [1/6] Risorse e icona G77...
"%BT%\aapt2.exe" compile --dir "%DIR%app\src\main\res" -o "%B%\res.zip"
if errorlevel 1 goto :errore
"%BT%\aapt2.exe" link -o "%B%\base.apk" -I "%JAR%" -A "%DIR%app\src\main\assets" --manifest "%DIR%compila\AndroidManifest.xml" --java "%B%\gen" --min-sdk-version 29 --target-sdk-version 34 --version-code 40 --version-name 4.0 "%B%\res.zip"
if errorlevel 1 goto :errore

echo  [2/6] Compilo il codice Java...
"%JBR%\bin\javac.exe" -nowarn -Xlint:-options -source 11 -target 11 -encoding UTF-8 -cp "%JAR%" -d "%B%\classes" "%DIR%app\src\main\java\it\g77\foto360\MainActivity.java" "%DIR%app\src\main\java\it\g77\foto360\Server.java" "%DIR%app\src\main\java\it\g77\foto360\FotoService.java" "%B%\gen\it\g77\foto360\R.java"
if errorlevel 1 goto :errore
"%JBR%\bin\jar.exe" cf "%B%\classes.jar" -C "%B%\classes" .
if errorlevel 1 goto :errore

echo  [3/6] Conversione per Android (d8)...
call "%BT%\d8.bat" --release --min-api 29 --lib "%JAR%" --output "%B%\dex" "%B%\classes.jar"
if errorlevel 1 goto :errore
if not exist "%B%\dex\classes.dex" goto :errore

echo  [4/6] Creo il pacchetto...
copy /y "%B%\base.apk" "%B%\unsigned.apk" >nul
pushd "%B%\dex"
if exist "%BT%\aapt.exe" (
  "%BT%\aapt.exe" add "%B%\unsigned.apk" classes.dex >nul
) else (
  "%JBR%\bin\jar.exe" uf "%B%\unsigned.apk" classes.dex
)
set "ERR=!errorlevel!"
popd
if not "!ERR!"=="0" goto :errore

echo  [5/6] Allineamento...
"%BT%\zipalign.exe" -f -p 4 "%B%\unsigned.apk" "%B%\aligned.apk"
if errorlevel 1 goto :errore

echo  [6/6] Firma...
if not exist "%DIR%compila\g77_debug.keystore" (
  "%JBR%\bin\keytool.exe" -genkeypair -keystore "%DIR%compila\g77_debug.keystore" -storepass android -keypass android -alias g77 -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Simone Gamba, O=G77, C=IT" >nul 2>&1
)
call "%BT%\apksigner.bat" sign --ks "%DIR%compila\g77_debug.keystore" --ks-pass pass:android --key-pass pass:android --ks-key-alias g77 --out "%DIR%PRONTI\G77_Foto360.apk" "%B%\aligned.apk"
if errorlevel 1 goto :errore
if exist "%DIR%PRONTI\G77_Foto360.apk.idsig" del /q "%DIR%PRONTI\G77_Foto360.apk.idsig"
rmdir /s /q "%B%" 2>nul

echo.
echo  =====================================================
echo     FATTO!  APK pronto:
echo     %DIR%PRONTI\G77_Foto360.apk
echo  =====================================================
echo.

rem ---------- Installazione automatica sul visore (se collegato via USB) ----------
set "ADB=%SDK%\platform-tools\adb.exe"
if not exist "%ADB%" goto :fine
set "DEV="
for /f "skip=1 tokens=1,2" %%a in ('"%ADB%" devices 2^>nul') do if "%%b"=="device" set "DEV=%%a"
if not defined DEV (
  echo  Nessun visore collegato via USB: puoi installare l'APK dopo
  echo  con G77 Quest Bridge oppure con il programma G77 Foto 360 per Windows.
  goto :fine
)
echo  Trovato un dispositivo collegato: %DEV%
choice /c SN /m "  Vuoi installare G77 Foto 360 sul visore adesso"
if errorlevel 2 goto :fine
"%ADB%" -s %DEV% install -r "%DIR%PRONTI\G77_Foto360.apk"
if errorlevel 1 (
  echo  Installazione non riuscita: controlla che il visore sia sbloccato e che il debug USB sia consentito.
) else (
  echo  Installata! Sul Quest la trovi in Libreria - Origini sconosciute - G77 Foto 360.
)
goto :fine

:nojava
echo  ERRORE: non trovo il Java di Android Studio.
echo  Installa Android Studio oppure imposta la variabile JAVA_HOME.
goto :fine
:nosdk
echo  ERRORE: non trovo l'Android SDK.
echo  Apri Android Studio una volta e lascia scaricare l'SDK.
goto :fine
:nobt
echo  ERRORE: nell'SDK mancano i build-tools.
echo  Android Studio - SDK Manager - SDK Tools - Android SDK Build-Tools.
goto :fine
:noplat
echo  ERRORE: nell'SDK manca una piattaforma Android.
echo  Android Studio - SDK Manager - SDK Platforms.
goto :fine
:errore
echo.
echo  ERRORE durante la compilazione. Leggi il messaggio qui sopra.
:fine
echo.
pause
endlocal
