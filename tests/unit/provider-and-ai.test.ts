import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_PROFILE_PRESETS } from "@/config/demo-profiles";
import { INDIAN_DEMO_CITIES } from "@/config/cities";
import { buildDemonstrationFixtureSnapshot } from "@/lib/demo-data/fixtures";
import { getCityAirSnapshot, getMultiCitySnapshots } from "@/services/air-quality/aggregator";
import { generatePersonalizedDailyPlan } from "@/services/recommendations/planner";
import {
  AssistantChatResponseSchema,
  DailyProtectionPlanSchema,
} from "@/types/ai";

describe("6, 7, 14 & 15: Provider Failure Fallback, City Comparison & AI Validation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("6. degrades gracefully to explicitly labeled demonstration fixture on upstream network failure", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Simulated network outage"));

    const snap = await getCityAirSnapshot(INDIAN_DEMO_CITIES[0]!);
    expect(snap.isDemonstrationFixture).toBe(true);
    expect(snap.modeledCurrent.measurementType).toBe("demonstration_fixture");
    expect(snap.warnings[0]).toContain("DEMONSTRATION FIXTURE ACTIVE");
  });

  it("7. compares multiple Indian cities with consistent standard provenance", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline test mode"));

    const cities = await getMultiCitySnapshots(INDIAN_DEMO_CITIES.slice(0, 3));
    expect(cities).toHaveLength(3);
    expect(cities.map((c) => c.location.id)).toEqual(["kolkata", "delhi", "mumbai"]);
    for (const c of cities) {
      expect(c.modeledCurrent.usAqi.standard).toBe("US_EPA_AQI");
      expect(c.modeledCurrent.europeanAqi.standard).toBe("EUROPEAN_AQI");
    }
  });

  it("14-15. validates AI schemas strictly and prevents missing-key crashes via deterministic grounded fallback", async () => {
    const invalidAiPayload = {
      answer: "", // invalid min(1)
      keyTakeaways: [],
    };
    const parsedInvalid = AssistantChatResponseSchema.safeParse(invalidAiPayload);
    expect(parsedInvalid.success).toBe(false);

    const fixture = buildDemonstrationFixtureSnapshot("kolkata", "unit test");
    const kolkataFamily = DEMO_PROFILE_PRESETS[0]!.profile;

    const generated = await generatePersonalizedDailyPlan({
      snapshot: fixture,
      household: kolkataFamily,
    });

    const schemaCheck = DailyProtectionPlanSchema.safeParse(generated.plan);
    expect(schemaCheck.success).toBe(true);
    expect(generated.metadata.usedFallback).toBe(true);
    expect(generated.plan.city).toBe("Kolkata");
    expect(generated.plan.estimatedExpenditureInr).toBeLessThanOrEqual(
      kolkataFamily.monthlyBudgetINR
    );
    expect(generated.plan.dataLimitations.length).toBeGreaterThan(0);
  });
});
