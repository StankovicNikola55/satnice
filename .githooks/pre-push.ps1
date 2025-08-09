# PowerShell pre-push hook for Windows
# Check staged files for blocked paths and large files

param()

$ErrorActionPreference = "Stop"

# Constants
$MAX_SIZE = 50MB
$BLOCKED_PATHS = @("dist-electron", "public/updates", "node_modules")

# Get staged files
$stagedFiles = git diff --cached --name-only
if (-not $stagedFiles) {
    Write-Host "✅ No staged files to check"
    exit 0
}

# Check for blocked paths
foreach ($file in $stagedFiles) {
    foreach ($blockedPath in $BLOCKED_PATHS) {
        if ($file -match "(^|/)$blockedPath(/|$)") {
            Write-Host "❌ Blocked path in commit: $file" -ForegroundColor Red
            exit 1
        }
    }
}

# Check for large files
foreach ($file in $stagedFiles) {
    if (Test-Path $file) {
        $fileInfo = Get-Item $file
        if ($fileInfo.Length -gt $MAX_SIZE) {
            $sizeMB = [math]::Round($fileInfo.Length / 1MB, 2)
            Write-Host "❌ File too large (>50MB): $file ($sizeMB MB)" -ForegroundColor Red
            exit 1
        }
    }
}

Write-Host "✅ Pre-push checks passed" -ForegroundColor Green
exit 0
