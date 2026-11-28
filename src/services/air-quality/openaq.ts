import { TtlCache } from "@/lib/caching/ttl-cache";
import { getServerEnv } from "@/lib/env";
import { fetchJsonWithRetry } from "@/lib/environmental/http";
import {
  classifyDataFreshness,
  mapOpenAqParameterToPollutant,
  normalizeMeasurement,
} from "@/lib/environmental/normalize";
import type { CityLocation, EnvironmentalMeasurement, MonitoringStation } from "@/types/environmental";

interface OpenAqLocationsResponse {
  results?: Array<{
    id: number;
    name: string;
    locality?: string | null;
    coordinates: { latitude: number; longitude: number };
    isMobile?: boolean;
    isMonitor?: boolean;
    datetimeLast?: { utc?: string } | null;
    sensors?: Array<{
      id: number;
      name: string;
      parameter: { id: number; name: string; units: string };
    }>;
  }>;
}

interface OpenAqLatestResponse {
  results?: Array<{
    sensorsId: number;
    value: number;
    datetime?: { utc?: string };
    coordinates?: { latitude: number; longitude: number };
  }>;
}

interface OpenAqHoursResponse {
  results?: Array<{
    value: number;
    parameter?: { name: string; units: string };
    period?: {
      datetimeFrom?: { utc?: string };
      datetimeTo?: { utc?: string };
    };
  }>;
}

const stationCache = new TtlCache<{
  status: "available" | "no_stations";
  items: MonitoringStation[];
}>();

const OPENAQ_BASE = "https://api.openaq.org/v3";

export async function fetchOpenAqStations(location: CityLocation): Promise<{
  status: "available" | "missing_credentials" | "unavailable" | "no_stations";
  message: string;
  provider: string;
  items: MonitoringStation[];
}> {
  const env = getServerEnv();
  const apiKey = env.OPENAQ_API_KEY;

  if (!apiKey) {
    return {
      status: "missing_credentials",
      message:
        "OpenAQ v3 ground station observations require OPENAQ_API_KEY on the server. Add OPENAQ_API_KEY in .env.local to view live regulatory & reference station readings. Modeled data from Open-Meteo is shown separately and never disguised as station measurements.",
      provider: "OpenAQ v3",
      items: [],
    };
  }

  const cacheKey = `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
  const cached = stationCache.getFresh(cacheKey);
  if (cached) {
    return {
      status: cached.status,
      message:
        cached.items.length > 0
          ? `Showing ${cached.items.length} OpenAQ v3 ground monitoring station(s) within 25 km.`
          : `No OpenAQ v3 monitoring stations found within 25 km of ${location.city}.`,
      provider: "OpenAQ v3",
      items: cached.items,
    };
  }

  const headers = { "X-API-Key": apiKey };

  try {
    const locUrl = `${OPENAQ_BASE}/locations?coordinates=${location.latitude},${location.longitude}&radius=25000&limit=6`;
    const locResp = await fetchJsonWithRetry<OpenAqLocationsResponse>({
      provider: "OpenAQ v3 Locations",
      url: locUrl,
      headers,
      timeoutMs: 8000,
      retries: 1,
    });

    const rawStations = locResp.results ?? [];
    if (rawStations.length === 0) {
      stationCache.set(cacheKey, { status: "no_stations", items: [] }, 10 * 60 * 1000);
      return {
        status: "no_stations",
        message: `No OpenAQ v3 ground stations reported within 25 km of ${location.city}.`,
        provider: "OpenAQ v3",
        items: [],
      };
    }

    const stations: MonitoringStation[] = await Promise.all(
      rawStations.slice(0, 5).map(async (st) => {
        const sensorMap = new Map<number, { pollutant: string; unit: string }>();
        for (const s of st.sensors ?? []) {
          sensorMap.set(s.id, {
            pollutant: s.parameter.name,
            unit: s.parameter.units,
          });
        }

        let measurements: EnvironmentalMeasurement[] = [];
        try {
          const latestResp = await fetchJsonWithRetry<OpenAqLatestResponse>({
            provider: "OpenAQ v3 Latest",
            url: `${OPENAQ_BASE}/locations/${st.id}/latest`,
            headers,
            timeoutMs: 6000,
            retries: 1,
          });

          for (const item of latestResp.results ?? []) {
            const sensorInfo = sensorMap.get(item.sensorsId);
            if (!sensorInfo) continue;
            const pollutantCode = mapOpenAqParameterToPollutant(sensorInfo.pollutant);
            if (!pollutantCode) continue;

            measurements.push(
              normalizeMeasurement({
                provider: "OpenAQ v3",
                providerRecordId: `openaq-loc-${st.id}-sensor-${item.sensorsId}`,
                location: st.name,
                latitude: item.coordinates?.latitude ?? st.coordinates.latitude,
                longitude: item.coordinates?.longitude ?? st.coordinates.longitude,
                pollutant: pollutantCode,
                rawValue: item.value,
                rawUnit: sensorInfo.unit,
                timestamp: item.datetime?.utc ?? st.datetimeLast?.utc ?? null,
                measurementType: "measured_station",
                sourceReference: `OpenAQ v3 Location #${st.id} · Sensor #${item.sensorsId}`,
              })
            );
          }
        } catch {
          measurements = [];
        }

        const lastUpdated = st.datetimeLast?.utc ?? measurements[0]?.timestamp ?? null;
        return {
          id: `openaq-${st.id}`,
          name: st.name,
          locality: st.locality ?? null,
          city: location.city,
          latitude: st.coordinates.latitude,
          longitude: st.coordinates.longitude,
          provider: "OpenAQ v3",
          providerRecordId: String(st.id),
          isMobile: Boolean(st.isMobile),
          isMonitor: st.isMonitor ?? true,
          lastUpdated,
          dataFreshness: classifyDataFreshness(lastUpdated, measurements.length > 0),
          measurements,
          sourceReference: `https://api.openaq.org/v3/locations/${st.id}`,
        };
      })
    );

    stationCache.set(cacheKey, { status: "available", items: stations }, 10 * 60 * 1000);
    return {
      status: "available",
      message: `Retrieved ${stations.length} OpenAQ v3 ground monitoring station(s) within 25 km.`,
      provider: "OpenAQ v3",
      items: stations,
    };
  } catch (error) {
    const lkg = stationCache.getLastKnownGood(cacheKey);
    if (lkg) {
      return {
        status: lkg.value.status,
        message: `Showing cached OpenAQ station data (${lkg.ageMinutes}m old) because live refresh failed.`,
        provider: "OpenAQ v3 (Cached)",
        items: lkg.value.items,
      };
    }
    return {
      status: "unavailable",
      message: `OpenAQ v3 station lookup failed: ${error instanceof Error ? error.message : "upstream error"}.`,
      provider: "OpenAQ v3",
      items: [],
    };
  }
}

export async function fetchOpenAqSensorHours(sensorId: string, limit = 24): Promise<{
  available: boolean;
  items: Array<{ timestamp: string | null; value: number | null; unit: string }>;
  message: string;
}> {
  const apiKey = getServerEnv().OPENAQ_API_KEY;
  if (!apiKey) {
    return {
      available: false,
      items: [],
      message: "OPENAQ_API_KEY is required for sensor hourly series.",
    };
  }

  try {
    const data = await fetchJsonWithRetry<OpenAqHoursResponse>({
      provider: "OpenAQ v3 Sensor Hours",
      url: `${OPENAQ_BASE}/sensors/${encodeURIComponent(sensorId)}/hours?limit=${limit}`,
      headers: { "X-API-Key": apiKey },
      timeoutMs: 6500,
      retries: 1,
    });
    return {
      available: true,
      items: (data.results ?? []).map((r) => ({
        timestamp: r.period?.datetimeTo?.utc ?? r.period?.datetimeFrom?.utc ?? null,
        value: typeof r.value === "number" ? r.value : null,
        unit: r.parameter?.units ?? "µg/m³",
      })),
      message: "Retrieved OpenAQ hourly sensor observations.",
    };
  } catch (error) {
    return {
      available: false,
      items: [],
      message: `Failed to retrieve sensor hourly data: ${error instanceof Error ? error.message : "unknown error"}.`,
    };
  }
}
