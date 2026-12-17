# Nissi Aluminium Works — Deployment & Automated WhatsApp Setup

This repository includes production Dockerfiles (`backend/Dockerfile`, `frontend/Dockerfile`), a full-stack compose file (`docker-compose.prod.yml`), and a Render Blueprint (`render.yaml`).

---

## 1. Hosting & "Never-Expire" Domain Reality

- **Free PaaS Subdomains** (for example `*.onrender.com` or `*.up.railway.app`) stay active as long as your hosting account & services stay active.
  - Note on **Render Free PostgreSQL**: Render's free Postgres tier expires after 30 days unless upgraded to a paid Postgres plan (e.g., Starter) or pointed to an external PostgreSQL database (such as Neon/Supabase free tier or Railway).
- **Custom Business Domain** (e.g., `nissialuminium.com` / `app.nissialuminium.in`):
  - No public DNS registrar issues a literal permanent domain without renewal, because ICANN/registry rules require periodic renewal (1–10 years).
  - Recommended reliable approach: register your domain at **Cloudflare Registrar** (at-cost pricing) or **Namecheap**, turn on **Auto-Renew**, and point a `CNAME` record (`app` or `@`) to your Render/Railway frontend URL (free automatic SSL included).

---

## 2. Option A: Deploy to Render (One-Click Blueprint)

1. Push this project to a GitHub repository.
2. Open **Render Dashboard -> Blueprints -> New Blueprint Instance** and select your repository.
3. Render reads [`render.yaml`](./render.yaml) and provisions:
   - `nissi-postgres` (PostgreSQL database)
   - `nissi-sales-backend` (Docker Web Service, healthcheck `/api/v1/public/health`)
   - `nissi-sales-frontend` (React Static Site wired to `nissi-sales-backend`)
4. When prompted for `sync: false` secrets, enter:
   - `SUPER_ADMIN_PASSWORD`: strong password for `admin@nissialuminium.com`
   - `WHATSAPP_PHONE_NUMBER_ID` & `WHATSAPP_ACCESS_TOKEN`: leave blank initially or paste your Meta credentials (see Section 5).
5. Once live, open `/admin/login` on the frontend URL, sign in as Super Admin, and create your Shop Owner account(s).

---

## 3. Option B: Deploy to Railway

1. Create a Railway project from your GitHub repo and add a **PostgreSQL** service.
2. Add **Service 1 (`backend`)**:
   - Root Directory: `backend` (Railway builds `backend/Dockerfile`)
   - Variables:
     - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
     - `JWT_SECRET=<random-64-char-secret>`
     - `SUPER_ADMIN_PASSWORD=<strong-password>`
     - `FRONTEND_BASE_URL=https://<your-frontend-domain>`
     - `CORS_ALLOWED_ORIGINS=https://<your-frontend-domain>`
3. Add **Service 2 (`frontend`)**:
   - Root Directory: `frontend` (Railway builds `frontend/Dockerfile`)
   - Variables:
     - `BACKEND_URL=http://${{backend.RAILWAY_PRIVATE_DOMAIN}}:8080` (or `https://<your-backend-domain>`)
   - Generate a public Railway domain for `frontend` (or attach your custom domain).

---

## 4. Option C: Self-Hosted VPS / Office Server (Docker Compose)

1. Copy `.env.example` to `.env` and fill in strong `DB_PASSWORD`, `JWT_SECRET`, `SUPER_ADMIN_PASSWORD`, `FRONTEND_BASE_URL`, and `CORS_ALLOWED_ORIGINS`.
2. Run:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
3. Put Caddy or Nginx + Certbot in front of port `80` for HTTPS on your domain.

---

## 5. Automated WhatsApp PDF Setup (Permanent Token — No 24-Hour Expiry)

By default (`WHATSAPP_CLOUD_ENABLED=false`), clicking **Send via WhatsApp** opens a pre-filled `wa.me` link.  
To automatically upload and send **Quotation, Invoice, and Payment Receipt PDFs** directly from the backend:

1. Open **Meta Business Suite** (`business.facebook.com`) -> **Business Settings**.
2. Go to **WhatsApp Accounts** -> add/verify your business phone number and note your **Phone Number ID**.
3. Do **not** use the temporary 24-hour API token from the Meta Developer test page. Instead:
   - Go to **Business Settings -> Users -> System Users** -> create an **Admin** System User.
   - Click **Assign Assets** -> select your **Meta App** and **WhatsApp Account** with Full Control (`whatsapp_business_messaging`, `whatsapp_business_management`).
   - Click **Generate New Token** -> choose **Never** (non-expiring) -> copy the token.
4. Set these backend environment variables in Render / Railway / `.env`:
   ```env
   WHATSAPP_CLOUD_ENABLED=true
   WHATSAPP_API_BASE_URL=https://graph.facebook.com/v21.0
   WHATSAPP_PHONE_NUMBER_ID=<your-phone-number-id>
   WHATSAPP_ACCESS_TOKEN=<your-permanent-system-user-token>
   ```
5. Log into the **Shop Owner Portal -> Settings & Backup**:
   - Confirm the status shows **Cloud API Connected**.
   - Check **Auto-Send Enabled** under **Automated WhatsApp PDF Dispatch** and click **Save Settings**.
   - Every new Quotation, generated Invoice, and recorded Payment will now automatically upload its PDF to Meta and send it to the customer's WhatsApp number.
