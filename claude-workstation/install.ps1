#requires -Version 5.1
<#
.SYNOPSIS
    Installe Claude Workstation pour l'utilisateur courant (aucun droit administrateur).

.DESCRIPTION
    - Copie server.ps1, uninstall.ps1, web\, config.default.json et l'icone dans
      %LOCALAPPDATA%\ClaudeWorkstation\app (remplace une version precedente).
    - Cree le dossier %USERPROFILE%\Projets s'il n'existe pas (hors OneDrive).
    - Cree le raccourci "Claude Workstation" dans le menu Demarrer
      (touches Ctrl+Alt+Maj+W) et, sauf -NoDesktopShortcut, sur le Bureau.
    - Avec -AtLogon : ouvre aussi l'accueil a l'ouverture de session
      (raccourci dans le dossier Demarrage). Desactive par defaut.
    Rien n'est ecrit dans le registre, aucun service ni tache planifiee n'est cree,
    rien ne tourne en arriere-plan. uninstall.ps1 retire tout.

    Fichier volontairement en ASCII (Windows PowerShell 5.1).
#>
[CmdletBinding()]
param(
    [switch]$AtLogon,
    [switch]$NoDesktopShortcut,
    [switch]$Start
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

function Say([string]$Text, [string]$Color = 'Gray') { Write-Host $Text -ForegroundColor $Color }

if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) { Say 'Claude Workstation ne s''installe que sous Windows.' Red; exit 1 }
if ($ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage') {
    Say ('PowerShell est en mode restreint sur ce PC (' + $ExecutionContext.SessionState.LanguageMode + ') : installation impossible, rien n''a ete modifie.') Red
    exit 3
}

$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$needed = @('server.ps1', 'uninstall.ps1', 'config.default.json', 'claude-workstation.ico', 'web\index.html', 'web\app.css', 'web\app.js', 'web\icon.svg')
foreach ($n in $needed) {
    if (-not (Test-Path -LiteralPath (Join-Path $src $n))) { Say ('Fichier manquant a cote de install.ps1 : ' + $n + '. Rien n''a ete modifie.') Red; exit 1 }
}

$root = Join-Path $env:LOCALAPPDATA 'ClaudeWorkstation'
$app = Join-Path $root 'app'
$created = New-Object System.Collections.Generic.List[string]

# Une fenetre deja ouverte garde l'ancienne version jusqu'a sa fermeture : on previent.
$session = Join-Path $root 'session.json'
if (Test-Path -LiteralPath $session) {
    try {
        $s = Get-Content -LiteralPath $session -Raw | ConvertFrom-Json
        if (Get-Process -Id ([int]$s.pid) -ErrorAction SilentlyContinue) { Say 'Claude Workstation est ouvert : la nouvelle version sera utilisee au prochain lancement.' Yellow }
    } catch { }
}

# 1. Fichiers de l'application
if (-not (Test-Path -LiteralPath $root)) { [void](New-Item -ItemType Directory -Path $root) }
if (Test-Path -LiteralPath $app) { Remove-Item -LiteralPath $app -Recurse -Force }
[void](New-Item -ItemType Directory -Path (Join-Path $app 'web'))
foreach ($n in $needed) { Copy-Item -LiteralPath (Join-Path $src $n) -Destination (Join-Path $app $n) -Force }
$created.Add($app)
Say ('Application copiee dans ' + $app) Green

# 2. Dossier des projets (jamais dans OneDrive : node_modules ne doit pas etre synchronise)
$projects = Join-Path $env:USERPROFILE 'Projets'
if (-not (Test-Path -LiteralPath $projects)) {
    [void](New-Item -ItemType Directory -Path $projects)
    $created.Add($projects)
    Say ('Dossier cree : ' + $projects) Green
} else {
    Say ('Dossier des projets : ' + $projects + ' (deja present, non modifie)')
}

# 3. Raccourcis
$ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$server = Join-Path $app 'server.ps1'
$icon = (Join-Path $app 'claude-workstation.ico') + ',0'
$shell = New-Object -ComObject WScript.Shell

function New-Shortcut([string]$Path, [string]$Hotkey) {
    $lnk = $shell.CreateShortcut($Path)
    $lnk.TargetPath = $ps
    $lnk.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $server + '"'
    $lnk.WorkingDirectory = $app
    $lnk.IconLocation = $icon
    $lnk.WindowStyle = 7
    $lnk.Description = 'Accueil Claude Workstation : Claude Code, VS Code, projets, etat du PC'
    if ($Hotkey) { $lnk.Hotkey = $Hotkey }
    $lnk.Save()
    $created.Add($Path)
    Say ('Raccourci : ' + $Path) Green
}

New-Shortcut (Join-Path ([Environment]::GetFolderPath('Programs')) 'Claude Workstation.lnk') 'CTRL+ALT+SHIFT+W'
if (-not $NoDesktopShortcut) { New-Shortcut (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Claude Workstation.lnk') '' }
if ($AtLogon) { New-Shortcut (Join-Path ([Environment]::GetFolderPath('Startup')) 'Claude Workstation.lnk') '' }

# 4. Trace de l'installation (pour le journal des modifications)
$log = Join-Path $root 'installation.txt'
$lines = @('Installation de Claude Workstation : ' + (Get-Date).ToString('yyyy-MM-dd HH:mm:ss'), 'Elements crees ou remplaces :') + ($created | ForEach-Object { '  ' + $_ }) + @('Retour arriere : powershell -NoProfile -ExecutionPolicy Bypass -File "' + (Join-Path $app 'uninstall.ps1') + '"')
[System.IO.File]::WriteAllLines($log, [string[]]$lines, (New-Object System.Text.UTF8Encoding($false)))
Say ''
Say 'Installation terminee. Lancez "Claude Workstation" depuis le menu Demarrer ou avec Ctrl+Alt+Maj+W.' Cyan
Say 'Fermer sa fenetre arrete tout : rien ne reste en arriere-plan.' Cyan

if ($Start) { Start-Process -FilePath $ps -ArgumentList ('-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $server + '"') -WindowStyle Hidden }
