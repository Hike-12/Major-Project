import { NextResponse } from "next/server";
import { AppError } from "@/lib/services/errors";

/**
 * Platform API response contract.
 * Success:  `{ data }`
 * Failure:  `{ error: { code, message } }`
 */

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ data }, init);
}

export function fail(error: AppError, init?: ResponseInit): NextResponse {
  return NextResponse.json(
    { error: { code: error.code, message: error.message } },
    { status: error.status, ...init },
  );
}

/**
 * Catch-all for route handler errors. Known application errors are mapped to
 * the response contract; anything else becomes a generic 500 without leaking
 * internals. The raw error is logged server-side only.
 */
export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return fail(error);
  }
  console.error("Unhandled API error:", error);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." } },
    { status: 500 },
  );
}
