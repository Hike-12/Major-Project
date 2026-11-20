"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  IconX,
  IconCheck,
  IconAlertTriangle,
  IconAlertCircle,
  IconLoader2,
  IconPackage,
  IconUser,
  IconInfoCircle,
  IconSparkles,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import type { AssistanceCheckResult } from "../types/allocation.types";
import type { RankedBeneficiary } from "@/features/beneficiaries";
import { BeneficiaryUrgencyCard } from "./BeneficiaryUrgencyCard";

export interface TargetResource {
  id: string;
  title: string;
  category: string;
  quantity: number;
  allocated_quantity: number;
  unit: string;
  status: string;
}

interface AllocateResourceModalProps {
  resource: TargetResource | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AllocateResourceModal({
  resource,
  isOpen,
  onClose,
  onSuccess,
}: AllocateResourceModalProps): React.JSX.Element | null {
  const [beneficiaryId, setBeneficiaryId] = useState("");
  const [quantity, setQuantity] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  const [overrideDuplicate, setOverrideDuplicate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load active beneficiaries ranked by urgency for the target resource category
  const rankedBeneficiariesQuery = useQuery({
    queryKey: ["ngo-ranked-beneficiaries", resource?.category],
    queryFn: async (): Promise<RankedBeneficiary[]> => {
      const cat = resource?.category ? encodeURIComponent(resource.category) : "";
      const res = await fetch(`/api/ngo/beneficiaries/ranked?category=${cat}`);
      if (!res.ok) {
        // Fallback to basic list if ranked query fails
        const fallbackRes = await fetch("/api/ngo/beneficiaries?status=ACTIVE&limit=100");
        if (!fallbackRes.ok) throw new Error("Failed to load beneficiaries.");
        const json = await fallbackRes.json();
        return (json.data?.beneficiaries || []).map(
          (
            b: {
              id: string;
              full_name: string;
              phone?: string | null;
              city?: string | null;
              address?: string | null;
              household_size?: number;
              date_of_birth?: string | null;
              status: string;
            },
            idx: number,
          ) => ({
            id: b.id,
            fullName: b.full_name,
            phone: b.phone || null,
            city: b.city || null,
            address: b.address || null,
            householdSize: b.household_size || 1,
            dateOfBirth: b.date_of_birth || null,
            primaryAge: null,
            status: b.status,
            urgencyScore: 50,
            urgencyTier: "MODERATE" as const,
            rank: idx + 1,
            scoreBreakdown: {
              recencyScore: 0.5,
              householdScore: 0.5,
              ageScore: 0.5,
              compositeWeightedScore: 0.5,
              daysSinceLastAssistance: null,
              lastCategoryReceived: null,
              lastDistributedAt: null,
            },
            factualReasons: ["Standard active beneficiary profile."],
          }),
        );
      }
      const json = await res.json();
      return json.data?.beneficiaries || [];
    },
    enabled: isOpen && Boolean(resource),
  });

  // Assistance check for selected beneficiary
  const assistanceCheckQuery = useQuery({
    queryKey: ["assistance-check", beneficiaryId],
    queryFn: async (): Promise<AssistanceCheckResult> => {
      const res = await fetch(`/api/ngo/beneficiaries/${beneficiaryId}/assistance-check`);
      if (!res.ok) throw new Error("Failed to check assistance history.");
      const json = await res.json();
      return json.data;
    },
    enabled: isOpen && Boolean(beneficiaryId),
  });

  const resetForm = () => {
    setBeneficiaryId("");
    setQuantity("");
    setNotes("");
    setOverrideDuplicate(false);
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

  if (!isOpen || !resource) return null;

  const remaining = Number(resource.quantity) - Number(resource.allocated_quantity);
  const rankedList = rankedBeneficiariesQuery.data || [];
  const topBeneficiary = rankedList[0];
  const selectedBeneficiary = rankedList.find((b) => b.id === beneficiaryId);
  const assistanceData = assistanceCheckQuery.data;
  const hasDuplicateWarning = Boolean(assistanceData?.has_recent_assistance);
  const numericQty = typeof quantity === "number" ? quantity : 0;
  const remainingAfter = Math.max(0, remaining - numericQty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!beneficiaryId) {
      setErrorMessage("Please select a beneficiary.");
      return;
    }
    if (numericQty <= 0) {
      setErrorMessage("Quantity must be greater than zero.");
      return;
    }
    if (numericQty > remaining) {
      setErrorMessage("Not enough resource remaining.");
      return;
    }
    if (hasDuplicateWarning && !overrideDuplicate) {
      setErrorMessage(
        "Recent assistance detected. Please review and confirm the override checkbox to proceed.",
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/ngo/resources/${resource.id}/allocate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          beneficiaryId,
          quantity: numericQty,
          notes: notes.trim() || undefined,
          overrideDuplicate,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        const errorText =
          payload?.error?.message || payload?.message || "Failed to allocate resource.";
        throw new Error(errorText);
      }

      toast.success("Resource distributed successfully.");
      onSuccess();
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
      aria-labelledby="allocate-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-xl border border-border bg-card shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-muted/20">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <IconPackage size={18} aria-hidden />
            </div>
            <div>
              <h2
                id="allocate-modal-title"
                className="font-heading text-base font-bold text-foreground"
              >
                Allocate &amp; Distribute Resource
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Assign assistance directly to an active beneficiary.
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
          <div className="p-6 space-y-4">
            {/* Resource Overview */}
            <div className="rounded-lg border border-border bg-muted/30 p-3.5 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-foreground text-sm">{resource.title}</p>
                <p className="text-muted-foreground mt-0.5">
                  Category: {resource.category}
                </p>
              </div>
              <div className="text-right">
                <span className="font-bold text-foreground text-sm">
                  {remaining} {resource.unit}
                </span>
                <p className="text-muted-foreground text-[11px]">Available remaining</p>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 flex items-start gap-2.5 text-xs text-destructive">
                <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Top Urgency Recommendation Banner (when no recipient selected yet) */}
            {topBeneficiary && !beneficiaryId && topBeneficiary.urgencyScore >= 60 && (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <IconSparkles size={16} className="text-primary shrink-0" />
                  <div className="truncate">
                    <span className="font-semibold text-foreground">
                      Top Recommendation:{" "}
                    </span>
                    <span className="text-foreground font-medium">
                      {topBeneficiary.fullName}
                    </span>
                    <span className="text-muted-foreground ml-1.5 text-[11px]">
                      ({topBeneficiary.urgencyScore} pts ·{" "}
                      {topBeneficiary.urgencyTier.replace("_", " ")})
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBeneficiaryId(topBeneficiary.id);
                    setOverrideDuplicate(false);
                    setErrorMessage(null);
                  }}
                  className="shrink-0 rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs cursor-pointer"
                >
                  Select #1 Priority
                </button>
              </div>
            )}

            {/* Select Beneficiary */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="beneficiary-select"
                  className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                >
                  <IconUser size={14} className="text-primary" />
                  Recipient Beneficiary
                </label>
                {rankedBeneficiariesQuery.data?.length === 0 &&
                  !rankedBeneficiariesQuery.isLoading && (
                    <Link
                      href="/ngo?tab=beneficiaries"
                      onClick={onClose}
                      className="text-[11px] text-primary hover:underline font-medium"
                    >
                      + Register Beneficiary
                    </Link>
                  )}
              </div>
              <select
                id="beneficiary-select"
                value={beneficiaryId}
                onChange={(e) => {
                  setBeneficiaryId(e.target.value);
                  setOverrideDuplicate(false);
                  setErrorMessage(null);
                }}
                disabled={isSubmitting || rankedBeneficiariesQuery.isLoading}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-50"
              >
                <option value="">
                  {rankedBeneficiariesQuery.isLoading
                    ? "-- Loading beneficiaries... --"
                    : rankedBeneficiariesQuery.data &&
                        rankedBeneficiariesQuery.data.length > 0
                      ? "-- Choose active beneficiary --"
                      : "-- No active beneficiaries registered --"}
                </option>
                {rankedBeneficiariesQuery.data?.map((b) => (
                  <option key={b.id} value={b.id}>
                    [#{b.rank} · {b.urgencyScore} pts - {b.urgencyTier.replace("_", " ")}]{" "}
                    {b.fullName} (Family: {b.householdSize}
                    {b.city ? ` · ${b.city}` : ""})
                  </option>
                ))}
              </select>
              {rankedBeneficiariesQuery.data?.length === 0 &&
                !rankedBeneficiariesQuery.isLoading && (
                  <p className="text-[11px] text-muted-foreground">
                    No active beneficiaries registered yet.{" "}
                    <Link
                      href="/ngo?tab=beneficiaries"
                      onClick={onClose}
                      className="text-primary hover:underline font-semibold"
                    >
                      Register one in Beneficiaries tab
                    </Link>{" "}
                    to allocate this resource.
                  </p>
                )}
            </div>

            {/* Urgency Factor Breakdown Card for Selected Recipient */}
            {selectedBeneficiary && (
              <BeneficiaryUrgencyCard
                beneficiary={selectedBeneficiary}
                category={resource.category}
              />
            )}

            {/* Duplicate Assistance Warning Banner */}
            {hasDuplicateWarning && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3.5 space-y-2 text-xs text-amber-900 dark:text-amber-200">
                <div className="flex items-start gap-2">
                  <IconAlertTriangle
                    size={17}
                    className="text-amber-600 shrink-0 mt-0.5"
                  />
                  <div>
                    <p className="font-bold">Recent Assistance Detected</p>
                    <p className="text-amber-800 dark:text-amber-300 mt-0.5 leading-relaxed">
                      This beneficiary received assistance recently (within 30 days):
                    </p>
                    <ul className="mt-1 list-disc list-inside space-y-0.5 text-[11px]">
                      {assistanceData?.records.slice(0, 2).map((rec) => (
                        <li key={rec.id}>
                          <strong>
                            {rec.quantity} {rec.unit}
                          </strong>{" "}
                          of {rec.category} on{" "}
                          {new Date(rec.distributed_at).toLocaleDateString()} from{" "}
                          {rec.ngo_name}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <label className="flex items-center gap-2 pt-1.5 border-t border-amber-200 dark:border-amber-800 cursor-pointer font-medium text-[11px]">
                  <input
                    type="checkbox"
                    checked={overrideDuplicate}
                    onChange={(e) => setOverrideDuplicate(e.target.checked)}
                    className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                  />
                  <span>
                    Confirm Override: I have reviewed this history and confirm this
                    assistance is necessary.
                  </span>
                </label>
              </div>
            )}

            {/* Quantity Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="allocation-qty"
                className="text-xs font-semibold text-foreground"
              >
                Distribution Quantity ({resource.unit})
              </label>
              <input
                id="allocation-qty"
                type="number"
                min="0.01"
                max={remaining}
                step="any"
                value={quantity}
                onChange={(e) => {
                  const val = e.target.value === "" ? "" : Number(e.target.value);
                  setQuantity(val);
                  setErrorMessage(null);
                }}
                disabled={isSubmitting}
                placeholder={`Max ${remaining} ${resource.unit}`}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-50"
              />
            </div>

            {/* Allocation Confirmation Summary Box */}
            {selectedBeneficiary && numericQty > 0 && numericQty <= remaining && (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <IconInfoCircle size={15} className="text-primary" />
                  <span>Allocation Summary</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-muted-foreground text-[11px]">
                  <p>
                    Recipient:{" "}
                    <strong className="text-foreground">
                      {selectedBeneficiary.fullName}
                    </strong>
                  </p>
                  <p>
                    Distributing:{" "}
                    <strong className="text-foreground">
                      {numericQty} {resource.unit}
                    </strong>
                  </p>
                  <p>
                    Resource:{" "}
                    <strong className="text-foreground">{resource.title}</strong>
                  </p>
                  <p>
                    Remaining After:{" "}
                    <strong className="text-foreground">
                      {remainingAfter} {resource.unit}
                    </strong>
                  </p>
                </div>
              </div>
            )}

            {/* Notes */}
            <div className="space-y-1.5">
              <label
                htmlFor="allocation-notes"
                className="text-xs font-semibold text-foreground"
              >
                Distribution Notes (Optional)
              </label>
              <textarea
                id="allocation-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isSubmitting}
                rows={2}
                maxLength={1000}
                placeholder="e.g., Bi-weekly relief package, family of 4..."
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-50"
              />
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
              disabled={isSubmitting || numericQty <= 0 || numericQty > remaining}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <IconLoader2 size={15} className="animate-spin" />
                  Distributing...
                </>
              ) : (
                <>
                  <IconCheck size={15} />
                  Confirm &amp; Distribute
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
