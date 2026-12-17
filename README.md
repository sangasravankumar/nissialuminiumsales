# Nissi Aluminium Works – Sales & Business Management System (Phases 1–6 Complete)

## Prerequisites
- **Java 21**
- **Node.js 20+**
- **PostgreSQL** (local PostgreSQL 18 installed on Windows or via `docker compose up -d`)

## 1. Quick Start (Recommended)
Run from the project root (`c:\Users\sangasravankumar\OneDrive\Desktop\Karun`):

```powershell
# Terminal 1 – prompts for your PostgreSQL password on first run, creates nissi_sales, saves .env, and starts Spring Boot
.\scripts\start-backend.ps1
```

```powershell
# Terminal 2 – starts React + Vite frontend on http://localhost:5173
.\scripts\start-frontend.ps1
```

## 2. Manual Database & Backend Setup
Run [setup-db.ps1](scripts/setup-db.ps1) to create `nissi_sales` and `.env`, then start `mvn spring-boot:run` inside `backend/`:

```powershell
.\scripts\setup-db.ps1
cd backend
& "$env:USERPROFILE\.m2\wrapper\dists\apache-maven-3.9.6-bin\3311e1d4\apache-maven-3.9.6\bin\mvn.cmd" spring-boot:run
```

Flyway will automatically apply all migrations (`V1` through `V5`) on startup.
Backend API runs at `http://localhost:8080`.

## 3. Run Frontend (React + Vite + Tailwind)
```powershell
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

## 4. Portals & Default Super Admin
- **Portal 1 (Super Admin)**: `http://localhost:5173/admin/login`
  - Default credentials (configurable via `SUPER_ADMIN_*` env vars): `admin@nissialuminium.com` / `Admin@12345`
- **Portal 2 (Shop Owner)**: `http://localhost:5173/shop/login`
  - Accounts are created exclusively by Super Admin; owners change their temporary password on first login.
- **Customer Public Quotation Link**: `http://localhost:5173/q/<token>`
- **Customer Public Feedback Link**: `http://localhost:5173/feedback/<token>`

## 5. PostgreSQL Backup & Recovery
```powershell
# Create compressed backup in .\backups\
.\scripts\backup-db.ps1 -Database nissi_sales -Username postgres

# Restore from a backup dump
.\scripts\restore-db.ps1 -BackupFile .\backups\nissi_sales_20261217_143000.dump
```
