# Scarica Real-ESRGAN (BSD-3) dalla pagina ufficiale e tiene solo quello che serve - G77 Foto 360 by Simone Gamba
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$z = Join-Path $env:TEMP 'g77_realesrgan.zip'; $t = Join-Path $env:TEMP 'g77_realesrgan'
Invoke-WebRequest 'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-windows.zip' -OutFile $z -UseBasicParsing
if ((Get-FileHash $z -Algorithm SHA256).Hash -ne 'ABC02804E17982A3BE33675E4D471E91EA374E65B70167ABC09E31ACB412802D') { throw 'File scaricato non valido' }
if (Test-Path $t) { Remove-Item $t -Recurse -Force }
Expand-Archive $z $t
$d = Join-Path $PSScriptRoot 'ia'
New-Item -ItemType Directory -Force (Join-Path $d 'models') | Out-Null
Copy-Item (Join-Path $t 'realesrgan-ncnn-vulkan.exe'), (Join-Path $t 'vcomp140.dll') $d -Force
Copy-Item (Join-Path $t 'models\realesrgan-x4plus.*') (Join-Path $d 'models') -Force
Remove-Item $z -Force; Remove-Item $t -Recurse -Force
