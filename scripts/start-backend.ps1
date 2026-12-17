$ProjectRoot = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $ProjectRoot ".env"
$BackendDir = Join-Path $ProjectRoot "backend"
$MvnCmd = Get-ChildItem "$env:USERPROFILE\.m2\wrapper\dists\apache-maven-3.9.6-bin\*\apache-maven-3.9.6\bin\mvn.cmd" | Select-Object -First 1 -ExpandProperty FullName

if (-not $MvnCmd) {
    $MvnCmd = "mvn"
}

if (-not (Test-Path $EnvFile)) {
    Write-Host ".env not found. Running PostgreSQL database setup first..."
    & (Join-Path $PSScriptRoot "setup-db.ps1")
}

$Existing = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($Existing) {
    Write-Warning "Port 8080 is already in use by PID $($Existing.OwningProcess). Stop the old backend process (e.g. 'Stop-Process -Id $($Existing.OwningProcess)') before starting the updated backend."
    exit 1
}

Push-Location $BackendDir
try {
    & $MvnCmd spring-boot:run
} finally {
    Pop-Location
}
