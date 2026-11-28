# Changelog

All notable changes to **AIRWISE** are documented in this file.

## [1.0.0] - 2026-11-26
### Added
- Complete Next.js App Router implementation of AIRWISE across all 7 navigation modules, authentication, and transparency pages.
- Open-Meteo Air Quality, Weather, Geocoding, and OpenAQ v3 server-side environmental adapters with TTL/LKG caching and explicit CPCB NAQI calculation guardrails.
- Deterministic Indoor Air Advisor (`ACH = CADR / Volume`, energy & filter amortization) and Impact Intelligence (`E = Σ(Cᵢ × tᵢ)`, commute emissions, budget simulator, habit tracker).
- Provider-independent AI orchestration (`AIProvider`, `GeminiAIProvider`, Zod schemas, deterministic fallback engine).
- Supabase PostgreSQL schema and Row Level Security migration (`supabase/migrations/202611260001_initial_schema.sql`).
- Comprehensive Vitest unit/integration tests, Playwright E2E test specification, and `docs/` engineering documentation.
