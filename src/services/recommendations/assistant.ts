import { AIRWISE_PROMPT_VERSION } from "@/lib/ai/provider";
import { getAIProvider } from "@/lib/ai/gemini-provider";
import { buildDeterministicChatFallback } from "@/services/recommendations/fallback-engine";
import {
  AssistantChatResponseSchema,
  type AssistantChatStructuredResponse,
  type PlanGenerationMetadata,
} from "@/types/ai";
import type { CityAirSnapshot } from "@/types/environmental";
import type { HouseholdProfile } from "@/types/household";

const CHAT_JSON_SCHEMA_HINT = `{
  "answer": "Clear, helpful, evidence-based answer referencing verified numbers, AQI standards, and limitations.",
  "keyTakeaways": ["string (up to 5 bullets)"],
  "dataBasis": ["string (exact provider/source references used)"],
  "uncertainties": ["string (honest limitations, e.g., modeled vs station data, CPCB eligibility)"],
  "followUpSuggestions": ["string (up to 4 helpful next questions)"]
}`;

export async function runAirwiseAssistantTurn(params: {
  message: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  snapshot: CityAirSnapshot;
  household?: HouseholdProfile;
}): Promise<{
  response: AssistantChatStructuredResponse;
  metadata: PlanGenerationMetadata;
}> {
  const { message, history, snapshot, household } = params;
  const aiProvider = getAIProvider();

  const contextSnapshot = {
    city: snapshot.location.city,
    region: snapshot.location.region,
    timezone: snapshot.location.timezone,
    isDemonstrationFixture: snapshot.isDemonstrationFixture,
    modeledCurrent: {
      provider: snapshot.modeledCurrent.provider,
      timestamp: snapshot.modeledCurrent.timestamp,
      measurementType: snapshot.modeledCurrent.measurementType,
      usAqi: snapshot.modeledCurrent.usAqi,
      europeanAqi: snapshot.modeledCurrent.europeanAqi,
      cpcbAqi: snapshot.modeledCurrent.cpcbAqi,
      pollutants: Object.fromEntries(
        Object.entries(snapshot.modeledCurrent.pollutants).map(([k, m]) => [
          k,
          { value: m.numericValue, unit: m.unit, freshness: m.dataFreshness },
        ])
      ),
    },
    weather: snapshot.weather,
    stations: {
      status: snapshot.stations.status,
      message: snapshot.stations.message,
      stations: snapshot.stations.items.map((s) => ({
        name: s.name,
        lastUpdated: s.lastUpdated,
        readings: s.measurements.map((m) => ({
          pollutant: m.pollutant,
          value: m.numericValue,
          unit: m.unit,
        })),
      })),
    },
    fiveDayForecast: snapshot.fiveDayForecast,
    household: household ?? null,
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
      response: buildDeterministicChatFallback({
        question: message,
        snapshot,
        household,
      }),
      metadata: {
        provider: "AIRWISE Deterministic Grounded Engine",
        modelIdentifier: "deterministic-rules-v1",
        promptVersion: AIRWISE_PROMPT_VERSION,
        generatedAt: new Date().toISOString(),
        usedFallback: true,
        fallbackReason: health.message,
        supportingSources,
      },
    };
  }

  try {
    const aiResult = await aiProvider.generateChatResponse({
      history,
      userMessage: message,
      contextSnapshotJson: JSON.stringify(contextSnapshot, null, 2),
      schema: AssistantChatResponseSchema,
      jsonSchemaHint: CHAT_JSON_SCHEMA_HINT,
      temperature: 0.25,
    });

    return {
      response: aiResult.data,
      metadata: {
        provider: aiResult.provider,
        modelIdentifier: aiResult.modelIdentifier,
        promptVersion: AIRWISE_PROMPT_VERSION,
        generatedAt: new Date().toISOString(),
        usedFallback: false,
        supportingSources,
      },
    };
  } catch (error) {
    return {
      response: buildDeterministicChatFallback({
        question: message,
        snapshot,
        household,
      }),
      metadata: {
        provider: "AIRWISE Deterministic Grounded Engine",
        modelIdentifier: "deterministic-rules-v1",
        promptVersion: AIRWISE_PROMPT_VERSION,
        generatedAt: new Date().toISOString(),
        usedFallback: true,
        fallbackReason:
          error instanceof Error ? error.message : "AI chat call failed; used deterministic fallback.",
        supportingSources,
      },
    };
  }
}
