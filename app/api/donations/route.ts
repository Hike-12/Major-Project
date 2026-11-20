import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { parseBody } from "@/lib/api/validation";
import { requireAuth } from "@/features/auth/services/auth.service";
import {
  createDonation,
  listOwnDonations,
} from "@/features/donations/services/donation.service";
import { createDonationSchema } from "@/features/donations/schemas";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { user } = await requireAuth();
    return ok(await listOwnDonations(user.id));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAuth();
    const input = await parseBody(createDonationSchema, request);
    return ok(await createDonation(user.id, input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
