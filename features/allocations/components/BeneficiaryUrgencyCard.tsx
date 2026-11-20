"use client";

import React from "react";
import { IconSparkles, IconClock, IconUsers, IconUser } from "@tabler/icons-react";
import type { RankedBeneficiary } from "@/features/beneficiaries";

interface BeneficiaryUrgencyCardProps {
  beneficiary: RankedBeneficiary;
  category: string;
}

export function BeneficiaryUrgencyCard({
  beneficiary,
  category,
}: BeneficiaryUrgencyCardProps): React.JSX.Element {
  const { urgencyScore, urgencyTier, scoreBreakdown, factualReasons } = beneficiary;

  const tierColors: Record<
    string,
    { badge: string; border: string; bg: string; text: string }
  > = {
    CRITICAL: {
      badge: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
      border: "border-rose-200 dark:border-rose-900/40",
      bg: "bg-rose-50/50 dark:bg-rose-950/20",
      text: "text-rose-700 dark:text-rose-300",
    },
    HIGH: {
      badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
      border: "border-amber-200 dark:border-amber-900/40",
      bg: "bg-amber-50/50 dark:bg-amber-950/20",
      text: "text-amber-700 dark:text-amber-300",
    },
    MODERATE: {
      badge: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
      border: "border-sky-200 dark:border-sky-900/40",
      bg: "bg-sky-50/50 dark:bg-sky-950/20",
      text: "text-sky-700 dark:text-sky-300",
    },
    COOLED_OFF: {
      badge: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
      border: "border-slate-200 dark:border-slate-800",
      bg: "bg-slate-50/50 dark:bg-slate-900/20",
      text: "text-slate-700 dark:text-slate-300",
    },
  };

  const currentTheme = tierColors[urgencyTier] || tierColors.MODERATE;

  return (
    <div
      className={`rounded-lg border p-3.5 space-y-2.5 text-xs transition-all ${currentTheme.border} ${currentTheme.bg}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <IconSparkles size={15} className="text-primary shrink-0" />
          <span>Priority Analysis ({category})</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${currentTheme.badge}`}
          >
            {urgencyTier.replace("_", " ")}
          </span>
          <span className="font-heading font-extrabold text-foreground text-sm">
            {urgencyScore}
            <span className="text-[10px] text-muted-foreground font-normal">/100</span>
          </span>
        </div>
      </div>

      {/* 3 Metric Factors Grid */}
      <div className="grid grid-cols-3 gap-2 pt-1 border-t border-border/50 text-[11px]">
        <div className="flex flex-col gap-0.5">
          <span className="text-muted-foreground flex items-center gap-1">
            <IconClock size={12} /> Recency
          </span>
          <strong className="text-foreground truncate">
            {scoreBreakdown.daysSinceLastAssistance === null
              ? "Never assisted"
              : `${Math.round(scoreBreakdown.daysSinceLastAssistance)}d ago`}
          </strong>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-muted-foreground flex items-center gap-1">
            <IconUsers size={12} /> Family Size
          </span>
          <strong className="text-foreground">
            {beneficiary.householdSize}{" "}
            {beneficiary.householdSize === 1 ? "member" : "members"}
          </strong>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-muted-foreground flex items-center gap-1">
            <IconUser size={12} /> Primary Age
          </span>
          <strong className="text-foreground">
            {beneficiary.primaryAge !== null
              ? `${beneficiary.primaryAge} yrs`
              : "Unrecorded"}
          </strong>
        </div>
      </div>

      {/* Factual bullet reasons */}
      {factualReasons.length > 0 && (
        <ul className="list-disc list-inside space-y-0.5 text-[11px] text-muted-foreground pt-1 border-t border-border/40">
          {factualReasons.slice(0, 3).map((reason, idx) => (
            <li key={idx} className="leading-relaxed">
              {reason}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
