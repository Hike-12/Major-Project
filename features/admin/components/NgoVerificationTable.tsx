"use client";

import React from "react";
import {
  IconBuildingCommunity,
  IconCheck,
  IconBan,
  IconFileText,
  IconEye,
  IconClock,
  IconShieldCheck,
  IconAlertTriangle,
  IconMapPin,
  IconMail,
  IconPhone,
} from "@tabler/icons-react";
import type {
  AdminNgoItem,
  NgoVerificationStatus,
} from "@/features/admin/services/admin-ngo.service";

interface NgoVerificationTableProps {
  ngos: AdminNgoItem[];
  onSelectNgo: (ngo: AdminNgoItem) => void;
  onQuickApprove: (ngo: AdminNgoItem) => void;
  isLoading: boolean;
}

export function NgoVerificationTable({
  ngos,
  onSelectNgo,
  onQuickApprove,
  isLoading,
}: NgoVerificationTableProps): React.JSX.Element {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mb-3" />
        <p className="text-sm text-muted-foreground">Loading organizations...</p>
      </div>
    );
  }

  if (ngos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center px-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
          <IconBuildingCommunity size={24} />
        </div>
        <h3 className="font-heading text-sm font-bold text-foreground">
          No organizations found
        </h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-sm">
          No NGO registration records match the current filter criteria.
        </p>
      </div>
    );
  }

  const renderStatusBadge = (status: NgoVerificationStatus) => {
    switch (status) {
      case "VERIFIED":
        return (
          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[11px] font-semibold">
            <IconShieldCheck size={13} />
            VERIFIED
          </span>
        );
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[11px] font-semibold">
            <IconClock size={13} />
            PENDING REVIEW
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 rounded bg-destructive/10 text-destructive px-2 py-0.5 text-[11px] font-semibold">
            <IconBan size={13} />
            REJECTED
          </span>
        );
      case "SUSPENDED":
        return (
          <span className="inline-flex items-center gap-1 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300 px-2 py-0.5 text-[11px] font-semibold">
            <IconAlertTriangle size={13} />
            SUSPENDED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/20">
            <th className="py-3 px-4">Organization</th>
            <th className="py-3 px-4">Contact Info</th>
            <th className="py-3 px-4">Verification Proof</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4">Submitted</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border text-xs">
          {ngos.map((ngo) => (
            <tr key={ngo.id} className="hover:bg-muted/30 transition-colors">
              {/* Name & Admin */}
              <td className="py-3.5 px-4">
                <div className="flex flex-col gap-0.5">
                  <span className="font-heading font-bold text-foreground text-sm">
                    {ngo.name}
                  </span>
                  {ngo.admin_user ? (
                    <span className="text-[11px] text-muted-foreground">
                      Admin: {ngo.admin_user.full_name}
                    </span>
                  ) : null}
                  {ngo.address ? (
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <IconMapPin size={11} className="shrink-0" />
                      <span className="truncate max-w-[200px]">{ngo.address}</span>
                    </span>
                  ) : null}
                </div>
              </td>

              {/* Contact */}
              <td className="py-3.5 px-4">
                <div className="flex flex-col gap-1 text-[11px] text-muted-foreground">
                  {ngo.email ? (
                    <span className="flex items-center gap-1">
                      <IconMail size={12} className="shrink-0" />
                      <span>{ngo.email}</span>
                    </span>
                  ) : null}
                  {ngo.phone ? (
                    <span className="flex items-center gap-1">
                      <IconPhone size={12} className="shrink-0" />
                      <span>{ngo.phone}</span>
                    </span>
                  ) : null}
                  {!ngo.email && !ngo.phone && <span>—</span>}
                </div>
              </td>

              {/* Proof document */}
              <td className="py-3.5 px-4">
                {ngo.verification_proof_url ? (
                  <a
                    href={ngo.verification_proof_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                  >
                    <IconFileText size={14} />
                    <span>View Proof</span>
                  </a>
                ) : (
                  <span className="text-muted-foreground italic">None</span>
                )}
              </td>

              {/* Status */}
              <td className="py-3.5 px-4">
                <div className="flex flex-col gap-1">
                  {renderStatusBadge(ngo.verification_status)}
                  {ngo.verification_rejection_reason ? (
                    <span
                      className="text-[10px] text-destructive truncate max-w-[160px]"
                      title={ngo.verification_rejection_reason}
                    >
                      Reason: {ngo.verification_rejection_reason}
                    </span>
                  ) : null}
                </div>
              </td>

              {/* Date */}
              <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap">
                {new Date(ngo.created_at).toLocaleDateString()}
              </td>

              {/* Actions */}
              <td className="py-3.5 px-4 text-right">
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectNgo(ngo)}
                    className="inline-flex items-center gap-1 rounded border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    <IconEye size={13} />
                    <span>Review</span>
                  </button>

                  {ngo.verification_status === "PENDING" ? (
                    <button
                      type="button"
                      onClick={() => onQuickApprove(ngo)}
                      className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                    >
                      <IconCheck size={13} />
                      <span>Approve</span>
                    </button>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
