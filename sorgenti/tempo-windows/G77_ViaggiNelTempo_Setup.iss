; Installer Inno Setup di G77 Viaggi nel Tempo - by Simone Gamba
[Setup]
AppName=G77 Viaggi nel Tempo
AppVersion=1.0
AppPublisher=Simone Gamba
DefaultDirName={localappdata}\Programs\G77 Viaggi nel Tempo
DefaultGroupName=G77 Viaggi nel Tempo
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=G77_ViaggiNelTempo_Setup
SetupIconFile=G77_ViaggiNelTempo.ico
UninstallDisplayIcon={app}\G77_ViaggiNelTempo.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Files]
Source: "G77_ViaggiNelTempo.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_ViaggiNelTempo.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_ViaggiNelTempo.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "LEGGIMI.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_ViaggiNelTempo.apk"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist

[Icons]
Name: "{group}\G77 Viaggi nel Tempo"; Filename: "{app}\G77_ViaggiNelTempo.exe"; IconFilename: "{app}\G77_ViaggiNelTempo.ico"
Name: "{group}\Disinstalla G77 Viaggi nel Tempo"; Filename: "{uninstallexe}"
Name: "{userdesktop}\G77 Viaggi nel Tempo"; Filename: "{app}\G77_ViaggiNelTempo.exe"; IconFilename: "{app}\G77_ViaggiNelTempo.ico"

[Run]
Filename: "{app}\G77_ViaggiNelTempo.exe"; Description: "Avvia G77 Viaggi nel Tempo"; Flags: nowait postinstall skipifsilent
