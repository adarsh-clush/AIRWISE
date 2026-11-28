# AIRWISE — Breathe smarter. Live better.

[![Live Deployment](https://img.shields.io/badge/Live%20Demo-airwise--xi.vercel.app-10b981?style=for-the-badge&logo=vercel)](https://airwise-xi.vercel.app/)
[![Next.js 16](https://img.shields.io/badge/Next.js-16%20App%20Router-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict%20Mode-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20RLS-3ecf8e?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-2.5%20Flash-4285f4?style=for-the-badge&logo=google)](https://aistudio.google.com/)

> **Live Application:** [https://airwise-xi.vercel.app/](https://airwise-xi.vercel.app/)  
> **Repository:** [https://github.com/adarsh-clush/AIRWISE](https://github.com/adarsh-clush/AIRWISE)

AIRWISE is a production-minded urban air-quality intelligence and family protection platform built for **Hack2Skill PromptWars Virtual — Challenge 06: Urban Air Quality Assistant**. It transforms real environmental information into personalized, explainable, and practical decisions to help individuals and families reduce their exposure to urban air pollution.

---

## 🌟 Live Demo & Quick Evaluation

You can test the deployed application immediately at **[https://airwise-xi.vercel.app/](https://airwise-xi.vercel.app/)**.

- **1-Click Indian Family Presets**: Launch straight into Kolkata Family (₹2,000 budget), Delhi Commuter, or Bengaluru Student presets right from the landing page.
- **Traceable Provenance**: Every pollutant measurement explicitly discloses its source (Open-Meteo, OpenAQ ground stations, or fallback fixtures) and its index standard (India CPCB NAQI, US EPA, European AQI).
- **Physical Indoor Modeling**: Deterministic room volume, CADR, ACH (`ACH = CADR / Volume`), and monthly INR running costs.
- **Explainable Exposure Intelligence**: Educational time-weighted exposure proxy (`E = Σ(Cᵢ × tᵢ)`) and commute emission reduction calculator.

---

## 🧭 Key Modules

1. **Command Center (`/dashboard`)**: Live modeled air quality (Open-Meteo), explicit separation of US EPA AQI, European AQI, and India CPCB NAQI eligibility, 6 pollutant cards with traceable provenance, 48h/5-day forecasts, OpenAQ v3 ground station inspector, and personalized daily protection summary.
2. **City Explorer (`/cities`)**: Multi-city comparison across Kolkata, Delhi, Mumbai, Bengaluru, Chennai, and Hyderabad, location search, interactive Leaflet + OpenStreetMap station map, and cross-city pollutant charts.
3. **Family Protection (`/family`)**: Household onboarding (optional vulnerability considerations, never forcing medical disclosure), three built-in Indian demonstration profiles (Kolkata Family ₹2,000, Delhi Commuter, Bengaluru Student), and daily protection plan generation + history.
4. **Indoor Air Advisor (`/indoor`)**: Deterministic room volume, `ACH = CADR / Volume`, target CADR gap, monthly electricity & amortized filter cost calculator, and indoor safety guidance.
5. **AI Assistant (`/assistant`)**: Grounded Gemini Q&A with Zod-validated structured outputs and deterministic offline fallback.
6. **Impact Intelligence (`/impact`)**: Educational time-weighted exposure proxy (`E = Σ(Cᵢ × tᵢ)`), documented commute CO₂e swap calculator, monthly budget utilization, and daily habit tracker.
7. **Settings (`/settings`)**: Server integration readiness, alert thresholds, saved cities, and feedback submission.

---

## 🚀 Quick Start (Local Development)

```bash
# Clone the repository
git clone https://github.com/adarsh-clush/AIRWISE.git
cd AIRWISE

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env.local

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## 🧪 Verification & Testing

AIRWISE includes a full testing suite ensuring scientific correctness, data provenance, and UI reliability:

```bash
# TypeScript strict check (0 errors)
npm run typecheck

# ESLint clean check (0 warnings, 0 errors)
npm run lint

# Vitest Unit & Integration suite (17/17 tests passing)
npm run test

# Playwright E2E suite (Desktop & Mobile Chrome)
npm run test:e2e
```

---

## 🔒 Security & Provenance Integrity

- **Zero Client Key Exposure**: Supabase Service Role and Google Gemini keys are executed exclusively server-side in Next.js Route Handlers.
- **Strict NAQI Standards**: CPCB NAQI is only calculated when the official 24-hour / 8-hour averaging periods and required pollutant combinations (PM2.5/PM10 + secondary pollutants) are met.
- **Graceful Offline Degradation**: The app gracefully degrades with deterministic grounded fallbacks if external upstream providers fail.
