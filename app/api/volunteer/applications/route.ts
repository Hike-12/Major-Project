import { type NextRequest } from "next/server";
import { requireAuth } from "@/features/auth/services/auth.service";
import { SoloVolunteerApplicationSchema } from "@/features/volunteers/schemas/solo-application.schema";
import { submitSoloVolunteerApplication } from "@/features/volunteers/services/volunteer-application.service";
import { parseBody } from "@/lib/api/validation";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth();
    const payload = await parseBody(SoloVolunteerApplicationSchema, request);
    const application = await submitSoloVolunteerApplication(supabase, user.id, payload);

    return ok(application, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
