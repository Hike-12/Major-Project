import { type NextRequest } from "next/server";
import { requireAuth } from "@/features/auth/services/auth.service";
import { GroupVolunteerApplicationSchema } from "@/features/volunteers/schemas/group-application.schema";
import { submitGroupVolunteerApplication } from "@/features/volunteers/services/group-application.service";
import { parseBody } from "@/lib/api/validation";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { user, supabase } = await requireAuth();
    const payload = await parseBody(GroupVolunteerApplicationSchema, request);
    const application = await submitGroupVolunteerApplication(supabase, user.id, payload);
    return ok(application, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
