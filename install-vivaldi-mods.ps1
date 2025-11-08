Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Vivaldi Sidebar Folder Mod Installer" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

$ModSource = "G:\Dev\vivaldi_mods\"
$VivaldiPath = "$env:LOCALAPPDATA\Vivaldi\Application"

if (-not (Test-Path $VivaldiPath)) {
    Write-Host "ERROR: Vivaldi not found at $VivaldiPath" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# Find the latest version folder
Write-Host "Looking for latest Vivaldi version..."
$LatestVersion = Get-ChildItem -Path $VivaldiPath -Directory | 
    Where-Object { $_.Name -match '^\d+\.\d+\.\d+\.\d+$' } | 
    Sort-Object Name -Descending | 
    Select-Object -First 1

if (-not $LatestVersion) {
    Write-Host "ERROR: Could not find Vivaldi version folder" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "Found version: $($LatestVersion.Name)" -ForegroundColor Green
Write-Host ""

$TargetPath = Join-Path $LatestVersion.FullName "resources\vivaldi"
$WindowHtml = Join-Path $TargetPath "window.html"
$CustomJs = Join-Path $TargetPath "sidebar-folder.js"

if (-not (Test-Path $WindowHtml)) {
    Write-Host "ERROR: window.html not found at:" -ForegroundColor Red
    Write-Host $WindowHtml
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "Target folder: $TargetPath"
Write-Host ""

# Backup window.html
$BackupFile = "$WindowHtml.backup"
if (-not (Test-Path $BackupFile)) {
    Write-Host "Creating backup of window.html..."
    Copy-Item $WindowHtml $BackupFile
    Write-Host "Backup created: window.html.backup" -ForegroundColor Green
} else {
    Write-Host "Backup already exists, skipping..." -ForegroundColor Yellow
}
Write-Host ""

# Copy the custom script
Write-Host "Installing sidebar-folder.js..."
$SourceJs = Join-Path $ModSource "sidebar-folder.js"
if (-not (Test-Path $SourceJs)) {
    Write-Host "ERROR: sidebar-folder.js not found at $SourceJs" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Copy-Item $SourceJs $CustomJs -Force
Write-Host "sidebar-folder.js installed successfully" -ForegroundColor Green
Write-Host ""

# Check if window.html already has the script tag
$HtmlContent = Get-Content $WindowHtml -Raw
if ($HtmlContent -match 'sidebar-folder\.js') {
    Write-Host "window.html already patched, skipping..." -ForegroundColor Yellow
} else {
    Write-Host "Patching window.html to load sidebar-folder.js..."
    
    # Insert script tag before </body>
    $ScriptTag = '    <script src="sidebar-folder.js"></script>'
    $HtmlContent = $HtmlContent -replace '(</body>)', "$ScriptTag`r`n`$1"
    
    # Write back to file
    $HtmlContent | Set-Content $WindowHtml -NoNewline
    Write-Host "window.html patched successfully" -ForegroundColor Green
}
Write-Host ""

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "Installation Complete!" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Your Vivaldi mod has been installed to:"
Write-Host $TargetPath -ForegroundColor Yellow
Write-Host ""
Write-Host "IMPORTANT: Close ALL Vivaldi windows and restart" -ForegroundColor Red
Write-Host "the browser for changes to take effect."
Write-Host ""
Write-Host "After Vivaldi updates, run this script again to"
Write-Host "reinstall the mod in the new version."
Write-Host ""
Read-Host "Press Enter to exit"