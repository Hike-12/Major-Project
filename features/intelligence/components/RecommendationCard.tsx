"use client";

import React, { useState } from "react";
import {
  IconSparkles,
  IconMapPin,
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconInfoCircle,
  IconAlertCircle,
  IconPackage,
  IconShieldLock,
} from "@tabler/icons-react";
import type { DonationRecommendationDTO } from "../types/recommendation.types";

interface RecommendationCardProps {
  recommendation: DonationRecommendationDTO;
  isAdmin: boolean;
  onClaim: (donationId: string) => void;
}

export function RecommendationCard({
  recommendation,
  isAdmin,
  onClaim,
}: RecommendationCardProps): React.JSX.Element {
  const [isExpanded, setIsExpanded] = useState(false);

  const getScoreColor = (score: number) => {
    if (score >= 80)
      return "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-400";
    if (score >= 60)
      return "bg-blue-500/10 text-blue-700 border-blue-500/30 dark:text-blue-400";
    return "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400";
  };

  const getConfidenceBadge = (confidence: string) => {
    if (confidence === "HIGH") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-500/20">
          High Confidence
        </span>
      );
    }
    if (confidence === "MEDIUM") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-md border border-blue-500/20">
          Medium Confidence
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-500/20">
        Limited Baseline
      </span>
    );
  };

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5 shadow-xs transition-all hover:border-primary/40 space-y-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${getScoreColor(
                recommendation.matchScore,
              )}`}
            >
              <IconSparkles size={12} />
              {recommendation.matchScore}% Match
            </span>
            {getConfidenceBadge(recommendation.confidence)}
            <span className="text-xs font-semibold text-muted-foreground">
              #{recommendation.rank} Top Pick
            </span>
          </div>

          <h4 className="font-heading text-base font-bold text-foreground">
            {recommendation.quantity} {recommendation.unit} · {recommendation.title}
          </h4>
          <p className="text-xs text-muted-foreground">
            {recommendation.category} · Donor: {recommendation.donorType}
          </p>
        </div>

        {recommendation.distanceKm !== null && (
          <div className="text-right">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
              <IconMapPin size={14} />
              {recommendation.distanceKm < 1.0
                ? `${Math.round(recommendation.distanceKm * 1000)} m away`
                : `${recommendation.distanceKm.toFixed(1)} km away`}
            </span>
          </div>
        )}
      </div>

      {/* Structured Evidence Checklist */}
      <div className="rounded-lg bg-card/80 border border-border/80 p-3 space-y-1.5 text-xs">
        <p className="font-semibold text-foreground text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
          <IconInfoCircle size={13} className="text-primary" />
          Why this is recommended:
        </p>
        <ul className="space-y-1 text-muted-foreground">
          {recommendation.evidence.map((item, idx) => (
            <li key={idx} className="flex items-start gap-1.5">
              <IconCheck
                size={14}
                className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {recommendation.limitations && recommendation.limitations.length > 0 && (
          <div className="pt-2 border-t border-border/50 text-[11px] text-amber-700 dark:text-amber-400 flex items-start gap-1">
            <IconAlertCircle size={13} className="shrink-0 mt-0.5" />
            <span>Note: {recommendation.limitations.join(" ")}</span>
          </div>
        )}
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          {isExpanded ? (
            <>
              <IconChevronUp size={14} /> Hide Score Details
            </>
          ) : (
            <>
              <IconChevronDown size={14} /> Inspect Scoring Breakdown
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          {isAdmin ? (
            <button
              type="button"
              onClick={() => onClaim(recommendation.donationId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs"
            >
              <IconPackage size={14} />
              Claim Donation
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted/60 px-2.5 py-1 rounded-md">
              <IconShieldLock size={12} /> NGO Admin only to claim
            </span>
          )}
        </div>
      </div>

      {/* Expanded Scoring Breakdown */}
      {isExpanded && (
        <div className="rounded-lg border border-border bg-card p-3 space-y-2 text-xs">
          <p className="font-semibold text-foreground">
            Deterministic Weights & Signals:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="rounded-md border border-border/60 bg-muted/20 p-2">
              <span className="text-[11px] text-muted-foreground">Proximity (40%)</span>
              <p className="font-bold text-foreground">
                {Math.round(recommendation.scoreBreakdown.proximityScore * 100)} / 100
              </p>
            </div>
            <div className="rounded-md border border-border/60 bg-muted/20 p-2">
              <span className="text-[11px] text-muted-foreground">
                Category Need (35%)
              </span>
              <p className="font-bold text-foreground">
                {Math.round(recommendation.scoreBreakdown.categoryNeedScore * 100)} / 100
              </p>
            </div>
            <div className="rounded-md border border-border/60 bg-muted/20 p-2">
              <span className="text-[11px] text-muted-foreground">
                Expiry Urgency (25%)
              </span>
              <p className="font-bold text-foreground">
                {Math.round(recommendation.scoreBreakdown.urgencyScore * 100)} / 100
              </p>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground pt-1">
            Donation location: {recommendation.address}
          </p>
        </div>
      )}
    </div>
  );
}
