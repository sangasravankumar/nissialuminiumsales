param(
    [string]$DbHost = "localhost",
    [int]$Port = 5432,
    [string]$Database = "nissi_sales",
    [string]$Username = "postgres",
    [string]$OutputDir = ".\backups"
)

$PgDump = "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe"
if (-not (Test-Path $PgDump)) {
    $PgDump = "pg_dump"
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFile = Join-Path $OutputDir "nissi_sales_$Timestamp.dump"

Write-Host "Creating PostgreSQL backup at $BackupFile ..."
& $PgDump -h $DbHost -p $Port -U $Username -F c -b -v -f $BackupFile $Database
if ($LASTEXITCODE -ne 0) {
    throw "pg_dump failed with exit code $LASTEXITCODE"
}
Write-Host "Backup completed successfully: $BackupFile"
