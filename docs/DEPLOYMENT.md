# Deployment Guide (Vercel + Supabase)

## 1. Environment Variables
Configure the following in Vercel Project Settings (or `.env.local` for local dev):
- `NEXT_PUBLIC_SUPABASE_URL` (optional for demo; required for persistent auth/DB)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (optional for demo; required for persistent auth/DB)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; never prefix with `NEXT_PUBLIC_`)
- `GEMINI_API_KEY` (server-only; optional—deterministic fallback activates when unset)
- `GEMINI_MODEL` (defaults to `gemini-2.5-flash`)
- `OPENAQ_API_KEY` (server-only; optional—OpenAQ section displays missing-credential notice when unset)
- `NEXT_PUBLIC_APP_URL` (e.g. `https://your-app.vercel.app`)

## 2. Database Setup
Apply `supabase/migrations/202611260001_initial_schema.sql` in your Supabase project SQL editor or via `supabase db push`.

## 3. Build & Verify
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
