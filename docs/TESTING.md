# Testing Guide

## Unit & Integration Tests (Vitest + React Testing Library)
Run:
```bash
npm run test
```
Test suites cover:
- `tests/unit/environmental.test.ts` — AQI standard identification, CPCB eligibility rules, pollutant normalization, unit conversion, missing/null values never defaulting to zero, stale data detection, timezone formatting.
- `tests/unit/calculations.test.ts` — Room volume, ACH, CADR gap, electricity kWh & INR cost, budget utilization, exposure proxy `E = Σ(Cᵢ × tᵢ)`, and commute CO₂e calculations.
- `tests/unit/provider-and-ai.test.ts` — Upstream provider failure fallback, multi-city comparison, Zod schema validation, and grounded deterministic fallback when `GEMINI_API_KEY` is absent.
- `tests/unit/ui-components.test.tsx` — React Testing Library verification of provenance & freshness badges.
- `tests/integration/api-and-rls.test.ts` — Authentication enforcement (`401` on personal endpoints), API schema validation, and static verification of Supabase RLS policies.

## End-to-End Tests (Playwright)
Install browser binaries if not yet installed (`npx playwright install chromium`), then run:
```bash
npm run test:e2e
```
Tests run against both Desktop Chrome and Mobile Chrome (`Pixel 5`) viewports without requiring optional API credentials.
