"use client";

import React, { useState, useEffect } from "react";
import {
  IconX,
  IconCheck,
  IconAlertCircle,
  IconMapPin,
  IconLoader2,
  IconInfoCircle,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";

export interface NearbyDonation {
  id: string;
  title: string;
  donation_type: string;
  description: string | null;
  quantity: number;
  unit: string;
  donor_type: string;
  address: string;
  distance_km: number;
  available_from: string;
  available_until: string;
  expiry_at: string | null;
  images: string[];
  special_instructions: string | null;
  details: Record<string, string | number | boolean>;
}

interface NgoClaimModalProps {
  donation: NearbyDonation | null;
  isOpen: boolean;
  onClose: () => void;
  onClaimSuccess: () => void;
}

export function NgoClaimModal({
  donation,
  isOpen,
  onClose,
  onClaimSuccess,
}: NgoClaimModalProps): React.JSX.Element | null {
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setNotes("");
    setErrorMessage(null);
    setIsSubmitting(false);
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      onClose();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isSubmitting]);

  if (!isOpen || !donation) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/ngo/donations/${donation.id}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notes.trim() || undefined }),
      });

      const payload = await response.json();
      if (!response.ok) {
        const errorText =
          payload?.error?.message || payload?.message || "Failed to claim donation.";
        throw new Error(errorText);
      }

      toast.success(
        `Successfully claimed ${donation.quantity} ${donation.unit} of ${donation.title}!`,
      );
      onClaimSuccess();
      resetForm();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-xl border border-border bg-card shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/20">
          <div>
            <h2
              id="claim-modal-title"
              className="font-heading text-lg font-bold text-foreground"
            >
              Claim Donation
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Confirm allocation of this donation to your organization.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50"
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
          <div className="p-6 space-y-4">
            {/* Donation Overview Box */}
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-heading text-base font-semibold text-foreground">
                  {donation.quantity} {donation.unit} · {donation.title}
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
                  <IconMapPin size={13} />
                  {donation.distance_km.toFixed(1)} km
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Category:{" "}
                <strong className="text-foreground">{donation.donation_type}</strong> ·
                Donor Type:{" "}
                <strong className="text-foreground">{donation.donor_type}</strong>
              </p>
              <p className="text-xs text-muted-foreground">
                Location: {donation.address}
              </p>
            </div>

            {/* Atomic claim explanation */}
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 flex items-start gap-3 text-xs text-foreground/90">
              <IconInfoCircle size={18} className="text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium text-foreground">
                  Full Quantity Exclusive Claim
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Your NGO claims the entire batch of{" "}
                  <strong>
                    {donation.quantity} {donation.unit}
                  </strong>
                  . It will immediately be reserved for your team and removed from the
                  active discovery list.
                </p>
              </div>
            </div>

            {/* Error banner */}
            {errorMessage && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 flex items-start gap-2.5 text-xs text-destructive">
                <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Optional Notes */}
            <div className="space-y-1.5">
              <label
                htmlFor="claim-notes"
                className="text-xs font-semibold text-foreground"
              >
                Logistics &amp; Pickup Notes (Optional)
              </label>
              <textarea
                id="claim-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isSubmitting}
                rows={3}
                maxLength={1000}
                placeholder="e.g., Volunteer pickup team dispatched, arriving today at 3 PM..."
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-50"
              />
              <p className="text-[11px] text-muted-foreground">
                Visible to your organization members to assist coordination.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4 bg-muted/10">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="min-h-10 rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <IconLoader2 size={15} className="animate-spin" />
                  Claiming...
                </>
              ) : (
                <>
                  <IconCheck size={15} />
                  Confirm &amp; Claim
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
