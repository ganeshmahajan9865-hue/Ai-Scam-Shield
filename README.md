# ScamShield – AI-Powered Digital Security Platform

A privacy-first web platform for analyzing suspicious messages, website links, emails, job/prize offers, and `.txt`/`.eml`/`.csv` uploads.

## Project Structure

- [frontend/](frontend/) – React (Vite + Tailwind CSS + Recharts + Supabase Auth) application
  - `src/components/`: `Sidebar`, `Header`, `Tabs`, `InputBox`, `ResultCard`, `Reasons`, `Actions`, `History`, `Learn`, `DashboardPage`, `HistoryPage`, `LearnPage`
  - `src/utils/analyzer.js`: API client (`POST /scan/*`, `POST /scan/upload`) and highlight builder
  - `src/utils/supabaseClient.js`: Supabase Auth, `profiles`, `scans`, `threat_indicators`, and `feedback` helpers
  - `vercel.json`: Vercel SPA rewrite + HSTS/security headers
- [backend/](backend/) – Python FastAPI backend
  - `main.py`: `/health`, `/scan/message`, `/scan/website`, `/scan/email`, `/scan/offer`, `/scan/upload`
  - `risk_engine.py`: Weighted risk combiner (`ML 35%`, `language 25%`, `URL 25%`, `threat_lists 15%`) with unavailable re-weighting
  - `nlp_service.py`: Rule-based checks & plain-language reasons
  - `url_service.py`: Lexical/brand checks, RDAP domain age, PhishTank/Safe Browsing, SSRF guard
  - `explanation_service.py`: Evidence-only Gemini explanations (`en`, `hi`, `mr`)
  - `security.py` & `upload_service.py`: HTTPS enforcement, HSTS/security headers, rate limiting, and upload validation
- [render.yaml](render.yaml) – Render Web Service deployment blueprint
- [supabase/migrations/](supabase/migrations/) – Postgres schema, RLS policies, privacy triggers, and `pg_cron` auto-deletion
- [.env.example](.env.example) – Environment variable template (`.env` and `frontend/.env.local` are gitignored)

## Local Setup

### 1. Backend

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn backend.main:app --reload --port 8000
```

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

## Deployment (Option 1: Both Frontend + Backend on Vercel via Vercel Services — Beta)

Root [vercel.json](vercel.json) configures **Vercel Services** *(Beta on all plans)* to build and serve both `frontend/` (Vite React SPA) and `backend/` (FastAPI on Fluid Compute Python) together on one Vercel URL, routing `/api/*` to FastAPI and `/*` to the frontend.

1. In **Vercel Dashboard → Project Settings → General → Root Directory**, leave **Root Directory empty** (repo root) so Vercel uses root [vercel.json](vercel.json).
2. In **Vercel Dashboard → Settings → Environment Variables**, add:
   - `VITE_API_URL` = `/api` *(also the automatic default on deployed origins if omitted)*
   - `VITE_SUPABASE_URL` = `https://gdpbnqqqznnllwthnxvw.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key
   - `GEMINI_API_KEY` = your Gemini API key
   - `GOOGLE_API_KEY` = your Google API key
   - `GEMINI_PROJECT_NAME` = `projects/896923482438`
   - `GEMINI_PROJECT_NUMBER` = `896923482438`
   - `SUPABASE_URL` = `https://gdpbnqqqznnllwthnxvw.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key
   - `SUPABASE_ANON_KEY` = your Supabase anon key
   - Optional: `GOOGLE_SAFE_BROWSING_API_KEY`, `ENFORCE_HTTPS=true`, `RATE_LIMIT_ENABLED=true`
3. Deploy (or **Deployments → Redeploy**), then verify `https://<your-vercel-app>.vercel.app/api/health` returns `{"status":"ok",...}` and add your Vercel URL to Supabase **Authentication → URL Configuration** (`Site URL` and `Redirect URLs`).

## Deployment (Option 2: Render + Vercel)

### 1. Push repository to GitHub

```powershell
git push -u origin main
```

### 2. Deploy Backend on Render

1. Create a new **Blueprint** (or **Web Service**) on https://render.com connected to your GitHub repo (uses [render.yaml](render.yaml)).
2. Set the secret environment variables in Render Dashboard:
   - `FRONTEND_ORIGINS` = `https://<your-vercel-app>.vercel.app`
   - `GEMINI_API_KEY` = your Gemini API key
   - `GOOGLE_API_KEY` = your Google API key
   - `GEMINI_PROJECT_NAME` = `projects/896923482438`
   - `GEMINI_PROJECT_NUMBER` = `896923482438`
   - `SUPABASE_URL` = `https://gdpbnqqqznnllwthnxvw.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key
   - `SUPABASE_ANON_KEY` = your Supabase anon key
   - Optional: `GOOGLE_SAFE_BROWSING_API_KEY`

### 3. Deploy Frontend on Vercel

1. Import your GitHub repo on https://vercel.com with **Root Directory** set to `frontend`.
2. Set Environment Variables in Vercel Project Settings:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com`
   - `VITE_SUPABASE_URL` = `https://gdpbnqqqznnllwthnxvw.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key
3. Deploy, then add your Vercel URL (`https://<your-vercel-app>.vercel.app`) to `FRONTEND_ORIGINS` on Render and Supabase **Authentication → URL Configuration** (`Site URL` and `Redirect URLs`).

### 4. Phone Flow Verification

Open `https://<your-vercel-app>.vercel.app` on your phone and verify:
1. Paste an OTP/KYC message on **Message** and tap **Check now**.
2. Switch language to **हिन्दी** and **मराठी** and confirm the plain-language explanation updates.
3. Open **Dashboard** (Recharts charts), **History**, and **Learn** from the mobile nav strip.
4. Sign in, toggle **Don’t save my scans**, and test **Was this right?** feedback.
