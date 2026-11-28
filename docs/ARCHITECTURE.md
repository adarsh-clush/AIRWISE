# AIRWISE Architecture

## Overview
AIRWISE is a full-stack Next.js App Router application designed for real-world urban air-quality intelligence and family protection across Indian cities.

## Architectural Layers
1. **Presentation Layer (`src/app/`, `src/components/`)**:
   - Seven primary modules: Command Center (`/dashboard`), City Explorer (`/cities`), Family Protection (`/family`), Indoor Air Advisor (`/indoor`), AI Assistant (`/assistant`), Impact Intelligence (`/impact`), and Settings (`/settings`).
   - Auxiliary routes: Authentication (`/login`), Data Sources (`/data-sources`), Privacy (`/privacy`), and Disclaimer (`/disclaimer`).
   - Business logic is strictly kept out of UI components.

2. **API & Orchestration Layer (`src/app/api/`)**:
   - REST Route Handlers with Zod request/response validation and uniform JSON envelopes (`src/lib/api/responses.ts`).
   - Sliding-window rate limiting (`src/lib/security/rate-limit.ts`) on AI endpoints (`/api/plans/generate`, `/api/assistant/chat`).
   - Server-side authentication checks (`src/lib/supabase/server.ts`) on personal-data endpoints (`/api/household`, `/api/actions`, `/api/feedback`).

3. **Domain Services (`src/services/`, `src/lib/`)**:
   - **Environmental Providers**: Open-Meteo Air Quality, Open-Meteo Weather, Open-Meteo Geocoding, OpenAQ v3 (`X-API-Key` server-only).
   - **Resilience**: Timeouts, bounded retries, 429 rate-limit awareness, TTL cache + last-known-good store (`src/lib/caching/ttl-cache.ts`), and explicitly marked offline demonstration fixtures (`src/lib/demo-data/fixtures.ts`).
   - **Deterministic Calculators**: Official CPCB NAQI eligibility check & sub-index interpolation (`src/lib/environmental/aqi.ts`), Indoor CADR/ACH/cost engine (`src/lib/calculations/indoor.ts`), and Impact/Exposure/Commute/Budget calculations (`src/lib/calculations/impact.ts`).
   - **AI Abstraction (`src/lib/ai/`)**: Provider-independent `AIProvider` interface with `GeminiAIProvider` and deterministic grounded fallback engine (`src/services/recommendations/fallback-engine.ts`).
