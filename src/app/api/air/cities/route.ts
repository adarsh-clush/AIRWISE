import { NextRequest } from "next/server";
import { INDIAN_DEMO_CITIES } from "@/config/cities";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { getMultiCitySnapshots } from "@/services/air-quality/aggregator";
import type { CityLocation } from "@/types/environmental";

export async function GET(request: NextRequest) {
  const idsParam = request.nextUrl.searchParams.get("ids");
  let selectedCities: CityLocation[] = INDIAN_DEMO_CITIES;

  if (idsParam) {
    const requested = idsParam
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (requested.length === 0 || requested.length > 10) {
      return apiError({
        code: "INVALID_CITY_LIST",
        message: "Provide between 1 and 10 city IDs.",
        status: 400,
      });
    }
    selectedCities = INDIAN_DEMO_CITIES.filter((c) => requested.includes(c.id));
    if (selectedCities.length === 0) {
      selectedCities = INDIAN_DEMO_CITIES;
    }
  }

  const snapshots = await getMultiCitySnapshots(selectedCities);
  return apiSuccess({
    cities: snapshots,
    comparisonPolicy:
      "Only compare index numbers that share the same AQI standard and comparable averaging period. Do not compare US EPA AQI directly to European AQI or India CPCB NAQI.",
  });
}
