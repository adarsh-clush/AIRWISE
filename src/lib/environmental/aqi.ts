import type {
  AQIIndexSummary,
  AQIStandard,
  DataFreshness,
  MeasurementType,
  PollutantCode,
} from "@/types/environmental";

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

/**
 * Official India CPCB National AQI (NAQI) Breakpoints (CPCB 2014):
 * - PM2.5 (24-hr avg, ug/m3)
 * - PM10  (24-hr avg, ug/m3)
 * - NO2   (24-hr avg, ug/m3)
 * - SO2   (24-hr avg, ug/m3)
 * - CO    (8-hr avg, mg/m3)
 * - O3    (8-hr avg, ug/m3)
 */
const CPCB_BREAKPOINTS: Record<PollutantCode, Breakpoint[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 431, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 181, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 281, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 401, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 381, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 801, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1601, cHigh: 3000, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 169, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 209, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 749, cHigh: 1500, iLow: 401, iHigh: 500 },
  ],
  co: [
    // CO in mg/m3 (8-hour average)
    { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.1, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.1, cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.1, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.1, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.1, cHigh: 100.0, iLow: 401, iHigh: 500 },
  ],
};

function interpolateSubIndex(concentration: number, breakpoints: Breakpoint[]): number {
  if (concentration < 0) return 0;
  for (const bp of breakpoints) {
    if (concentration <= bp.cHigh) {
      const spanC = bp.cHigh - bp.cLow;
      if (spanC <= 0) return bp.iLow;
      const ratio = (concentration - bp.cLow) / spanC;
      return Math.round(bp.iLow + ratio * (bp.iHigh - bp.iLow));
    }
  }
  return 500;
}

export function getAQIStandardLabel(standard: AQIStandard): string {
  switch (standard) {
    case "US_EPA_AQI":
      return "US EPA AQI (0–500)";
    case "EUROPEAN_AQI":
      return "European AQI (EAQI)";
    case "INDIA_CPCB_NAQI":
      return "India CPCB National AQI (0–500)";
  }
}

export function classifyUsAqi(value: number | null): {
  category: string;
  colorToken: AQIIndexSummary["colorToken"];
} {
  if (value === null || Number.isNaN(value)) {
    return { category: "Unavailable", colorToken: "unavailable" };
  }
  if (value <= 50) return { category: "Good", colorToken: "good" };
  if (value <= 100) return { category: "Moderate", colorToken: "moderate" };
  if (value <= 150) return { category: "Unhealthy for Sensitive Groups", colorToken: "sensitive" };
  if (value <= 200) return { category: "Unhealthy", colorToken: "unhealthy" };
  if (value <= 300) return { category: "Very Unhealthy", colorToken: "very-unhealthy" };
  return { category: "Hazardous", colorToken: "hazardous" };
}

export function classifyEuropeanAqi(value: number | null): {
  category: string;
  colorToken: AQIIndexSummary["colorToken"];
} {
  if (value === null || Number.isNaN(value)) {
    return { category: "Unavailable", colorToken: "unavailable" };
  }
  if (value <= 20) return { category: "Good", colorToken: "good" };
  if (value <= 40) return { category: "Fair", colorToken: "moderate" };
  if (value <= 60) return { category: "Moderate", colorToken: "sensitive" };
  if (value <= 80) return { category: "Poor", colorToken: "unhealthy" };
  if (value <= 100) return { category: "Very Poor", colorToken: "very-unhealthy" };
  return { category: "Extremely Poor", colorToken: "hazardous" };
}

export function classifyCpcbNaqi(value: number | null): {
  category: string;
  colorToken: AQIIndexSummary["colorToken"];
} {
  if (value === null || Number.isNaN(value)) {
    return { category: "Not Calculable", colorToken: "unavailable" };
  }
  if (value <= 50) return { category: "Good", colorToken: "good" };
  if (value <= 100) return { category: "Satisfactory", colorToken: "moderate" };
  if (value <= 200) return { category: "Moderately Polluted", colorToken: "sensitive" };
  if (value <= 300) return { category: "Poor", colorToken: "unhealthy" };
  if (value <= 400) return { category: "Very Poor", colorToken: "very-unhealthy" };
  return { category: "Severe", colorToken: "hazardous" };
}

export interface CpcbPollutantInput {
  pollutant: PollutantCode;
  value: number | null;
  unit: "ug/m3" | "mg/m3";
  averagingPeriodHours: number;
}

/**
 * Computes India CPCB National AQI ONLY when official calculation criteria are satisfied:
 * 1. At least 3 pollutants available.
 * 2. At least one of PM2.5 or PM10 is present.
 * 3. Required averaging periods are satisfied (>= 24h for PM2.5, PM10, NO2, SO2; >= 8h for O3, CO).
 */
export function calculateCpcbNaqiIfEligible(params: {
  inputs: CpcbPollutantInput[];
  provider: string;
  measurementType: MeasurementType;
  timestamp: string | null;
  dataFreshness: DataFreshness;
  sourceReference: string;
}): AQIIndexSummary {
  const { inputs, provider, measurementType, timestamp, dataFreshness, sourceReference } = params;

  const qualifyingSubIndices: Array<{ pollutant: PollutantCode; subIndex: number }> = [];
  const rejectedReasons: string[] = [];

  for (const item of inputs) {
    if (item.value === null || Number.isNaN(item.value)) {
      continue;
    }

    const requiredHours = item.pollutant === "o3" || item.pollutant === "co" ? 8 : 24;
    if (item.averagingPeriodHours < requiredHours) {
      rejectedReasons.push(
        `${item.pollutant.toUpperCase()} has ${item.averagingPeriodHours}h average (requires ${requiredHours}h)`
      );
      continue;
    }

    let normalizedValue = item.value;
    if (item.pollutant === "co" && item.unit === "ug/m3") {
      normalizedValue = item.value / 1000;
    } else if (item.pollutant !== "co" && item.unit === "mg/m3") {
      normalizedValue = item.value * 1000;
    }

    const subIndex = interpolateSubIndex(normalizedValue, CPCB_BREAKPOINTS[item.pollutant]);
    qualifyingSubIndices.push({ pollutant: item.pollutant, subIndex });
  }

  const hasParticulate = qualifyingSubIndices.some(
    (q) => q.pollutant === "pm25" || q.pollutant === "pm10"
  );

  if (qualifyingSubIndices.length < 3 || !hasParticulate) {
    const reasons: string[] = [];
    if (qualifyingSubIndices.length < 3) {
      reasons.push(
        `Only ${qualifyingSubIndices.length} qualifying averaged pollutant(s) available (CPCB NAQI requires at least 3).`
      );
    }
    if (!hasParticulate) {
      reasons.push("CPCB NAQI requires 24-hour averaged PM2.5 or PM10.");
    }
    if (rejectedReasons.length > 0) {
      reasons.push(`Excluded: ${rejectedReasons.slice(0, 3).join("; ")}.`);
    }

    return {
      standard: "INDIA_CPCB_NAQI",
      standardLabel: getAQIStandardLabel("INDIA_CPCB_NAQI"),
      value: null,
      category: "Not Calculable (Official Criteria Unmet)",
      colorToken: "unavailable",
      measurementType,
      provider,
      timestamp,
      dataFreshness,
      eligibleForCPCB: false,
      explanation: `${reasons.join(" ")} Displaying US EPA AQI / European AQI from provider instead of relabeling.`,
      sourceReference,
    };
  }

  const maxEntry = qualifyingSubIndices.reduce((best, cur) =>
    cur.subIndex > best.subIndex ? cur : best
  );
  const { category, colorToken } = classifyCpcbNaqi(maxEntry.subIndex);

  return {
    standard: "INDIA_CPCB_NAQI",
    standardLabel: getAQIStandardLabel("INDIA_CPCB_NAQI"),
    value: maxEntry.subIndex,
    category,
    colorToken,
    measurementType,
    provider,
    timestamp,
    dataFreshness,
    eligibleForCPCB: true,
    explanation: `Calculated from ${qualifyingSubIndices.length} qualifying averaged pollutants (dominant sub-index: ${maxEntry.pollutant.toUpperCase()}).`,
    sourceReference,
  };
}

export function buildProviderAqiSummary(params: {
  standard: "US_EPA_AQI" | "EUROPEAN_AQI";
  value: number | null;
  provider: string;
  measurementType: MeasurementType;
  timestamp: string | null;
  dataFreshness: DataFreshness;
  sourceReference: string;
}): AQIIndexSummary {
  const { standard, value, provider, measurementType, timestamp, dataFreshness, sourceReference } = params;
  const classified =
    standard === "US_EPA_AQI" ? classifyUsAqi(value) : classifyEuropeanAqi(value);

  return {
    standard,
    standardLabel: getAQIStandardLabel(standard),
    value: value === null || Number.isNaN(value) ? null : Math.round(value),
    category: classified.category,
    colorToken: classified.colorToken,
    measurementType,
    provider,
    timestamp,
    dataFreshness,
    sourceReference,
    explanation:
      value === null
        ? `${getAQIStandardLabel(standard)} was not reported by ${provider}.`
        : `Reported directly by ${provider} using ${getAQIStandardLabel(standard)}.`,
  };
}
