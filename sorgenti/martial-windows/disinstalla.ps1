# Disinstalla G77 Martial Art - by Simone Gamba
$dst = Join-Path $env:LOCALAPPDATA 'Programs\G77 Martial Art'
Get-Process -Name 'G77_MartialArt' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'G77 Martial Art.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'G77 Martial Art') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\G77MartialArt' -Recurse -Force -ErrorAction SilentlyContinue
Set-Location $env:TEMP
Remove-Item $dst -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'G77 Martial Art disinstallato.' -ForegroundColor Green
Start-Sleep -Seconds 2
