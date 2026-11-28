export type PollutantCode = "pm25" | "pm10" | "no2" | "so2" | "o3" | "co";

export type MeasurementType =
  | "measured_station"
  | "modeled_forecast"
  | "demonstration_fixture";

export type AQIStandard =
  | "US_EPA_AQI"
  | "EUROPEAN_AQI"
  | "INDIA_CPCB_NAQI";

export type DataFreshness = "live" | "recent" | "stale" | "unavailable";

export interface CityLocation {
  id: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface EnvironmentalMeasurement {
  provider: string;
  providerRecordId: string | null;
  location: string;
  latitude: number;
  longitude: number;
  pollutant: PollutantCode;
  numericValue: number | null;
  unit: string;
  timestamp: string | null;
  measurementType: MeasurementType;
  aqiStandard?: AQIStandard;
  dataFreshness: DataFreshness;
  sourceReference: string;
  averagingPeriodHours?: number;
  unavailableReason?: string;
}

export interface AQIIndexSummary {
  standard: AQIStandard;
  standardLabel: string;
  value: number | null;
  category: string;
  colorToken: "good" | "moderate" | "sensitive" | "unhealthy" | "very-unhealthy" | "hazardous" | "unavailable";
  measurementType: MeasurementType;
  provider: string;
  timestamp: string | null;
  dataFreshness: DataFreshness;
  explanation: string;
  sourceReference: string;
  eligibleForCPCB?: boolean;
}

export interface WeatherContext {
  temperatureC: number | null;
  relativeHumidityPct: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  precipitationMm: number | null;
  provider: string;
  timestamp: string | null;
  sourceReference: string;
}

export interface HourlyAirPoint {
  timestamp: string;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  co: number | null;
  usAqi: number | null;
  europeanAqi: number | null;
  measurementType: MeasurementType;
}

export interface DailyForecastSummary {
  date: string;
  minUsAqi: number | null;
  maxUsAqi: number | null;
  avgPm25: number | null;
  maxPm25: number | null;
  peakHoursWindow: string;
  bestOutdoorWindow: string;
  dominantPollutant: PollutantCode | null;
}

export interface MonitoringStation {
  id: string;
  name: string;
  locality: string | null;
  city: string;
  latitude: number;
  longitude: number;
  provider: string;
  providerRecordId: string;
  isMobile: boolean;
  isMonitor: boolean;
  lastUpdated: string | null;
  dataFreshness: DataFreshness;
  measurements: EnvironmentalMeasurement[];
  sourceReference: string;
}

export interface CityAirSnapshot {
  location: CityLocation;
  modeledCurrent: {
    provider: string;
    timestamp: string | null;
    dataFreshness: DataFreshness;
    measurementType: MeasurementType;
    pollutants: Record<PollutantCode, EnvironmentalMeasurement>;
    usAqi: AQIIndexSummary;
    europeanAqi: AQIIndexSummary;
    cpcbAqi: AQIIndexSummary;
    sourceReference: string;
  };
  weather: WeatherContext;
  stations: {
    status: "available" | "missing_credentials" | "unavailable" | "no_stations";
    message: string;
    provider: string;
    items: MonitoringStation[];
  };
  hourlyForecast: HourlyAirPoint[];
  fiveDayForecast: DailyForecastSummary[];
  warnings: string[];
  isDemonstrationFixture: boolean;
}
