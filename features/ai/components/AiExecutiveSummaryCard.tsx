"use client";

import React from "react";
import {
  IconSparkles,
  IconCheck,
  IconAlertTriangle,
  IconArrowRight,
  IconInfoCircle,
  IconRefresh,
} from "@tabler/icons-react";
import { useAiExecutiveSummary } from "../hooks/useAiSummary";

interface AiExecutiveSummaryCardProps {
  scope: "PLATFORM" | "NGO";
  ngoId?: string;
  windowDays?: number;
}

export function AiExecutiveSummaryCard({
  scope,
  ngoId,
  windowDays = 30,
}: AiExecutiveSummaryCardProps): React.JSX.Element {
  const { data, isLoading, isError, error, refetch, isFetching } = useAiExecutiveSummary({
    scope,
    ngoId,
    windowDays,
  });

  if (isLoading) {
    return (
      <div className="rounded-xl border border-primary/20 bg-card p-5 shadow-xs space-y-4 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20" />
            <div className="h-4 w-48 bg-muted rounded-md" />
          </div>
          <div className="h-6 w-20 bg-muted rounded-full" />
        </div>
        <div className="h-12 bg-muted/60 rounded-md" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="h-20 bg-muted/40 rounded-lg" />
          <div className="h-20 bg-muted/40 rounded-lg" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-5 text-sm text-destructive flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <IconAlertTriangle size={18} className="shrink-0" />
          <span>{error?.message || "Failed to generate AI executive summary."}</span>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-semibold hover:bg-destructive/10 transition-colors"
        >
          <IconRefresh size={13} />
          Retry
        </button>
      </div>
    );
  }

  const summary = data?.summary;
  if (!summary) return <></>;

  return (
    <article
      aria-label="AI Executive Summary"
      className="rounded-xl border border-primary/30 bg-linear-to-br from-primary/5 via-card to-card p-5 shadow-xs space-y-4"
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-primary text-primary-foreground shadow-xs">
            <IconSparkles size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading text-base font-bold text-foreground">
                AI Executive Summary
              </h3>
              {summary.isFallback ? (
                <span className="rounded-full bg-muted text-muted-foreground text-[10px] font-semibold px-2 py-0.5 border border-border">
                  Baseline Mode
                </span>
              ) : (
                <span className="rounded-full bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 border border-primary/20">
                  Grounded Insights
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {summary.organizationName ? `${summary.organizationName} · ` : ""}
              {summary.timeframe}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shadow-2xs"
          title="Refresh summary"
        >
          <IconRefresh
            size={13}
            className={isFetching ? "animate-spin text-primary" : ""}
          />
          <span>{isFetching ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* Narrative Overview */}
      <div className="rounded-lg bg-card border border-border/80 p-3.5 text-xs sm:text-sm text-foreground/90 leading-relaxed shadow-2xs">
        {summary.overview}
      </div>

      {/* Two-Column Highlights and Bottlenecks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* Key Highlights */}
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/10 p-3.5 space-y-2">
          <p className="font-semibold text-emerald-800 dark:text-emerald-300 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <IconCheck size={14} className="text-emerald-600 dark:text-emerald-400" />
            Key Operational Highlights:
          </p>
          <ul className="space-y-1.5 text-muted-foreground">
            {summary.highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-emerald-600 dark:text-emerald-400 mt-0.5 font-bold">
                  •
                </span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Operational Bottlenecks or Review Points */}
        <div className="rounded-lg border border-amber-500/20 bg-amber-50/20 dark:bg-amber-950/10 p-3.5 space-y-2">
          <p className="font-semibold text-amber-800 dark:text-amber-300 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <IconAlertTriangle size={14} className="text-amber-600 dark:text-amber-400" />
            Operational Observations &amp; Bottlenecks:
          </p>
          {summary.operationalBottlenecks.length > 0 ? (
            <ul className="space-y-1.5 text-muted-foreground">
              {summary.operationalBottlenecks.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-amber-600 dark:text-amber-400 mt-0.5 font-bold">
                    •
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-[11px]">
              No active operational bottlenecks detected in the observation window.
            </p>
          )}
        </div>
      </div>

      {/* Recommended Actions */}
      <div className="rounded-lg border border-primary/20 bg-card p-3.5 space-y-2 text-xs">
        <p className="font-semibold text-foreground text-[11px] uppercase tracking-wider flex items-center gap-1.5">
          <IconArrowRight size={14} className="text-primary" />
          Recommended Next Actions (Advisory):
        </p>
        <ul className="space-y-1.5 text-muted-foreground">
          {summary.recommendedActions.map((action, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-primary mt-0.5 font-bold">→</span>
              <span className="text-foreground/90">{action}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Data Grounding & Limitations Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground border-t border-border/40">
        <span className="flex items-center gap-1">
          <IconInfoCircle size={13} className="text-primary" />
          AI-generated summary strictly grounded in verified ResourceBridge analytics.
        </span>
        {summary.limitations && summary.limitations.length > 0 && (
          <span className="italic">Note: {summary.limitations.join(" ")}</span>
        )}
      </div>
    </article>
  );
}
