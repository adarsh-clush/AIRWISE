import type {
  DataFreshness,
  EnvironmentalMeasurement,
  MeasurementType,
  PollutantCode,
} from "@/types/environmental";
import { computeAgeMinutes } from "@/lib/utils";

export const POLLUTANT_META: Record<
  PollutantCode,
  {
    label: string;
    formula: string;
    standardUnit: string;
    who24hGuidelineUgM3?: number;
    description: string;
  }
> = {
  pm25: {
    label: "Fine Particulate Matter",
    formula: "PM₂.₅",
    standardUnit: "µg/m³",
    who24hGuidelineUgM3: 15,
    description: "Inhalable particles ≤2.5 µm that penetrate deep into lungs and bloodstream.",
  },
  pm10: {
    label: "Coarse Particulate Matter",
    formula: "PM₁₀",
    standardUnit: "µg/m³",
    who24hGuidelineUgM3: 45,
    description: "Inhalable dust, road resuspension, and construction particles ≤10 µm.",
  },
  no2: {
    label: "Nitrogen Dioxide",
    formula: "NO₂",
    standardUnit: "µg/m³",
    who24hGuidelineUgM3: 25,
    description: "Traffic and combustion-related gas elevated near major corridors.",
  },
  so2: {
    label: "Sulfur Dioxide",
    formula: "SO₂",
    standardUnit: "µg/m³",
    who24hGuidelineUgM3: 40,
    description: "Industrial and fossil-fuel combustion gas.",
  },
  o3: {
    label: "Ground-Level Ozone",
    formula: "O₃",
    standardUnit: "µg/m³",
    description: "Photochemical secondary pollutant peaking in sunny afternoon hours.",
  },
  co: {
    label: "Carbon Monoxide",
    formula: "CO",
    standardUnit: "µg/m³",
    description: "Incomplete combustion gas from dense traffic and biomass burning.",
  },
};

export function classifyDataFreshness(
  timestamp: string | null | undefined,
  hasValue = true,
  nowMs = Date.now()
): DataFreshness {
  if (!hasValue || !timestamp) return "unavailable";
  const ageMin = computeAgeMinutes(timestamp, nowMs);
  if (ageMin === null) return "unavailable";
  if (ageMin <= 90) return "live";
  if (ageMin <= 360) return "recent";
  return "stale";
}

/**
 * Converts pollutant concentrations to AIRWISE standard unit (µg/m³).
 * Supports mg/m³, µg/m³, and ppm/ppb at 25°C / 1 atm for common gases.
 */
export function convertPollutantUnit(params: {
  pollutant: PollutantCode;
  value: number | null;
  fromUnit: string;
  toUnit?: "ug/m3" | "mg/m3";
}): { value: number | null; unit: string } {
  const { pollutant, value, fromUnit, toUnit = "ug/m3" } = params;
  if (value === null || Number.isNaN(value)) {
    return { value: null, unit: toUnit === "mg/m3" ? "mg/m³" : "µg/m³" };
  }

  const normalizedFrom = fromUnit.trim().toLowerCase().replace("µ", "u");
  let valueInUgM3: number | null = null;

  // Molecular weights (g/mol) at 25C, 1 atm (molar volume = 24.45 L/mol)
  const molecularWeights: Partial<Record<PollutantCode, number>> = {
    no2: 46.0055,
    so2: 64.066,
    o3: 48.0,
    co: 28.01,
  };

  if (normalizedFrom === "ug/m3" || normalizedFrom === "µg/m3" || normalizedFrom === "ug/m³") {
    valueInUgM3 = value;
  } else if (normalizedFrom === "mg/m3" || normalizedFrom === "mg/m³") {
    valueInUgM3 = value * 1000;
  } else if (normalizedFrom === "ppb" && molecularWeights[pollutant]) {
    valueInUgM3 = (value * molecularWeights[pollutant]!) / 24.45;
  } else if (normalizedFrom === "ppm" && molecularWeights[pollutant]) {
    valueInUgM3 = (value * 1000 * molecularWeights[pollutant]!) / 24.45;
  }

  if (valueInUgM3 === null) {
    return { value: null, unit: fromUnit };
  }

  if (toUnit === "mg/m3") {
    return { value: Number((valueInUgM3 / 1000).toFixed(3)), unit: "mg/m³" };
  }
  return { value: Number(valueInUgM3.toFixed(1)), unit: "µg/m³" };
}

export function normalizeMeasurement(params: {
  provider: string;
  providerRecordId?: string | null;
  location: string;
  latitude: number;
  longitude: number;
  pollutant: PollutantCode;
  rawValue: number | null | undefined;
  rawUnit?: string;
  timestamp: string | null | undefined;
  measurementType: MeasurementType;
  sourceReference: string;
  averagingPeriodHours?: number;
}): EnvironmentalMeasurement {
  const raw = params.rawValue === undefined ? null : params.rawValue;
  const isMissing = raw === null || Number.isNaN(raw) || raw < 0;
  const converted = isMissing
    ? { value: null, unit: POLLUTANT_META[params.pollutant].standardUnit }
    : convertPollutantUnit({
        pollutant: params.pollutant,
        value: raw,
        fromUnit: params.rawUnit ?? "ug/m3",
        toUnit: "ug/m3",
      });

  const freshness = classifyDataFreshness(params.timestamp, converted.value !== null);

  return {
    provider: params.provider,
    providerRecordId: params.providerRecordId ?? null,
    location: params.location,
    latitude: params.latitude,
    longitude: params.longitude,
    pollutant: params.pollutant,
    numericValue: converted.value,
    unit: converted.unit,
    timestamp: params.timestamp ?? null,
    measurementType: params.measurementType,
    dataFreshness: freshness,
    sourceReference: params.sourceReference,
    averagingPeriodHours: params.averagingPeriodHours,
    unavailableReason:
      converted.value === null
        ? `No valid ${POLLUTANT_META[params.pollutant].formula} reading returned by ${params.provider}.`
        : undefined,
  };
}

export function mapOpenAqParameterToPollutant(parameterName: string): PollutantCode | null {
  const key = parameterName.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  switch (key) {
    case "pm25":
      return "pm25";
    case "pm10":
      return "pm10";
    case "no2":
      return "no2";
    case "so2":
      return "so2";
    case "o3":
      return "o3";
    case "co":
      return "co";
    default:
      return null;
  }
}
