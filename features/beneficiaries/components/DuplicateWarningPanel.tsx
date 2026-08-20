"use client";

import React from "react";
import {
  IconLoader,
  IconCheck,
  IconUserExclamation,
  IconArrowRight,
  IconPhone,
  IconCalendar,
  IconMapPin,
} from "@tabler/icons-react";
import type {
  BeneficiaryRow,
  DuplicateMatch,
} from "@/features/beneficiaries/services/beneficiary.service";

interface DuplicateWarningPanelProps {
  potentialMatches: DuplicateMatch[];
  fullName: string;
  isSubmitting: boolean;
  onGoBack: () => void;
  onConfirmCreate: () => void;
  onSelectExisting?: (existing: BeneficiaryRow) => void;
  onClose: () => void;
}

export function DuplicateWarningPanel({
  potentialMatches,
  fullName,
  isSubmitting,
  onGoBack,
  onConfirmCreate,
  onSelectExisting,
  onClose,
}: DuplicateWarningPanelProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-3">
        <IconUserExclamation
          size={22}
          className="shrink-0 text-amber-600 dark:text-amber-400 mt-0.5"
        />
        <div>
          <span className="font-heading font-bold text-sm block mb-1">
            Potential Duplicate Detected ({potentialMatches.length})
          </span>
          <p className="leading-relaxed">
            An existing beneficiary shares similar identifying details with{" "}
            <strong>{fullName}</strong>.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
          Existing Matching Record(s):
        </span>

        {potentialMatches.map((match) => (
          <div
            key={match.beneficiary.id}
            className="rounded-md border border-border bg-muted/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/40 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <strong className="text-foreground text-sm font-bold">
                  {match.beneficiary.full_name}
                </strong>
                <span className="rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                  {match.matchReason.replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{match.matchDescription}</p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
                {match.beneficiary.phone ? (
                  <span className="flex items-center gap-1">
                    <IconPhone size={13} /> {match.beneficiary.phone}
                  </span>
                ) : null}
                {match.beneficiary.date_of_birth ? (
                  <span className="flex items-center gap-1">
                    <IconCalendar size={13} /> DOB: {match.beneficiary.date_of_birth}
                  </span>
                ) : null}
                {match.beneficiary.city ? (
                  <span className="flex items-center gap-1">
                    <IconMapPin size={13} /> {match.beneficiary.city}
                  </span>
                ) : null}
              </div>
            </div>

            {onSelectExisting ? (
              <button
                type="button"
                onClick={() => {
                  onSelectExisting(match.beneficiary);
                  onClose();
                }}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <span>Use Existing</span>
                <IconArrowRight size={14} />
              </button>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onGoBack}
          className="h-10 w-full sm:w-auto rounded-md border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-muted"
        >
          Go Back &amp; Edit Info
        </button>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={onConfirmCreate}
          className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-foreground px-5 text-xs font-semibold text-background hover:bg-foreground/90 disabled:opacity-60 transition-colors"
        >
          {isSubmitting ? (
            <>
              <IconLoader size={16} className="animate-spin" />
              <span>Creating...</span>
            </>
          ) : (
            <>
              <IconCheck size={16} />
              <span>Create New Beneficiary Anyway</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
