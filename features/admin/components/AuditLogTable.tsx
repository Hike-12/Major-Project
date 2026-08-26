"use client";

import React from "react";
import { IconHistory, IconEye, IconAlertCircle, IconRefresh } from "@tabler/icons-react";
import type { AuditLogEntry } from "@/features/audit/types/audit.types";

interface AuditLogTableProps {
  logs: AuditLogEntry[];
  isLoading: boolean;
  isError: boolean;
  error?: Error | null;
  onRetry: () => void;
  onSelectLog: (log: AuditLogEntry) => void;
}

export function AuditLogTable({
  logs,
  isLoading,
  isError,
  error,
  onRetry,
  onSelectLog,
}: AuditLogTableProps): React.JSX.Element {
  const getActionBadge = (action: string) => {
    if (action.includes("APPROVED") || action.includes("SUCCESS")) {
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20";
    }
    if (
      action.includes("REJECTED") ||
      action.includes("SUSPENDED") ||
      action.includes("CANCELLED")
    ) {
      return "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20";
    }
    if (action.startsWith("NGO_")) {
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20";
    }
    if (action.startsWith("USER_")) {
      return "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20";
    }
    if (action.startsWith("DRIVE_")) {
      return "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20";
    }
    if (action.startsWith("DONATION_")) {
      return "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20";
    }
    return "bg-muted text-muted-foreground border-border";
  };

  // 1. Loading State
  if (isLoading) {
    return (
      <div className="p-6 space-y-3">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div key={idx} className="flex items-center gap-4 animate-pulse">
            <div className="h-4 w-28 bg-muted rounded" />
            <div className="h-4 w-36 bg-muted rounded" />
            <div className="h-4 w-40 bg-muted rounded" />
            <div className="h-4 w-24 bg-muted rounded" />
            <div className="h-4 w-12 bg-muted rounded ml-auto" />
          </div>
        ))}
      </div>
    );
  }

  // 2. Error State
  if (isError) {
    return (
      <div className="p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mb-3">
          <IconAlertCircle size={24} />
        </div>
        <h3 className="text-sm font-semibold text-foreground">
          Failed to Load Audit Logs
        </h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
          {error?.message ||
            "An unexpected error occurred while fetching audit trail records."}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <IconRefresh size={14} />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  // 3. Empty State
  if (logs.length === 0) {
    return (
      <div className="p-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
          <IconHistory size={24} />
        </div>
        <h3 className="text-sm font-semibold text-foreground">No Audit Records Found</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
          No audit log entries match your current search and filter criteria.
        </p>
      </div>
    );
  }

  // 4. Success State (Table)
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
          <tr>
            <th className="py-3 px-4">Timestamp</th>
            <th className="py-3 px-4">Action</th>
            <th className="py-3 px-4">Actor</th>
            <th className="py-3 px-4">Entity</th>
            <th className="py-3 px-4">Organization</th>
            <th className="py-3 px-4 text-right">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {logs.map((log) => {
            const timeFormatted = new Date(log.createdAt).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            });

            return (
              <tr
                key={log.id}
                className="hover:bg-muted/30 transition-colors group cursor-pointer"
                onClick={() => onSelectLog(log)}
              >
                <td className="py-3 px-4 whitespace-nowrap text-muted-foreground font-mono text-[11px]">
                  {timeFormatted}
                </td>

                <td className="py-3 px-4 whitespace-nowrap">
                  <span
                    className={`inline-block px-2 py-0.5 rounded border text-[10px] font-mono font-semibold ${getActionBadge(
                      log.action,
                    )}`}
                  >
                    {log.action}
                  </span>
                </td>

                <td className="py-3 px-4">
                  <div className="flex flex-col">
                    <span className="font-medium text-foreground truncate max-w-[150px]">
                      {log.actor?.fullName || "System / Unspecified"}
                    </span>
                    <span className="text-[10px] text-muted-foreground truncate max-w-[150px]">
                      {log.actor?.email || log.actorUserId}
                    </span>
                  </div>
                </td>

                <td className="py-3 px-4 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-foreground">
                      {log.entityType}
                    </span>
                    {log.entityId && (
                      <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[90px]">
                        #{log.entityId.slice(0, 8)}
                      </span>
                    )}
                  </div>
                </td>

                <td className="py-3 px-4 whitespace-nowrap">
                  {log.organization ? (
                    <span className="inline-flex items-center rounded bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-foreground">
                      {log.organization.name}
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">Platform</span>
                  )}
                </td>

                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLog(log);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  >
                    <IconEye size={13} />
                    <span>Inspect</span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
