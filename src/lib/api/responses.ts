import { NextResponse } from "next/server";
import type { ApiErrorBody, ApiSuccessBody } from "@/types/api";

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json(
    {
      ok: true,
      data,
      timestamp: new Date().toISOString(),
    },
    { status }
  );
}

export function apiError(params: {
  code: string;
  message: string;
  status?: number;
  details?: unknown;
  headers?: Record<string, string>;
}): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code: params.code,
        message: params.message,
        ...(params.details !== undefined ? { details: params.details } : {}),
      },
      timestamp: new Date().toISOString(),
    },
    { status: params.status ?? 400, headers: params.headers }
  );
}
