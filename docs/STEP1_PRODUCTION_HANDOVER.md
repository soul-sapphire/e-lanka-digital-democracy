# E-Lanka Digital Democracy Platform — Step 1 Production Handover Guide (CSLK)

**Target Launch:** January 2027 (Step 1: Online Course + Anonymous Public Consultation #1)  
**Owner:** Community Solutions Lanka (CSLK) — All accounts below must be registered under CSLK's name with 2FA enabled before go-live.

---

## 1. Frontend Hosting — Cloudflare Pages ($0/month, NGO & Commercial Permitted)
1. Log in to CSLK's **Cloudflare** account (with 2FA enabled) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select the CSLK E-Lanka repository (`main` branch).
3. Build settings:
   - **Build command:** `npm run build --workspace=@e-lanka/shared && npm run build --workspace=@e-lanka/frontend`
   - **Build output directory:** `packages/frontend/dist`
4. Environment variables:
   - `VITE_SUPABASE_URL` = CSLK Supabase Pro Project URL
   - `VITE_SUPABASE_ANON_KEY` = CSLK Supabase Pro Publishable/Anon Key
5. Map custom domain **`elanka.cslk.org`** (Cloudflare auto-issues SSL).
6. Retire the temporary Vercel Hobby staging deployment once `elanka.cslk.org` is live.

## 2. Database — Supabase Pro ($25/month, Singapore `ap-southeast-1`)
1. Create the Supabase Pro project under CSLK's organization (automatically disables 7-day pausing and enables 7-day automated daily backups).
2. Open **SQL Editor** and execute the full contents of `supabase/schema-complete.sql`.
3. Enable `pg_cron` (Database → Extensions) and schedule the 12-month PDPA retention purge:
   ```sql
   SELECT cron.schedule('cslk-12mo-purge', '0 3 1 * *', 'SELECT purge_expired_consultations();');
   ```

## 3. Daily Off-Site Encrypted Backups ($0/month — GitHub Actions + Cloudflare R2)
1. Create a private Cloudflare R2 bucket (e.g., `cslk-elanka-backups` — 10 GB free).
2. In GitHub **Settings → Secrets and variables → Actions**, add:
   - `SUPABASE_DB_URL` (Supabase Postgres connection URI)
   - `BACKUP_ENCRYPTION_KEY` (strong 32+ character passphrase stored offline by CSLK)
   - `R2_ENDPOINT_URL`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
3. Workflow `.github/workflows/daily-db-backup.yml` runs automatically at **07:30 SLST daily** and can be triggered manually anytime.

## 4. Backend API — Railway Hobby ($5/mo) or Render Starter ($7/mo)
1. Deploy `packages/backend` (build: `npm run build --workspace=@e-lanka/backend`, start: `npm run start:backend`) in Singapore / Southeast Asia.
2. Keep `ENABLE_EXTERNAL_GROQ_ZDR=false` (100% local offline NLP engine, $0 AI cost, Google Gemini permanently blocked).

## 5. Final Pre-Launch Checklist (Before Opening to the Public)
- [ ] Re-enable **Admin TOTP 2FA** (`AdminLoginView.tsx` & `api.ts`) with unique per-staff secrets for `ra.pathum@cslk.org` and `secretary@cslk.org`, and remove the testing password.
- [ ] Drop in CSLK's final **LifterLMS Course URL**, **Legal Registration Number**, confirmed **DPO Name/Phone/Email**, **Helpline/WhatsApp**, and **human-reviewed Sinhala & Tamil translations**.
- [ ] Share live screenshots of header/footer branding (**DDI top-left, DAL top-right, CIVICUS + CSLK bottom**) with the **DAL Coordinator** for final visibility sign-off.
- [ ] Verify automated tests (`node tests/run-all-tests.js`) and 600-sentence synthetic redaction benchmark (`node tests/redaction-benchmark.js`) pass 100%.
