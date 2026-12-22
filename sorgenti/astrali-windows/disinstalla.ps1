# Disinstalla G77 Viaggi Astrali VR - by Simone Gamba
$dst = Join-Path $env:LOCALAPPDATA 'Programs\G77 Viaggi Astrali VR'
Get-Process -Name 'G77_ViaggiAstraliVR' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'G77 Viaggi Astrali VR.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'G77 Viaggi Astrali VR') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\G77ViaggiAstraliVR' -Recurse -Force -ErrorAction SilentlyContinue
Set-Location $env:TEMP
Remove-Item $dst -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'G77 Viaggi Astrali VR disinstallato.' -ForegroundColor Green
Start-Sleep -Seconds 2
