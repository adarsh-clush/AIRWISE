# Environmental Data Sources & AQI Standardization

## 1. Open-Meteo Air Quality & Weather
- **Air Quality Base URL**: `https://air-quality-api.open-meteo.com/v1/air-quality`
- **Weather Base URL**: `https://api.open-meteo.com/v1/forecast`
- **Geocoding Base URL**: `https://geocoding-api.open-meteo.com/v1/search`
- **Data Type**: Grid-scale atmospheric model & forecast (`modeled_forecast`).
- **Keyless**: Works out of the box without API keys.

## 2. OpenAQ API v3
- **Base URL**: `https://api.openaq.org/v3`
- **Authentication**: Server-side `X-API-Key` header (`OPENAQ_API_KEY`). Never exposed to browser code.
- **Endpoints Used**: `/locations`, `/locations/{id}/latest`, `/sensors/{id}/hours`.
- **Data Type**: Physical monitoring stations (`measured_station`).

## 3. AQI Standardization Rules
AIRWISE enforces strict separation across AQI scales:
1. **US EPA AQI (0–500)** — Reported directly by Open-Meteo `us_aqi`.
2. **European AQI (EAQI)** — Reported directly by Open-Meteo `european_aqi`.
3. **India CPCB National AQI (0–500)** — Computed via `calculateCpcbNaqiIfEligible()` in `src/lib/environmental/aqi.ts` ONLY when:
   - At least 3 qualifying pollutants are available,
   - At least one of PM₂.₅ or PM₁₀ is present, and
   - Official averaging periods are met (24-hour average for PM₂.₅, PM₁₀, NO₂, SO₂; 8-hour average for O₃, CO).

When these criteria are not met (for example, on 1-hour modeled snapshots), CPCB NAQI is explicitly displayed as not calculable with the exact reason rather than relabeling US EPA AQI as CPCB AQI.
