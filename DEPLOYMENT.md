# MyDaily — Always-On Deployment Guide

You have **two great options** so you never have to manually start servers from chat again:

- **Option A (Recommended — Cloud 24/7, Free Tier):** Access MyDaily from **any laptop or phone** via a permanent HTTPS URL (`https://your-mydaily.vercel.app`).
- **Option B (Local PC Auto-Start — 100% Private, Zero Sleep):** Automatically starts MyDaily silently in the background whenever Windows boots so `http://localhost:5173` is always ready.

---

## Option A: Deploy to the Cloud (24/7 Link on Any Device)

We'll use three rock-solid free tiers:
1. **Neon** — Managed PostgreSQL 17 database (persistent, doesn't expire after 30 days)
2. **Render** — Spring Boot Java 21 backend (via [backend/Dockerfile](backend/Dockerfile) & [render.yaml](render.yaml))
3. **Vercel** — React + Vite frontend (via [frontend/vercel.json](frontend/vercel.json))

### Step 1: Push Your Code to GitHub
> Never commit `.env` (it is already listed in `.gitignore`).

```powershell
cd c:\Users\sireesha\OneDrive\Desktop\todolist
git init
git add .
git status   # Confirm .env does NOT appear here!
git commit -m "Initial MyDaily production-ready commit"
```
Create a **private** repository on https://github.com/new named `mydaily`, then push:
```powershell
git remote add origin https://github.com/<YOUR_USERNAME>/mydaily.git
git branch -M main
git push -u origin main
```

### Step 2: Create a Free PostgreSQL Database on Neon
1. Sign in at https://neon.tech and create a project named **mydaily**.
2. Copy your connection details from the dashboard (**Connection Details → Java / JDBC**):
   - `DB_URL` → looks like `jdbc:postgresql://ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require`
   - `DB_USERNAME` → e.g. `neondb_owner`
   - `DB_PASSWORD` → your Neon database password

*(Flyway will automatically create all tables on first startup—zero manual SQL required!)*

### Step 3: Deploy the Spring Boot Backend on Render
1. Go to https://render.com → **New + → Web Service** → connect your GitHub `mydaily` repo.
2. Render detects [render.yaml](render.yaml) (or configure manually):
   - **Runtime:** `Docker`
   - **Root Directory:** `backend`
   - **Dockerfile Path:** `./Dockerfile`
   - **Health Check Path:** `/api/health`
3. Add these **Environment Variables**:
   - `DB_URL` = your Neon JDBC URL from Step 2
   - `DB_USERNAME` = your Neon username
   - `DB_PASSWORD` = your Neon password
   - `JWT_SECRET` = generate one in PowerShell:
     ```powershell
     [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
     ```
   - `COOKIE_SECURE` = `true`
   - `COOKIE_SAME_SITE` = `None`
   - `CORS_ALLOWED_ORIGINS` = `https://your-mydaily.vercel.app` *(update this right after Step 4)*
4. Click **Deploy Web Service**. Once live, note your backend URL:
   - e.g. `https://mydaily-backend.onrender.com`
   - Verify: open `https://mydaily-backend.onrender.com/api/health` → should show `{"status":"UP"}`.

> **Free-tier tip:** Render's free web service sleeps after 15 minutes of inactivity (takes ~30s to wake on the first visit of the day). Optional: add a free uptime monitor (like https://cron-job.org) pinging `/api/health` every 10 minutes if you want instant wake-ups, or upgrade to a paid plan ($7/mo) for true zero-sleep.

### Step 4: Deploy the React Frontend on Vercel
1. Go to https://vercel.com → **Add New → Project** → import your GitHub `mydaily` repo.
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable**:
   - `VITE_API_BASE_URL` = `https://mydaily-backend.onrender.com/api`
4. Click **Deploy**.
5. Copy your live Vercel URL (e.g. `https://mydaily-xyz.vercel.app`) and paste it into Render's `CORS_ALLOWED_ORIGINS` variable (no trailing slash!), then save so Render redeploys cleanly.

### Step 5: Bookmark & Use Daily!
Open `https://mydaily-xyz.vercel.app` on your laptop or phone — your account, tasks, 3-state checklists, leagues, trophies, and Dark/Light theme sync across every device 24/7!

*(Optional: Want to bring your existing local data to Neon? Export your JSON backup from **Settings → Download JSON Backup** locally, or run `pg_dump` locally and `pg_restore` into Neon.)*

---

## Option B: Always-On on Your Own Windows PC (No Cloud Needed)

If you prefer keeping your data strictly on your laptop and having `http://localhost:5173` automatically activate every time Windows starts:

1. Press **Win + R**, type `shell:startup`, and press **Enter**.
2. Create a shortcut in that folder pointing to:
   ```
   powershell.exe -WindowStyle Minimized -ExecutionPolicy Bypass -File "C:\Users\sireesha\OneDrive\Desktop\todolist\start-mydaily.ps1"
   ```
3. Now whenever you turn on your laptop, MyDaily automatically boots in the background—just bookmark `http://localhost:5173`!
