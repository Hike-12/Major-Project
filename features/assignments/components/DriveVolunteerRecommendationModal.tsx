"use client";

import React, { useState } from "react";
import {
  IconX,
  IconSparkles,
  IconUsers,
  IconMapPin,
  IconCheck,
  IconAlertCircle,
  IconLoader,
  IconRefresh,
  IconCalendarEvent,
  IconClock,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useDriveVolunteerRecommendations } from "../hooks/useDriveRecommendations";
import { MemberStatusBadge, OnlineStatusPill } from "@/features/availability";
import type { DriveVolunteerRecommendation } from "../types/assignment.types";

interface DriveVolunteerRecommendationModalProps {
  driveId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onAssigned?: () => void;
}

export function DriveVolunteerRecommendationModal({
  driveId,
  isOpen,
  onClose,
  onAssigned,
}: DriveVolunteerRecommendationModalProps): React.JSX.Element | null {
  const [selectedVolunteerIds, setSelectedVolunteerIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    assignVolunteers,
    isAssigning,
  } = useDriveVolunteerRecommendations(driveId, isOpen);

  if (!isOpen || !driveId) return null;

  const recommendations = data?.recommendations || [];
  const maxCapacity = data?.maxVolunteers || 0;
  const currentlyRegistered = data?.currentlyRegistered || 0;
  const remainingSlots = Math.max(0, maxCapacity - currentlyRegistered);

  const toggleVolunteer = (id: string) => {
    setSelectedVolunteerIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((i) => i !== id);
      }
      if (prev.length >= remainingSlots && remainingSlots > 0) {
        return prev; // Respect capacity limit
      }
      return [...prev, id];
    });
  };

  const handleSelectAllTop = (count: number) => {
    const topIds = recommendations
      .slice(0, Math.min(count, remainingSlots))
      .map((r) => r.volunteerId);
    setSelectedVolunteerIds(topIds);
  };

  const handleConfirmAssignment = async () => {
    if (selectedVolunteerIds.length === 0) return;
    try {
      await assignVolunteers({
        volunteerUserIds: selectedVolunteerIds,
        notes: notes.trim() || undefined,
      });
      setShowConfirm(false);
      setSelectedVolunteerIds([]);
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
      aria-labelledby="drive-recommendation-modal-title"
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
                id="drive-recommendation-modal-title"
                className="font-heading text-base font-bold text-foreground"
              >
                AI Volunteer Recommendations for Drive
              </h3>
              <p className="text-xs text-muted-foreground">
                {data?.driveTitle ||
                  "Ranked volunteers matched by skills, availability, and workload"}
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
          {/* Drive Snapshot Card */}
          {data && (
            <div className="rounded-xl border border-border bg-muted/20 p-3.5 text-xs text-muted-foreground space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="flex items-center gap-1.5">
                  <IconCalendarEvent size={14} className="text-primary shrink-0" />
                  <span>{new Date(data.eventDate).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <IconClock size={14} className="text-primary shrink-0" />
                  <span>
                    {data.startTime} – {data.endTime}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <IconUsers size={14} className="text-primary shrink-0" />
                  <span>
                    Slots: <strong>{remainingSlots}</strong> left ({currentlyRegistered}/
                    {maxCapacity})
                  </span>
                </div>
              </div>

              {data.requiredSkills.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/40">
                  <span className="font-semibold text-foreground">Required Skills:</span>
                  {data.requiredSkills.map((s) => (
                    <span
                      key={s}
                      className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Loading state */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <IconLoader size={28} className="animate-spin text-primary mb-3" />
              <p className="text-sm text-muted-foreground">
                Analyzing volunteer skills, schedule availability, and workload...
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
              <IconUsers size={32} className="mx-auto mb-2 text-muted-foreground/40" />
              <p className="font-semibold text-foreground text-sm">
                No eligible online volunteers found
              </p>
              <p className="mt-1 max-w-md mx-auto">
                Volunteers must be currently online and have no overlapping drive schedule
                on this date/time.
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Eligible Volunteers ({recommendations.length} available ·{" "}
                  {selectedVolunteerIds.length} selected)
                </p>
                <div className="flex items-center gap-2">
                  {remainingSlots > 1 && (
                    <button
                      type="button"
                      onClick={() => handleSelectAllTop(remainingSlots)}
                      className="text-[11px] font-semibold text-primary hover:underline"
                    >
                      Select Top {remainingSlots}
                    </button>
                  )}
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
              </div>

              <div className="space-y-2.5">
                {recommendations.map((candidate: DriveVolunteerRecommendation) => {
                  const isSelected = selectedVolunteerIds.includes(candidate.volunteerId);
                  return (
                    <div
                      key={candidate.volunteerId}
                      onClick={() => toggleVolunteer(candidate.volunteerId)}
                      className={`cursor-pointer rounded-xl border p-4 transition-all ${
                        isSelected
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : "border-border bg-card hover:border-primary/40 hover:bg-muted/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {/* Checkbox */}
                          <div
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background"
                            }`}
                          >
                            {isSelected && <IconCheck size={13} strokeWidth={3} />}
                          </div>

                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-heading text-sm font-bold text-foreground">
                                {candidate.fullName}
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

                      {/* Skills match tags */}
                      {candidate.matchedSkills.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1 text-[11px]">
                          <span className="text-muted-foreground font-medium">
                            Matched Skills:
                          </span>
                          {candidate.matchedSkills.map((sk) => (
                            <span
                              key={sk}
                              className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.2 text-[10px] font-semibold dark:bg-emerald-950/40 dark:text-emerald-400"
                            >
                              ✓ {sk}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Reasons & Metrics */}
                      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5 border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                        {candidate.location && (
                          <span className="flex items-center gap-1">
                            <IconMapPin size={12} className="text-primary" />
                            {candidate.location}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <IconClock size={12} className="text-primary" />
                          {candidate.activeAssignmentsCount === 0
                            ? "Zero conflicting tasks"
                            : `${candidate.activeAssignmentsCount} active tasks`}
                        </span>
                      </div>

                      {/* Factual reasons list */}
                      <div className="mt-1.5 space-y-0.5">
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
          {showConfirm && (
            <div className="space-y-4 rounded-xl border border-primary/30 bg-primary/5 p-5">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <IconShieldCheck size={18} />
                <span>Confirm Volunteer Assignments ({selectedVolunteerIds.length})</span>
              </div>

              <div className="text-xs space-y-2 text-foreground">
                <p>
                  You are assigning the following{" "}
                  <strong>{selectedVolunteerIds.length}</strong> volunteers to{" "}
                  <strong>{data?.driveTitle}</strong>:
                </p>
                <div className="rounded-lg bg-card p-3 border border-border space-y-1 max-h-36 overflow-y-auto">
                  {recommendations
                    .filter((r) => selectedVolunteerIds.includes(r.volunteerId))
                    .map((v) => (
                      <p
                        key={v.volunteerId}
                        className="font-semibold text-xs text-foreground flex items-center gap-1.5"
                      >
                        <IconCheck size={12} className="text-emerald-600" />
                        {v.fullName} ({v.email})
                      </p>
                    ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Optional Instructions or Briefing Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Please arrive 15 minutes before the start time at the main entrance."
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
                  Confirm &amp; Assign Volunteers ({selectedVolunteerIds.length})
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
                  disabled={selectedVolunteerIds.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 shadow-sm"
                >
                  Review Selection ({selectedVolunteerIds.length})
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
