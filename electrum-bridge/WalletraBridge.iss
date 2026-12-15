
#define MyAppName "Walletra Bridge"
#define MyAppVersion "3.1.0"
#define MyAppPublisher "Walletra"
#define MyAppExeName "WalletraBridge.exe"

[Setup]
AppId={{A71D6B2E-8C43-4F19-9A26-2D7B5E0C8134}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\Walletra Bridge
DefaultGroupName=Walletra Bridge
DisableProgramGroupPage=yes
PrivilegesRequired=admin
ArchitecturesAllowed=x64
ArchitecturesInstallIn64BitMode=x64
OutputDir=installer-output
OutputBaseFilename=Walletra-Bridge-Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\WalletraBridge.exe

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"; Flags: unchecked

[Files]
Source: "dist\WalletraBridge.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\Walletra Bridge"; Filename: "{app}\WalletraBridge.exe"
Name: "{autodesktop}\Walletra Bridge"; Filename: "{app}\WalletraBridge.exe"; Tasks: desktopicon

[UninstallDelete]
Type: files; Name: "{app}\WalletraBridge.exe"
