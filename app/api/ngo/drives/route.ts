import { type NextRequest } from "next/server";
import { requireNgoAdmin } from "@/features/auth/services/auth.service";
import { createDrive, listNgoDrives } from "@/features/drives";
import { createDriveSchema } from "@/features/drives/schemas";
import { parseBody } from "@/lib/api/validation";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET() {
  try {
    const { ngo } = await requireNgoAdmin();
    return ok(await listNgoDrives(ngo.ngo.id));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user, ngo } = await requireNgoAdmin();
    const input = await parseBody(createDriveSchema, request);
    return ok(await createDrive(ngo.ngo.id, user.id, input), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
