import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireNgoAdmin } from "@/lib/services/auth.service";
import { createNgoInvitation } from "@/lib/services/invitation.service";
import { ValidationError } from "@/lib/services/errors";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const ctx = await requireNgoAdmin();

    const body = await request.json().catch(() => ({}));
    const email = body.email as string | undefined;

    if (!email || typeof email !== "string") {
      throw new ValidationError("A valid email address is required.");
    }

    const invitation = await createNgoInvitation(
      ctx.user.id,
      ctx.ngo.ngo.id,
      email,
    );

    return ok(invitation, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
