# Disinstalla G77 Viaggi nel Tempo - by Simone Gamba
$dst = Join-Path $env:LOCALAPPDATA 'Programs\G77 Viaggi nel Tempo'
Get-Process -Name 'G77_ViaggiNelTempo' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'G77 Viaggi nel Tempo.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'G77 Viaggi nel Tempo') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\G77ViaggiNelTempo' -Recurse -Force -ErrorAction SilentlyContinue
Set-Location $env:TEMP
Remove-Item $dst -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'G77 Viaggi nel Tempo disinstallato.' -ForegroundColor Green
Start-Sleep -Seconds 2
