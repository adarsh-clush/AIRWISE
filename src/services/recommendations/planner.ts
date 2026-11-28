import { AIRWISE_PROMPT_VERSION } from "@/lib/ai/provider";
import { getAIProvider } from "@/lib/ai/gemini-provider";
import { buildDeterministicDailyPlan } from "@/services/recommendations/fallback-engine";
import {
  DailyProtectionPlanSchema,
  type DailyProtectionPlan,
  type PlanGenerationMetadata,
} from "@/types/ai";
import type { CityAirSnapshot } from "@/types/environmental";
import type { HouseholdProfile } from "@/types/household";

const PLAN_JSON_SCHEMA_HINT = `{
  "planDate": "YYYY-MM-DD",
  "city": "string",
  "aqiStandardCited": "string (e.g. US EPA AQI (0–500))",
  "dailyEnvironmentalSummary": "string referencing actual backend readings and timestamp",
  "priorityPrecautions": [{ "title": "string", "priority": "high|medium|low", "category": "outdoor|commute|indoor|budget|monitoring", "action": "string", "why": "string", "estimatedCostInr": number }],
  "morningRoutine": { "window": "string", "guidance": "string", "rationale": "string" },
  "afternoonRoutine": { "window": "string", "guidance": "string", "rationale": "string" },
  "eveningRoutine": { "window": "string", "guidance": "string", "rationale": "string" },
  "outdoorActivitySuggestions": ["string"],
  "commuteSuggestions": ["string"],
  "indoorProtectionSuggestions": ["string"],
  "sustainableSwaps": ["string"],
  "estimatedExpenditureInr": number,
  "dataLimitations": ["string"]
}`;

export async function generatePersonalizedDailyPlan(params: {
  snapshot: CityAirSnapshot;
  household: HouseholdProfile;
}): Promise<{
  plan: DailyProtectionPlan;
  metadata: PlanGenerationMetadata;
  inputSnapshot: Record<string, unknown>;
}> {
  const { snapshot, household } = params;
  const aiProvider = getAIProvider();

  const compactSnapshot = {
    city: snapshot.location.city,
    timezone: snapshot.location.timezone,
    isDemonstrationFixture: snapshot.isDemonstrationFixture,
    modeledCurrent: {
      provider: snapshot.modeledCurrent.provider,
      timestamp: snapshot.modeledCurrent.timestamp,
      measurementType: snapshot.modeledCurrent.measurementType,
      usAqi: {
        standard: snapshot.modeledCurrent.usAqi.standardLabel,
        value: snapshot.modeledCurrent.usAqi.value,
        category: snapshot.modeledCurrent.usAqi.category,
      },
      europeanAqi: {
        standard: snapshot.modeledCurrent.europeanAqi.standardLabel,
        value: snapshot.modeledCurrent.europeanAqi.value,
        category: snapshot.modeledCurrent.europeanAqi.category,
      },
      cpcbAqi: {
        standard: snapshot.modeledCurrent.cpcbAqi.standardLabel,
        value: snapshot.modeledCurrent.cpcbAqi.value,
        eligible: snapshot.modeledCurrent.cpcbAqi.eligibleForCPCB,
        explanation: snapshot.modeledCurrent.cpcbAqi.explanation,
      },
      pollutantsUgM3: {
        pm25: snapshot.modeledCurrent.pollutants.pm25.numericValue,
        pm10: snapshot.modeledCurrent.pollutants.pm10.numericValue,
        no2: snapshot.modeledCurrent.pollutants.no2.numericValue,
        so2: snapshot.modeledCurrent.pollutants.so2.numericValue,
        o3: snapshot.modeledCurrent.pollutants.o3.numericValue,
        co: snapshot.modeledCurrent.pollutants.co.numericValue,
      },
    },
    weather: snapshot.weather,
    fiveDayForecast: snapshot.fiveDayForecast.slice(0, 3),
    stationsStatus: snapshot.stations.status,
    stationCount: snapshot.stations.items.length,
    household,
  };

  const supportingSources = [
    snapshot.modeledCurrent.sourceReference,
    snapshot.weather.sourceReference,
    snapshot.stations.status === "available"
      ? `OpenAQ v3 (${snapshot.stations.items.length} station(s))`
      : `OpenAQ v3 status: ${snapshot.stations.status}`,
  ];

  const health = await aiProvider.healthCheck();
  if (!health.available) {
    return {
      plan: buildDeterministicDailyPlan(snapshot, household),
      metadata: {
        provider: "AIRWISE Deterministic Grounded Engine",
        modelIdentifier: "deterministic-rules-v1",
        promptVersion: AIRWISE_PROMPT_VERSION,
        generatedAt: new Date().toISOString(),
        usedFallback: true,
        fallbackReason: health.message,
        supportingSources,
      },
      inputSnapshot: compactSnapshot,
    };
  }

  try {
    const userPrompt = [
      "Create a personalized, practical, budget-aware daily air-quality protection plan using ONLY this verified backend data:",
      JSON.stringify(compactSnapshot, null, 2),
      "",
      `Constraint: Keep total estimatedExpenditureInr realistic and within the household monthly budget of ₹${household.monthlyBudgetINR} when possible.`,
    ].join("\n");

    const aiResult = await aiProvider.generateStructuredResponse({
      userPrompt,
      schema: DailyProtectionPlanSchema,
      jsonSchemaHint: PLAN_JSON_SCHEMA_HINT,
      temperature: 0.2,
    });

    return {
      plan: aiResult.data,
      metadata: {
        provider: aiResult.provider,
        modelIdentifier: aiResult.modelIdentifier,
        promptVersion: AIRWISE_PROMPT_VERSION,
        generatedAt: new Date().toISOString(),
        usedFallback: false,
        supportingSources,
      },
      inputSnapshot: compactSnapshot,
    };
  } catch (error) {
    return {
      plan: buildDeterministicDailyPlan(snapshot, household),
      metadata: {
        provider: "AIRWISE Deterministic Grounded Engine",
        modelIdentifier: "deterministic-rules-v1",
        promptVersion: AIRWISE_PROMPT_VERSION,
        generatedAt: new Date().toISOString(),
        usedFallback: true,
        fallbackReason:
          error instanceof Error ? error.message : "AI generation failed; used deterministic fallback.",
        supportingSources,
      },
      inputSnapshot: compactSnapshot,
    };
  }
}
