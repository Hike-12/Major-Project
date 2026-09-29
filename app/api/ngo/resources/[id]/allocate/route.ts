import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requireVerifiedNgoAdmin } from "@/features/auth/services/auth.service";
import { allocateResource } from "@/features/allocations/services/allocation.service";
import { AllocateResourceSchema } from "@/features/allocations/schemas/allocation.schema";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { supabase, user } = await requireVerifiedNgoAdmin();
    const { id } = await context.params;

    const body = await request.json();
    const parsed = AllocateResourceSchema.parse({
      ...body,
      resourceId: id,
    });

    const result = await allocateResource(supabase, parsed, user.id);
    return ok(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
