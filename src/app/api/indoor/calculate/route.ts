import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { calculateIndoorAirMetrics } from "@/lib/calculations/indoor";
import { RoomInputSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError({ code: "INVALID_JSON", message: "Malformed JSON payload.", status: 400 });
  }

  const parsed = RoomInputSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_ERROR",
      message: "Room configuration validation failed.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const result = calculateIndoorAirMetrics(parsed.data);
  return apiSuccess({
    input: parsed.data,
    calculation: result,
  });
}
