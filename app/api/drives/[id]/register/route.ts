import { requireAuth } from "@/features/auth/services/auth.service";
import { cancelDriveRegistration, registerForDrive } from "@/features/drives";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user, supabase } = await requireAuth();
    const { id } = await context.params;
    return ok(await registerForDrive(supabase, id, user.id), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { user, supabase } = await requireAuth();
    const { id } = await context.params;
    return ok(await cancelDriveRegistration(supabase, id, user.id));
  } catch (error) {
    return handleApiError(error);
  }
}
