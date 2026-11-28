import { TtlCache } from "@/lib/caching/ttl-cache";
import { fetchJsonWithRetry } from "@/lib/environmental/http";
import type { CityLocation, WeatherContext } from "@/types/environmental";

interface OpenMeteoWeatherResponse {
  current?: {
    time?: string;
    temperature_2m?: number | null;
    relative_humidity_2m?: number | null;
    wind_speed_10m?: number | null;
    wind_direction_10m?: number | null;
    precipitation?: number | null;
  };
}

const weatherCache = new TtlCache<WeatherContext>();

export async function fetchOpenMeteoWeather(location: CityLocation): Promise<WeatherContext> {
  const key = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
  const cached = weatherCache.getFresh(key);
  if (cached) return cached;

  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current:
      "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation",
    timezone: location.timezone || "Asia/Kolkata",
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const sourceRef = `Open-Meteo Weather Forecast API (${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)})`;

  try {
    const raw = await fetchJsonWithRetry<OpenMeteoWeatherResponse>({
      provider: "Open-Meteo Weather",
      url,
      timeoutMs: 6500,
      retries: 1,
    });

    const cur = raw.current ?? {};
    const result: WeatherContext = {
      temperatureC: cur.temperature_2m ?? null,
      relativeHumidityPct: cur.relative_humidity_2m ?? null,
      windSpeedKmh: cur.wind_speed_10m ?? null,
      windDirectionDeg: cur.wind_direction_10m ?? null,
      precipitationMm: cur.precipitation ?? null,
      provider: "Open-Meteo Forecast",
      timestamp: cur.time ? new Date(cur.time).toISOString() : null,
      sourceReference: sourceRef,
    };

    weatherCache.set(key, result, 10 * 60 * 1000);
    return result;
  } catch {
    const lkg = weatherCache.getLastKnownGood(key);
    if (lkg) return lkg.value;
    return {
      temperatureC: null,
      relativeHumidityPct: null,
      windSpeedKmh: null,
      windDirectionDeg: null,
      precipitationMm: null,
      provider: "Open-Meteo Forecast (Unavailable)",
      timestamp: null,
      sourceReference: sourceRef,
    };
  }
}
