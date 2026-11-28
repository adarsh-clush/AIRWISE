import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/responses";
import {
  calculateBudgetUtilization,
  calculateCommuteEmissions,
  calculateExposureProxy,
} from "@/lib/calculations/impact";
import { ImpactSimulateRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError({ code: "INVALID_JSON", message: "Malformed JSON payload.", status: 400 });
  }

  const parsed = ImpactSimulateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_ERROR",
      message: "Impact simulation inputs failed validation.",
      status: 400,
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const exposure = calculateExposureProxy({
    baseline: parsed.data.baseline,
    improved: parsed.data.improved,
  });
  const commute = calculateCommuteEmissions(parsed.data.commute);
  const budget = calculateBudgetUtilization(parsed.data.budget);

  return apiSuccess({
    exposure,
    commute,
    budget,
  });
}
