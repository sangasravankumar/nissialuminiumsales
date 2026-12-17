param(
    [string]$DbHost = "localhost",
    [int]$Port = 5432,
    [string]$DbUser = "postgres",
    [string]$DbName = "nissi_sales"
)

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $ProjectRoot ".env"

$SecurePwd = Read-Host -AsSecureString "Enter PostgreSQL password for user '$DbUser'"
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecurePwd)
$PlainPwd = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

$Psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
if (-not (Test-Path $Psql)) {
    $Psql = "psql"
}

$env:PGPASSWORD = $PlainPwd
try {
    $Exists = & $Psql -h $DbHost -p $Port -U $DbUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName';"
    if ($LASTEXITCODE -ne 0) {
        throw "Could not connect to PostgreSQL with user '$DbUser'. Please verify the password and try again."
    }
    if ($Exists.Trim() -ne "1") {
        Write-Host "Creating database '$DbName'..."
        & $Psql -h $DbHost -p $Port -U $DbUser -d postgres -c "CREATE DATABASE $DbName;"
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to create database '$DbName'."
        }
    } else {
        Write-Host "Database '$DbName' already exists."
    }
} finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

$JwtSecret = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
$EnvContent = @"
DB_URL=jdbc:postgresql://${DbHost}:${Port}/${DbName}
DB_USERNAME=$DbUser
DB_PASSWORD=$PlainPwd

JWT_SECRET=$JwtSecret
JWT_EXPIRATION_MS=86400000

CORS_ALLOWED_ORIGINS=http://localhost:5173
FRONTEND_BASE_URL=http://localhost:5173
STORAGE_ROOT_DIR=./storage

SUPER_ADMIN_BOOTSTRAP_ENABLED=true
SUPER_ADMIN_NAME=Nissi Super Admin
SUPER_ADMIN_EMAIL=admin@nissialuminium.com
SUPER_ADMIN_MOBILE=9999999999
SUPER_ADMIN_PASSWORD=Admin@12345

WHATSAPP_CLOUD_ENABLED=false
WHATSAPP_API_BASE_URL=https://graph.facebook.com/v21.0
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_ACCESS_TOKEN=
"@

# Write UTF-8 without BOM so Spring Boot properties parser reads the first key cleanly
[System.IO.File]::WriteAllText($EnvFile, $EnvContent, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Saved $EnvFile and verified database '$DbName'."
