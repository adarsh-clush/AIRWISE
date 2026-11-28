import { DEFAULT_CITY, INDIAN_DEMO_CITIES, findDemoCityById } from "@/config/cities";
import { buildDemonstrationFixtureSnapshot } from "@/lib/demo-data/fixtures";
import { fetchOpenMeteoAirQuality } from "@/services/air-quality/open-meteo";
import { fetchOpenAqStations } from "@/services/air-quality/openaq";
import { fetchOpenMeteoWeather } from "@/services/weather/open-meteo-weather";
import type { CityAirSnapshot, CityLocation } from "@/types/environmental";

export function resolveCityLocation(params: {
  cityId?: string;
  city?: string;
  lat?: number;
  lon?: number;
  timezone?: string;
}): CityLocation {
  if (params.cityId) {
    const matched = findDemoCityById(params.cityId);
    if (matched) return matched;
  }

  if (typeof params.lat === "number" && typeof params.lon === "number") {
    return {
      id: params.cityId ?? `custom-${params.lat.toFixed(2)}-${params.lon.toFixed(2)}`,
      city: params.city ?? "Custom Location",
      region: "",
      country: "India",
      latitude: params.lat,
      longitude: params.lon,
      timezone: params.timezone ?? "Asia/Kolkata",
    };
  }

  return DEFAULT_CITY;
}

export async function getCityAirSnapshot(location: CityLocation): Promise<CityAirSnapshot> {
  const warnings: string[] = [];

  try {
    const [airResult, weather, stations] = await Promise.all([
      fetchOpenMeteoAirQuality(location),
      fetchOpenMeteoWeather(location),
      fetchOpenAqStations(location),
    ]);

    if (airResult.staleCacheWarning) {
      warnings.push(airResult.staleCacheWarning);
    }
    if (airResult.data.modeledCurrent.dataFreshness === "stale") {
      warnings.push("Modeled air-quality timestamp is older than 6 hours (stale).");
    }

    return {
      location,
      modeledCurrent: airResult.data.modeledCurrent,
      weather,
      stations,
      hourlyForecast: airResult.data.hourlyForecast,
      fiveDayForecast: airResult.data.fiveDayForecast,
      warnings,
      isDemonstrationFixture: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upstream provider unavailable";
    return buildDemonstrationFixtureSnapshot(location.id, message);
  }
}

export async function getMultiCitySnapshots(
  cities: CityLocation[] = INDIAN_DEMO_CITIES
): Promise<CityAirSnapshot[]> {
  return Promise.all(cities.map((c) => getCityAirSnapshot(c)));
}
