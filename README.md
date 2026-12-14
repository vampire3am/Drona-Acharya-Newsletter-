# Samir's Newsletter — Australian News, Migration & AI Intelligence Platform

**Samir's Newsletter** (built on the AUS Intelligence architecture) is a full-stack, mobile-responsive, AI-powered Australian News, Migration Policy, Permanent Residency, Visa, State Nomination, Legislation, and National Intelligence Platform.

## Architecture & Stack
- **Frontend & Server**: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Lucide Icons
- **Database**: PostgreSQL on **Neon** (`@neondatabase/serverless`) + Drizzle ORM (53 normalised tables) + `pgvector` semantic search
- **AI Engine**: Official `@google/genai` SDK (supports standard & `AQ.` Vertex Express Mode API keys, configurable models, Zod JSON validation, Google Search grounding, token budget controls)
- **Authentication & RBAC**: `bcryptjs` password hashing, signed HS256 `HttpOnly` session cookies (`jose`), 7-tier server-enforced RBAC
- **Live Ingestion & Policy Monitoring**: Verified Australian RSS/Atom feeds (ABC News, SBS News, Guardian Australia, RBA), SSRF domain allowlist, canonical URL deduplication, HTML snapshot hash-diff policy monitoring, Vercel Cron automation

## Quick Start (Local Development)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables by copying `.env.example` to `.env.local`:
   - `DATABASE_URL` — your Neon PostgreSQL connection string
   - `GEMINI_API_KEY` — server-side Google Gemini API key (never expose to client!)
   - `AUTH_SECRET` & `CRON_SECRET` — strong random 32-byte secrets
3. Apply Neon PostgreSQL migrations (includes `pgvector`) & seed official reference catalogues:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
4. Run locally:
   ```bash
   npm run dev
   ```
5. Register the first account at `/auth/register` — it automatically receives **Super Administrator** permissions for `/admin`.

## Production Deployment (Vercel + Neon)
See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) and [docs/ADMINISTRATION_GUIDE.md](docs/ADMINISTRATION_GUIDE.md).
