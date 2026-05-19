param(
    [string]$TargetPath,
    [switch]$NoPrompt
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ConfigPath = Join-Path $ScriptDir "vivaldi-mod-config.json"
$DefaultTargetRoot = Join-Path $env:LOCALAPPDATA "Vivaldi\Application"

function Finish {
    if (-not $NoPrompt) {
        Read-Host "Press Enter to exit"
    }
}

function Get-EnabledAssets {
    param([string]$ConfigFile)

    $defaultAssets = @(
        @{ id = "fluid-tabbar"; file = "tabbar.css"; type = "stylesheet"; enabled = $true },
        @{ id = "sidebar-folder"; file = "sidebar-folder.js"; type = "script"; enabled = $true },
        @{ id = "statusbar-folder"; file = "statusbar-folder.js"; type = "script"; enabled = $true },
        @{ id = "tidal-statusbar"; file = "tidal-statusbar.js"; type = "script"; enabled = $true },
        @{ id = "discord-statusbar"; file = "discord-statusbar.js"; type = "script"; enabled = $true }
    )

    if (-not (Test-Path $ConfigFile)) {
        return $defaultAssets
    }

    $raw = Get-Content $ConfigFile -Raw | ConvertFrom-Json
    $assets = if ($raw.assets) { $raw.assets } else { $defaultAssets }
    $mods = $raw.mods

    $resolved = @()
    foreach ($asset in $assets) {
        if (-not $asset.enabled) { continue }
        if ($asset.file -in @("mod-runtime.js", "mod-config.js")) { continue }
        if ($asset.id -eq "sidebar-folder" -and $mods.sidebar_folder -and -not $mods.sidebar_folder.enabled) { continue }
        if ($asset.id -eq "statusbar-folder" -and $mods.statusbar_folder -and -not $mods.statusbar_folder.enabled) { continue }
        if ($asset.id -eq "discord-statusbar" -and $mods.discord_statusbar -and -not $mods.discord_statusbar.enabled) { continue }
        if ($asset.id -eq "tidal-statusbar" -and $mods.tidal_statusbar -and -not $mods.tidal_statusbar.enabled) { continue }
        $resolved += $asset
    }

    return $resolved
}

try {
    Write-Host "================================================" -ForegroundColor Cyan
    Write-Host "Vivaldi Mods Installer" -ForegroundColor Cyan
    Write-Host "================================================" -ForegroundColor Cyan
    Write-Host ""

    if (-not $TargetPath) {
        if (-not (Test-Path $DefaultTargetRoot)) {
            throw "Vivaldi not found at $DefaultTargetRoot"
        }

        Write-Host "Looking for latest Vivaldi version..."
        $LatestVersion = Get-ChildItem -Path $DefaultTargetRoot -Directory |
            Where-Object { $_.Name -match '^\d+\.\d+\.\d+\.\d+$' } |
            Sort-Object Name -Descending |
            Select-Object -First 1

        if (-not $LatestVersion) {
            throw "Could not find a Vivaldi version folder"
        }

        $TargetPath = Join-Path $LatestVersion.FullName "resources\vivaldi"
    }

    $WindowHtml = Join-Path $TargetPath "window.html"
    $BackupFile = "$WindowHtml.backup"

    Write-Host "Source repo: $ScriptDir" -ForegroundColor Yellow
    Write-Host "Target path: $TargetPath" -ForegroundColor Yellow
    Write-Host ""

    if (-not (Test-Path $TargetPath)) {
        throw "Target directory not found: $TargetPath"
    }

    foreach ($required in @("sidebar-folder.js", "statusbar-folder.js", "discord-statusbar.js", "tidal-statusbar.js", "tabbar.css")) {
        $requiredPath = Join-Path $ScriptDir $required
        if (-not (Test-Path $requiredPath)) {
            throw "Required source file missing: $requiredPath"
        }
    }

    if ((Test-Path $WindowHtml) -and (-not (Test-Path $BackupFile))) {
        Write-Host "Creating backup of target window.html..."
        Copy-Item $WindowHtml $BackupFile
        Write-Host "Backup created: $BackupFile" -ForegroundColor Green
        Write-Host ""
    }

    if (-not (Test-Path $BackupFile)) {
        throw "Original window.html backup not found: $BackupFile"
    }

    $enabledAssets = Get-EnabledAssets -ConfigFile $ConfigPath
    if (-not $enabledAssets -or $enabledAssets.Count -eq 0) {
        throw "No enabled assets resolved from config"
    }

    Write-Host "Installing enabled asset files..."
    foreach ($asset in $enabledAssets) {
        $sourcePath = Join-Path $ScriptDir $asset.file
        if (-not (Test-Path $sourcePath)) {
            throw "Configured asset missing from repo: $sourcePath"
        }
        Write-Host "Copying $($asset.file)"
        Copy-Item $sourcePath (Join-Path $TargetPath $asset.file) -Force
    }

    foreach ($deprecated in @("mod-runtime.js", "mod-config.js")) {
        $deprecatedPath = Join-Path $TargetPath $deprecated
        if (Test-Path $deprecatedPath) {
            Remove-Item $deprecatedPath -Force
        }
    }

    $baseHtml = Get-Content $BackupFile -Raw
    $styleTags = ($enabledAssets | Where-Object { $_.type -eq "stylesheet" } | ForEach-Object { "  <link rel=`"stylesheet`" href=`"$($_.file)`" />" }) -join "`r`n"
    $scriptTags = ($enabledAssets | Where-Object { $_.type -eq "script" } | ForEach-Object { "  <script src=`"$($_.file)`"></script>" }) -join "`r`n"

    $patched = $baseHtml
    if ($styleTags) {
        $patched = $patched -replace '</head>', "$styleTags`r`n</head>"
    }
    if ($scriptTags) {
        $patched = $patched -replace '</body>', "$scriptTags`r`n</body>"
    }

    $patched | Set-Content $WindowHtml -NoNewline

    Write-Host ""
    Write-Host "Installation complete. Restart Vivaldi completely to pick up changes." -ForegroundColor Green
}
catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
finally {
    Finish
}
