import { TtlCache } from "@/lib/caching/ttl-cache";
import { buildProviderAqiSummary, calculateCpcbNaqiIfEligible } from "@/lib/environmental/aqi";
import { fetchJsonWithRetry } from "@/lib/environmental/http";
import { classifyDataFreshness, normalizeMeasurement } from "@/lib/environmental/normalize";
import type {
  CityAirSnapshot,
  CityLocation,
  DailyForecastSummary,
  HourlyAirPoint,
  PollutantCode,
} from "@/types/environmental";

interface OpenMeteoAirQualityResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    time?: string;
    pm2_5?: number | null;
    pm10?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
    carbon_monoxide?: number | null;
    us_aqi?: number | null;
    european_aqi?: number | null;
  };
  hourly?: {
    time?: string[];
    pm2_5?: Array<number | null>;
    pm10?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    ozone?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
    us_aqi?: Array<number | null>;
    european_aqi?: Array<number | null>;
  };
}

const airCache = new TtlCache<{
  modeledCurrent: CityAirSnapshot["modeledCurrent"];
  hourlyForecast: HourlyAirPoint[];
  fiveDayForecast: DailyForecastSummary[];
}>();

const CACHE_TTL_MS = 10 * 60 * 1000;

function summarizeFiveDayForecast(hourly: HourlyAirPoint[]): DailyForecastSummary[] {
  const byDate = new Map<string, HourlyAirPoint[]>();
  for (const point of hourly) {
    const dateKey = point.timestamp.slice(0, 10);
    const list = byDate.get(dateKey) ?? [];
    list.push(point);
    byDate.set(dateKey, list);
  }

  const summaries: DailyForecastSummary[] = [];
  for (const [date, points] of Array.from(byDate.entries()).slice(0, 5)) {
    const validAqis = points
      .map((p) => p.usAqi)
      .filter((v): v is number => v !== null && !Number.isNaN(v));
    const validPm25 = points
      .map((p) => p.pm25)
      .filter((v): v is number => v !== null && !Number.isNaN(v));

    const minUsAqi = validAqis.length > 0 ? Math.min(...validAqis) : null;
    const maxUsAqi = validAqis.length > 0 ? Math.max(...validAqis) : null;
    const avgPm25 =
      validPm25.length > 0
        ? Number((validPm25.reduce((a, b) => a + b, 0) / validPm25.length).toFixed(1))
        : null;
    const maxPm25 = validPm25.length > 0 ? Number(Math.max(...validPm25).toFixed(1)) : null;

    let bestPoint: HourlyAirPoint | null = null;
    let peakPoint: HourlyAirPoint | null = null;
    for (const p of points) {
      if (p.pm25 === null) continue;
      if (!bestPoint || (bestPoint.pm25 ?? Infinity) > p.pm25) bestPoint = p;
      if (!peakPoint || (peakPoint.pm25 ?? -Infinity) < p.pm25) peakPoint = p;
    }

    const formatHourWindow = (pt: HourlyAirPoint | null, fallback: string) => {
      if (!pt) return fallback;
      const hh = pt.timestamp.slice(11, 13);
      const startH = Number(hh);
      if (Number.isNaN(startH)) return fallback;
      const endH = (startH + 2) % 24;
      return `${String(startH).padStart(2, "0")}:00–${String(endH).padStart(2, "0")}:00`;
    };

    summaries.push({
      date,
      minUsAqi,
      maxUsAqi,
      avgPm25,
      maxPm25,
      peakHoursWindow: formatHourWindow(peakPoint, "Unavailable"),
      bestOutdoorWindow: formatHourWindow(bestPoint, "Unavailable"),
      dominantPollutant: avgPm25 !== null ? ("pm25" as PollutantCode) : null,
    });
  }
  return summaries;
}

export async function fetchOpenMeteoAirQuality(location: CityLocation): Promise<{
  data: {
    modeledCurrent: CityAirSnapshot["modeledCurrent"];
    hourlyForecast: HourlyAirPoint[];
    fiveDayForecast: DailyForecastSummary[];
  };
  fromCache: boolean;
  staleCacheWarning?: string;
}> {
  const cacheKey = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
  const cached = airCache.getFresh(cacheKey);
  if (cached) {
    return { data: cached, fromCache: true };
  }

  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current:
      "pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide,us_aqi,european_aqi",
    hourly:
      "pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide,us_aqi,european_aqi",
    forecast_days: "5",
    timezone: location.timezone || "Asia/Kolkata",
  });

  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
  const sourceRef = `Open-Meteo Air Quality API (${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)})`;

  try {
    const raw = await fetchJsonWithRetry<OpenMeteoAirQualityResponse>({
      provider: "Open-Meteo Air Quality",
      url,
      timeoutMs: 8000,
      retries: 2,
    });

    const cur = raw.current ?? {};
    const timestamp = cur.time ? new Date(cur.time).toISOString() : null;
    const freshness = classifyDataFreshness(timestamp, true);
    const providerName = "Open-Meteo CAMS/Atmosphere Model";

    const pollutants = {
      pm25: normalizeMeasurement({
        provider: providerName,
        location: location.city,
        latitude: location.latitude,
        longitude: location.longitude,
        pollutant: "pm25",
        rawValue: cur.pm2_5,
        rawUnit: "ug/m3",
        timestamp,
        measurementType: "modeled_forecast",
        sourceReference: sourceRef,
        averagingPeriodHours: 1,
      }),
      pm10: normalizeMeasurement({
        provider: providerName,
        location: location.city,
        latitude: location.latitude,
        longitude: location.longitude,
        pollutant: "pm10",
        rawValue: cur.pm10,
        rawUnit: "ug/m3",
        timestamp,
        measurementType: "modeled_forecast",
        sourceReference: sourceRef,
        averagingPeriodHours: 1,
      }),
      no2: normalizeMeasurement({
        provider: providerName,
        location: location.city,
        latitude: location.latitude,
        longitude: location.longitude,
        pollutant: "no2",
        rawValue: cur.nitrogen_dioxide,
        rawUnit: "ug/m3",
        timestamp,
        measurementType: "modeled_forecast",
        sourceReference: sourceRef,
        averagingPeriodHours: 1,
      }),
      so2: normalizeMeasurement({
        provider: providerName,
        location: location.city,
        latitude: location.latitude,
        longitude: location.longitude,
        pollutant: "so2",
        rawValue: cur.sulphur_dioxide,
        rawUnit: "ug/m3",
        timestamp,
        measurementType: "modeled_forecast",
        sourceReference: sourceRef,
        averagingPeriodHours: 1,
      }),
      o3: normalizeMeasurement({
        provider: providerName,
        location: location.city,
        latitude: location.latitude,
        longitude: location.longitude,
        pollutant: "o3",
        rawValue: cur.ozone,
        rawUnit: "ug/m3",
        timestamp,
        measurementType: "modeled_forecast",
        sourceReference: sourceRef,
        averagingPeriodHours: 1,
      }),
      co: normalizeMeasurement({
        provider: providerName,
        location: location.city,
        latitude: location.latitude,
        longitude: location.longitude,
        pollutant: "co",
        rawValue: cur.carbon_monoxide,
        rawUnit: "ug/m3",
        timestamp,
        measurementType: "modeled_forecast",
        sourceReference: sourceRef,
        averagingPeriodHours: 1,
      }),
    };

    const hourlyTimes = raw.hourly?.time ?? [];
    const hourlyForecast: HourlyAirPoint[] = hourlyTimes.map((t, i) => ({
      timestamp: t,
      pm25: raw.hourly?.pm2_5?.[i] ?? null,
      pm10: raw.hourly?.pm10?.[i] ?? null,
      no2: raw.hourly?.nitrogen_dioxide?.[i] ?? null,
      so2: raw.hourly?.sulphur_dioxide?.[i] ?? null,
      o3: raw.hourly?.ozone?.[i] ?? null,
      co: raw.hourly?.carbon_monoxide?.[i] ?? null,
      usAqi: raw.hourly?.us_aqi?.[i] ?? null,
      europeanAqi: raw.hourly?.european_aqi?.[i] ?? null,
      measurementType: "modeled_forecast",
    }));

    const result = {
      modeledCurrent: {
        provider: providerName,
        timestamp,
        dataFreshness: freshness,
        measurementType: "modeled_forecast" as const,
        pollutants,
        usAqi: buildProviderAqiSummary({
          standard: "US_EPA_AQI",
          value: cur.us_aqi ?? null,
          provider: providerName,
          measurementType: "modeled_forecast",
          timestamp,
          dataFreshness: freshness,
          sourceReference: sourceRef,
        }),
        europeanAqi: buildProviderAqiSummary({
          standard: "EUROPEAN_AQI",
          value: cur.european_aqi ?? null,
          provider: providerName,
          measurementType: "modeled_forecast",
          timestamp,
          dataFreshness: freshness,
          sourceReference: sourceRef,
        }),
        // Open-Meteo current snapshot is 1-hour modeled concentration, NOT 24-hour station average:
        cpcbAqi: calculateCpcbNaqiIfEligible({
          inputs: [
            { pollutant: "pm25", value: cur.pm2_5 ?? null, unit: "ug/m3", averagingPeriodHours: 1 },
            { pollutant: "pm10", value: cur.pm10 ?? null, unit: "ug/m3", averagingPeriodHours: 1 },
            { pollutant: "no2", value: cur.nitrogen_dioxide ?? null, unit: "ug/m3", averagingPeriodHours: 1 },
            { pollutant: "so2", value: cur.sulphur_dioxide ?? null, unit: "ug/m3", averagingPeriodHours: 1 },
            { pollutant: "o3", value: cur.ozone ?? null, unit: "ug/m3", averagingPeriodHours: 1 },
            { pollutant: "co", value: cur.carbon_monoxide ?? null, unit: "ug/m3", averagingPeriodHours: 1 },
          ],
          provider: providerName,
          measurementType: "modeled_forecast",
          timestamp,
          dataFreshness: freshness,
          sourceReference: sourceRef,
        }),
        sourceReference: sourceRef,
      },
      hourlyForecast,
      fiveDayForecast: summarizeFiveDayForecast(hourlyForecast),
    };

    airCache.set(cacheKey, result, CACHE_TTL_MS);
    return { data: result, fromCache: false };
  } catch (error) {
    const lkg = airCache.getLastKnownGood(cacheKey);
    if (lkg) {
      return {
        data: lkg.value,
        fromCache: true,
        staleCacheWarning: `Serving last-known-good Open-Meteo snapshot from ${lkg.ageMinutes} min ago because live refresh failed (${error instanceof Error ? error.message : "unknown error"}).`,
      };
    }
    throw error;
  }
}
