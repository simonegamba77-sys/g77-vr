; Installer Inno Setup di G77 Viaggi Astrali VR - by Simone Gamba
[Setup]
AppName=G77 Viaggi Astrali VR
AppVersion=2.0
AppPublisher=Simone Gamba
DefaultDirName={localappdata}\Programs\G77 Viaggi Astrali VR
DefaultGroupName=G77 Viaggi Astrali VR
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=G77_ViaggiAstraliVR_Setup
SetupIconFile=G77_ViaggiAstraliVR.ico
UninstallDisplayIcon={app}\G77_ViaggiAstraliVR.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Files]
Source: "G77_ViaggiAstraliVR.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_ViaggiAstraliVR.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_ViaggiAstraliVR.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "LEGGIMI.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_ViaggiAstraliVR.apk"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist

[Icons]
Name: "{group}\G77 Viaggi Astrali VR"; Filename: "{app}\G77_ViaggiAstraliVR.exe"; IconFilename: "{app}\G77_ViaggiAstraliVR.ico"
Name: "{group}\Disinstalla G77 Viaggi Astrali VR"; Filename: "{uninstallexe}"
Name: "{userdesktop}\G77 Viaggi Astrali VR"; Filename: "{app}\G77_ViaggiAstraliVR.exe"; IconFilename: "{app}\G77_ViaggiAstraliVR.ico"

[Run]
Filename: "{app}\G77_ViaggiAstraliVR.exe"; Description: "Avvia G77 Viaggi Astrali VR"; Flags: nowait postinstall skipifsilent
