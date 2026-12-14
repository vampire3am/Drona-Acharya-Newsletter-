# Administration & Maintenance Guide — Samir's Newsletter

## Initial Setup
1. Open `/auth/register` and create the first account. The very first registered user is automatically granted **Super Administrator** permissions.
2. Sign in and navigate to `/admin`.

## Configurable Branding & AI Models
- Under **Branding & Gemini AI**, administrators can update the website name, organisation name, tagline, logo URL (`/logo.jpg` or external HTTPS URL), colour theme, active `GEMINI_MODEL`, `GEMINI_EMBEDDING_MODEL`, web grounding toggle, and daily AI token budget without redeploying.

## Managing Sources & Live Sync
- Under **Sources**, administrators can test any feed live (SSRF-protected), toggle sources on/off, or add new approved Australian government/news RSS sources without code changes.
- Click **Run Live RSS Sync Now** or **Run Policy Monitor** for immediate manual synchronisation.

## Human Review of High-Impact Policy Changes
- Automated policy snapshot diffs are always created with `verificationStatus = "pending_human_review"` and `legalStatus = "unconfirmed"` until an Editor or Administrator verifies the official legislative instrument and approves the record in **Policy Approvals**.

## Routine Maintenance
- Review **Jobs & Audit Logs** weekly for failed external feeds or rate-limit notices.
- Verify annual 1 July Home Affairs updates (Visa Application Charges, CSIT/SSIT salary thresholds, state nomination allocations).
- Rotate `AUTH_SECRET` and `CRON_SECRET` periodically in Vercel Environment Variables.
