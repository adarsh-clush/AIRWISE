import { NextRequest } from "next/server";
import { DEMO_PROFILE_PRESETS } from "@/config/demo-profiles";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { PlanGenerationRequestSchema } from "@/lib/validation/schemas";
import { getCityAirSnapshot, resolveCityLocation } from "@/services/air-quality/aggregator";
import { generatePersonalizedDailyPlan } from "@/services/recommendations/planner";
import type { HouseholdProfile } from "@/types/household";

export async function POST(request: NextRequest) {
  const clientIp = request.headers.get("x-forwarded-for") ?? "local";
  const rate = checkRateLimit({
    key: `plans:${clientIp}`,
    maxRequests: 20,
    windowMs: 60 * 1000,
  });

  if (!rate.allowed) {
    return apiError({
      code: "RATE_LIMIT_EXCEEDED",
      message: `Too many plan generation requests. Retry in ${rate.retryAfterSeconds}s.`,
      status: 429,
      headers: { "Retry-After": String(rate.retryAfterSeconds) },
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError({ code: "INVALID_JSON", message: "Malformed JSON payload.", status: 400 });
  }

  const parsed = PlanGenerationRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_ERROR",
      message: "Invalid plan generation parameters.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const defaultPreset =
    DEMO_PROFILE_PRESETS.find((p) => p.cityId === parsed.data.cityId)?.profile ??
    DEMO_PROFILE_PRESETS[0]!.profile;

  const household: HouseholdProfile = parsed.data.household
    ? {
        ...parsed.data.household,
        id: parsed.data.household.id ?? "custom-household",
        updatedAt: new Date().toISOString(),
      }
    : defaultPreset;

  const location = resolveCityLocation({ cityId: parsed.data.cityId });
  const snapshot = await getCityAirSnapshot(location);
  const result = await generatePersonalizedDailyPlan({ snapshot, household });

  // Persist to Supabase if authenticated and household exists in DB
  let persistedPlanId: string | null = null;
  const { user, supabaseConfigured } = await getAuthenticatedUser();
  if (supabaseConfigured && user) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: existingHousehold } = await supabase
        .from("households")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();

      if (existingHousehold?.id) {
        const { data: savedPlan } = await supabase
          .from("daily_plans")
          .insert({
            household_id: existingHousehold.id,
            plan_date: result.plan.planDate,
            plan_json: result.plan,
            environmental_snapshot: result.inputSnapshot,
            model_version: `${result.metadata.modelIdentifier}:${result.metadata.promptVersion}`,
          })
          .select("id")
          .single();

        if (savedPlan?.id) {
          persistedPlanId = savedPlan.id as string;
        }
      }
    }
  }

  return apiSuccess({
    plan: result.plan,
    metadata: result.metadata,
    snapshotSummary: {
      city: snapshot.location.city,
      usAqi: snapshot.modeledCurrent.usAqi,
      europeanAqi: snapshot.modeledCurrent.europeanAqi,
      cpcbAqi: snapshot.modeledCurrent.cpcbAqi,
      isDemonstrationFixture: snapshot.isDemonstrationFixture,
    },
    persistedPlanId,
  });
}
