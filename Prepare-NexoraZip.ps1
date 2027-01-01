
$ErrorActionPreference = "Stop"

# Project location
$ProjectPath = "C:\Users\Miti Shah\Downloads\cp\smart-business-platform"

# Output location
$OutputDir = [Environment]::GetFolderPath("Desktop")
$ZipPath = Join-Path $OutputDir "smart-business-platform-source.zip"
$TempPath = Join-Path $env:TEMP ("nexora-source-" + [guid]::NewGuid())

if (!(Test-Path $ProjectPath)) {
    throw "Project folder not found: $ProjectPath"
}

Write-Host "`nPreparing NEXORA source package..." -ForegroundColor Cyan

New-Item -ItemType Directory -Path $TempPath -Force | Out-Null

# Directories to exclude
$ExcludedDirectories = @(
    ".git",
    "node_modules",
    "vendor",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".venv",
    "venv",
    "env",
    "dist",
    "build",
    "coverage",
    ".next",
    ".nuxt",
    ".vite",
    ".turbo",
    ".idea",
    ".vscode",
    "logs",
    "tmp",
    "temp",
    "data",
    "mysql-data",
    "database-data",
    "backups"
)

# Files to exclude
$ExcludedFiles = @(
    ".env",
    ".env.local",
    ".env.development.local",
    ".env.production.local",
    ".env.test.local",
    "*.log",
    "*.tmp",
    "*.bak",
    "*.backup-*",
    "*.swp",
    "*.swo",
    "Thumbs.db",
    "desktop.ini",
    ".DS_Store",
    "*.pyc",
    "*.pyo",
    "*.sqlite",
    "*.sqlite3",
    "*.db"
)

# Secret/config files to exclude by exact name
$SensitiveFiles = @(
    "id_rsa",
    "id_ed25519",
    "credentials.json",
    "service-account.json",
    "secrets.json"
)

$Root = (Resolve-Path $ProjectPath).Path

$Files = Get-ChildItem -LiteralPath $Root -File -Recurse -Force

$Copied = 0
$Skipped = 0

foreach ($File in $Files) {

    $RelativePath = $File.FullName.Substring($Root.Length).TrimStart('\','/')
    $Parts = $RelativePath -split '[\\/]'

    # Skip excluded directories
    if ($Parts | Where-Object { $ExcludedDirectories -contains $_ }) {
        $Skipped++
        continue
    }

    # Skip excluded file patterns
    $ShouldSkip = $false

    foreach ($Pattern in $ExcludedFiles) {
        if ($File.Name -like $Pattern) {
            $ShouldSkip = $true
            break
        }
    }

    if ($SensitiveFiles -contains $File.Name) {
        $ShouldSkip = $true
    }

    # Skip common secret-bearing files
    if ($File.Name -match '(?i)(secret|credential|private[-_]?key|token)' -and
        $File.Extension -match '^\.(json|pem|key|p12|pfx|txt)$') {
        $ShouldSkip = $true
    }

    if ($ShouldSkip) {
        $Skipped++
        continue
    }

    $Destination = Join-Path $TempPath $RelativePath
    $DestinationDirectory = Split-Path $Destination -Parent

    New-Item -ItemType Directory -Path $DestinationDirectory -Force |
        Out-Null

    Copy-Item -LiteralPath $File.FullName -Destination $Destination -Force
    $Copied++
}

# Add a safe environment template if present
$EnvExample = Join-Path $Root ".env.example"

if (Test-Path $EnvExample) {
    Copy-Item $EnvExample (Join-Path $TempPath ".env.example") -Force
}

# Include a package manifest of the source snapshot
$Manifest = @"
NEXORA SOURCE PACKAGE
Generated: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
Original project: $Root
Files copied: $Copied
Files excluded: $Skipped

This package excludes Git history, dependencies, build output,
local environment secrets, database files and temporary files.
"@

Set-Content -Path (Join-Path $TempPath "PACKAGE-INFO.txt") -Value $Manifest

# Remove previous output ZIP, if present
if (Test-Path $ZipPath) {
    Remove-Item -LiteralPath $ZipPath -Force
}

Compress-Archive -Path (Join-Path $TempPath "*") `
    -DestinationPath $ZipPath -CompressionLevel Optimal

# Cleanup temporary staging directory
Remove-Item -LiteralPath $TempPath -Recurse -Force

Write-Host "`nPACKAGE CREATED SUCCESSFULLY" -ForegroundColor Green
Write-Host "ZIP: $ZipPath"
Write-Host "Files copied: $Copied"
Write-Host "Files skipped: $Skipped"
Write-Host "Size: $([math]::Round((Get-Item $ZipPath).Length / 1MB, 2)) MB"
