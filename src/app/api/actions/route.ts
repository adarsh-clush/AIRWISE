import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { ActionLogCreateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const { user, supabaseConfigured } = await getAuthenticatedUser();
  if (!supabaseConfigured) {
    return apiError({
      code: "SUPABASE_NOT_CONFIGURED",
      message: "Supabase is not configured. Action logs are stored locally in browser storage.",
      status: 503,
    });
  }
  if (!user) {
    return apiError({
      code: "UNAUTHORIZED",
      message: "Authentication is required to fetch personal action logs.",
      status: 401,
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return apiError({ code: "SUPABASE_UNAVAILABLE", message: "Supabase client unavailable.", status: 503 });
  }

  const { data, error } = await supabase
    .from("action_logs")
    .select("*")
    .eq("user_id", user.id)
    .order("completed_at", { ascending: false })
    .limit(50);

  if (error) {
    return apiError({ code: "DB_QUERY_FAILED", message: error.message, status: 500 });
  }

  return apiSuccess({ logs: data ?? [] });
}

export async function POST(request: NextRequest) {
  const { user, supabaseConfigured } = await getAuthenticatedUser();
  if (!supabaseConfigured) {
    return apiError({
      code: "SUPABASE_NOT_CONFIGURED",
      message: "Supabase is not configured. Action logs cannot be saved to PostgreSQL.",
      status: 503,
    });
  }
  if (!user) {
    return apiError({
      code: "UNAUTHORIZED",
      message: "Authentication is required to log actions.",
      status: 401,
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError({ code: "INVALID_JSON", message: "Malformed JSON payload.", status: 400 });
  }

  const parsed = ActionLogCreateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_ERROR",
      message: "Action log payload failed validation.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return apiError({ code: "SUPABASE_UNAVAILABLE", message: "Supabase client unavailable.", status: 503 });
  }

  const { data, error } = await supabase
    .from("action_logs")
    .insert({
      user_id: user.id,
      recommendation_id: null,
      action_title: parsed.data.title,
      category: parsed.data.category,
      status: parsed.data.status,
    })
    .select("*")
    .single();

  if (error) {
    return apiError({ code: "DB_INSERT_FAILED", message: error.message, status: 500 });
  }

  return apiSuccess({ log: data }, 201);
}
