"use client";

import React, { useState } from "react";
import {
  IconX,
  IconSparkles,
  IconUser,
  IconMapPin,
  IconCheck,
  IconAlertCircle,
  IconLoader,
  IconRefresh,
  IconClock,
  IconTruck,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useDonationCollectorRecommendations } from "../hooks/useDonationRecommendations";
import { MemberStatusBadge, OnlineStatusPill } from "@/features/availability";
import type { DonationCollectorRecommendation } from "../types/assignment.types";

interface DonationCollectorRecommendationModalProps {
  donationId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onAssigned?: () => void;
}

export function DonationCollectorRecommendationModal({
  donationId,
  isOpen,
  onClose,
  onAssigned,
}: DonationCollectorRecommendationModalProps): React.JSX.Element | null {
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    assignCollector,
    isAssigning,
  } = useDonationCollectorRecommendations(donationId, isOpen);

  if (!isOpen || !donationId) return null;

  const recommendations = data?.recommendations || [];
  const selectedCandidate = recommendations.find((r) => r.memberId === selectedMemberId);

  const handleConfirmAssignment = async () => {
    if (!selectedMemberId) return;
    try {
      await assignCollector({
        memberUserId: selectedMemberId,
        notes: notes.trim() || undefined,
      });
      setShowConfirm(false);
      setSelectedMemberId(null);
      setNotes("");
      onAssigned?.();
      onClose();
    } catch {
      // Error handled by hook toast
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recommendation-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <IconSparkles size={20} aria-hidden />
            </div>
            <div>
              <h3
                id="recommendation-modal-title"
                className="font-heading text-base font-bold text-foreground"
              >
                AI Member Recommendations for Collection
              </h3>
              <p className="text-xs text-muted-foreground">
                {data?.donationTitle
                  ? `${data.quantity} ${data.unit} · ${data.donationTitle}`
                  : "Ranked collection candidates"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close modal"
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Pickup Details Card */}
          {data && (
            <div className="rounded-xl border border-border bg-muted/20 p-3.5 text-xs text-muted-foreground grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center gap-1.5">
                <IconMapPin size={14} className="text-primary shrink-0" />
                <span className="truncate">{data.pickupAddress}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <IconClock size={14} className="text-primary shrink-0" />
                <span>
                  Pickup: {new Date(data.pickupWindow.availableFrom).toLocaleDateString()}
                </span>
              </div>
            </div>
          )}

          {/* Loading state */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <IconLoader size={28} className="animate-spin text-primary mb-3" />
              <p className="text-sm text-muted-foreground">
                Analyzing member availability, workload, and distance...
              </p>
            </div>
          )}

          {/* Error state */}
          {isError && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive"
            >
              <IconAlertCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Unable to load recommendations</p>
                <p className="mt-0.5">
                  {error instanceof Error ? error.message : "Service error"}
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-2 font-semibold underline"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {/* Empty candidates state */}
          {!isLoading && !isError && recommendations.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
              <IconUser size={32} className="mx-auto mb-2 text-muted-foreground/40" />
              <p className="font-semibold text-foreground text-sm">
                No eligible online members available
              </p>
              <p className="mt-1 max-w-md mx-auto">
                Members must be currently online and have no active conflicting
                assignments. Ask members to turn on their Online Availability toggle.
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 font-semibold text-foreground hover:bg-muted"
              >
                <IconRefresh size={13} className={isFetching ? "animate-spin" : ""} />
                Refresh Candidates
              </button>
            </div>
          )}

          {/* Candidate List */}
          {!isLoading && recommendations.length > 0 && !showConfirm && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Ranked Candidates ({recommendations.length} available)
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  <IconRefresh size={12} className={isFetching ? "animate-spin" : ""} />
                  Refresh
                </button>
              </div>

              <div className="space-y-2.5">
                {recommendations.map((candidate: DonationCollectorRecommendation) => {
                  const isSelected = selectedMemberId === candidate.memberId;
                  return (
                    <div
                      key={candidate.memberId}
                      onClick={() => setSelectedMemberId(candidate.memberId)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        isSelected
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : "border-border bg-card hover:border-primary/40 hover:bg-muted/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {/* Radio circle */}
                          <div
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background"
                            }`}
                          >
                            {isSelected && <IconCheck size={12} strokeWidth={3} />}
                          </div>

                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-heading text-sm font-bold text-foreground">
                                {candidate.fullName}
                              </span>
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground uppercase">
                                {candidate.role.replace("_", " ")}
                              </span>
                              <OnlineStatusPill isOnline={candidate.isOnline} />
                              <MemberStatusBadge
                                isOnline={candidate.isOnline}
                                workingStatus={candidate.workingStatus}
                              />
                            </div>

                            <p className="text-xs text-muted-foreground">
                              {candidate.email}
                              {candidate.phone && candidate.phone !== "—"
                                ? ` · ${candidate.phone}`
                                : ""}
                            </p>
                          </div>
                        </div>

                        {/* Match Score Badge */}
                        <div className="text-right shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                              candidate.matchScore >= 80
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                                : candidate.matchScore >= 60
                                  ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400"
                                  : "bg-muted text-muted-foreground border border-border"
                            }`}
                          >
                            <IconSparkles size={12} />
                            {candidate.matchScore}% Match
                          </span>
                          <span className="block text-[10px] text-muted-foreground mt-0.5">
                            Rank #{candidate.rank}
                          </span>
                        </div>
                      </div>

                      {/* Reasons & Metrics */}
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-border/50 pt-2.5 text-[11px] text-muted-foreground">
                        {candidate.distanceKm !== null && (
                          <span className="flex items-center gap-1">
                            <IconMapPin size={12} className="text-primary" />
                            {candidate.distanceKm.toFixed(1)} km from pickup
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <IconClock size={12} className="text-primary" />
                          {candidate.activeAssignmentsCount === 0
                            ? "Zero current tasks"
                            : `${candidate.activeAssignmentsCount} active task`}
                        </span>
                        {candidate.transportationCapability && (
                          <span className="flex items-center gap-1 sm:col-span-2">
                            <IconTruck size={12} className="text-primary" />
                            {candidate.transportationCapability}
                          </span>
                        )}
                      </div>

                      {/* Factual reasons list */}
                      <div className="mt-2 space-y-0.5">
                        {candidate.factualReasons.map((reason, idx) => (
                          <p
                            key={idx}
                            className="text-[11px] text-foreground/80 flex items-center gap-1.5"
                          >
                            <span className="h-1 w-1 rounded-full bg-primary" />
                            {reason}
                          </p>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Confirmation Step */}
          {showConfirm && selectedCandidate && (
            <div className="space-y-4 rounded-xl border border-primary/30 bg-primary/5 p-5">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <IconShieldCheck size={18} />
                <span>Confirm Collector Assignment</span>
              </div>

              <div className="text-xs space-y-2 text-foreground">
                <p>
                  You are assigning <strong>{selectedCandidate.fullName}</strong> (
                  {selectedCandidate.role}) to collect:
                </p>
                <div className="rounded-lg bg-card p-3 border border-border">
                  <p className="font-bold">{data?.donationTitle}</p>
                  <p className="text-muted-foreground">
                    {data?.quantity} {data?.unit} · {data?.pickupAddress}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Optional Notes or Instructions for Member
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Please bring insulated boxes and pickup between 2 PM and 4 PM."
                  className="w-full rounded-lg border border-border bg-card p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-2 focus:outline-primary min-h-[70px]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border bg-muted/10 p-4">
          <p className="text-[11px] text-muted-foreground">
            The NGO Admin always makes the final assignment decision.
          </p>
          <div className="flex items-center gap-2">
            {showConfirm ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowConfirm(false)}
                  disabled={isAssigning}
                  className="rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAssignment}
                  disabled={isAssigning}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 shadow-sm"
                >
                  {isAssigning && <IconLoader size={14} className="animate-spin" />}
                  Confirm &amp; Assign Collector
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirm(true)}
                  disabled={!selectedMemberId}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 shadow-sm"
                >
                  Select &amp; Review Assignment
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
