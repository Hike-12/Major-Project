"use client";

import React, { useState } from "react";
import {
  IconSparkles,
  IconRefresh,
  IconChevronDown,
  IconChevronUp,
} from "@tabler/icons-react";
import { useDonationRecommendations } from "../hooks/useRecommendations";
import { RecommendationCard } from "./RecommendationCard";

interface RecommendedDonationsBannerProps {
  isAdmin: boolean;
  onClaimDonation: (donationId: string) => void;
}

export function RecommendedDonationsBanner({
  isAdmin,
  onClaimDonation,
}: RecommendedDonationsBannerProps): React.JSX.Element | null {
  const [isOpen, setIsOpen] = useState(true);
  const { data, isLoading, isError, refetch, isFetching } = useDonationRecommendations();

  if (isLoading) {
    return (
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 animate-pulse">
        <div className="flex items-center gap-2">
          <IconSparkles size={16} className="text-primary animate-spin" />
          <span className="text-xs font-semibold text-primary">
            Calculating high-relevance donation matches...
          </span>
        </div>
      </div>
    );
  }

  if (isError) {
    return null; // Gracefully degrade if recommendation service encounters an error
  }

  const recommendations = data?.recommendations || [];

  if (recommendations.length === 0) {
    return null; // Don't show clutter if 0 recommended donations
  }

  return (
    <section
      aria-label="Recommended Donations"
      className="rounded-xl border border-primary/30 bg-primary/5 p-4 sm:p-5 shadow-xs space-y-4"
    >
      {/* Banner Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary text-primary-foreground shadow-xs">
            <IconSparkles size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading text-sm font-bold text-foreground">
                Recommended for Your Organization
              </h3>
              <span className="rounded-full bg-primary/10 text-primary text-[11px] font-bold px-2 py-0.5 border border-primary/20">
                {recommendations.length} Match{recommendations.length === 1 ? "" : "es"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ranked deterministically by proximity, category inventory need, and expiry
              urgency.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            title="Refresh recommendations"
          >
            <IconRefresh size={14} className={isFetching ? "animate-spin" : ""} />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            {isOpen ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
            {isOpen ? "Collapse" : "Expand"}
          </button>
        </div>
      </div>

      {/* Recommendation Cards List */}
      {isOpen && (
        <div className="space-y-3 pt-1">
          {recommendations.map((rec) => (
            <RecommendationCard
              key={rec.donationId}
              recommendation={rec}
              isAdmin={isAdmin}
              onClaim={onClaimDonation}
            />
          ))}
        </div>
      )}
    </section>
  );
}
