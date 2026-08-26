"use client";

import React, { useState } from "react";
import {
  IconX,
  IconCopy,
  IconCheck,
  IconShield,
  IconUser,
  IconBuildingCommunity,
  IconCalendar,
  IconCode,
} from "@tabler/icons-react";
import type { AuditLogEntry } from "@/features/audit/types/audit.types";

interface AuditLogDetailModalProps {
  log: AuditLogEntry | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AuditLogDetailModal({
  log,
  isOpen,
  onClose,
}: AuditLogDetailModalProps): React.JSX.Element | null {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !log) return null;

  const formattedDate = new Date(log.createdAt).toLocaleString("en-US", {
    dateStyle: "full",
    timeStyle: "medium",
  });

  const metadataJson = JSON.stringify(log.metadata, null, 2);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(metadataJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-xl border border-border bg-card shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <IconShield size={18} aria-hidden />
            </div>
            <div>
              <h2 id="audit-modal-title" className="text-base font-bold text-foreground">
                Audit Event Details
              </h2>
              <p className="text-xs text-muted-foreground font-mono truncate max-w-[340px]">
                ID: {log.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Close modal"
          >
            <IconX size={18} aria-hidden />
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-6 space-y-5 text-xs">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-border bg-muted/10 p-3">
              <span className="flex items-center gap-1.5 font-medium text-muted-foreground mb-1">
                <IconShield size={14} />
                Action &amp; Target
              </span>
              <div className="space-y-1">
                <p className="font-semibold text-foreground font-mono">{log.action}</p>
                <p className="text-muted-foreground">
                  Entity:{" "}
                  <span className="font-medium text-foreground">{log.entityType}</span>
                  {log.entityId ? ` (${log.entityId})` : ""}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/10 p-3">
              <span className="flex items-center gap-1.5 font-medium text-muted-foreground mb-1">
                <IconUser size={14} />
                Actor Profile
              </span>
              <div className="space-y-1">
                <p className="font-medium text-foreground">
                  {log.actor?.fullName || "System / Unspecified"}
                </p>
                <p className="text-muted-foreground truncate">
                  {log.actor?.email || log.actorUserId}
                </p>
                {log.actor?.role && (
                  <span className="inline-block text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                    {log.actor.role}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/10 p-3">
              <span className="flex items-center gap-1.5 font-medium text-muted-foreground mb-1">
                <IconBuildingCommunity size={14} />
                Organization Context
              </span>
              <p className="font-medium text-foreground">
                {log.organization?.name ||
                  (log.organizationId ? `NGO (${log.organizationId})` : "Platform Scope")}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-muted/10 p-3">
              <span className="flex items-center gap-1.5 font-medium text-muted-foreground mb-1">
                <IconCalendar size={14} />
                Recorded At
              </span>
              <p className="font-medium text-foreground">{formattedDate}</p>
            </div>
          </div>

          {/* Metadata JSON Inspector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                <IconCode size={15} />
                Event Metadata Payload
              </span>
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                {copied ? (
                  <>
                    <IconCheck size={13} className="text-emerald-500" />
                    <span className="text-emerald-500 font-semibold">Copied!</span>
                  </>
                ) : (
                  <>
                    <IconCopy size={13} />
                    <span>Copy JSON</span>
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-lg border border-border bg-muted/30 p-4 font-mono text-[11px] text-foreground overflow-x-auto max-h-60">
              {metadataJson}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-border px-6 py-3 bg-muted/20">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-border bg-card px-4 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
