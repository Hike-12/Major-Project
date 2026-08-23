import { type NextRequest } from "next/server";
import { requireAuth } from "@/features/auth/services/auth.service";
import { listPublishedDrives } from "@/features/drives";
import { handleApiError, ok } from "@/lib/api/response";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    const params = request.nextUrl.searchParams;
    const latitude = params.get("latitude");
    const longitude = params.get("longitude");
    const data = await listPublishedDrives({
      category: params.get("category") || undefined,
      from: params.get("from") || undefined,
      to: params.get("to") || undefined,
      latitude: latitude ? Number(latitude) : undefined,
      longitude: longitude ? Number(longitude) : undefined,
    });
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
