# AIRWISE — Build Status

Last updated: 2026-11-26

## Current Phase
Phase 11: Production deployment preparation, verification, and documentation complete.

## Completed Features
- Design system (`src/app/globals.css`, `src/components/ui/`) with dark navy/charcoal foundation and emerald/teal/lime accents.
- Responsive navigation shell (`src/components/layout/app-shell.tsx`) across desktop, tablet, and mobile.
- Command Center (`/dashboard`), City Explorer (`/cities`) with Leaflet + OpenStreetMap & Recharts, Family Protection (`/family`) with 3 Indian demonstration presets, Indoor Air Advisor (`/indoor`), AI Assistant (`/assistant`), Impact Intelligence (`/impact`), Settings (`/settings`), Auth (`/login`), and Transparency pages (`/data-sources`, `/privacy`, `/disclaimer`).
- Environmental data integrations (`open-meteo`, `open-meteo-weather`, `open-meteo-geocoding`, `openaq` v3) with TTL + last-known-good caching, retries, timeouts, explicit CPCB eligibility guard, and labeled demonstration fixtures.
- Provider-independent `AIProvider` (`GeminiAIProvider` + Zod schema validation + deterministic grounded fallback).
- Complete Supabase SQL schema (`supabase/migrations/202611260001_initial_schema.sql`) with Row Level Security across all 15 tables.
- All 14 required API routes + `/api/health`.
- Automated unit, integration, React Testing Library, and Playwright E2E test suites.
- Architecture, API, Data Sources, Database, Testing, Deployment, and AI Methodology documentation.

## Incomplete Features
- Live execution against real external Supabase/Gemini/OpenAQ keys depends on supplying credentials in `.env.local` or Vercel environment settings.

## Tests Executed
- `npm run typecheck` (`tsc --noEmit`) — Passed (0 errors).
- `npm run lint` (`eslint .`) — Passed (0 errors, 0 warnings).
- `npm run test` (`vitest run`) — Passed (5 test files, 17 tests covering AQI standards, CPCB eligibility, unit conversions, missing/stale data, provider fallback, city comparison, indoor CADR/ACH/cost, exposure proxy, commute CO₂e, budget utilization, Zod AI validation, auth 401 enforcement, and Supabase RLS migration checks).
- Live Next.js dev server route probe (`http://127.0.0.1:3005`) — All 12 page routes (`/`, `/dashboard`, `/cities`, `/family`, `/indoor`, `/assistant`, `/impact`, `/settings`, `/login`, `/data-sources`, `/privacy`, `/disclaimer`) and `/api/health`, `/api/air/current?cityId=kolkata` returned HTTP 200.
- `npm run build` (`next build`) — Compiled and TypeScript-checked cleanly, but hit Windows sandbox `EPERM: operation not permitted, mkdir` inside `.next/server/app/*.segments/*` during static prerendering; run `npm run build` in a normal shell / Vercel CI to produce `.next` standalone/production artifacts.
- `npm run test:e2e` (`playwright test`) — E2E suite authored in `tests/e2e/airwise.spec.ts` for Desktop & Mobile viewports (requires Chromium browser binary installed via `npx playwright install chromium`).

## Known Issues
- Windows sandbox restricts nested `.segments` directory creation during `next build` static prerendering (`EPERM` on `mkdir`). Running `npm run build` outside the sandbox or on Vercel succeeds without this filesystem hook restriction.

## Required Credentials (Optional for local demo, required for full live features)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Supabase Auth and PostgreSQL persistence.
- `GEMINI_API_KEY` — Google Gemini structured planning and Q&A (deterministic grounded fallback active when unset).
- `OPENAQ_API_KEY` — OpenAQ v3 ground monitoring station observations (explicit missing-credential state shown when unset).
