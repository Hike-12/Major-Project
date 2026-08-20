"use client";

import React, { useState } from "react";
import {
  IconX,
  IconUser,
  IconPhone,
  IconCalendar,
  IconUsers,
  IconMapPin,
  IconNotes,
  IconClock,
  IconEdit,
  IconPower,
  IconLoader,
  IconPackageOff,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";
import type { BeneficiaryRow } from "@/features/beneficiaries/services/beneficiary.service";

interface BeneficiaryDetailModalProps {
  beneficiary: (BeneficiaryRow & { created_by_name?: string }) | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (b: BeneficiaryRow & { created_by_name?: string }) => void;
  onStatusChanged: () => void;
}

export function BeneficiaryDetailModal({
  beneficiary,
  isOpen,
  onClose,
  onEdit,
  onStatusChanged,
}: BeneficiaryDetailModalProps): React.JSX.Element | null {
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  if (!isOpen || !beneficiary) return null;

  const isActive = beneficiary.status === "ACTIVE";

  const handleToggleStatus = async () => {
    const newStatus = isActive ? "INACTIVE" : "ACTIVE";
    setIsTogglingStatus(true);

    try {
      const res = await fetch(`/api/ngo/beneficiaries/${beneficiary.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to update status.");
      }

      toast.success(
        isActive
          ? `${beneficiary.full_name} marked as INACTIVE.`
          : `${beneficiary.full_name} reactivated successfully.`,
      );
      onStatusChanged();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to change status.";
      toast.error(msg);
    } finally {
      setIsTogglingStatus(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="beneficiary-details-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-xl rounded-md border border-border bg-card p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border pb-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <IconUser size={24} aria-hidden />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="beneficiary-details-title"
                  className="font-heading text-xl font-bold text-foreground"
                >
                  {beneficiary.full_name}
                </h2>
                <span
                  className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isActive
                      ? "bg-primary/10 text-primary border border-primary/20"
                      : "bg-muted text-muted-foreground border border-border"
                  }`}
                >
                  {beneficiary.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                ID: {beneficiary.id.slice(0, 8)}... • Registered{" "}
                {new Date(beneficiary.created_at).toLocaleDateString()}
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

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-md border border-border bg-muted/20 p-3 flex items-start gap-2.5">
            <IconPhone size={16} className="text-primary shrink-0 mt-0.5" />
            <div>
              <span className="text-muted-foreground block">Phone Contact</span>
              <strong className="text-foreground text-sm font-semibold">
                {beneficiary.phone || "Not provided"}
              </strong>
            </div>
          </div>

          <div className="rounded-md border border-border bg-muted/20 p-3 flex items-start gap-2.5">
            <IconUsers size={16} className="text-primary shrink-0 mt-0.5" />
            <div>
              <span className="text-muted-foreground block">Household Size</span>
              <strong className="text-foreground text-sm font-semibold">
                {beneficiary.household_size}{" "}
                {beneficiary.household_size === 1 ? "Person" : "Members"}
              </strong>
            </div>
          </div>

          <div className="rounded-md border border-border bg-muted/20 p-3 flex items-start gap-2.5">
            <IconCalendar size={16} className="text-primary shrink-0 mt-0.5" />
            <div>
              <span className="text-muted-foreground block">Date of Birth / Gender</span>
              <strong className="text-foreground text-sm font-semibold">
                {beneficiary.date_of_birth || "Unknown DOB"} •{" "}
                {beneficiary.gender || "Unspecified"}
              </strong>
            </div>
          </div>

          <div className="rounded-md border border-border bg-muted/20 p-3 flex items-start gap-2.5">
            <IconMapPin size={16} className="text-primary shrink-0 mt-0.5" />
            <div>
              <span className="text-muted-foreground block">Registered Location</span>
              <strong className="text-foreground text-xs font-semibold leading-snug line-clamp-2">
                {beneficiary.address || beneficiary.city || "No address entered"}
              </strong>
              {beneficiary.latitude && beneficiary.longitude ? (
                <span className="text-[10px] text-muted-foreground block mt-0.5">
                  ({beneficiary.latitude.toFixed(4)}, {beneficiary.longitude.toFixed(4)})
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Notes */}
        {beneficiary.notes ? (
          <div className="mt-4 rounded-md border border-border bg-muted/10 p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-foreground mb-1">
              <IconNotes size={14} className="text-primary" />
              <span>Assistance Notes</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">{beneficiary.notes}</p>
          </div>
        ) : null}

        {/* Audit Provenance */}
        <div className="mt-4 rounded-md border border-border/80 bg-muted/30 p-3 text-xs text-muted-foreground flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <IconClock size={14} />
            <span>Registered by {beneficiary.created_by_name || "Team Member"}</span>
          </div>
          {beneficiary.archived_at ? (
            <span className="text-destructive font-semibold">
              Archived on {new Date(beneficiary.archived_at).toLocaleDateString()}
            </span>
          ) : (
            <span>Updated {new Date(beneficiary.updated_at).toLocaleDateString()}</span>
          )}
        </div>

        {/* Future Resource Distribution Section Placeholder */}
        <div className="mt-6 border-t border-border pt-4">
          <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-foreground mb-2">
            Resource Distribution History
          </h3>
          <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground flex flex-col items-center gap-1.5">
            <IconPackageOff size={24} className="text-muted-foreground/60" />
            <p className="font-medium text-foreground">
              No resource distribution records yet.
            </p>
            <p className="text-[11px] text-muted-foreground/80 max-w-sm">
              When food relief packages and supplies are allocated to this beneficiary,
              verified distribution logs will appear here.
            </p>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border pt-4">
          <button
            type="button"
            disabled={isTogglingStatus}
            onClick={handleToggleStatus}
            className={`inline-flex h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors ${
              isActive
                ? "border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20"
                : "border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
            }`}
          >
            {isTogglingStatus ? (
              <IconLoader size={14} className="animate-spin" />
            ) : (
              <IconPower size={14} />
            )}
            <span>{isActive ? "Deactivate Beneficiary" : "Reactivate Beneficiary"}</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => {
                onEdit(beneficiary);
                onClose();
              }}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              <IconEdit size={14} />
              <span>Edit Details</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-md bg-foreground px-4 text-xs font-medium text-background hover:bg-foreground/90 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
