import { type NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api/response";
import { requirePlatformAdmin } from "@/features/auth/services/auth.service";
import { auditService } from "@/features/audit/services/audit.service";
import type {
  AuditAction,
  AuditEntityType,
} from "@/features/audit/constants/audit-actions";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await requirePlatformAdmin();

    const { searchParams } = new URL(request.url);
    const action = (searchParams.get("action") as AuditAction) || undefined;
    const entityType = (searchParams.get("entityType") as AuditEntityType) || undefined;
    const search = searchParams.get("search") || undefined;
    const limit = searchParams.get("limit")
      ? parseInt(searchParams.get("limit")!, 10)
      : 25;
    const offset = searchParams.get("offset")
      ? parseInt(searchParams.get("offset")!, 10)
      : 0;

    const [logsData, stats] = await Promise.all([
      auditService.getPlatformLogs({
        action,
        entityType,
        search,
        limit,
        offset,
      }),
      auditService.getPlatformStats(),
    ]);

    return ok({
      logs: logsData.logs,
      total: logsData.total,
      limit,
      offset,
      stats,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
