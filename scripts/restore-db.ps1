param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile,
    [string]$DbHost = "localhost",
    [int]$Port = 5432,
    [string]$Database = "nissi_sales",
    [string]$Username = "postgres"
)

if (-not (Test-Path $BackupFile)) {
    throw "Backup file not found: $BackupFile"
}

$PgRestore = "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe"
if (-not (Test-Path $PgRestore)) {
    $PgRestore = "pg_restore"
}

Write-Host "Restoring PostgreSQL backup from $BackupFile into $Database ..."
& $PgRestore -h $DbHost -p $Port -U $Username -d $Database --clean --if-exists -v $BackupFile
if ($LASTEXITCODE -ne 0) {
    throw "pg_restore failed with exit code $LASTEXITCODE"
}
Write-Host "Database restore completed successfully."
