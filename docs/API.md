# AIRWISE Internal API Reference

All endpoints return a standardized envelope:
- Success: `{ "ok": true, "data": ..., "timestamp": "ISO-8601" }`
- Error: `{ "ok": false, "error": { "code": "...", "message": "...", "details": ... }, "timestamp": "ISO-8601" }`

## Endpoints

### Environmental & Location
- `GET /api/health` — Returns service status and credential readiness flags (never exposes secrets).
- `GET /api/air/current?cityId=kolkata` (or `lat`, `lon`, `city`, `timezone`) — Returns normalized modeled snapshot, weather context, AQI summaries (US EPA, European, CPCB eligibility), 48h/5-day forecasts, and OpenAQ v3 ground stations.
- `GET /api/air/forecast?cityId=delhi` — Returns hourly and 5-day modeled forecasts.
- `GET /api/air/stations?cityId=mumbai` — Returns OpenAQ v3 ground monitoring stations or explicit `missing_credentials` status.
- `GET /api/air/cities?ids=kolkata,delhi,mumbai,bengaluru,chennai,hyderabad` — Returns multi-city snapshots with comparison policy.
- `GET /api/location/search?q=Pune&limit=8` — Searches locations via Open-Meteo Geocoding API.

### Personal Data (Authentication Enforced)
- `GET /api/household` — Fetches authenticated user's household and members (`401` if unauthenticated).
- `POST /api/household` — Validates with `HouseholdProfileSchema` and upserts household + members (`401` if unauthenticated).
- `GET /api/actions` & `POST /api/actions` — Reads and records habit/action completion logs (`401` if unauthenticated).
- `POST /api/feedback` — Records product rating and comment (`401` if unauthenticated).

### Intelligence & Deterministic Engines
- `POST /api/plans/generate` — Rate-limited (20 req/min). Generates Zod-validated `DailyProtectionPlan` using Gemini or deterministic grounded fallback.
- `POST /api/assistant/chat` — Rate-limited (30 req/min). Returns structured `AssistantChatStructuredResponse` grounded in live backend snapshot.
- `POST /api/indoor/calculate` — Validates `RoomInputSchema` and returns deterministic Volume, ACH, Required CADR, and monthly INR cost.
- `POST /api/impact/simulate` — Validates `ImpactSimulateRequestSchema` and returns educational exposure proxy `E = Σ(Cᵢ × tᵢ)`, commute CO₂e delta, and budget utilization.
