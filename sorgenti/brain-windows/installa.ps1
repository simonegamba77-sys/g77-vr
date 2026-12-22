# Installer di G77 Brain VR - by Simone Gamba
$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$dst = Join-Path $env:LOCALAPPDATA 'Programs\G77 Brain VR'
Write-Host ''
Write-Host '  G77 Brain VR - installazione' -ForegroundColor Cyan
Write-Host '  by Simone Gamba' -ForegroundColor DarkGray
Write-Host ''
Get-Process -Name 'G77_BrainVR' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $dst | Out-Null
foreach ($f in 'G77_BrainVR.exe','G77_BrainVR.html','G77_BrainVR.ico','G77_BrainVR.png','disinstalla.ps1','LEGGIMI.txt') {
  $p = Join-Path $src $f
  if (Test-Path $p) { Copy-Item $p $dst -Force }
}
$apk = Join-Path $src 'G77_BrainVR.apk'
if (Test-Path $apk) { Copy-Item $apk $dst -Force }
$exe = Join-Path $dst 'G77_BrainVR.exe'
$ico = Join-Path $dst 'G77_BrainVR.ico'
$ws = New-Object -ComObject WScript.Shell
$desk = [Environment]::GetFolderPath('Desktop')
$menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'G77 Brain VR'
New-Item -ItemType Directory -Force -Path $menu | Out-Null
foreach ($lnk in (Join-Path $desk 'G77 Brain VR.lnk'), (Join-Path $menu 'G77 Brain VR.lnk')) {
  $s = $ws.CreateShortcut($lnk); $s.TargetPath = $exe; $s.WorkingDirectory = $dst; $s.IconLocation = "$ico,0"; $s.Description = 'G77 Brain VR - by Simone Gamba'; $s.Save()
}
$u = $ws.CreateShortcut((Join-Path $menu 'Disinstalla G77 Brain VR.lnk'))
$u.TargetPath = 'powershell.exe'; $u.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$dst\disinstalla.ps1`""; $u.IconLocation = "$ico,0"; $u.Save()
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\G77BrainVR'
New-Item -Path $key -Force | Out-Null
Set-ItemProperty $key DisplayName 'G77 Brain VR'
Set-ItemProperty $key DisplayVersion '1.0'
Set-ItemProperty $key Publisher 'Simone Gamba'
Set-ItemProperty $key DisplayIcon $ico
Set-ItemProperty $key InstallLocation $dst
Set-ItemProperty $key UninstallString "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$dst\disinstalla.ps1`""
Set-ItemProperty $key NoModify 1 -Type DWord
Set-ItemProperty $key NoRepair 1 -Type DWord
Write-Host '  Installato in:' $dst -ForegroundColor Green
Write-Host '  Icona sul Desktop e nel menu Start: G77 Brain VR' -ForegroundColor Green
Start-Process $exe
