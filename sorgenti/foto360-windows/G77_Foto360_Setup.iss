; Installer Inno Setup di G77 Foto 360 - by Simone Gamba
[Setup]
AppName=G77 Foto 360
AppVersion=4.0
AppPublisher=Simone Gamba
DefaultDirName={localappdata}\Programs\G77 Foto 360
DefaultGroupName=G77 Foto 360
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=G77_Foto360_Setup
SetupIconFile=G77_Foto360.ico
UninstallDisplayIcon={app}\G77_Foto360.ico
Compression=lzma2
SolidCompression=yes
CloseApplications=force
ArchitecturesInstallIn64BitMode=x64compatible
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Files]
Source: "G77_Foto360.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_Foto360.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_Foto360.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "web\*"; DestDir: "{app}\web"; Flags: ignoreversion recursesubdirs
Source: "ia\*"; DestDir: "{app}\ia"; Flags: ignoreversion recursesubdirs
Source: "scena.dgl"; DestDir: "{app}"; Flags: ignoreversion
Source: "LEGGIMI.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_Foto360.apk"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist

[Icons]
Name: "{group}\G77 Foto 360"; Filename: "{app}\G77_Foto360.exe"; IconFilename: "{app}\G77_Foto360.ico"
Name: "{group}\Disinstalla G77 Foto 360"; Filename: "{uninstallexe}"
Name: "{userdesktop}\G77 Foto 360"; Filename: "{app}\G77_Foto360.exe"; IconFilename: "{app}\G77_Foto360.ico"

[Run]
Filename: "{app}\G77_Foto360.exe"; Parameters: "/tutto"; Flags: nowait skipifnotsilent
Filename: "{app}\G77_Foto360.exe"; Description: "Avvia G77 Foto 360"; Flags: nowait postinstall skipifsilent
