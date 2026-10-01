"use client";

import React, { useState } from "react";
import {
  IconUsers,
  IconWifi,
  IconWifiOff,
  IconLoader,
  IconAlertCircle,
  IconRefresh,
  IconCalendarEvent,
} from "@tabler/icons-react";
import { useNgoMemberAvailability } from "../hooks/useNgoMemberAvailability";
import { MemberStatusBadge, OnlineStatusPill } from "./MemberStatusBadge";
import type {
  AvailabilityFilter,
  MemberAvailabilityItem,
} from "../types/availability.types";

// ── Summary Cards ──────────────────────────────────────────────────────────────

interface SummaryCard {
  label: string;
  value: number;
  colorClass: string;
}

function SummaryCardGrid({ cards }: { cards: SummaryCard[] }): React.JSX.Element {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-lg border border-border bg-card p-4 shadow-2xs text-center"
        >
          <p className={`text-2xl font-bold ${card.colorClass}`}>{card.value}</p>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium">{card.label}</p>
        </div>
      ))}
    </div>
  );
}

// ── Filter Tabs ─────────────────────────────────────────────────────────────────

const FILTERS: { value: AvailabilityFilter; label: string }[] = [
  { value: "all", label: "All Members" },
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
  { value: "available", label: "Available" },
  { value: "assigned_working", label: "Assigned / Working" },
];

// ── Member Row ─────────────────────────────────────────────────────────────────

function MemberRow({ member }: { member: MemberAvailabilityItem }): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const hasSkills = member.skills.length > 0;
  const hasInterests = member.interests.length > 0;
  const hasExtra = member.activeAssignment || hasSkills || hasInterests;

  return (
    <div className="hover:bg-muted/20 transition-colors">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Avatar + Name */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted font-semibold text-sm text-foreground relative">
            {member.fullName.charAt(0).toUpperCase()}
            {/* Online dot indicator */}
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${
                member.isOnline ? "bg-emerald-500" : "bg-muted-foreground/40"
              }`}
              title={member.isOnline ? "Online" : "Offline"}
              aria-hidden
            />
          </div>
          <div className="min-w-0">
            <span className="font-heading text-sm font-semibold text-foreground block truncate">
              {member.fullName}
            </span>
            <span className="text-xs text-muted-foreground block truncate">
              {member.email}
            </span>
          </div>
        </div>

        {/* Right: Badges */}
        <div className="flex flex-wrap items-center gap-2 pl-13 sm:pl-0 shrink-0">
          {/* Role */}
          <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide bg-muted text-muted-foreground border border-border">
            {member.role === "NGO_ADMIN"
              ? "Admin"
              : member.role === "VOLUNTEER"
                ? "Volunteer"
                : "Member"}
          </span>

          {/* Online status */}
          <OnlineStatusPill isOnline={member.isOnline} />

          {/* Working status */}
          <MemberStatusBadge
            isOnline={member.isOnline}
            workingStatus={member.workingStatus}
          />

          {/* Expand button if there is extra detail */}
          {hasExtra && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-border px-2 text-xs font-semibold text-primary hover:bg-primary/5"
              aria-expanded={expanded}
            >
              {expanded ? "Hide details" : "View details"}
            </button>
          )}
        </div>
      </div>

      {/* Expanded detail panel */}
      {expanded && hasExtra && (
        <div className="px-4 pb-4 space-y-3 border-t border-border/60 pt-3">
          {member.activeAssignment && (
            <div className="flex items-start gap-2 text-xs">
              <IconCalendarEvent
                size={14}
                className="text-primary shrink-0 mt-0.5"
                aria-hidden
              />
              <div>
                <p className="font-semibold text-foreground">Active Assignment</p>
                <p className="text-muted-foreground">
                  {member.activeAssignment.driveTitle}
                </p>
                <p className="text-muted-foreground">
                  Event date:{" "}
                  {new Date(member.activeAssignment.eventDate).toLocaleDateString()}
                  {" · "}
                  Drive status: {member.activeAssignment.driveStatus}
                </p>
              </div>
            </div>
          )}

          {hasSkills && (
            <div className="text-xs">
              <p className="font-semibold text-foreground mb-1">Skills</p>
              <div className="flex flex-wrap gap-1">
                {member.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-sm bg-primary/10 text-primary px-1.5 py-0.5 text-[11px] font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {hasInterests && (
            <div className="text-xs">
              <p className="font-semibold text-foreground mb-1">Interests</p>
              <div className="flex flex-wrap gap-1">
                {member.interests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-sm bg-muted text-muted-foreground px-1.5 py-0.5 text-[11px] font-medium"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────────────────────

/**
 * NGO Admin availability dashboard.
 * Shows summary cards + filterable member list.
 * Refreshes every 30 seconds via the hook's polling config.
 */
export function MemberAvailabilityDashboard(): React.JSX.Element {
  const [filter, setFilter] = useState<AvailabilityFilter>("all");
  const { data, isLoading, isError, error, refetch, isFetching } =
    useNgoMemberAvailability();

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <IconLoader size={28} className="animate-spin text-primary mb-3" />
        <p className="text-sm text-muted-foreground">Loading member availability...</p>
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (isError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive"
      >
        <IconAlertCircle size={20} className="shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Unable to load member availability</p>
          <p className="text-xs mt-0.5">
            {error instanceof Error ? error.message : "Network error"}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-2 text-xs font-semibold underline hover:opacity-80"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const members = data?.members ?? [];
  const summary = data?.summary ?? {
    totalMembers: 0,
    onlineMembers: 0,
    availableMembers: 0,
    workingMembers: 0,
  };

  // ── Filter logic ───────────────────────────────────────────────────────────
  const filtered = members.filter((m) => {
    if (filter === "online") return m.isOnline;
    if (filter === "offline") return !m.isOnline;
    if (filter === "available") return m.workingStatus === "AVAILABLE";
    if (filter === "assigned_working")
      return m.workingStatus === "ASSIGNED" || m.workingStatus === "WORKING";
    return true; // "all"
  });

  const summaryCards: SummaryCard[] = [
    {
      label: "Total Members",
      value: summary.totalMembers,
      colorClass: "text-foreground",
    },
    {
      label: "Online",
      value: summary.onlineMembers,
      colorClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Available",
      value: summary.availableMembers,
      colorClass: "text-emerald-700 dark:text-emerald-300",
    },
    {
      label: "Active on Tasks",
      value: summary.workingMembers,
      colorClass: "text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/80 pb-5">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2">
            <IconUsers size={22} className="text-primary" aria-hidden />
            Member Availability
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Live availability status for {data?.ngo.name ?? "your NGO"} members. Refreshes
            every 30 seconds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50 self-start sm:self-auto"
          aria-label="Refresh availability data"
        >
          <IconRefresh
            size={14}
            className={isFetching ? "animate-spin" : ""}
            aria-hidden
          />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <SummaryCardGrid cards={summaryCards} />

      {/* Filter Tabs */}
      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Filter members by availability"
      >
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.value
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
            }`}
          >
            {f.label}
            {f.value === "online" && (
              <span className="ml-1.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 text-[10px]">
                {summary.onlineMembers}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Member List */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            {filter === "online" ? (
              <IconWifiOff size={32} className="text-muted-foreground mb-3" aria-hidden />
            ) : (
              <IconWifi size={32} className="text-muted-foreground mb-3" aria-hidden />
            )}
            <p className="text-sm font-medium text-foreground">
              No members match this filter
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {filter === "online"
                ? "No members are currently online."
                : filter === "offline"
                  ? "All members are currently online."
                  : filter === "available"
                    ? "No members are available (online with no active assignment)."
                    : filter === "assigned_working"
                      ? "No members are currently assigned to or working on a task."
                      : "This NGO has no members yet."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((member) => (
              <MemberRow key={member.userId} member={member} />
            ))}
          </div>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground text-center">
        Availability status is self-reported by each member. Working status is derived
        from registered drive assignments.
      </p>
    </div>
  );
}
