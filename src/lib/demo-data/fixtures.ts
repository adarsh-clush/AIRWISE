import { DEFAULT_CITY, findDemoCityById } from "@/config/cities";
import { buildProviderAqiSummary, calculateCpcbNaqiIfEligible } from "@/lib/environmental/aqi";
import { normalizeMeasurement } from "@/lib/environmental/normalize";
import type { CityAirSnapshot, HourlyAirPoint, MonitoringStation } from "@/types/environmental";

interface FixtureProfile {
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  o3: number;
  co: number;
  usAqi: number;
  europeanAqi: number;
  tempC: number;
  humidityPct: number;
  windKmh: number;
}

const FIXTURE_BY_CITY: Record<string, FixtureProfile> = {
  kolkata: {
    pm25: 58.4,
    pm10: 108.2,
    no2: 38.6,
    so2: 14.2,
    o3: 46.0,
    co: 780,
    usAqi: 152,
    europeanAqi: 64,
    tempC: 27.4,
    humidityPct: 68,
    windKmh: 8.2,
  },
  delhi: {
    pm25: 112.0,
    pm10: 196.5,
    no2: 64.0,
    so2: 18.5,
    o3: 54.0,
    co: 1320,
    usAqi: 180,
    europeanAqi: 84,
    tempC: 23.1,
    humidityPct: 56,
    windKmh: 5.4,
  },
  mumbai: {
    pm25: 36.2,
    pm10: 78.4,
    no2: 31.0,
    so2: 11.4,
    o3: 52.0,
    co: 540,
    usAqi: 102,
    europeanAqi: 46,
    tempC: 30.2,
    humidityPct: 72,
    windKmh: 13.8,
  },
  bengaluru: {
    pm25: 22.8,
    pm10: 48.0,
    no2: 24.5,
    so2: 7.2,
    o3: 49.0,
    co: 410,
    usAqi: 73,
    europeanAqi: 31,
    tempC: 24.6,
    humidityPct: 61,
    windKmh: 11.5,
  },
  chennai: {
    pm25: 29.5,
    pm10: 59.0,
    no2: 22.0,
    so2: 9.8,
    o3: 44.0,
    co: 470,
    usAqi: 88,
    europeanAqi: 38,
    tempC: 31.0,
    humidityPct: 76,
    windKmh: 14.6,
  },
  hyderabad: {
    pm25: 41.0,
    pm10: 82.0,
    no2: 29.0,
    so2: 10.6,
    o3: 55.0,
    co: 590,
    usAqi: 115,
    europeanAqi: 49,
    tempC: 26.8,
    humidityPct: 54,
    windKmh: 9.7,
  },
};

/**
 * Generates an explicitly marked demonstration fixture ONLY when live providers fail.
 * Never claims fixture values are live sensor observations.
 */
export function buildDemonstrationFixtureSnapshot(
  cityId: string,
  reason: string
): CityAirSnapshot {
  const location = findDemoCityById(cityId) ?? DEFAULT_CITY;
  const f = FIXTURE_BY_CITY[location.id] ?? FIXTURE_BY_CITY.kolkata!;
  const fixtureTimestamp = new Date().toISOString();
  const provider = "AIRWISE Demonstration Fixture (Offline Fallback)";
  const sourceRef = "Offline demonstration dataset — not a live environmental observation";

  const pollutants = {
    pm25: normalizeMeasurement({
      provider,
      location: location.city,
      latitude: location.latitude,
      longitude: location.longitude,
      pollutant: "pm25",
      rawValue: f.pm25,
      rawUnit: "ug/m3",
      timestamp: fixtureTimestamp,
      measurementType: "demonstration_fixture",
      sourceReference: sourceRef,
      averagingPeriodHours: 1,
    }),
    pm10: normalizeMeasurement({
      provider,
      location: location.city,
      latitude: location.latitude,
      longitude: location.longitude,
      pollutant: "pm10",
      rawValue: f.pm10,
      rawUnit: "ug/m3",
      timestamp: fixtureTimestamp,
      measurementType: "demonstration_fixture",
      sourceReference: sourceRef,
      averagingPeriodHours: 1,
    }),
    no2: normalizeMeasurement({
      provider,
      location: location.city,
      latitude: location.latitude,
      longitude: location.longitude,
      pollutant: "no2",
      rawValue: f.no2,
      rawUnit: "ug/m3",
      timestamp: fixtureTimestamp,
      measurementType: "demonstration_fixture",
      sourceReference: sourceRef,
      averagingPeriodHours: 1,
    }),
    so2: normalizeMeasurement({
      provider,
      location: location.city,
      latitude: location.latitude,
      longitude: location.longitude,
      pollutant: "so2",
      rawValue: f.so2,
      rawUnit: "ug/m3",
      timestamp: fixtureTimestamp,
      measurementType: "demonstration_fixture",
      sourceReference: sourceRef,
      averagingPeriodHours: 1,
    }),
    o3: normalizeMeasurement({
      provider,
      location: location.city,
      latitude: location.latitude,
      longitude: location.longitude,
      pollutant: "o3",
      rawValue: f.o3,
      rawUnit: "ug/m3",
      timestamp: fixtureTimestamp,
      measurementType: "demonstration_fixture",
      sourceReference: sourceRef,
      averagingPeriodHours: 1,
    }),
    co: normalizeMeasurement({
      provider,
      location: location.city,
      latitude: location.latitude,
      longitude: location.longitude,
      pollutant: "co",
      rawValue: f.co,
      rawUnit: "ug/m3",
      timestamp: fixtureTimestamp,
      measurementType: "demonstration_fixture",
      sourceReference: sourceRef,
      averagingPeriodHours: 1,
    }),
  };

  const hourlyForecast: HourlyAirPoint[] = Array.from({ length: 48 }, (_, idx) => {
    const dt = new Date(Date.now() + idx * 3600 * 1000);
    const hour = dt.getHours();
    const diurnalFactor = hour >= 6 && hour <= 10 ? 1.18 : hour >= 13 && hour <= 16 ? 0.82 : 1.05;
    return {
      timestamp: dt.toISOString(),
      pm25: Number((f.pm25 * diurnalFactor).toFixed(1)),
      pm10: Number((f.pm10 * diurnalFactor).toFixed(1)),
      no2: Number((f.no2 * diurnalFactor).toFixed(1)),
      so2: Number((f.so2 * diurnalFactor).toFixed(1)),
      o3: Number((f.o3 * (hour >= 12 && hour <= 16 ? 1.25 : 0.85)).toFixed(1)),
      co: Math.round(f.co * diurnalFactor),
      usAqi: Math.round(f.usAqi * diurnalFactor),
      europeanAqi: Math.round(f.europeanAqi * diurnalFactor),
      measurementType: "demonstration_fixture",
    };
  });

  const fiveDayForecast = Array.from({ length: 5 }, (_, dayIdx) => {
    const date = new Date(Date.now() + dayIdx * 86400 * 1000).toISOString().slice(0, 10);
    const factor = 1 + (dayIdx % 2 === 0 ? 0.04 : -0.07);
    return {
      date,
      minUsAqi: Math.round(f.usAqi * 0.78 * factor),
      maxUsAqi: Math.round(f.usAqi * 1.16 * factor),
      avgPm25: Number((f.pm25 * factor).toFixed(1)),
      maxPm25: Number((f.pm25 * 1.22 * factor).toFixed(1)),
      peakHoursWindow: "07:00–10:00",
      bestOutdoorWindow: "13:00–16:00",
      dominantPollutant: "pm25" as const,
    };
  });

  const sampleStation: MonitoringStation = {
    id: `fixture-station-${location.id}`,
    name: `${location.city} Central Reference (Demonstration Fixture)`,
    locality: location.region,
    city: location.city,
    latitude: location.latitude + 0.012,
    longitude: location.longitude - 0.01,
    provider,
    providerRecordId: `fixture-${location.id}-01`,
    isMobile: false,
    isMonitor: true,
    lastUpdated: fixtureTimestamp,
    dataFreshness: "stale",
    measurements: [pollutants.pm25, pollutants.pm10, pollutants.no2],
    sourceReference: sourceRef,
  };

  return {
    location,
    modeledCurrent: {
      provider,
      timestamp: fixtureTimestamp,
      dataFreshness: "stale",
      measurementType: "demonstration_fixture",
      pollutants,
      usAqi: buildProviderAqiSummary({
        standard: "US_EPA_AQI",
        value: f.usAqi,
        provider,
        measurementType: "demonstration_fixture",
        timestamp: fixtureTimestamp,
        dataFreshness: "stale",
        sourceReference: sourceRef,
      }),
      europeanAqi: buildProviderAqiSummary({
        standard: "EUROPEAN_AQI",
        value: f.europeanAqi,
        provider,
        measurementType: "demonstration_fixture",
        timestamp: fixtureTimestamp,
        dataFreshness: "stale",
        sourceReference: sourceRef,
      }),
      cpcbAqi: calculateCpcbNaqiIfEligible({
        inputs: [
          { pollutant: "pm25", value: f.pm25, unit: "ug/m3", averagingPeriodHours: 1 },
          { pollutant: "pm10", value: f.pm10, unit: "ug/m3", averagingPeriodHours: 1 },
          { pollutant: "no2", value: f.no2, unit: "ug/m3", averagingPeriodHours: 1 },
        ],
        provider,
        measurementType: "demonstration_fixture",
        timestamp: fixtureTimestamp,
        dataFreshness: "stale",
        sourceReference: sourceRef,
      }),
      sourceReference: sourceRef,
    },
    weather: {
      temperatureC: f.tempC,
      relativeHumidityPct: f.humidityPct,
      windSpeedKmh: f.windKmh,
      windDirectionDeg: 215,
      precipitationMm: 0,
      provider,
      timestamp: fixtureTimestamp,
      sourceReference: sourceRef,
    },
    stations: {
      status: "unavailable",
      message: "Showing demonstration fixture station because live providers could not be reached.",
      provider,
      items: [sampleStation],
    },
    hourlyForecast,
    fiveDayForecast,
    warnings: [
      `DEMONSTRATION FIXTURE ACTIVE: Live upstream environmental data could not be retrieved (${reason}). Values shown are clearly labeled offline demonstration samples, not live measurements.`,
    ],
    isDemonstrationFixture: true,
  };
}
