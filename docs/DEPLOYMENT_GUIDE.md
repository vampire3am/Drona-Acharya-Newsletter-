# Deployment Guide — Samir's Newsletter (Vercel + Neon PostgreSQL)

## Pre-Configured Vercel Project
- **Project Name**: `samirs-newsletter` (`prj_kWwM8r9nFLQaCxz4wfg9D2OciqGC`)
- **Region**: Sydney (`syd1`)
- **Environment Variables Already Configured on Vercel**:
  - `GEMINI_API_KEY` (Sensitive / Secret)
  - `GEMINI_API_MODE` (`aistudio`)
  - `GEMINI_MODEL` (`gemini-2.5-flash`)
  - `GEMINI_EMBEDDING_MODEL` (`text-embedding-004`)
  - `AUTH_SECRET` (Sensitive / Secret)
  - `CRON_SECRET` (Sensitive / Secret)
  - `NEXT_PUBLIC_APP_URL` (`https://samirs-newsletter.vercel.app`)
  - `APP_TIMEZONE` (`Australia/Sydney`)

## Complete Live Deployment & Neon Provisioning (3 Commands)
From `C:\Users\dell\.gemini\antigravity\scratch\samirs-newsletter`:

1. **Authenticate Vercel CLI** (one-click browser login):
   ```powershell
   npx vercel login
   ```
2. **Provision & Connect Neon PostgreSQL (Sydney `syd1`, Free Tier)** via your installed Vercel Neon Marketplace integration, then run migrations and seed:
   ```powershell
   npx vercel install neon --name samirs-newsletter-db --billing-plan free_v3 --meta region=syd1 --yes
   npx vercel env pull .env.neon.local --yes
   ```
   Then run the 53-table + `pgvector` schema migration and official seed:
   ```powershell
   npm run db:migrate
   npm run db:seed
   ```
3. **Deploy to Production**:
   ```powershell
   npx vercel deploy --prod --yes
   ```

## Hobby Plan Cron Note
- `vercel.json` is pre-configured with Vercel Hobby-compatible daily cron jobs (`30 20 * * *` and `0 21 * * *` UTC = 6:30 AM & 7:00 AM AEST).
- To run 15-minute live breaking syncs, either upgrade to Vercel Pro or schedule a free GitHub Actions cron calling `GET https://samirs-newsletter.vercel.app/api/ingestion/run?tier=breaking` with header `Authorization: Bearer <CRON_SECRET>`.
