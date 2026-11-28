import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { CoordinatesQuerySchema } from "@/lib/validation/schemas";
import { getCityAirSnapshot, resolveCityLocation } from "@/services/air-quality/aggregator";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const parsed = CoordinatesQuerySchema.safeParse({
    cityId: sp.get("cityId") ?? undefined,
    city: sp.get("city") ?? undefined,
    lat: sp.get("lat") ?? undefined,
    lon: sp.get("lon") ?? undefined,
    timezone: sp.get("timezone") ?? undefined,
  });

  if (!parsed.success) {
    return apiError({
      code: "INVALID_QUERY",
      message: "Invalid location or coordinate parameters.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const location = resolveCityLocation(parsed.data);
  const snapshot = await getCityAirSnapshot(location);
  return apiSuccess({
    location: snapshot.location,
    provider: snapshot.modeledCurrent.provider,
    measurementType: snapshot.modeledCurrent.measurementType,
    hourlyForecast: snapshot.hourlyForecast,
    fiveDayForecast: snapshot.fiveDayForecast,
    warnings: snapshot.warnings,
    isDemonstrationFixture: snapshot.isDemonstrationFixture,
  });
}
