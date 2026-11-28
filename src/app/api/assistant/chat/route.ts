import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { AssistantChatRequestSchema } from "@/lib/validation/schemas";
import { getCityAirSnapshot, resolveCityLocation } from "@/services/air-quality/aggregator";
import { runAirwiseAssistantTurn } from "@/services/recommendations/assistant";
import type { HouseholdProfile } from "@/types/household";

export async function POST(request: NextRequest) {
  const clientIp = request.headers.get("x-forwarded-for") ?? "local";
  const rate = checkRateLimit({
    key: `assistant:${clientIp}`,
    maxRequests: 30,
    windowMs: 60 * 1000,
  });

  if (!rate.allowed) {
    return apiError({
      code: "RATE_LIMIT_EXCEEDED",
      message: `Too many assistant messages. Retry in ${rate.retryAfterSeconds}s.`,
      status: 429,
      headers: { "Retry-After": String(rate.retryAfterSeconds) },
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError({ code: "INVALID_JSON", message: "Malformed JSON request.", status: 400 });
  }

  const parsed = AssistantChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_ERROR",
      message: "Invalid assistant chat input.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const location = resolveCityLocation({ cityId: parsed.data.cityId });
  const snapshot = await getCityAirSnapshot(location);
  const household: HouseholdProfile | undefined = parsed.data.household
    ? {
        ...parsed.data.household,
        id: parsed.data.household.id ?? "session-household",
        updatedAt: new Date().toISOString(),
      }
    : undefined;

  const result = await runAirwiseAssistantTurn({
    message: parsed.data.message,
    history: parsed.data.history,
    snapshot,
    household,
  });

  return apiSuccess(result);
}
