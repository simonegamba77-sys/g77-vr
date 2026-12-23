; Installer Inno Setup di G77 Esplora - by Simone Gamba
[Setup]
AppName=G77 Esplora
AppVersion=1.0
AppPublisher=Simone Gamba
DefaultDirName={localappdata}\Programs\G77 Esplora
DefaultGroupName=G77 Esplora
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=G77_Esplora_Setup
SetupIconFile=G77_Esplora.ico
UninstallDisplayIcon={app}\G77_Esplora.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Files]
Source: "G77_Esplora.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_Esplora.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_Esplora.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "LEGGIMI.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_Esplora.apk"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist

[Icons]
Name: "{group}\G77 Esplora"; Filename: "{app}\G77_Esplora.exe"; IconFilename: "{app}\G77_Esplora.ico"
Name: "{group}\Disinstalla G77 Esplora"; Filename: "{uninstallexe}"
Name: "{userdesktop}\G77 Esplora"; Filename: "{app}\G77_Esplora.exe"; IconFilename: "{app}\G77_Esplora.ico"

[Run]
Filename: "{app}\G77_Esplora.exe"; Description: "Avvia G77 Esplora"; Flags: nowait postinstall skipifsilent
