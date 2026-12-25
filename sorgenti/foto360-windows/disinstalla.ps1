# Disinstalla G77 Foto 360 - by Simone Gamba
$dst = Join-Path $env:LOCALAPPDATA 'Programs\G77 Foto 360'
Get-Process -Name 'G77_Foto360' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'G77 Foto 360.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'G77 Foto 360') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\G77Foto360' -Recurse -Force -ErrorAction SilentlyContinue
Set-Location $env:TEMP
Remove-Item $dst -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'G77 Foto 360 disinstallato.' -ForegroundColor Green
Start-Sleep -Seconds 2
