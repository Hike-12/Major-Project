"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { AuditLogEntry, AuditLogStats } from "@/features/audit/types/audit.types";
import type {
  AuditAction,
  AuditEntityType,
} from "@/features/audit/constants/audit-actions";

interface AdminAuditLogsResponse {
  logs: AuditLogEntry[];
  total: number;
  limit: number;
  offset: number;
  stats: AuditLogStats;
}

export interface UseAdminAuditLogsFilters {
  action?: AuditAction | "ALL";
  entityType?: AuditEntityType | "ALL";
  search?: string;
  page?: number;
  pageSize?: number;
}

export function useAdminAuditLogs(initialFilters: UseAdminAuditLogsFilters = {}) {
  const [action, setAction] = useState<AuditAction | "ALL">(
    initialFilters.action || "ALL",
  );
  const [entityType, setEntityType] = useState<AuditEntityType | "ALL">(
    initialFilters.entityType || "ALL",
  );
  const [search, setSearch] = useState(initialFilters.search || "");
  const [page, setPage] = useState(initialFilters.page || 1);
  const pageSize = initialFilters.pageSize || 25;

  const query = useQuery<AdminAuditLogsResponse>({
    queryKey: ["admin", "audit-logs", { action, entityType, search, page, pageSize }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (action !== "ALL") params.set("action", action);
      if (entityType !== "ALL") params.set("entityType", entityType);
      if (search.trim()) params.set("search", search.trim());
      params.set("limit", String(pageSize));
      params.set("offset", String((page - 1) * pageSize));

      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error?.message || "Failed to load audit logs.");
      }
      const json = await res.json();
      return json.data;
    },
    staleTime: 10 * 1000,
  });

  const total = query.data?.total || 0;
  const totalPages = Math.ceil(total / pageSize) || 1;

  const handleResetFilters = () => {
    setAction("ALL");
    setEntityType("ALL");
    setSearch("");
    setPage(1);
  };

  return {
    ...query,
    logs: query.data?.logs || [],
    total,
    totalPages,
    page,
    pageSize,
    setPage,
    action,
    setAction: (newAction: AuditAction | "ALL") => {
      setAction(newAction);
      setPage(1);
    },
    entityType,
    setEntityType: (newType: AuditEntityType | "ALL") => {
      setEntityType(newType);
      setPage(1);
    },
    search,
    setSearch: (newSearch: string) => {
      setSearch(newSearch);
      setPage(1);
    },
    stats: query.data?.stats || {
      total: 0,
      authCount: 0,
      ngoCount: 0,
      driveCount: 0,
      donationCount: 0,
    },
    handleResetFilters,
  };
}
