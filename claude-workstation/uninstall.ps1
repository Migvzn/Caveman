#requires -Version 5.1
<#
.SYNOPSIS
    Retire Claude Workstation : raccourcis et dossier de l'application.

.DESCRIPTION
    - Supprime les raccourcis "Claude Workstation" (menu Demarrer, Bureau, Demarrage).
    - Supprime %LOCALAPPDATA%\ClaudeWorkstation\app.
    - Garde vos reglages (config.json, state.json) sauf avec -RemoveSettings.
    - Ne touche JAMAIS au dossier Projets ni a vos projets.

    Fichier volontairement en ASCII (Windows PowerShell 5.1).
#>
[CmdletBinding()]
param([switch]$RemoveSettings)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

function Say([string]$Text, [string]$Color = 'Gray') { Write-Host $Text -ForegroundColor $Color }

$root = Join-Path $env:LOCALAPPDATA 'ClaudeWorkstation'
$session = Join-Path $root 'session.json'
if (Test-Path -LiteralPath $session) {
    try {
        $s = Get-Content -LiteralPath $session -Raw | ConvertFrom-Json
        if (Get-Process -Id ([int]$s.pid) -ErrorAction SilentlyContinue) {
            Say 'Claude Workstation est ouvert : fermez sa fenetre (bouton marche/arret en haut a droite), puis relancez ce script. Rien n''a ete modifie.' Yellow
            exit 1
        }
    } catch { }
}

$links = @(
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'Claude Workstation.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Claude Workstation.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Startup')) 'Claude Workstation.lnk')
)
foreach ($l in $links) {
    if (Test-Path -LiteralPath $l) { Remove-Item -LiteralPath $l -Force; Say ('Raccourci retire : ' + $l) Green }
}

$app = Join-Path $root 'app'
if (Test-Path -LiteralPath $app) { Remove-Item -LiteralPath $app -Recurse -Force; Say ('Dossier retire : ' + $app) Green }

if ($RemoveSettings) {
    foreach ($f in @('config.json', 'state.json', 'session.json', 'workstation.log', 'installation.txt')) {
        $p = Join-Path $root $f
        if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Force }
    }
    if ((Test-Path -LiteralPath $root) -and -not (Get-ChildItem -LiteralPath $root -Force)) { Remove-Item -LiteralPath $root -Force }
    Say 'Reglages retires.' Green
} else {
    Say ('Reglages conserves dans ' + $root + ' (ajoutez -RemoveSettings pour les retirer).')
}
Say 'Claude Workstation est desinstalle. Le dossier Projets et vos projets n''ont pas ete touches.' Cyan
