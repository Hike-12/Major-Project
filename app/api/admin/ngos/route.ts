import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requirePlatformAdmin } from "@/features/auth/services/auth.service";
import {
  listNgosForAdmin,
  type NgoVerificationStatus,
} from "@/features/admin/services/admin-ngo.service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await requirePlatformAdmin();

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status") as
      NgoVerificationStatus | "ALL" | null;
    const search = searchParams.get("search") || undefined;
    const limit = searchParams.get("limit")
      ? parseInt(searchParams.get("limit")!, 10)
      : undefined;
    const offset = searchParams.get("offset")
      ? parseInt(searchParams.get("offset")!, 10)
      : undefined;

    const result = await listNgosForAdmin({
      status: statusParam || undefined,
      search,
      limit,
      offset,
    });

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
