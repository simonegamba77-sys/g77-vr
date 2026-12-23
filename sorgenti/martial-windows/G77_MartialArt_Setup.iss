; Installer Inno Setup di G77 Martial Art - by Simone Gamba
[Setup]
AppName=G77 Martial Art
AppVersion=2.0
AppPublisher=Simone Gamba
DefaultDirName={localappdata}\Programs\G77 Martial Art
DefaultGroupName=G77 Martial Art
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=G77_MartialArt_Setup
SetupIconFile=G77_MartialArt.ico
UninstallDisplayIcon={app}\G77_MartialArt.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Files]
Source: "G77_MartialArt.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_MartialArt.html"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_MartialArt.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_MartialArt.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "LEGGIMI.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "G77_MartialArt.apk"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist

[Icons]
Name: "{group}\G77 Martial Art"; Filename: "{app}\G77_MartialArt.exe"; IconFilename: "{app}\G77_MartialArt.ico"
Name: "{group}\Disinstalla G77 Martial Art"; Filename: "{uninstallexe}"
Name: "{userdesktop}\G77 Martial Art"; Filename: "{app}\G77_MartialArt.exe"; IconFilename: "{app}\G77_MartialArt.ico"

[Run]
Filename: "{app}\G77_MartialArt.exe"; Description: "Avvia G77 Martial Art"; Flags: nowait postinstall skipifsilent
