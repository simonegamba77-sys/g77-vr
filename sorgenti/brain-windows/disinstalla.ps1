# Disinstalla G77 Brain VR - by Simone Gamba
$dst = Join-Path $env:LOCALAPPDATA 'Programs\G77 Brain VR'
Get-Process -Name 'G77_BrainVR' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'G77 Brain VR.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'G77 Brain VR') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\G77BrainVR' -Recurse -Force -ErrorAction SilentlyContinue
Set-Location $env:TEMP
Remove-Item $dst -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'G77 Brain VR disinstallato.' -ForegroundColor Green
Start-Sleep -Seconds 2
