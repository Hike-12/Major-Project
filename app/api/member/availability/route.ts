/**
 * /api/member/availability
 *
 * GET  — Return the authenticated user's current availability.
 * PATCH — Update the authenticated user's is_online flag.
 *
 * Only the authenticated user can change their own availability (enforced
 * both here and at the DB layer via the set_member_availability RPC).
 */
import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireAuth } from "@/features/auth/services/auth.service";
import {
  getOwnAvailability,
  setOwnAvailability,
} from "@/features/availability/services/availability.service";
import { ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  try {
    const { supabase, user } = await requireAuth();
    const record = await getOwnAvailability(supabase, user.id);
    return ok(record);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest): Promise<Response> {
  try {
    const { supabase } = await requireAuth();

    const body = await request.json().catch(() => null);
    if (!body || typeof body.isOnline !== "boolean") {
      throw new ValidationError("Request body must include `isOnline` as a boolean.");
    }

    await setOwnAvailability(supabase, body.isOnline as boolean);

    return ok({ isOnline: body.isOnline as boolean });
  } catch (error) {
    return handleApiError(error);
  }
}
