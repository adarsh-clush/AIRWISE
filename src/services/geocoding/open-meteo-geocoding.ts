import { INDIAN_DEMO_CITIES } from "@/config/cities";
import { TtlCache } from "@/lib/caching/ttl-cache";
import { fetchJsonWithRetry } from "@/lib/environmental/http";
import type { CityLocation } from "@/types/environmental";

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    admin1?: string;
    timezone?: string;
  }>;
}

const geoCache = new TtlCache<CityLocation[]>();

export async function searchLocations(query: string, limit = 8): Promise<{
  results: CityLocation[];
  provider: string;
  warning?: string;
}> {
  const clean = query.trim();
  const cacheKey = `${clean.toLowerCase()}:${limit}`;
  const cached = geoCache.getFresh(cacheKey);
  if (cached) {
    return { results: cached, provider: "Open-Meteo Geocoding (Cached)" };
  }

  const params = new URLSearchParams({
    name: clean,
    count: String(limit),
    language: "en",
    format: "json",
  });

  try {
    const data = await fetchJsonWithRetry<OpenMeteoGeocodeResponse>({
      provider: "Open-Meteo Geocoding",
      url: `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`,
      timeoutMs: 6500,
      retries: 1,
    });

    const mapped: CityLocation[] = (data.results ?? []).map((item) => ({
      id: `geo-${item.id}`,
      city: item.name,
      region: item.admin1 ?? "",
      country: item.country ?? "Unknown",
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone ?? "Asia/Kolkata",
    }));

    geoCache.set(cacheKey, mapped, 30 * 60 * 1000);
    return { results: mapped, provider: "Open-Meteo Geocoding API" };
  } catch (error) {
    const localMatches = INDIAN_DEMO_CITIES.filter(
      (c) =>
        c.city.toLowerCase().includes(clean.toLowerCase()) ||
        c.region.toLowerCase().includes(clean.toLowerCase())
    );
    return {
      results: localMatches,
      provider: "Local Demonstration Registry (Fallback)",
      warning: `Geocoding API unavailable (${error instanceof Error ? error.message : "network error"}). Showing matching built-in cities.`,
    };
  }
}
