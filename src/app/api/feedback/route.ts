import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/responses";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { FeedbackCreateSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  const { user, supabaseConfigured } = await getAuthenticatedUser();
  if (!supabaseConfigured) {
    return apiError({
      code: "SUPABASE_NOT_CONFIGURED",
      message: "Supabase is not configured. Feedback persistence requires Supabase.",
      status: 503,
    });
  }
  if (!user) {
    return apiError({
      code: "UNAUTHORIZED",
      message: "Authentication is required to submit feedback.",
      status: 401,
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError({ code: "INVALID_JSON", message: "Malformed JSON payload.", status: 400 });
  }

  const parsed = FeedbackCreateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_ERROR",
      message: "Feedback payload failed validation.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return apiError({ code: "SUPABASE_UNAVAILABLE", message: "Supabase client unavailable.", status: 503 });
  }

  const { data, error } = await supabase
    .from("user_feedback")
    .insert({
      user_id: user.id,
      feature: parsed.data.feature,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    })
    .select("*")
    .single();

  if (error) {
    return apiError({ code: "DB_INSERT_FAILED", message: error.message, status: 500 });
  }

  return apiSuccess({ feedback: data }, 201);
}
