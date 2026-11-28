import { formatCurrencyINR, formatNumber, formatTimestamp } from "@/lib/utils";
import type {
  AssistantChatStructuredResponse,
  DailyProtectionPlan,
} from "@/types/ai";
import type { CityAirSnapshot } from "@/types/environmental";
import type { HouseholdProfile } from "@/types/household";

/**
 * Deterministic fallback planner that strictly reflects actual snapshot numbers,
 * AQI standard, household members, commute modes, and monthly budget.
 */
export function buildDeterministicDailyPlan(
  snapshot: CityAirSnapshot,
  household: HouseholdProfile
): DailyProtectionPlan {
  const usAqi = snapshot.modeledCurrent.usAqi;
  const pm25 = snapshot.modeledCurrent.pollutants.pm25;
  const aqiValue = usAqi.value;
  const pm25Value = pm25.numericValue;
  const bestWindow = snapshot.fiveDayForecast[0]?.bestOutdoorWindow ?? "13:00–16:00";
  const peakWindow = snapshot.fiveDayForecast[0]?.peakHoursWindow ?? "07:00–10:00";

  const hasChildOrOlder = household.members.some(
    (m) =>
      m.ageGroup === "child" ||
      m.ageGroup === "infant_toddler" ||
      m.ageGroup === "older_adult" ||
      m.considerations.includes("respiratory_sensitivity") ||
      m.considerations.includes("cardiovascular_sensitivity")
  );
  const hasTwoWheelerOrWalker = household.members.some(
    (m) => m.commuteMode === "two_wheeler" || m.commuteMode === "walking" || m.commuteMode === "cycling" || m.commuteMode === "auto_rickshaw"
  );
  const hasRunner = household.members.some((m) =>
    m.considerations.includes("regular_outdoor_exercise")
  );

  const highPollution = (aqiValue !== null && aqiValue > 150) || (pm25Value !== null && pm25Value > 55);
  const moderatePollution = (aqiValue !== null && aqiValue > 100) || (pm25Value !== null && pm25Value > 35);

  const budgetCap = household.monthlyBudgetINR;
  const lowBudget = budgetCap <= 1200;

  const precautions: DailyProtectionPlan["priorityPrecautions"] = [];

  if (highPollution || (moderatePollution && hasChildOrOlder)) {
    precautions.push({
      title: "Shift vigorous outdoor activity away from peak plume hours",
      priority: "high",
      category: "outdoor",
      action: `Avoid strenuous outdoor exertion during ${peakWindow}; prefer ${bestWindow} if air dispersion improves.`,
      why: `Modeled ${usAqi.standardLabel} is ${aqiValue ?? "unavailable"} (${usAqi.category}) with PM₂.₅ at ${formatNumber(pm25Value)} µg/m³, and your household includes higher-sensitivity profiles.`,
      estimatedCostInr: 0,
    });
  } else {
    precautions.push({
      title: "Time outdoor routines during lower-concentration dispersion hours",
      priority: "medium",
      category: "outdoor",
      action: `Schedule walks or outdoor exercise near ${bestWindow} and verify updated hourly forecasts before leaving.`,
      why: `Current modeled ${usAqi.standardLabel} is ${aqiValue ?? "unavailable"} (${usAqi.category}).`,
      estimatedCostInr: 0,
    });
  }

  if (hasTwoWheelerOrWalker) {
    precautions.push({
      title: "Use well-fitted N95/FFP2 respirator during open-road commuting",
      priority: highPollution ? "high" : "medium",
      category: "commute",
      action:
        "Wear a snug-fitting N95/FFP2 mask on high-traffic stretches and avoid idling directly behind diesel exhaust.",
      why: "Open-mode commuters experience elevated roadside NO₂ and particulate concentrations compared to city-wide grid averages.",
      estimatedCostInr: lowBudget ? 250 : 450,
    });
  }

  if (household.homeConfig.hasAirPurifier) {
    precautions.push({
      title: "Run bedroom purifier during evening/night occupancy with doors closed",
      priority: highPollution ? "high" : "medium",
      category: "indoor",
      action: lowBudget
        ? "Focus purifier runtime (8–10 hrs overnight) in the primary sleeping room rather than all-day open-door operation to stay within your monthly budget."
        : "Operate purifier continuously in occupied bedrooms with windows sealed during high outdoor PM₂.₅ hours.",
      why: `Targeted bedroom operation maximizes air changes per hour (ACH) while keeping monthly power/filter costs aligned with your ${formatCurrencyINR(budgetCap)} budget.`,
      estimatedCostInr: lowBudget ? 550 : 1100,
    });
  } else {
    precautions.push({
      title: "Use timed cross-ventilation and kitchen exhaust without new hardware spend",
      priority: "medium",
      category: "indoor",
      action: `Keep road-facing windows closed during ${peakWindow} traffic peaks; cross-ventilate briefly during ${bestWindow} and run kitchen exhaust while cooking.`,
      why: `Your profile has no air purifier and a ${formatCurrencyINR(budgetCap)}/month budget, making source control and ventilation timing the most cost-effective steps.`,
      estimatedCostInr: 0,
    });
  }

  if (hasRunner) {
    precautions.push({
      title: "Move running route away from arterial roads",
      priority: "medium",
      category: "outdoor",
      action:
        "Prefer parks or inner residential loops over main roads, and shorten high-intensity intervals if modeled PM₂.₅ exceeds 55 µg/m³.",
      why: "Higher breathing rates during exercise increase total particulate intake near vehicle corridors.",
      estimatedCostInr: 0,
    });
  }

  const estimatedExpenditureInr = precautions.reduce(
    (sum, p) => sum + p.estimatedCostInr,
    0
  );

  const dataLimitations: string[] = [
    `Current city figures come from ${snapshot.modeledCurrent.provider} (${snapshot.modeledCurrent.measurementType.replace("_", " ")}), which represent grid-scale modeled estimates rather than street-level measurements.`,
  ];

  if (snapshot.stations.status !== "available") {
    dataLimitations.push(snapshot.stations.message);
  }
  if (!snapshot.modeledCurrent.cpcbAqi.eligibleForCPCB) {
    dataLimitations.push(snapshot.modeledCurrent.cpcbAqi.explanation);
  }
  if (snapshot.isDemonstrationFixture) {
    dataLimitations.push(
      "Offline demonstration fixture is active because live provider requests failed."
    );
  }

  const summarySourceLabel = snapshot.isDemonstrationFixture
    ? "demonstration fixture data"
    : `${snapshot.modeledCurrent.provider} modeled snapshot`;

  return {
    planDate: new Date().toISOString().slice(0, 10),
    city: snapshot.location.city,
    aqiStandardCited: usAqi.standardLabel,
    dailyEnvironmentalSummary: `${snapshot.location.city} shows ${usAqi.standardLabel} of ${aqiValue ?? "unavailable"} (${usAqi.category}) and PM₂.₅ of ${formatNumber(pm25Value)} µg/m³ based on ${summarySourceLabel} (${formatTimestamp(snapshot.modeledCurrent.timestamp, snapshot.location.timezone)}).`,
    priorityPrecautions: precautions,
    morningRoutine: {
      window: "06:00–10:30",
      guidance: highPollution
        ? `Keep morning windows closed during ${peakWindow}; postpone sensitive members' outdoor walks until dispersion improves.`
        : "Verify hourly PM₂.₅ before morning school/work departure; use fitted masks on busy road segments.",
      rationale:
        "Cooler morning boundary layers and rush-hour traffic frequently elevate ground-level particulate and NO₂ concentrations.",
    },
    afternoonRoutine: {
      window: "12:00–16:30",
      guidance: `Best modeled dispersion window is around ${bestWindow}. Briefly air out indoor rooms if outdoor PM₂.₅ is lower than morning levels, while noting afternoon O₃ rises in strong sun.`,
      rationale:
        "Daytime atmospheric mixing often lowers particulate levels, though ozone (O₃) can peak in mid-afternoon.",
    },
    eveningRoutine: {
      window: "18:00–22:30",
      guidance: household.homeConfig.hasAirPurifier
        ? "Close exterior windows before evening cooling sets in, run kitchen exhaust during dinner prep, and switch on bedroom HEPA purifier."
        : "Seal road-facing gaps after sunset, use wet mopping instead of dry sweeping, and run kitchen exhaust while cooking.",
      rationale:
        "Evening inversion and domestic cooking emissions can accumulate rapidly indoors.",
    },
    outdoorActivitySuggestions: [
      `Target outdoor errands or play around ${bestWindow} instead of ${peakWindow}.`,
      hasRunner
        ? "Choose tree-lined parks away from traffic intersections for runs; switch to indoor mobility on days when US EPA AQI > 150."
        : "Keep outdoor time moderate for children and older adults when US EPA AQI exceeds 100.",
    ],
    commuteSuggestions: [
      hasTwoWheelerOrWalker
        ? "Keep an N95/FFP2 respirator accessible for open-road segments and avoid idling behind heavy diesel vehicles."
        : "Use metro or closed-window transit with recirculated AC when passing congested corridors.",
      "Where schedules allow, shifting departure by 30–45 minutes away from peak congestion reduces roadside exposure.",
    ],
    indoorProtectionSuggestions: [
      household.homeConfig.hasAirPurifier
        ? "Check pre-filter dust buildup bi-weekly so purifier CADR does not drop."
        : "Use exhaust ventilation while cooking and damp-dust floors instead of dry brooming.",
      "Do not treat outdoor AQI as a direct indoor reading—indoor cooking, incense, and ventilation habits strongly influence indoor air.",
    ],
    sustainableSwaps: [
      "Shift short solo motor trips (<3 km) to metro, bus, or shaded non-peak walking/cycling where safe.",
      "Avoid burning household waste, garden leaves, or solid incense indoors.",
    ],
    estimatedExpenditureInr: Math.min(budgetCap, estimatedExpenditureInr),
    dataLimitations,
  };
}

export function buildDeterministicChatFallback(params: {
  question: string;
  snapshot: CityAirSnapshot;
  household?: HouseholdProfile;
}): AssistantChatStructuredResponse {
  const { question, snapshot, household } = params;
  const usAqi = snapshot.modeledCurrent.usAqi;
  const euAqi = snapshot.modeledCurrent.europeanAqi;
  const pm25 = snapshot.modeledCurrent.pollutants.pm25;
  const pm10 = snapshot.modeledCurrent.pollutants.pm10;
  const no2 = snapshot.modeledCurrent.pollutants.no2;
  const bestWindow = snapshot.fiveDayForecast[0]?.bestOutdoorWindow ?? "Unavailable";

  const qLower = question.toLowerCase();
  const focusIndoor = qLower.includes("indoor") || qLower.includes("purifier") || qLower.includes("ach") || qLower.includes("window");
  const focusStandards = qLower.includes("cpcb") || qLower.includes("standard") || qLower.includes("aqi");

  let answer = `For ${snapshot.location.city}, the latest ${snapshot.modeledCurrent.measurementType.replace("_", " ")} from ${snapshot.modeledCurrent.provider} (${formatTimestamp(snapshot.modeledCurrent.timestamp, snapshot.location.timezone)}) shows ${usAqi.standardLabel}: ${usAqi.value ?? "unavailable"} (${usAqi.category}) and ${euAqi.standardLabel}: ${euAqi.value ?? "unavailable"} (${euAqi.category}). Modeled PM₂.₅ is ${formatNumber(pm25.numericValue)} ${pm25.unit}, PM₁₀ is ${formatNumber(pm10.numericValue)} ${pm10.unit}, and NO₂ is ${formatNumber(no2.numericValue)} ${no2.unit}.`;

  if (focusIndoor) {
    answer += ` Outdoor AQI does not directly measure your indoor air—indoor cooking, incense, and ventilation matter significantly. Based on the forecast, ${bestWindow} is the lowest modeled outdoor window for brief cross-ventilation if no purifier is running.`;
  } else if (focusStandards) {
    answer += ` Note that India CPCB National AQI is ${snapshot.modeledCurrent.cpcbAqi.value ?? "not calculable"} because ${snapshot.modeledCurrent.cpcbAqi.explanation}`;
  } else {
    answer += ` For practical planning today, the best modeled outdoor dispersion window is around ${bestWindow}.${household ? ` Recommendations stay tailored to ${household.name} (monthly budget ${formatCurrencyINR(household.monthlyBudgetINR)}).` : ""}`;
  }

  return {
    answer,
    keyTakeaways: [
      `${usAqi.standardLabel}: ${usAqi.value ?? "Unavailable"} (${usAqi.category})`,
      `PM₂.₅: ${formatNumber(pm25.numericValue)} ${pm25.unit} · PM₁₀: ${formatNumber(pm10.numericValue)} ${pm10.unit}`,
      `Best modeled dispersion window today: ${bestWindow}`,
    ],
    dataBasis: [
      `${snapshot.modeledCurrent.provider} (${snapshot.modeledCurrent.sourceReference})`,
      snapshot.stations.status === "available"
        ? `${snapshot.stations.items.length} OpenAQ v3 ground monitoring station(s)`
        : `Ground stations: ${snapshot.stations.message}`,
    ],
    uncertainties: [
      "Deterministic grounded response was used because live LLM generation was unavailable or skipped.",
      snapshot.modeledCurrent.cpcbAqi.eligibleForCPCB
        ? "CPCB NAQI calculated from qualifying averaged inputs."
        : snapshot.modeledCurrent.cpcbAqi.explanation,
    ],
    followUpSuggestions: [
      "Compare today's morning vs afternoon PM₂.₅ forecast",
      "How should we time window ventilation vs purifier use?",
      "Explain why CPCB AQI differs from US EPA AQI",
    ],
  };
}
