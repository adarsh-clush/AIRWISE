# AI Methodology & Safety Guardrails

## Provider Abstraction (`src/lib/ai/provider.ts`)
AIRWISE defines an `AIProvider` interface (`generateStructuredResponse`, `generateChatResponse`, `healthCheck`) implemented initially by `GeminiAIProvider` (`@google/genai`). Any future LLM provider can replace Gemini without altering domain routes or UI components.

## Grounding & Validation
1. Backend services fetch and normalize environmental data (`CityAirSnapshot`) and household context (`HouseholdProfile`) BEFORE calling the AI provider.
2. The system prompt (`AIRWISE_SYSTEM_PROMPT`) instructs the model to never invent pollutant values, timestamps, or sources, always cite the AQI standard, distinguish modeled vs. measured data, and avoid medical diagnoses or guaranteed health claims.
3. Every structured response is validated with Zod (`DailyProtectionPlanSchema`, `AssistantChatResponseSchema`).
4. Deterministic calculations (room ACH, CADR, electricity cost, exposure proxy, commute emissions) are executed strictly in TypeScript functions—never delegated to the LLM.
5. If `GEMINI_API_KEY` is missing, rate-limited, or returns invalid JSON, AIRWISE transparently activates `src/services/recommendations/fallback-engine.ts` and labels the response metadata with `usedFallback: true`.
