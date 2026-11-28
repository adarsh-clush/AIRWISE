import { describe, expect, it } from "vitest";
import {
  buildProviderAqiSummary,
  calculateCpcbNaqiIfEligible,
  getAQIStandardLabel,
} from "@/lib/environmental/aqi";
import {
  classifyDataFreshness,
  convertPollutantUnit,
  normalizeMeasurement,
} from "@/lib/environmental/normalize";
import { formatTimestamp } from "@/lib/utils";

describe("1-5 & 8: Environmental AQI Standards, Normalization, Units, Missing/Stale Data & Timezones", () => {
  it("1. distinguishes US EPA, European EAQI, and India CPCB NAQI explicitly", () => {
    expect(getAQIStandardLabel("US_EPA_AQI")).toContain("US EPA");
    expect(getAQIStandardLabel("EUROPEAN_AQI")).toContain("European");
    expect(getAQIStandardLabel("INDIA_CPCB_NAQI")).toContain("CPCB");

    const us = buildProviderAqiSummary({
      standard: "US_EPA_AQI",
      value: 155,
      provider: "Open-Meteo",
      measurementType: "modeled_forecast",
      timestamp: "2026-11-26T12:00:00Z",
      dataFreshness: "live",
      sourceReference: "Open-Meteo",
    });
    expect(us.category).toBe("Unhealthy");

    const eu = buildProviderAqiSummary({
      standard: "EUROPEAN_AQI",
      value: 55,
      provider: "Open-Meteo",
      measurementType: "modeled_forecast",
      timestamp: "2026-11-26T12:00:00Z",
      dataFreshness: "live",
      sourceReference: "Open-Meteo",
    });
    expect(eu.category).toBe("Moderate");
  });

  it("1b. refuses to compute CPCB NAQI when averaging periods or minimum pollutant count are unmet", () => {
    const hourlySnapshotCpcb = calculateCpcbNaqiIfEligible({
      inputs: [
        { pollutant: "pm25", value: 90, unit: "ug/m3", averagingPeriodHours: 1 },
        { pollutant: "pm10", value: 180, unit: "ug/m3", averagingPeriodHours: 1 },
        { pollutant: "no2", value: 60, unit: "ug/m3", averagingPeriodHours: 1 },
      ],
      provider: "Open-Meteo",
      measurementType: "modeled_forecast",
      timestamp: "2026-11-26T12:00:00Z",
      dataFreshness: "live",
      sourceReference: "Open-Meteo",
    });

    expect(hourlySnapshotCpcb.eligibleForCPCB).toBe(false);
    expect(hourlySnapshotCpcb.value).toBeNull();
    expect(hourlySnapshotCpcb.explanation).toContain("requires 24h");
  });

  it("1c. computes official CPCB NAQI when 24h/8h averaging and >=3 pollutants including PM are met", () => {
    const validCpcb = calculateCpcbNaqiIfEligible({
      inputs: [
        { pollutant: "pm25", value: 90, unit: "ug/m3", averagingPeriodHours: 24 }, // sub-index 200
        { pollutant: "pm10", value: 100, unit: "ug/m3", averagingPeriodHours: 24 }, // sub-index 100
        { pollutant: "co", value: 2.0, unit: "mg/m3", averagingPeriodHours: 8 }, // sub-index 100
      ],
      provider: "OpenAQ v3",
      measurementType: "measured_station",
      timestamp: "2026-11-26T12:00:00Z",
      dataFreshness: "live",
      sourceReference: "OpenAQ Station",
    });

    expect(validCpcb.eligibleForCPCB).toBe(true);
    expect(validCpcb.value).toBe(200);
    expect(validCpcb.category).toBe("Moderately Polluted");
  });

  it("2-3. normalizes pollutants and converts mg/m3, ppb, and ppm accurately", () => {
    const mgToUg = convertPollutantUnit({
      pollutant: "co",
      value: 1.5,
      fromUnit: "mg/m3",
      toUnit: "ug/m3",
    });
    expect(mgToUg.value).toBe(1500);
    expect(mgToUg.unit).toBe("µg/m³");

    const ppbNo2 = convertPollutantUnit({
      pollutant: "no2",
      value: 20,
      fromUnit: "ppb",
      toUnit: "ug/m3",
    });
    expect(ppbNo2.value).toBeCloseTo(37.6, 1);
  });

  it("4. never turns missing or negative measurements into zero", () => {
    const missing = normalizeMeasurement({
      provider: "OpenAQ v3",
      location: "Kolkata",
      latitude: 22.57,
      longitude: 88.36,
      pollutant: "so2",
      rawValue: null,
      timestamp: "2026-11-26T12:00:00Z",
      measurementType: "measured_station",
      sourceReference: "OpenAQ",
    });

    expect(missing.numericValue).toBeNull();
    expect(missing.dataFreshness).toBe("unavailable");
    expect(missing.unavailableReason).toContain("No valid");
  });

  it("5. flags stale environmental data older than 6 hours", () => {
    const now = Date.parse("2026-11-26T12:00:00Z");
    expect(classifyDataFreshness("2026-11-26T11:15:00Z", true, now)).toBe("live");
    expect(classifyDataFreshness("2026-11-26T08:00:00Z", true, now)).toBe("recent");
    expect(classifyDataFreshness("2026-11-26T01:00:00Z", true, now)).toBe("stale");
  });

  it("8. formats timestamps respecting location timezones", () => {
    const formatted = formatTimestamp("2026-11-26T06:30:00.000Z", "Asia/Kolkata");
    expect(formatted).toContain("12:00");
  });
});
