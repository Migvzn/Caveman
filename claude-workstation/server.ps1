#requires -Version 5.1
<#
.SYNOPSIS
    Claude Workstation : petit pont local entre la page d'accueil et Windows.

.DESCRIPTION
    - Ecoute uniquement sur 127.0.0.1 (port libre entre 47821 et 47840).
    - Sert les fichiers du dossier web\ et une petite API protegee par :
        * un jeton aleatoire cree a chaque lancement (en-tete X-WS-Token) ;
        * un controle de l'en-tete Host (contre le DNS rebinding) ;
        * un controle de l'origine (Origin, Sec-Fetch-Site) ;
        * aucune autorisation CORS : une autre page web ne peut rien demander.
    - N'execute qu'une liste fermee d'actions : ouvrir Claude Code, VS Code,
      l'Explorateur, un terminal, lancer "npm run dev" dans un terminal visible,
      creer un projet. La page n'envoie jamais de chemin : elle envoie
      l'identifiant d'un projet ou d'un dossier que le serveur connait deja.
    - S'arrete seul quand la fenetre est fermee (plus de signal de vie).
      Rien ne reste en arriere-plan.

    Fichier volontairement en ASCII : Windows PowerShell 5.1 lit sans BOM en ANSI.

.PARAMETER Demo
    Aucune action n'est executee (tests) : elles sont seulement journalisees.
#>
[CmdletBinding()]
param(
    [int]$Port = 0,
    [string]$DataDir = '',
    [switch]$NoBrowser,
    [switch]$Demo
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

# ---------------------------------------------------------------- contexte
$script:OnWindows = [Environment]::OSVersion.Platform -eq [PlatformID]::Win32NT
$script:AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$script:WebDir = Join-Path $script:AppDir 'web'
$script:Utf8 = New-Object System.Text.UTF8Encoding($false)
$script:Latin1 = [System.Text.Encoding]::GetEncoding(28591)
$script:DemoMode = [bool]$Demo

if (-not $DataDir) {
    if ($script:OnWindows) { $DataDir = Join-Path $env:LOCALAPPDATA 'ClaudeWorkstation' }
    else { $DataDir = Join-Path $HOME '.claude-workstation' }
}
$script:DataDir = $DataDir
if (-not (Test-Path -LiteralPath $DataDir)) { [void](New-Item -ItemType Directory -Path $DataDir -Force) }
$script:LogFile = Join-Path $DataDir 'workstation.log'
$script:StateFile = Join-Path $DataDir 'state.json'
$script:SessionFile = Join-Path $DataDir 'session.json'
$script:ConfigFile = Join-Path $DataDir 'config.json'

# Fichiers servis : liste fermee, aucun chemin venant de la requete.
$script:StaticFiles = @{
    '/'            = @('index.html', 'text/html; charset=utf-8')
    '/index.html'  = @('index.html', 'text/html; charset=utf-8')
    '/app.css'     = @('app.css', 'text/css; charset=utf-8')
    '/app.js'      = @('app.js', 'text/javascript; charset=utf-8')
    '/icon.svg'    = @('icon.svg', 'image/svg+xml')
    '/favicon.ico' = @('icon.svg', 'image/svg+xml')
}

# ---------------------------------------------------------------- outils
function Write-Log([string]$Message) {
    try {
        $line = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + '  ' + $Message + "`r`n"
        [System.IO.File]::AppendAllText($script:LogFile, $line, $script:Utf8)
    } catch { }
}

function Read-JsonFile([string]$Path) {
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $null }
    try {
        $txt = [System.IO.File]::ReadAllText($Path, $script:Utf8)
        if ([string]::IsNullOrWhiteSpace($txt)) { return $null }
        return ($txt | ConvertFrom-Json)
    } catch {
        Write-Log ('JSON illisible : ' + $Path + ' : ' + $_.Exception.Message)
        return $null
    }
}

function Write-JsonFile([string]$Path, $Object) {
    $json = $Object | ConvertTo-Json -Depth 8
    [System.IO.File]::WriteAllText($Path, $json, $script:Utf8)
}

function Get-Prop($Object, [string]$Name, $Default) {
    if ($null -eq $Object) { return $Default }
    if ($Object -is [System.Collections.IDictionary]) {
        if ($Object.Contains($Name) -and $null -ne $Object[$Name]) { return $Object[$Name] }
        return $Default
    }
    $p = $Object.PSObject.Properties[$Name]
    if ($null -eq $p -or $null -eq $p.Value) { return $Default }
    return $p.Value
}

function Get-ShortId([string]$Text) {
    $sha = [System.Security.Cryptography.SHA1]::Create()
    try {
        $bytes = $sha.ComputeHash($script:Utf8.GetBytes($Text.ToLowerInvariant()))
        return ([System.BitConverter]::ToString($bytes, 0, 6) -replace '-', '').ToLowerInvariant()
    } finally { $sha.Dispose() }
}

function New-Token {
    $buf = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($buf) } finally { $rng.Dispose() }
    return ([System.BitConverter]::ToString($buf) -replace '-', '').ToLowerInvariant()
}

function Get-IsoUtc([datetime]$Date) {
    return $Date.ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
}

function Get-DownloadsFolder {
    if ($script:OnWindows) {
        $key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders'
        $name = '{374DE290-123F-4565-9164-39C4925E467B}'
        try {
            $v = (Get-ItemProperty -LiteralPath $key -Name $name -ErrorAction Stop).$name
            if ($v) { return [Environment]::ExpandEnvironmentVariables([string]$v) }
        } catch { }
    }
    return (Join-Path $HOME 'Downloads')
}

function Resolve-ConfigPath([string]$Raw) {
    if ([string]::IsNullOrWhiteSpace($Raw)) { return $null }
    if ($Raw -like 'special:*') {
        $key = $Raw.Substring(8)
        if ($key -eq 'Downloads') { return (Get-DownloadsFolder) }
        try { $p = [Environment]::GetFolderPath([Environment+SpecialFolder]$key) } catch { return $null }
        if ($p) { return $p }
        return $null
    }
    $p = [Environment]::ExpandEnvironmentVariables($Raw)
    if ($p -eq '~' -or $p.StartsWith('~/') -or $p.StartsWith('~\')) { $p = $HOME + $p.Substring(1) }
    return $p
}

function Get-CleanDir([string]$Path) {
    # Sans barre oblique finale : "C:\dossier\" casserait les guillemets d'une ligne de commande.
    $p = $Path.TrimEnd('\', '/')
    if ($p -match '^[A-Za-z]:$') { $p += '\.' }
    if (-not $p) { $p = $Path }
    return $p
}

function Update-ProcessPath {
    # Reprend le PATH du registre : un outil installe apres l'ouverture de session est trouve.
    if (-not $script:OnWindows) { return }
    try {
        $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
        $user = [Environment]::GetEnvironmentVariable('Path', 'User')
        $parts = New-Object System.Collections.Generic.List[string]
        foreach ($chunk in @($machine, $user, $env:Path)) {
            if (-not $chunk) { continue }
            foreach ($p in ($chunk -split ';')) {
                if ($p -and -not $parts.Contains($p)) { $parts.Add($p) }
            }
        }
        $env:Path = ($parts -join ';')
    } catch { }
}

# ---------------------------------------------------------------- configuration
function Import-Config {
    $default = Read-JsonFile (Join-Path $script:AppDir 'config.default.json')
    if (-not (Test-Path -LiteralPath $script:ConfigFile)) {
        $src = Join-Path $script:AppDir 'config.default.json'
        if (Test-Path -LiteralPath $src) { Copy-Item -LiteralPath $src -Destination $script:ConfigFile }
    }
    $user = Read-JsonFile $script:ConfigFile
    $cfg = @{}
    foreach ($k in @('projectRoots', 'projects', 'folders', 'links', 'browser', 'window')) {
        $v = Get-Prop $user $k $null
        if ($null -eq $v) { $v = Get-Prop $default $k $null }
        $cfg[$k] = $v
    }
    if (-not $cfg['browser']) { $cfg['browser'] = 'edge' }
    if (-not $cfg['window']) { $cfg['window'] = 'maximized' }

    $roots = New-Object System.Collections.Generic.List[string]
    foreach ($r in @($cfg['projectRoots'])) {
        $p = Resolve-ConfigPath ([string]$r)
        if ($p -and -not $roots.Contains($p)) { $roots.Add($p) }
    }
    if ($roots.Count -eq 0) { $roots.Add((Join-Path $HOME 'Projets')) }
    $script:ProjectRoots = $roots

    # Projets isoles, ranges ailleurs que dans les dossiers de projets
    $extra = New-Object System.Collections.Generic.List[string]
    foreach ($e in @($cfg['projects'])) {
        if ($null -eq $e) { continue }
        $p = Resolve-ConfigPath ([string]$e)
        if ($p -and -not $extra.Contains($p)) { $extra.Add($p) }
    }
    $script:ExtraProjects = $extra

    $folders = New-Object System.Collections.Generic.List[object]
    foreach ($f in @($cfg['folders'])) {
        if ($null -eq $f) { continue }
        $p = Resolve-ConfigPath ([string](Get-Prop $f 'path' ''))
        $label = [string](Get-Prop $f 'label' '')
        if (-not $p) { continue }
        if (-not $label) { $label = Split-Path -Leaf $p }
        $folders.Add(@{ label = $label; path = $p })
    }
    $script:Folders = $folders

    $links = New-Object System.Collections.Generic.List[object]
    foreach ($l in @($cfg['links'])) {
        if ($null -eq $l) { continue }
        $url = [string](Get-Prop $l 'url' '')
        if ($url -notmatch '^https?://[^\s"<>]+$') { continue }
        $links.Add([ordered]@{ label = [string](Get-Prop $l 'label' $url); url = $url; note = [string](Get-Prop $l 'note' '') })
    }
    $script:Links = $links.ToArray()
    $script:Config = $cfg
}

# ---------------------------------------------------------------- outils installes
function Find-Program([string[]]$Candidates, [string]$CommandName) {
    foreach ($c in $Candidates) {
        if ($c -and (Test-Path -LiteralPath $c -PathType Leaf)) { return $c }
    }
    if ($CommandName) {
        $cmd = Get-Command -Name $CommandName -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($cmd) { return $cmd.Path }
    }
    return $null
}

function Get-ProgramVersion([string]$Path) {
    if (-not $Path) { return '' }
    try {
        $v = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($Path).ProductVersion
        if ($v) {
            $v = ($v -split '[ +]')[0]
            $v = $v -replace '\.windows\..*$', ''
            return $v
        }
    } catch { }
    return ''
}

function Get-Tools {
    if ($script:ToolsAt -and ((Get-Date) - $script:ToolsAt).TotalSeconds -lt 60) { return $script:Tools }
    Update-ProcessPath
    $la = $env:LOCALAPPDATA; $pf = $env:ProgramFiles; $ad = $env:APPDATA
    $codeCandidates = @()
    if ($la) { $codeCandidates += (Join-Path $la 'Programs\Microsoft VS Code\Code.exe') }
    if ($pf) { $codeCandidates += (Join-Path $pf 'Microsoft VS Code\Code.exe') }
    $code = Find-Program $codeCandidates $null
    if (-not $code) {
        $codeCmd = Find-Program @() 'code.cmd'
        if ($codeCmd) {
            $guess = Join-Path (Split-Path -Parent (Split-Path -Parent $codeCmd)) 'Code.exe'
            if (Test-Path -LiteralPath $guess) { $code = $guess }
        }
    }
    if (-not $code -and -not $script:OnWindows) { $code = Find-Program @() 'code' }

    $claudeCandidates = @((Join-Path $HOME '.local\bin\claude.exe'))
    if ($ad) { $claudeCandidates += (Join-Path $ad 'npm\claude.cmd') }
    $claude = Find-Program $claudeCandidates 'claude'

    $gitCandidates = @()
    if ($pf) { $gitCandidates += (Join-Path $pf 'Git\cmd\git.exe') }
    $git = Find-Program $gitCandidates 'git'

    $nodeCandidates = @()
    if ($pf) { $nodeCandidates += (Join-Path $pf 'nodejs\node.exe') }
    $node = Find-Program $nodeCandidates 'node'
    $npm = $null
    if ($script:OnWindows) { $npm = Find-Program @() 'npm.cmd' } else { $npm = Find-Program @() 'npm' }

    $wt = $null
    if ($script:OnWindows) {
        $wt = Find-Program @() 'wt.exe'
        if (-not $wt -and $la) {
            $alias = Join-Path $la 'Microsoft\WindowsApps\wt.exe'
            if (Test-Path -LiteralPath $alias) { $wt = $alias }
        }
    }

    $nodeVersion = Get-ProgramVersion $node
    $script:Tools = [ordered]@{
        claude = @{ path = $claude; version = '' }
        code   = @{ path = $code; version = (Get-ProgramVersion $code) }
        git    = @{ path = $git; version = (Get-ProgramVersion $git) }
        node   = @{ path = $node; version = $nodeVersion }
        npm    = @{ path = $npm; version = '' }
        wt     = @{ path = $wt; version = '' }
    }
    $script:ToolsAt = Get-Date
    return $script:Tools
}

function Get-ToolsPublic {
    $t = Get-Tools
    $out = [ordered]@{}
    foreach ($k in $t.Keys) {
        $out[$k] = [ordered]@{ found = [bool]$t[$k].path; version = [string]$t[$k].version }
    }
    return $out
}

# ---------------------------------------------------------------- etat (projets ouverts)
function Get-OpenedMap {
    $state = Read-JsonFile $script:StateFile
    $map = @{}
    $opened = Get-Prop $state 'opened' $null
    if ($opened) {
        foreach ($p in $opened.PSObject.Properties) {
            try { $map[$p.Name] = [datetime]::Parse([string]$p.Value, [Globalization.CultureInfo]::InvariantCulture, [Globalization.DateTimeStyles]::RoundtripKind) } catch { }
        }
    }
    return $map
}

function Set-Opened([string]$Path) {
    try {
        $map = Get-OpenedMap
        $map[$Path] = (Get-Date).ToUniversalTime()
        # On garde les 100 plus recents.
        $keep = [ordered]@{}
        foreach ($e in ($map.GetEnumerator() | Sort-Object -Property Value -Descending | Select-Object -First 100)) {
            $keep[$e.Key] = Get-IsoUtc $e.Value
        }
        Write-JsonFile $script:StateFile ([ordered]@{ opened = $keep })
        $script:ProjectsAt = $null
    } catch { Write-Log ('Etat non enregistre : ' + $_.Exception.Message) }
}

# ---------------------------------------------------------------- projets
function Get-ProjectInfo([System.IO.DirectoryInfo]$Dir, [hashtable]$Opened) {
    $path = $Dir.FullName
    $last = $Dir.LastWriteTimeUtc
    $isGit = $false
    $branch = ''
    $gitDir = Join-Path $path '.git'
    if (Test-Path -LiteralPath $gitDir -PathType Container) {
        $isGit = $true
        try {
            $head = [System.IO.File]::ReadAllText((Join-Path $gitDir 'HEAD')).Trim()
            if ($head -match '^ref:\s*refs/heads/(.+)$') { $branch = $Matches[1] }
            elseif ($head.Length -ge 7) { $branch = $head.Substring(0, 7) }
        } catch { }
        foreach ($f in @('index', 'HEAD', 'FETCH_HEAD')) {
            $fp = Join-Path $gitDir $f
            if (Test-Path -LiteralPath $fp -PathType Leaf) {
                $t = (Get-Item -LiteralPath $fp -Force).LastWriteTimeUtc
                if ($t -gt $last) { $last = $t }
            }
        }
    } elseif (Test-Path -LiteralPath $gitDir -PathType Leaf) {
        $isGit = $true
    }

    $tags = New-Object System.Collections.Generic.List[string]
    $hasDev = $false
    $pkgPath = Join-Path $path 'package.json'
    $deps = @{}
    if (Test-Path -LiteralPath $pkgPath -PathType Leaf) {
        $t = (Get-Item -LiteralPath $pkgPath).LastWriteTimeUtc
        if ($t -gt $last) { $last = $t }
        $pkg = Read-JsonFile $pkgPath
        foreach ($sec in @('dependencies', 'devDependencies')) {
            $o = Get-Prop $pkg $sec $null
            if ($o) { foreach ($p in $o.PSObject.Properties) { $deps[$p.Name] = $true } }
        }
        $scripts = Get-Prop $pkg 'scripts' $null
        if ($scripts -and $scripts.PSObject.Properties['dev']) { $hasDev = $true }
    }
    $depNames = @($deps.Keys)
    if ($deps.ContainsKey('next')) { $tags.Add('Next.js') }
    elseif ($deps.ContainsKey('react')) { $tags.Add('React') }
    if ($deps.ContainsKey('vite')) { $tags.Add('Vite') }
    if ($deps.ContainsKey('typescript') -or (Test-Path -LiteralPath (Join-Path $path 'tsconfig.json'))) { $tags.Add('TypeScript') }
    if ($deps.ContainsKey('tailwindcss') -or $deps.ContainsKey('@tailwindcss/postcss')) { $tags.Add('Tailwind') }
    if (@($depNames -like '@supabase/*').Count -gt 0 -or (Test-Path -LiteralPath (Join-Path $path 'supabase\config.toml'))) { $tags.Add('Supabase') }
    if (@($depNames -like '@shopify/*').Count -gt 0 -or
        (Test-Path -LiteralPath (Join-Path $path 'shopify.app.toml')) -or
        (Test-Path -LiteralPath (Join-Path $path 'shopify.theme.toml')) -or
        (Test-Path -LiteralPath (Join-Path $path 'layout\theme.liquid'))) { $tags.Add('Shopify') }

    $openedAt = $null
    if ($Opened.ContainsKey($path)) { $openedAt = $Opened[$path] }
    $activity = $last
    if ($openedAt -and $openedAt -gt $activity) { $activity = $openedAt }

    $id = 'p' + (Get-ShortId $path)
    $script:Targets[$id] = @{ path = $path; label = $Dir.Name; kind = 'project'; hasDev = $hasDev }
    return [ordered]@{
        id       = $id
        name     = $Dir.Name
        path     = $path
        git      = $isGit
        branch   = $branch
        tags     = $tags.ToArray()
        hasDev   = $hasDev
        claudeMd = (Test-Path -LiteralPath (Join-Path $path 'CLAUDE.md'))
        modified = (Get-IsoUtc $last)
        opened   = $(if ($openedAt) { Get-IsoUtc $openedAt } else { $null })
        activity = (Get-IsoUtc $activity)
    }
}

function Get-Projects {
    if ($script:ProjectsAt -and ((Get-Date) - $script:ProjectsAt).TotalSeconds -lt 4) { return $script:ProjectsCache }
    $opened = Get-OpenedMap
    $list = New-Object System.Collections.Generic.List[object]
    foreach ($root in $script:ProjectRoots) {
        if (-not (Test-Path -LiteralPath $root -PathType Container)) { continue }
        $dirs = @(Get-ChildItem -LiteralPath $root -Directory -ErrorAction SilentlyContinue)
        foreach ($d in $dirs) {
            if ($d.Name.StartsWith('.')) { continue }
            if (($d.Attributes -band [System.IO.FileAttributes]::Hidden) -ne 0) { continue }
            if ($d.Name -eq 'node_modules') { continue }
            try { $list.Add((Get-ProjectInfo $d $opened)) } catch { Write-Log ('Projet ignore : ' + $d.FullName + ' : ' + $_.Exception.Message) }
            if ($list.Count -ge 200) { break }
        }
    }
    foreach ($p in $script:ExtraProjects) {
        if ($list.Count -ge 200) { break }
        if (-not (Test-Path -LiteralPath $p -PathType Container)) { continue }
        if (@($list | Where-Object { $_['path'] -eq $p }).Count -gt 0) { continue }
        try { $list.Add((Get-ProjectInfo (Get-Item -LiteralPath $p -Force) $opened)) } catch { Write-Log ('Projet ignore : ' + $p + ' : ' + $_.Exception.Message) }
    }
    $sorted = @($list | Sort-Object -Property @{ Expression = { $_['activity'] }; Descending = $true })
    $script:ProjectsCache = $sorted
    $script:ProjectsAt = Get-Date
    return $sorted
}

function Get-StatePayload {
    $tools = Get-ToolsPublic
    $projects = @(Get-Projects)
    $folders = New-Object System.Collections.Generic.List[object]
    foreach ($f in $script:Folders) {
        $id = 'f' + (Get-ShortId $f.path)
        $exists = Test-Path -LiteralPath $f.path -PathType Container
        $script:Targets[$id] = @{ path = $f.path; label = $f.label; kind = 'folder'; hasDev = $false }
        $folders.Add([ordered]@{ id = $id; label = $f.label; path = $f.path; exists = $exists })
    }
    $links = $script:Links
    $root = $script:ProjectRoots[0]
    $script:Targets['root'] = @{ path = $root; label = (Split-Path -Leaf $root); kind = 'root'; hasDev = $false }
    $user = [Environment]::UserName
    return [ordered]@{
        ok         = $true
        demo       = $script:DemoMode
        computer   = [Environment]::MachineName
        user       = $user
        root       = [ordered]@{ id = 'root'; label = (Split-Path -Leaf $root); path = $root; exists = (Test-Path -LiteralPath $root -PathType Container) }
        projects   = $projects
        folders    = $folders.ToArray()
        links      = $links
        tools      = $tools
        templates  = @('empty', 'next', 'next-supabase', 'vite-react', 'shopify-theme', 'clone')
        startedAt  = (Get-IsoUtc $script:StartedAt)
    }
}

# ---------------------------------------------------------------- mesures
function Get-CpuPercent {
    if ($script:OnWindows) {
        try {
            $r = Get-CimInstance -ClassName Win32_PerfRawData_PerfOS_Processor -Filter "Name='_Total'" -Property PercentProcessorTime, Timestamp_Sys100NS -ErrorAction Stop
            $idle = [double]$r.PercentProcessorTime
            $ts = [double]$r.Timestamp_Sys100NS
            $value = $null
            if ($script:PrevCpu) {
                $dT = $ts - $script:PrevCpu[1]
                if ($dT -gt 0) { $value = 100.0 * (1.0 - (($idle - $script:PrevCpu[0]) / $dT)) }
            }
            $script:PrevCpu = @($idle, $ts)
            return $value
        } catch {
            try {
                $l = @(Get-CimInstance -ClassName Win32_Processor -Property LoadPercentage -ErrorAction Stop | ForEach-Object { $_.LoadPercentage })
                if ($l.Count) { return [double](($l | Measure-Object -Average).Average) }
            } catch { }
            return $null
        }
    }
    try {
        $line = (Get-Content -LiteralPath '/proc/stat' -TotalCount 1)
        $n = @($line -split '\s+' | Select-Object -Skip 1 | Where-Object { $_ -ne '' } | ForEach-Object { [double]$_ })
        $idle = $n[3] + $n[4]
        $total = ($n | Measure-Object -Sum).Sum
        $value = $null
        if ($script:PrevCpu) {
            $dT = $total - $script:PrevCpu[1]
            if ($dT -gt 0) { $value = 100.0 * (1.0 - (($idle - $script:PrevCpu[0]) / $dT)) }
        }
        $script:PrevCpu = @($idle, $total)
        return $value
    } catch { return $null }
}

function Get-Memory {
    if ($script:OnWindows) {
        try {
            $os = Get-CimInstance -ClassName Win32_OperatingSystem -Property TotalVisibleMemorySize, FreePhysicalMemory -ErrorAction Stop
            return @([double]$os.TotalVisibleMemorySize * 1024, [double]$os.FreePhysicalMemory * 1024)
        } catch { return $null }
    }
    try {
        $total = 0; $avail = 0
        foreach ($l in (Get-Content -LiteralPath '/proc/meminfo' -TotalCount 5)) {
            if ($l -match '^MemTotal:\s+(\d+)') { $total = [double]$Matches[1] * 1024 }
            if ($l -match '^MemAvailable:\s+(\d+)') { $avail = [double]$Matches[1] * 1024 }
        }
        return @($total, $avail)
    } catch { return $null }
}

function Get-Disks {
    $out = New-Object System.Collections.Generic.List[object]
    foreach ($d in [System.IO.DriveInfo]::GetDrives()) {
        try {
            if ($d.DriveType -ne [System.IO.DriveType]::Fixed -or -not $d.IsReady) { continue }
            if ($d.TotalSize -lt 2GB) { continue }
            $name = $d.Name.TrimEnd('\')
            if (-not $script:OnWindows -and $name -ne '/') { continue }
            $out.Add([ordered]@{ name = $name; label = [string]$d.VolumeLabel; total = [double]$d.TotalSize; free = [double]$d.AvailableFreeSpace })
        } catch { }
    }
    return ,$out.ToArray()
}

function Get-Battery {
    if (-not $script:OnWindows) { return $null }
    if ($script:BatteryAt -and ((Get-Date) - $script:BatteryAt).TotalSeconds -lt 30) { return $script:BatteryCache }
    $res = $null
    try {
        $b = @(Get-CimInstance -ClassName Win32_Battery -Property EstimatedChargeRemaining, BatteryStatus -ErrorAction Stop)
        if ($b.Count -gt 0 -and $null -ne $b[0].EstimatedChargeRemaining) {
            $plugged = @(2, 3, 6, 7, 8, 9, 11) -contains [int]$b[0].BatteryStatus
            $charging = @(6, 7, 8, 9) -contains [int]$b[0].BatteryStatus
            $res = [ordered]@{ percent = [int]$b[0].EstimatedChargeRemaining; plugged = $plugged; charging = $charging }
        }
    } catch { }
    $script:BatteryCache = $res
    $script:BatteryAt = Get-Date
    return $res
}

function Get-TopProcesses {
    if ($script:TopAt -and ((Get-Date) - $script:TopAt).TotalSeconds -lt 10) { return $script:TopCache }
    $sum = @{}
    $count = @{}
    try {
        foreach ($p in (Get-Process -ErrorAction SilentlyContinue)) {
            $n = $p.ProcessName
            if ($n -eq 'Idle' -or $n -eq 'System') { continue }
            $ws = [double]$p.WorkingSet64
            if ($sum.ContainsKey($n)) { $sum[$n] += $ws; $count[$n] += 1 } else { $sum[$n] = $ws; $count[$n] = 1 }
        }
    } catch { }
    $top = New-Object System.Collections.Generic.List[object]
    foreach ($e in ($sum.GetEnumerator() | Sort-Object -Property Value -Descending | Select-Object -First 6)) {
        $top.Add([ordered]@{ name = $e.Key; bytes = $e.Value; count = $count[$e.Key] })
    }
    $script:TopCache = $top.ToArray()
    $script:TopAt = Get-Date
    return $script:TopCache
}

function Get-MetricsPayload {
    [void](Get-TopProcesses)
    $top = $script:TopCache
    $cpu = Get-CpuPercent
    if ($null -ne $cpu) { $cpu = [math]::Round([math]::Max(0, [math]::Min(100, $cpu)), 1) }
    $mem = Get-Memory
    $memObj = $null
    if ($mem) { $memObj = [ordered]@{ total = $mem[0]; available = $mem[1] } }
    return [ordered]@{
        ok      = $true
        cpu     = $cpu
        memory  = $memObj
        disks   = (Get-Disks)
        battery = (Get-Battery)
        top     = $top
        server  = [ordered]@{ pid = $PID; bytes = [double](Get-Process -Id $PID).WorkingSet64 }
    }
}

# ---------------------------------------------------------------- actions
function New-ActionError([string]$Code, [string]$Detail) {
    $e = New-Object System.Exception($Detail)
    $e.Data['code'] = $Code
    return $e
}

function Resolve-Target($Body) {
    $id = [string](Get-Prop $Body 'id' 'root')
    if ($id -notmatch '^(root|[pf][0-9a-f]{12})$') { throw (New-ActionError 'bad-request' 'identifiant invalide') }
    if (-not $script:Targets.ContainsKey($id)) { [void](Get-StatePayload) }
    if (-not $script:Targets.ContainsKey($id)) { throw (New-ActionError 'not-found' 'cible inconnue') }
    $t = $script:Targets[$id]
    if ($t.kind -eq 'root' -and -not (Test-Path -LiteralPath $t.path)) {
        if (-not $script:DemoMode) { [void](New-Item -ItemType Directory -Path $t.path -Force) }
    }
    if (-not $script:DemoMode -and -not (Test-Path -LiteralPath $t.path -PathType Container)) {
        throw (New-ActionError 'not-found' 'dossier introuvable')
    }
    return $t
}

function Get-SafeTitle([string]$Text) {
    $t = ($Text -replace '[^\p{L}\p{Nd} ._-]', '').Trim()
    if (-not $t) { $t = 'Claude Workstation' }
    if ($t.Length -gt 40) { $t = $t.Substring(0, 40) }
    return $t
}

function Start-InTerminal([string]$Dir, [string]$Title, [string]$Command) {
    $Dir = Get-CleanDir $Dir
    if ($script:DemoMode) { Write-Log ('DEMO terminal [' + $Title + '] dans ' + $Dir + ' : ' + $Command); return }
    $tools = Get-Tools
    $wt = $tools.wt.path
    if ($wt -and $Dir -notmatch ';') {
        $argLine = '-w 0 nt -d "' + $Dir + '" --title "' + (Get-SafeTitle $Title) + '"'
        if ($Command) { $argLine += ' cmd.exe /k ' + $Command }
        Start-Process -FilePath $wt -ArgumentList $argLine
    } else {
        if ($Command) { Start-Process -FilePath 'cmd.exe' -ArgumentList ('/k ' + $Command) -WorkingDirectory $Dir }
        else { Start-Process -FilePath 'cmd.exe' -WorkingDirectory $Dir }
    }
}

function Open-InCode([string]$Dir) {
    $tools = Get-Tools
    if (-not $tools.code.path) { throw (New-ActionError 'missing-tool' 'code') }
    $Dir = Get-CleanDir $Dir
    if ($script:DemoMode) { Write-Log ('DEMO VS Code : ' + $Dir); return }
    Start-Process -FilePath $tools.code.path -ArgumentList ('"' + $Dir + '"')
}

function Test-ProjectName([string]$Name) {
    if ($Name -notmatch '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$') { return $false }
    if ($Name.EndsWith('.') -or $Name.Contains('..')) { return $false }
    if ($Name -match '^(?i)(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$') { return $false }
    return $true
}

function New-Project($Body) {
    $name = [string](Get-Prop $Body 'name' '')
    $template = [string](Get-Prop $Body 'template' 'empty')
    if (-not (Test-ProjectName $name)) { throw (New-ActionError 'invalid-name' $name) }
    $root = $script:ProjectRoots[0]
    if (-not (Test-Path -LiteralPath $root)) {
        if (-not $script:DemoMode) { [void](New-Item -ItemType Directory -Path $root -Force) }
    }
    $dest = Join-Path $root $name
    if (Test-Path -LiteralPath $dest) { throw (New-ActionError 'exists' $name) }
    $tools = Get-Tools
    $openCode = ''
    if ($tools.code.path) { $openCode = ' && code .' }

    switch ($template) {
        'empty' {
            if ($script:DemoMode) { Write-Log ('DEMO nouveau projet vide : ' + $dest); return [ordered]@{ ok = $true; mode = 'created'; name = $name } }
            [void](New-Item -ItemType Directory -Path $dest)
            [System.IO.File]::WriteAllText((Join-Path $dest 'README.md'), ('# ' + $name + "`r`n"), $script:Utf8)
            if ($tools.git.path) {
                try { Start-Process -FilePath $tools.git.path -ArgumentList 'init', '-q' -WorkingDirectory $dest -WindowStyle Hidden -Wait } catch { Write-Log ('git init : ' + $_.Exception.Message) }
            }
            Set-Opened $dest
            if ($tools.code.path) { Open-InCode $dest }
            return [ordered]@{ ok = $true; mode = 'created'; name = $name; git = [bool]$tools.git.path; code = [bool]$tools.code.path }
        }
        'clone' {
            if (-not $tools.git.path) { throw (New-ActionError 'missing-tool' 'git') }
            $url = [string](Get-Prop $Body 'url' '')
            if ($url -notmatch '^https://[A-Za-z0-9.-]+(:[0-9]{1,5})?/[A-Za-z0-9._~/-]+$') { throw (New-ActionError 'invalid-url' $url) }
            $cmd = 'git clone ' + $url + ' ' + $name + ' && cd /d ' + $name + $openCode
        }
        'next' {
            if (-not $tools.npm.path) { throw (New-ActionError 'missing-tool' 'node') }
            $cmd = 'npx --yes create-next-app@latest ' + $name + ' --yes --use-npm && cd /d ' + $name + $openCode
        }
        'next-supabase' {
            if (-not $tools.npm.path) { throw (New-ActionError 'missing-tool' 'node') }
            $cmd = 'npx --yes create-next-app@latest ' + $name + ' -e with-supabase --use-npm && cd /d ' + $name + $openCode
        }
        'vite-react' {
            if (-not $tools.npm.path) { throw (New-ActionError 'missing-tool' 'node') }
            $cmd = 'npm create vite@latest ' + $name + ' -- --template react-ts --no-interactive && cd /d ' + $name + ' && npm install' + $openCode
        }
        'shopify-theme' {
            if (-not $tools.npm.path) { throw (New-ActionError 'missing-tool' 'node') }
            if (-not $tools.git.path) { throw (New-ActionError 'missing-tool' 'git') }
            $cmd = 'npx --yes @shopify/cli@latest theme init ' + $name + ' && cd /d ' + $name + $openCode
        }
        default { throw (New-ActionError 'bad-request' 'modele inconnu') }
    }
    Start-InTerminal $root ('Nouveau projet ' + $name) $cmd
    if (-not $script:DemoMode) { Set-Opened $dest }
    return [ordered]@{ ok = $true; mode = 'terminal'; name = $name }
}

function Invoke-Action($Body) {
    $action = [string](Get-Prop $Body 'action' '')
    Write-Log ('Action : ' + $action + ' ' + [string](Get-Prop $Body 'id' ''))
    switch ($action) {
        'open-claude' {
            $tools = Get-Tools
            if (-not $tools.claude.path) { throw (New-ActionError 'missing-tool' 'claude') }
            $t = Resolve-Target $Body
            Start-InTerminal $t.path ('Claude - ' + $t.label) 'claude'
            if ($t.kind -eq 'project') { Set-Opened $t.path }
            return [ordered]@{ ok = $true; label = $t.label }
        }
        'open-code' {
            $t = Resolve-Target $Body
            Open-InCode $t.path
            if ($t.kind -eq 'project') { Set-Opened $t.path }
            return [ordered]@{ ok = $true; label = $t.label }
        }
        'open-terminal' {
            $t = Resolve-Target $Body
            Start-InTerminal $t.path $t.label ''
            return [ordered]@{ ok = $true; label = $t.label }
        }
        'open-explorer' {
            $t = Resolve-Target $Body
            if ($script:DemoMode) { Write-Log ('DEMO Explorateur : ' + $t.path) }
            else { Start-Process -FilePath 'explorer.exe' -ArgumentList ('"' + (Get-CleanDir $t.path) + '"') }
            return [ordered]@{ ok = $true; label = $t.label }
        }
        'run-dev' {
            $t = Resolve-Target $Body
            if ($t.kind -ne 'project' -or -not $t.hasDev) { throw (New-ActionError 'no-dev' $t.label) }
            if (-not (Get-Tools).npm.path) { throw (New-ActionError 'missing-tool' 'node') }
            Start-InTerminal $t.path ('dev - ' + $t.label) 'npm run dev'
            Set-Opened $t.path
            return [ordered]@{ ok = $true; label = $t.label }
        }
        'new-project' { return (New-Project $Body) }
        'quit' {
            $script:QuitRequested = $true
            return [ordered]@{ ok = $true }
        }
        default { throw (New-ActionError 'bad-request' 'action inconnue') }
    }
}

# ---------------------------------------------------------------- HTTP
function Get-ReasonPhrase([int]$Code) {
    switch ($Code) {
        200 { return 'OK' } 204 { return 'No Content' } 400 { return 'Bad Request' }
        403 { return 'Forbidden' } 404 { return 'Not Found' } 405 { return 'Method Not Allowed' }
        413 { return 'Payload Too Large' } 500 { return 'Internal Server Error' }
        default { return 'Error' }
    }
}

function Send-Bytes([System.Net.Sockets.NetworkStream]$Stream, [int]$Code, [string]$ContentType, [byte[]]$Body) {
    if ($null -eq $Body) { $Body = New-Object byte[] 0 }
    $h = 'HTTP/1.1 ' + $Code + ' ' + (Get-ReasonPhrase $Code) + "`r`n"
    $h += 'Content-Type: ' + $ContentType + "`r`n"
    $h += 'Content-Length: ' + $Body.Length + "`r`n"
    $h += "Connection: close`r`nCache-Control: no-store`r`nX-Content-Type-Options: nosniff`r`n"
    $h += "Referrer-Policy: no-referrer`r`nX-Frame-Options: DENY`r`nCross-Origin-Resource-Policy: same-origin`r`n"
    $h += "Cross-Origin-Opener-Policy: same-origin`r`n"
    if ($ContentType -like 'text/html*') {
        $h += "Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`r`n"
    }
    $h += "`r`n"
    $head = $script:Latin1.GetBytes($h)
    $Stream.Write($head, 0, $head.Length)
    if ($Body.Length -gt 0) { $Stream.Write($Body, 0, $Body.Length) }
    $Stream.Flush()
}

function Send-Json([System.Net.Sockets.NetworkStream]$Stream, [int]$Code, $Object) {
    $json = $Object | ConvertTo-Json -Depth 8 -Compress
    Send-Bytes $Stream $Code 'application/json; charset=utf-8' ($script:Utf8.GetBytes($json))
}

function Test-HostHeader([hashtable]$Headers) {
    $h = [string]$Headers['host']
    return ($h -eq ('127.0.0.1:' + $script:Port) -or $h -eq ('localhost:' + $script:Port))
}

function Test-SameOrigin([hashtable]$Headers) {
    $origin = [string]$Headers['origin']
    if ($origin -and $origin -ne ('http://127.0.0.1:' + $script:Port) -and $origin -ne ('http://localhost:' + $script:Port)) { return $false }
    $site = [string]$Headers['sec-fetch-site']
    if ($site -and $site -ne 'same-origin' -and $site -ne 'none') { return $false }
    return $true
}

function Test-Token([string]$Given) {
    if (-not $Given -or $Given.Length -ne $script:Token.Length) { return $false }
    $diff = 0
    for ($i = 0; $i -lt $Given.Length; $i++) { $diff = $diff -bor ([int][char]$Given[$i] -bxor [int][char]$script:Token[$i]) }
    return ($diff -eq 0)
}

function Invoke-Request($Conn) {
    $stream = $Conn.Stream
    $req = $Conn.Request
    $method = $req.Method
    $path = $req.Path
    $headers = $req.Headers

    if (-not (Test-HostHeader $headers)) { Send-Json $stream 403 @{ ok = $false; error = 'forbidden' }; return }
    if (-not (Test-SameOrigin $headers)) { Send-Json $stream 403 @{ ok = $false; error = 'forbidden' }; return }

    if (-not $path.StartsWith('/api/')) {
        if ($method -ne 'GET' -and $method -ne 'HEAD') { Send-Json $stream 405 @{ ok = $false; error = 'method' }; return }
        if (-not $script:StaticFiles.ContainsKey($path)) { Send-Json $stream 404 @{ ok = $false; error = 'not-found' }; return }
        $entry = $script:StaticFiles[$path]
        $file = Join-Path $script:WebDir $entry[0]
        $bytes = [System.IO.File]::ReadAllBytes($file)
        if ($method -eq 'HEAD') { $bytes = New-Object byte[] 0 }
        Send-Bytes $stream 200 $entry[1] $bytes
        return
    }

    # API : le jeton est obligatoire.
    if ($path -eq '/api/bye' -and $method -eq 'POST') {
        $parts = @(($script:Utf8.GetString($req.Body)).Trim() -split '\s+')
        if ($parts.Count -eq 2 -and (Test-Token $parts[0]) -and $script:Clients.ContainsKey($parts[1])) {
            $script:Clients.Remove($parts[1])
            Write-Log 'Une fenetre a ete fermee.'
        }
        Send-Bytes $stream 204 'text/plain' $null
        return
    }
    if (-not (Test-Token ([string]$headers['x-ws-token']))) { Send-Json $stream 403 @{ ok = $false; error = 'token' }; return }

    $cid = [string]$headers['x-ws-client']
    if ($cid -match '^[a-z0-9]{8,32}$') {
        if (-not $script:Clients.ContainsKey($cid) -and $script:Clients.Count -ge 16) { Send-Json $stream 403 @{ ok = $false; error = 'forbidden' }; return }
        $script:Clients[$cid] = $script:Clock.Elapsed.TotalSeconds
        $script:EverSeen = $true
    }

    try {
        switch ($path) {
            '/api/state' {
                if ($method -ne 'GET') { Send-Json $stream 405 @{ ok = $false; error = 'method' }; return }
                if ($req.Query -match '(^|&)fresh=1') { $script:ProjectsAt = $null; $script:ToolsAt = $null; Import-Config }
                Send-Json $stream 200 (Get-StatePayload)
            }
            '/api/metrics' {
                if ($method -ne 'GET') { Send-Json $stream 405 @{ ok = $false; error = 'method' }; return }
                Send-Json $stream 200 (Get-MetricsPayload)
            }
            '/api/heartbeat' {
                if ($method -ne 'POST') { Send-Json $stream 405 @{ ok = $false; error = 'method' }; return }
                Send-Json $stream 200 @{ ok = $true }
            }
            '/api/action' {
                if ($method -ne 'POST') { Send-Json $stream 405 @{ ok = $false; error = 'method' }; return }
                $ct = [string]$headers['content-type']
                if ($ct -notlike 'application/json*') { Send-Json $stream 400 @{ ok = $false; error = 'bad-request' }; return }
                $body = $null
                try { $body = $script:Utf8.GetString($req.Body) | ConvertFrom-Json } catch { }
                if ($null -eq $body) { Send-Json $stream 400 @{ ok = $false; error = 'bad-request' }; return }
                try {
                    $result = Invoke-Action $body
                    Send-Json $stream 200 $result
                } catch {
                    $code = 'failed'
                    if ($_.Exception.Data.Contains('code')) { $code = [string]$_.Exception.Data['code'] }
                    $status = 400
                    if ($code -eq 'failed') { $status = 500 }
                    Write-Log ('Action refusee ou en echec : ' + $code + ' : ' + $_.Exception.Message)
                    Send-Json $stream $status ([ordered]@{ ok = $false; error = $code; detail = $_.Exception.Message })
                }
            }
            default { Send-Json $stream 404 @{ ok = $false; error = 'not-found' } }
        }
    } catch {
        Write-Log ('Erreur ' + $path + ' : ' + $_.Exception.Message + ' | ' + ($_.ScriptStackTrace -replace '\r?\n', ' <- '))
        try { Send-Json $stream 500 @{ ok = $false; error = 'failed'; detail = $_.Exception.Message } } catch { }
    }
}

function Find-HeaderEnd([System.IO.MemoryStream]$Buffer) {
    $text = $script:Latin1.GetString($Buffer.GetBuffer(), 0, [int]$Buffer.Length)
    $i = $text.IndexOf("`r`n`r`n", [System.StringComparison]::Ordinal)
    if ($i -lt 0) { return -1 }
    return ($i + 4)
}

function Read-Request($Conn) {
    # Renvoie $true quand la requete est complete (ou en erreur), $false s'il faut attendre.
    $stream = $Conn.Stream
    $buf = New-Object byte[] 8192
    while ($Conn.Client.Available -gt 0) {
        $n = $stream.Read($buf, 0, $buf.Length)
        if ($n -le 0) { break }
        $Conn.Buffer.Write($buf, 0, $n)
        if ($Conn.Buffer.Length -gt 65536) { $Conn.Error = 413; return $true }
    }
    if ($Conn.HeaderEnd -lt 0) {
        $Conn.HeaderEnd = Find-HeaderEnd $Conn.Buffer
        if ($Conn.HeaderEnd -lt 0) {
            if ($Conn.Buffer.Length -gt 16384) { $Conn.Error = 413; return $true }
            return $false
        }
        $all = $Conn.Buffer.ToArray()
        $text = $script:Latin1.GetString($all, 0, $Conn.HeaderEnd)
        $lines = $text -split "`r`n"
        $first = $lines[0] -split ' '
        if ($first.Count -lt 3) { $Conn.Error = 400; return $true }
        $target = $first[1]
        $q = ''
        $qi = $target.IndexOf('?')
        if ($qi -ge 0) { $q = $target.Substring($qi + 1); $target = $target.Substring(0, $qi) }
        $headers = @{}
        for ($i = 1; $i -lt $lines.Count; $i++) {
            $l = $lines[$i]
            if (-not $l) { continue }
            $c = $l.IndexOf(':')
            if ($c -le 0) { continue }
            $headers[$l.Substring(0, $c).Trim().ToLowerInvariant()] = $l.Substring($c + 1).Trim()
        }
        $len = 0
        if ($headers.ContainsKey('content-length')) {
            if (-not [int]::TryParse([string]$headers['content-length'], [ref]$len) -or $len -lt 0 -or $len -gt 16384) { $Conn.Error = 413; return $true }
        }
        $Conn.Request = @{ Method = $first[0].ToUpperInvariant(); Path = $target; Query = $q; Headers = $headers; Length = $len; Body = $null }
    }
    $have = [int]$Conn.Buffer.Length - $Conn.HeaderEnd
    if ($have -lt $Conn.Request.Length) { return $false }
    $body = New-Object byte[] $Conn.Request.Length
    if ($Conn.Request.Length -gt 0) { [Array]::Copy($Conn.Buffer.GetBuffer(), $Conn.HeaderEnd, $body, 0, $Conn.Request.Length) }
    $Conn.Request.Body = $body
    return $true
}

function Close-Conn($Conn) {
    try { $Conn.Stream.Dispose() } catch { }
    try { $Conn.Client.Close() } catch { }
}

# ---------------------------------------------------------------- navigateur
function Get-BrowserPath([string]$Kind) {
    $pf86 = [Environment]::GetEnvironmentVariable('ProgramFiles(x86)')
    $pf = $env:ProgramFiles
    $la = $env:LOCALAPPDATA
    $c = @()
    if ($Kind -eq 'chrome') {
        if ($pf) { $c += (Join-Path $pf 'Google\Chrome\Application\chrome.exe') }
        if ($pf86) { $c += (Join-Path $pf86 'Google\Chrome\Application\chrome.exe') }
        if ($la) { $c += (Join-Path $la 'Google\Chrome\Application\chrome.exe') }
    } else {
        if ($pf86) { $c += (Join-Path $pf86 'Microsoft\Edge\Application\msedge.exe') }
        if ($pf) { $c += (Join-Path $pf 'Microsoft\Edge\Application\msedge.exe') }
    }
    foreach ($p in $c) { if (Test-Path -LiteralPath $p -PathType Leaf) { return $p } }
    return $null
}

function Open-Window([string]$Url) {
    if ($NoBrowser) { return }
    $kind = [string]$script:Config['browser']
    $exe = $null
    if ($kind -ne 'default') { $exe = Get-BrowserPath $kind }
    if (-not $exe -and $kind -ne 'default') { $exe = Get-BrowserPath 'edge' }
    if ($exe) {
        $mode = '--start-maximized'
        if ([string]$script:Config['window'] -eq 'fullscreen') { $mode = '--start-fullscreen' }
        elseif ([string]$script:Config['window'] -eq 'normal') { $mode = '--window-size=1280,800' }
        Start-Process -FilePath $exe -ArgumentList ('--app="' + $Url + '" ' + $mode)
    } else {
        Start-Process $Url
    }
}

# ---------------------------------------------------------------- demarrage
$script:StartedAt = Get-Date
$script:Targets = @{}
$script:QuitRequested = $false
$script:Clients = @{}
$script:EmptySince = $null
$script:EverSeen = $false
$script:PrevCpu = $null
$script:ToolsAt = $null
$script:ProjectsAt = $null
$script:BatteryAt = $null
$script:TopAt = $null

if ($ExecutionContext.SessionState.LanguageMode -ne 'FullLanguage') {
    Write-Log ('Mode de langage PowerShell restreint (' + $ExecutionContext.SessionState.LanguageMode + ') : Claude Workstation ne peut pas demarrer.')
    Write-Host 'Claude Workstation : PowerShell est en mode restreint sur ce PC (strategie de l''etablissement). Arret.'
    exit 3
}

# Une seule instance : si elle tourne deja, on rouvre simplement sa fenetre.
$createdNew = $false
$script:Mutex = [System.Threading.Mutex]::new($true, 'Local\ClaudeWorkstation', [ref]$createdNew)
if (-not $createdNew) {
    $s = Read-JsonFile $script:SessionFile
    $url = [string](Get-Prop $s 'url' '')
    Import-Config
    if ($url -match '^http://127\.0\.0\.1:[0-9]+/\?t=[0-9a-f]{64}$') { Open-Window $url }
    exit 0
}

try {
    [System.IO.File]::WriteAllText($script:LogFile, '', $script:Utf8)
    Write-Log ('Demarrage (PowerShell ' + $PSVersionTable.PSVersion + ', PID ' + $PID + ')' + $(if ($script:DemoMode) { ' [DEMO]' } else { '' }))
    Import-Config
    Update-ProcessPath

    $ports = @()
    if ($Port -gt 0) { $ports = @($Port) } else { $ports = 47821..47840 }
    $script:Listener = $null
    foreach ($p in $ports) {
        try {
            $l = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
            if ($script:OnWindows) { try { $l.ExclusiveAddressUse = $true } catch { } }
            $l.Start()
            $script:Listener = $l
            $script:Port = $p
            break
        } catch { }
    }
    if (-not $script:Listener) { Write-Log 'Aucun port libre entre 47821 et 47840.'; exit 2 }

    $script:Token = New-Token
    $url = 'http://127.0.0.1:' + $script:Port + '/?t=' + $script:Token
    Write-JsonFile $script:SessionFile ([ordered]@{ pid = $PID; port = $script:Port; url = $url; started = (Get-IsoUtc $script:StartedAt) })
    Write-Log ('Ecoute sur 127.0.0.1:' + $script:Port)
    if ($NoBrowser) { Write-Output ('URL ' + $url) }
    Open-Window $url

    $script:Clock = [System.Diagnostics.Stopwatch]::StartNew()
    $conns = New-Object System.Collections.Generic.List[object]
    $lastActivity = 0.0

    # Pre-chauffe (pendant que le navigateur demarre).
    try { [void](Get-Tools); [void](Get-CpuPercent) } catch { }

    while ($true) {
        $now = $script:Clock.Elapsed.TotalSeconds
        $busy = $false

        while ($script:Listener.Pending()) {
            $client = $script:Listener.AcceptTcpClient()
            $client.NoDelay = $true
            $client.SendTimeout = 5000
            $conns.Add(@{ Client = $client; Stream = $client.GetStream(); Buffer = (New-Object System.IO.MemoryStream); HeaderEnd = -1; Request = $null; Error = 0; Since = $now })
            $busy = $true
        }

        for ($i = $conns.Count - 1; $i -ge 0; $i--) {
            $c = $conns[$i]
            $done = $false
            try {
                if ($c.Client.Available -gt 0) {
                    $busy = $true
                    if (Read-Request $c) {
                        if ($c.Error -gt 0) { Send-Json $c.Stream $c.Error @{ ok = $false; error = 'bad-request' } }
                        else { Invoke-Request $c }
                        $done = $true
                    }
                } elseif ($c.Client.Client.Poll(0, [System.Net.Sockets.SelectMode]::SelectRead)) {
                    if ($c.Client.Available -eq 0) { $done = $true }   # connexion fermee par le navigateur
                } elseif (($now - $c.Since) -gt 15) {
                    $done = $true   # connexion ouverte d'avance et jamais utilisee
                }
            } catch {
                Write-Log ('Connexion : ' + $_.Exception.Message)
                $done = $true
            }
            if ($done) { Close-Conn $c; $conns.RemoveAt($i) }
        }

        if ($script:QuitRequested) { Write-Log 'Arret demande depuis la page.'; break }

        # Fenetres encore ouvertes : chacune envoie un signal de vie (3 s visible, 30 s en arriere-plan).
        $now = $script:Clock.Elapsed.TotalSeconds
        foreach ($k in @($script:Clients.Keys)) {
            if (($now - $script:Clients[$k]) -gt 150) { $script:Clients.Remove($k); Write-Log 'Une fenetre ne repond plus.' }
        }
        if (-not $script:EverSeen -and $now -gt 120) { Write-Log 'Arret : la fenetre ne s''est jamais connectee.'; break }
        if ($script:EverSeen -and $script:Clients.Count -eq 0) {
            if ($null -eq $script:EmptySince) { $script:EmptySince = $now }
            elseif (($now - $script:EmptySince) -gt 6) { Write-Log 'Arret : plus aucune fenetre ouverte.'; break }
        } else { $script:EmptySince = $null }

        if ($busy) { $lastActivity = $now; continue }
        if (($now - $lastActivity) -lt 3) { Start-Sleep -Milliseconds 15 } else { Start-Sleep -Milliseconds 120 }
    }
} finally {
    try { if ($script:Listener) { $script:Listener.Stop() } } catch { }
    try { Remove-Item -LiteralPath $script:SessionFile -Force -ErrorAction SilentlyContinue } catch { }
    try { $script:Mutex.ReleaseMutex() } catch { }
    try { $script:Mutex.Dispose() } catch { }
    Write-Log 'Arrete.'
}
