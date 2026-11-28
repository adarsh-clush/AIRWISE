import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { HouseholdProfileSchema } from "@/lib/validation/schemas";

export async function GET() {
  const { user, supabaseConfigured } = await getAuthenticatedUser();
  if (!supabaseConfigured) {
    return apiError({
      code: "SUPABASE_NOT_CONFIGURED",
      message:
        "Supabase credentials are not configured on the server. Use local browser demo persistence or configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      status: 503,
    });
  }

  if (!user) {
    return apiError({
      code: "UNAUTHORIZED",
      message: "Authentication is required to access household records.",
      status: 401,
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return apiError({ code: "SUPABASE_UNAVAILABLE", message: "Supabase client unavailable.", status: 503 });
  }

  const { data: household, error } = await supabase
    .from("households")
    .select("*, household_members(*)")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return apiError({
      code: "DB_QUERY_FAILED",
      message: error.message,
      status: 500,
    });
  }

  return apiSuccess({ household });
}

export async function POST(request: NextRequest) {
  const { user, supabaseConfigured } = await getAuthenticatedUser();
  if (!supabaseConfigured) {
    return apiError({
      code: "SUPABASE_NOT_CONFIGURED",
      message:
        "Supabase credentials are not configured. Household changes cannot be persisted to PostgreSQL.",
      status: 503,
    });
  }

  if (!user) {
    return apiError({
      code: "UNAUTHORIZED",
      message: "Authentication is required to save household profiles.",
      status: 401,
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError({ code: "INVALID_JSON", message: "Malformed JSON request body.", status: 400 });
  }

  const parsed = HouseholdProfileSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_ERROR",
      message: "Household payload failed validation.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return apiError({ code: "SUPABASE_UNAVAILABLE", message: "Supabase client unavailable.", status: 503 });
  }

  const payload = parsed.data;
  const { data: existing } = await supabase
    .from("households")
    .select("id")
    .eq("owner_id", user.id)
    .limit(1)
    .maybeSingle();

  let householdId = existing?.id as string | undefined;

  if (householdId) {
    const { error: updateErr } = await supabase
      .from("households")
      .update({
        name: payload.name,
        budget_monthly: payload.monthlyBudgetINR,
        home_config: payload.homeConfig,
        preferred_language: payload.preferredLanguage,
        city_id: payload.cityId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", householdId)
      .eq("owner_id", user.id);

    if (updateErr) {
      return apiError({ code: "DB_UPDATE_FAILED", message: updateErr.message, status: 500 });
    }
    await supabase.from("household_members").delete().eq("household_id", householdId);
  } else {
    const { data: inserted, error: insertErr } = await supabase
      .from("households")
      .insert({
        owner_id: user.id,
        name: payload.name,
        budget_monthly: payload.monthlyBudgetINR,
        home_config: payload.homeConfig,
        preferred_language: payload.preferredLanguage,
        city_id: payload.cityId,
      })
      .select("id")
      .single();

    if (insertErr || !inserted) {
      return apiError({
        code: "DB_INSERT_FAILED",
        message: insertErr?.message ?? "Failed to create household.",
        status: 500,
      });
    }
    householdId = inserted.id as string;
  }

  const memberRows = payload.members.map((m) => ({
    household_id: householdId,
    display_name: m.displayName,
    age_group: m.ageGroup,
    considerations: m.considerations,
    schedule_summary: m.scheduleSummary,
    commute_mode: m.commuteMode,
    commute_minutes_per_day: m.commuteMinutesPerDay,
    outdoor_exercise_minutes: m.outdoorExerciseMinutes,
  }));

  const { error: membersErr } = await supabase.from("household_members").insert(memberRows);
  if (membersErr) {
    return apiError({ code: "DB_MEMBERS_INSERT_FAILED", message: membersErr.message, status: 500 });
  }

  return apiSuccess({ householdId, saved: true }, 201);
}
