"use client";

import React, { useState } from "react";
import {
  IconX,
  IconCheck,
  IconAlertTriangle,
  IconBan,
  IconFileText,
  IconExternalLink,
  IconLoader,
  IconBuildingCommunity,
  IconMail,
  IconPhone,
  IconMapPin,
  IconUser,
  IconCalendar,
} from "@tabler/icons-react";
import type {
  AdminNgoItem,
  NgoVerificationStatus,
} from "@/features/admin/services/admin-ngo.service";

interface NgoReviewModalProps {
  ngo: AdminNgoItem | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (params: {
    ngoId: string;
    status: NgoVerificationStatus;
    reason?: string | null;
  }) => Promise<void>;
  isSubmitting: boolean;
}

export function NgoReviewModal({
  ngo,
  isOpen,
  onClose,
  onUpdateStatus,
  isSubmitting,
}: NgoReviewModalProps): React.JSX.Element | null {
  const [activeAction, setActiveAction] = useState<
    "APPROVE" | "REJECT" | "SUSPEND" | null
  >(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);

  if (!isOpen || !ngo) return null;

  const handleConfirmAction = async (action: "APPROVE" | "REJECT" | "SUSPEND") => {
    setReasonError(null);

    if ((action === "REJECT" || action === "SUSPEND") && !reason.trim()) {
      setReasonError(
        "Please provide a reason explaining this decision to the organization.",
      );
      return;
    }

    const statusMap: Record<string, NgoVerificationStatus> = {
      APPROVE: "VERIFIED",
      REJECT: "REJECTED",
      SUSPEND: "SUSPENDED",
    };

    await onUpdateStatus({
      ngoId: ngo.id,
      status: statusMap[action],
      reason: reason.trim() || null,
    });

    setActiveAction(null);
    setReason("");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-ngo-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-2xl rounded-md border border-border bg-card p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-foreground text-background">
              <IconBuildingCommunity size={20} aria-hidden />
            </div>
            <div>
              <h2
                id="review-ngo-title"
                className="font-heading text-lg font-bold text-foreground"
              >
                {ngo.name}
              </h2>
              <p className="text-xs text-muted-foreground">
                Submitted on {new Date(ngo.created_at).toLocaleDateString()} • Status:{" "}
                <span className="font-semibold text-foreground">
                  {ngo.verification_status}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Close dialog"
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Action Confirmation Panel */}
        {activeAction ? (
          <div className="rounded-md border border-border bg-muted/30 p-5 mb-6 space-y-4">
            <div className="flex items-center gap-2">
              {activeAction === "APPROVE" && (
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Confirm Approval
                </span>
              )}
              {activeAction === "REJECT" && (
                <span className="text-xs font-bold text-destructive uppercase tracking-wider">
                  Confirm Application Rejection
                </span>
              )}
              {activeAction === "SUSPEND" && (
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                  Confirm Organization Suspension
                </span>
              )}
            </div>

            {activeAction === "APPROVE" ? (
              <p className="text-sm text-foreground">
                Approving <strong>{ngo.name}</strong> will grant them full access to
                manage beneficiaries, food inventory, and volunteer coordination tools.
              </p>
            ) : (
              <div className="space-y-2">
                <label
                  htmlFor="actionReason"
                  className="font-heading text-xs font-medium text-foreground"
                >
                  Reason for {activeAction.toLowerCase()}:{" "}
                  <span className="text-destructive">*</span>
                </label>
                <textarea
                  id="actionReason"
                  rows={3}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (e.target.value.trim()) setReasonError(null);
                  }}
                  placeholder="Explain why this decision is being made (e.g. invalid 80G document, unverified registration number)..."
                  className="w-full rounded-md border border-border bg-card p-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring resize-none"
                  autoFocus
                />
                {reasonError ? (
                  <p className="text-xs text-destructive">{reasonError}</p>
                ) : null}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setActiveAction(null);
                  setReason("");
                  setReasonError(null);
                }}
                className="h-9 rounded-md border border-border px-4 text-xs font-medium text-foreground hover:bg-muted transition-colors"
              >
                Back
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleConfirmAction(activeAction)}
                className={`inline-flex h-9 items-center justify-center gap-2 rounded-md px-5 text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
                  activeAction === "APPROVE"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : activeAction === "REJECT"
                      ? "bg-destructive hover:bg-destructive/90"
                      : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {isSubmitting ? (
                  <>
                    <IconLoader size={15} className="animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <IconCheck size={15} />
                    <span>Confirm {activeAction}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : null}

        {/* Details Grid */}
        <div className="space-y-6">
          {/* Organization Details */}
          <div>
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
              Organization Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-md border border-border bg-muted/10 p-4">
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <IconMail size={13} /> Contact Email
                </span>
                <p className="text-sm font-medium text-foreground">
                  {ngo.email || "Not provided"}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <IconPhone size={13} /> Contact Phone
                </span>
                <p className="text-sm font-medium text-foreground">
                  {ngo.phone || "Not provided"}
                </p>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <IconMapPin size={13} /> Registered Address
                </span>
                <p className="text-sm font-medium text-foreground">
                  {ngo.address || "Not provided"}
                </p>
                {ngo.latitude && ngo.longitude ? (
                  <p className="text-xs text-muted-foreground">
                    Coordinates: {ngo.latitude.toFixed(5)}, {ngo.longitude.toFixed(5)}
                  </p>
                ) : null}
              </div>

              {ngo.description ? (
                <div className="space-y-1 sm:col-span-2 pt-2 border-t border-border/60">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Description / Mission
                  </span>
                  <p className="text-xs text-foreground leading-relaxed">
                    {ngo.description}
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Submitter & Verification Info */}
          <div>
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
              Administrator &amp; Documents
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-md border border-border bg-muted/10 p-4">
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <IconUser size={13} /> Registered By
                </span>
                <p className="text-sm font-medium text-foreground">
                  {ngo.admin_user?.full_name || "Unknown"}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <IconCalendar size={13} /> Last Updated
                </span>
                <p className="text-sm font-medium text-foreground">
                  {new Date(ngo.updated_at).toLocaleString()}
                </p>
              </div>

              {/* Verification Proof Document Link */}
              <div className="sm:col-span-2 pt-2 border-t border-border/60">
                <span className="text-[11px] font-medium text-muted-foreground block mb-2">
                  Official Verification Proof
                </span>
                {ngo.verification_proof_url ? (
                  <a
                    href={ngo.verification_proof_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
                  >
                    <IconFileText size={16} />
                    <span>View Official Registration Proof Document</span>
                    <IconExternalLink size={14} className="ml-1" />
                  </a>
                ) : (
                  <p className="text-xs text-muted-foreground italic">
                    No verification document uploaded.
                  </p>
                )}
              </div>

              {/* Previous Rejection / Suspension Note */}
              {ngo.verification_rejection_reason ? (
                <div className="sm:col-span-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive space-y-1">
                  <span className="font-semibold block">Last Admin Review Note:</span>
                  <p className="leading-relaxed">{ngo.verification_rejection_reason}</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        {!activeAction ? (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-md border border-border px-4 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              Close
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {ngo.verification_status !== "REJECTED" ? (
                <button
                  type="button"
                  onClick={() => setActiveAction("REJECT")}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-4 text-xs font-semibold text-destructive hover:bg-destructive/20 transition-colors"
                >
                  <IconBan size={15} />
                  <span>Reject Application</span>
                </button>
              ) : null}

              {ngo.verification_status === "VERIFIED" ? (
                <button
                  type="button"
                  onClick={() => setActiveAction("SUSPEND")}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors"
                >
                  <IconAlertTriangle size={15} />
                  <span>Suspend NGO</span>
                </button>
              ) : null}

              {ngo.verification_status !== "VERIFIED" ? (
                <button
                  type="button"
                  onClick={() => setActiveAction("APPROVE")}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                >
                  <IconCheck size={15} />
                  <span>Approve &amp; Verify NGO</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
