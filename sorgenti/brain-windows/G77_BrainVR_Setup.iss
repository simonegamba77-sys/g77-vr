; Installer Inno Setup di G77 Brain VR - by Simone Gamba
[Setup]
AppName=G77 Brain VR
AppVersion=1.0
AppPublisher=Simone Gamba
DefaultDirName={localappdata}\Programs\G77 Brain VR
DefaultGroupName=G77 Brain VR
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=G77_BrainVR_Setup
SetupIconFile=G77_BrainVR.ico
UninstallDisplayIcon={app}\G77_BrainVR.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Files]
Source: "G77_BrainVR.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_BrainVR.html"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_BrainVR.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_BrainVR.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "LEGGIMI.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_BrainVR.apk"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist

[Icons]
Name: "{group}\G77 Brain VR"; Filename: "{app}\G77_BrainVR.exe"; IconFilename: "{app}\G77_BrainVR.ico"
Name: "{group}\Disinstalla G77 Brain VR"; Filename: "{uninstallexe}"
Name: "{userdesktop}\G77 Brain VR"; Filename: "{app}\G77_BrainVR.exe"; IconFilename: "{app}\G77_BrainVR.ico"

[Run]
Filename: "{app}\G77_BrainVR.exe"; Description: "Avvia G77 Brain VR"; Flags: nowait postinstall skipifsilent
