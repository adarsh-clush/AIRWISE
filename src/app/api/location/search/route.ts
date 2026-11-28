import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { LocationSearchQuerySchema } from "@/lib/validation/schemas";
import { searchLocations } from "@/services/geocoding/open-meteo-geocoding";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const parsed = LocationSearchQuerySchema.safeParse({
    q: sp.get("q") ?? "",
    limit: sp.get("limit") ?? 8,
  });

  if (!parsed.success) {
    return apiError({
      code: "INVALID_SEARCH_QUERY",
      message: "Provide a search query of at least 2 characters.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const result = await searchLocations(parsed.data.q, parsed.data.limit);
  return apiSuccess(result);
}
