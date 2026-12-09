; Installer Inno Setup di G77 Boxe VR - by Simone Gamba
[Setup]
AppName=G77 Boxe VR
AppVersion=1.0
AppPublisher=Simone Gamba
DefaultDirName={localappdata}\Programs\G77 Boxe VR
DefaultGroupName=G77 Boxe VR
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=G77_BoxeVR_Setup
SetupIconFile=G77_BoxeVR.ico
UninstallDisplayIcon={app}\G77_BoxeVR.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Files]
Source: "G77_BoxeVR.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_BoxeVR.html"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_BoxeVR.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_BoxeVR.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "LEGGIMI.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_BoxeVR.apk"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist

[Icons]
Name: "{group}\G77 Boxe VR"; Filename: "{app}\G77_BoxeVR.exe"; IconFilename: "{app}\G77_BoxeVR.ico"
Name: "{group}\Disinstalla G77 Boxe VR"; Filename: "{uninstallexe}"
Name: "{userdesktop}\G77 Boxe VR"; Filename: "{app}\G77_BoxeVR.exe"; IconFilename: "{app}\G77_BoxeVR.ico"

[Run]
Filename: "{app}\G77_BoxeVR.exe"; Description: "Avvia G77 Boxe VR"; Flags: nowait postinstall skipifsilent
