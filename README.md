# AIRWISE — Breathe smarter. Live better.

AIRWISE is a production-minded urban air-quality intelligence and family protection platform built for **Hack2Skill PromptWars Virtual — Challenge 06: Urban Air Quality Assistant**.

## Key Modules
1. **Command Center (`/dashboard`)**: Live modeled air quality (Open-Meteo), explicit separation of US EPA AQI, European AQI, and India CPCB NAQI eligibility, 6 pollutant cards with traceable provenance, 48h/5-day forecasts, OpenAQ v3 ground station inspector, and personalized daily protection summary.
2. **City Explorer (`/cities`)**: Multi-city comparison across Kolkata, Delhi, Mumbai, Bengaluru, Chennai, and Hyderabad, location search, interactive Leaflet + OpenStreetMap station map, and cross-city pollutant charts.
3. **Family Protection (`/family`)**: Household onboarding (optional vulnerability considerations, never forcing medical disclosure), three built-in Indian demonstration profiles (Kolkata Family ₹2,000, Delhi Commuter, Bengaluru Student), and daily protection plan generation + history.
4. **Indoor Air Advisor (`/indoor`)**: Deterministic room volume, `ACH = CADR / Volume`, target CADR gap, monthly electricity & amortized filter cost calculator, and indoor safety guidance.
5. **AI Assistant (`/assistant`)**: Grounded Gemini Q&A with Zod-validated structured outputs and deterministic offline fallback.
6. **Impact Intelligence (`/impact`)**: Educational time-weighted exposure proxy (`E = Σ(Cᵢ × tᵢ)`), documented commute CO₂e swap calculator, monthly budget utilization, and daily habit tracker.
7. **Settings (`/settings`)**: Server integration readiness, alert thresholds, saved cities, and feedback submission.

## Quick Start
```bash
npm install
cp .env.example .env.local
npm run dev
```
The application runs fully out-of-the-box without optional API keys (Open-Meteo works keyless; OpenAQ v3, Gemini, and Supabase expose clear credential states and deterministic fallbacks).

## Verification
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
