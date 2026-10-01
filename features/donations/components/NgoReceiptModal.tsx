"use client";

import React, { useState, useEffect } from "react";
import {
  IconX,
  IconCheck,
  IconAlertCircle,
  IconLoader2,
  IconInfoCircle,
  IconPackage,
} from "@tabler/icons-react";
import { toast } from "@/lib/toast";

export interface DonationClaim {
  id: string;
  donation_id: string;
  ngo_id: string;
  claimed_at: string;
  notes: string | null;
  status: string;
  donation: {
    id: string;
    title: string;
    quantity: number;
    unit: string;
    donation_type: string;
    address: string;
    special_instructions: string | null;
  } | null;
  claimed_by_profile: { id: string; full_name: string } | null;
  received_by_profile: { id: string; full_name: string } | null;
  active_assignment?: {
    id: string;
    donation_id: string;
    assigned_to: string;
    status: string;
    assigned_to_profile?: { id: string; full_name: string } | null;
  } | null;
}

interface NgoReceiptModalProps {
  claim: DonationClaim | null;
  isOpen: boolean;
  onClose: () => void;
  onReceiptSuccess: () => void;
}

export function NgoReceiptModal({
  claim,
  isOpen,
  onClose,
  onReceiptSuccess,
}: NgoReceiptModalProps): React.JSX.Element | null {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetState = () => {
    setErrorMessage(null);
    setIsSubmitting(false);
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetState();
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

  if (!isOpen || !claim || !claim.donation) return null;

  const { donation } = claim;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/ngo/donations/${claim.donation_id}/receipt`, {
        method: "POST",
      });

      const payload = await response.json();
      if (!response.ok) {
        const errorText =
          payload?.error?.message || payload?.message || "Failed to confirm receipt.";
        throw new Error(errorText);
      }

      toast.success(
        `Receipt confirmed! ${donation.quantity} ${donation.unit} of "${donation.title}" is now registered as an NGO resource.`,
      );
      onReceiptSuccess();
      resetState();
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
      aria-labelledby="receipt-modal-title"
    >
      <div className="relative w-full max-w-md rounded-xl border border-border bg-card shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <IconPackage size={18} aria-hidden />
            </div>
            <div>
              <h2
                id="receipt-modal-title"
                className="font-heading text-base font-bold text-foreground"
              >
                Confirm Physical Receipt
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Acknowledge that your team has received this donation.
              </p>
            </div>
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

        <div className="p-6 space-y-4">
          {/* Donation summary */}
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-1.5">
            <p className="text-sm font-semibold text-foreground">
              {donation.quantity} {donation.unit} · {donation.title}
            </p>
            <p className="text-xs text-muted-foreground">
              Category:{" "}
              <strong className="text-foreground">{donation.donation_type}</strong>
            </p>
            <p className="text-xs text-muted-foreground">
              Pickup location: {donation.address}
            </p>
            {donation.special_instructions && (
              <p className="text-xs text-muted-foreground italic">
                Instructions: {donation.special_instructions}
              </p>
            )}
          </div>

          {/* Intent notice */}
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 flex items-start gap-3 text-xs text-foreground/90">
            <IconInfoCircle size={18} className="text-primary shrink-0 mt-0.5" />
            <p className="leading-relaxed text-muted-foreground">
              Confirming receipt will mark this donation as{" "}
              <strong className="text-foreground">RECEIVED</strong> and register it as an
              NGO resource, making it ready for future beneficiary allocation.
            </p>
          </div>

          {/* Error */}
          {errorMessage && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 flex items-start gap-2.5 text-xs text-destructive">
              <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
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
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <IconLoader2 size={15} className="animate-spin" />
                Confirming...
              </>
            ) : (
              <>
                <IconCheck size={15} />
                Confirm Receipt
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
