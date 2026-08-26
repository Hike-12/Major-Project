"use client";

import React, { useState } from "react";
import {
  IconHistory,
  IconSearch,
  IconRefresh,
  IconFilter,
  IconChevronLeft,
  IconChevronRight,
  IconUserCheck,
  IconBuildingCommunity,
  IconWorld,
  IconBoxSeam,
} from "@tabler/icons-react";
import { useAdminAuditLogs } from "@/features/admin/hooks/useAdminAuditLogs";
import { AuditLogTable } from "./AuditLogTable";
import { AuditLogDetailModal } from "./AuditLogDetailModal";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  type AuditAction,
  type AuditEntityType,
} from "@/features/audit/constants/audit-actions";
import type { AuditLogEntry } from "@/features/audit/types/audit.types";

export function AdminAuditDashboard(): React.JSX.Element {
  const {
    logs,
    total,
    totalPages,
    page,
    pageSize,
    setPage,
    action,
    setAction,
    entityType,
    setEntityType,
    search,
    setSearch,
    stats,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    handleResetFilters,
  } = useAdminAuditLogs();

  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Platform Audit Trail
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Immutable, cryptographically verifiable records of all administrative,
            security, and state-changing events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-md border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
        >
          <IconRefresh size={14} className={isFetching ? "animate-spin" : ""} />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Events */}
        <div className="rounded-md border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Events
            </span>
            <IconHistory size={18} className="text-primary" />
          </div>
          <p className="font-heading text-2xl font-bold text-foreground mt-2">
            {stats.total}
          </p>
          <span className="text-[11px] text-muted-foreground font-medium">
            Logged actions
          </span>
        </div>

        {/* Auth Events */}
        <div className="rounded-md border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Auth &amp; Access
            </span>
            <IconUserCheck size={18} className="text-blue-600 dark:text-blue-400" />
          </div>
          <p className="font-heading text-2xl font-bold text-foreground mt-2">
            {stats.authCount}
          </p>
          <span className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
            Logins &amp; logouts
          </span>
        </div>

        {/* NGO Governance */}
        <div className="rounded-md border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              NGO Lifecycle
            </span>
            <IconBuildingCommunity
              size={18}
              className="text-amber-600 dark:text-amber-400"
            />
          </div>
          <p className="font-heading text-2xl font-bold text-foreground mt-2">
            {stats.ngoCount}
          </p>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            Verifications &amp; orgs
          </span>
        </div>

        {/* Drives */}
        <div className="rounded-md border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Drive Actions
            </span>
            <IconWorld size={18} className="text-violet-600 dark:text-violet-400" />
          </div>
          <p className="font-heading text-2xl font-bold text-foreground mt-2">
            {stats.driveCount}
          </p>
          <span className="text-[11px] text-violet-600 dark:text-violet-400 font-medium">
            Events &amp; coordination
          </span>
        </div>

        {/* Donations */}
        <div className="rounded-md border border-border bg-card p-4 shadow-2xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Donations</span>
            <IconBoxSeam size={18} className="text-teal-600 dark:text-teal-400" />
          </div>
          <p className="font-heading text-2xl font-bold text-foreground mt-2">
            {stats.donationCount}
          </p>
          <span className="text-[11px] text-teal-600 dark:text-teal-400 font-medium">
            Resource allocations
          </span>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="rounded-md border border-border bg-card shadow-sm">
        {/* Controls Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 border-b border-border">
          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <IconFilter size={14} />
              <span>Filters:</span>
            </div>

            {/* Action Dropdown */}
            <select
              value={action}
              onChange={(e) => setAction(e.target.value as AuditAction | "ALL")}
              className="h-8 rounded-md border border-border bg-muted/20 px-2.5 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="Filter by action"
            >
              <option value="ALL">All Actions</option>
              {Object.values(AUDIT_ACTIONS).map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>

            {/* Entity Type Dropdown */}
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as AuditEntityType | "ALL")}
              className="h-8 rounded-md border border-border bg-muted/20 px-2.5 text-xs text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="Filter by entity type"
            >
              <option value="ALL">All Entities</option>
              {Object.values(AUDIT_ENTITY_TYPES).map((entity) => (
                <option key={entity} value={entity}>
                  {entity}
                </option>
              ))}
            </select>

            {(action !== "ALL" || entityType !== "ALL" || search) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[11px] font-medium text-muted-foreground hover:text-foreground underline underline-offset-2 ml-1"
              >
                Reset
              </button>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-64">
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <IconSearch size={15} aria-hidden />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action or entity ID..."
              className="h-8 w-full rounded-md border border-border bg-muted/20 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
        </div>

        {/* Data Table */}
        <AuditLogTable
          logs={logs}
          isLoading={isLoading}
          isError={isError}
          error={error}
          onRetry={() => refetch()}
          onSelectLog={(log) => setSelectedLog(log)}
        />

        {/* Pagination Footer */}
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <div>
            Showing{" "}
            <span className="font-medium text-foreground">
              {total === 0 ? 0 : (page - 1) * pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-medium text-foreground">
              {Math.min(page * pageSize, total)}
            </span>{" "}
            of <span className="font-medium text-foreground">{total}</span> records
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              disabled={page <= 1 || isLoading}
              className="inline-flex h-7 items-center gap-1 rounded border border-border bg-card px-2 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              <IconChevronLeft size={13} />
              <span>Previous</span>
            </button>

            <span className="text-xs font-medium px-1">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={page >= totalPages || isLoading}
              className="inline-flex h-7 items-center gap-1 rounded border border-border bg-card px-2 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50 disabled:pointer-events-none transition-colors"
            >
              <span>Next</span>
              <IconChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Detail Inspection Modal */}
      <AuditLogDetailModal
        log={selectedLog}
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
      />
    </div>
  );
}
