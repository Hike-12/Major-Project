"use client";

import React, { useState } from "react";
import {
  IconBuildingCommunity,
  IconBoxSeam,
  IconLogout,
  IconShieldCheck,
  IconUser,
  IconUserHeart,
  IconUsers,
  IconClipboardCheck,
  IconUsersGroup,
  IconWorld,
} from "@tabler/icons-react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { NgoMembersView } from "@/features/members/components/NgoMembersView";
import { BeneficiaryListView } from "@/features/beneficiaries/components/BeneficiaryListView";
import { NgoVolunteerApplicationsView } from "@/features/volunteers/components/NgoVolunteerApplicationsView";
import { NgoGroupApplicationsView } from "@/features/volunteers/components/NgoGroupApplicationsView";
import { NgoAvailableDonationsView } from "@/features/donations/components/NgoAvailableDonationsView";
import { NgoDrivesView } from "@/features/drives/components/NgoDrivesView";

export function NgoWorkspaceDashboard(): React.JSX.Element {
  const { user, ngo, logout } = useAuth();
  const searchParams = useSearchParams();
  const [internalTab, setInternalTab] = useState<
    | "beneficiaries"
    | "members"
    | "volunteers"
    | "group-volunteers"
    | "donations"
    | "drives"
    | null
  >(null);

  const tabParam = searchParams.get("tab");
  const activeTab =
    internalTab ??
    (tabParam === "members"
      ? "members"
      : tabParam === "volunteers"
        ? "volunteers"
        : tabParam === "group-volunteers"
          ? "group-volunteers"
          : tabParam === "donations"
            ? "donations"
            : tabParam === "drives"
              ? "drives"
              : "beneficiaries");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Top NGO Navigation */}
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-foreground text-background">
              <IconBuildingCommunity size={20} aria-hidden />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading text-base font-bold tracking-tight text-foreground">
                  {ngo?.name || "NGO Workspace"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  <IconShieldCheck size={12} aria-hidden />
                  VERIFIED
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
              <IconUser size={14} aria-hidden />
              <span>{user?.email}</span>
              <span className="rounded-sm bg-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                {ngo?.role || "MEMBER"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring"
            >
              <IconLogout size={14} aria-hidden />
              Log out
            </button>
          </div>
        </div>
      </header>

      {/* Main NGO Workspace Container */}
      <main className="mx-auto flex max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 mb-6 border-b border-border">
          <button
            type="button"
            onClick={() => setInternalTab("beneficiaries")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeTab === "beneficiaries"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconUserHeart size={18} />
            <span>Beneficiaries</span>
          </button>

          <button
            type="button"
            onClick={() => setInternalTab("drives")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeTab === "drives"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconWorld size={18} />
            <span>Drives</span>
          </button>

          {ngo?.role === "NGO_ADMIN" ? (
            <button
              type="button"
              onClick={() => setInternalTab("volunteers")}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                activeTab === "volunteers"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <IconClipboardCheck size={18} />
              <span>Volunteer Applications</span>
            </button>
          ) : null}

          {ngo?.role === "NGO_ADMIN" ? (
            <button
              type="button"
              onClick={() => setInternalTab("group-volunteers")}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                activeTab === "group-volunteers"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <IconUsersGroup size={18} />
              <span>Group Applications</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setInternalTab("donations")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeTab === "donations"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconBoxSeam size={18} />
            <span>Available Donations</span>
          </button>

          <button
            type="button"
            onClick={() => setInternalTab("members")}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              activeTab === "members"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconUsers size={18} />
            <span>Team &amp; Members</span>
          </button>
        </div>

        {/* Tab Views */}
        <div className="rounded-md border border-border bg-card p-6 sm:p-8 shadow-sm">
          {activeTab === "beneficiaries" ? (
            <BeneficiaryListView />
          ) : activeTab === "members" ? (
            <NgoMembersView />
          ) : activeTab === "drives" ? (
            <NgoDrivesView />
          ) : activeTab === "donations" ? (
            <NgoAvailableDonationsView />
          ) : activeTab === "group-volunteers" ? (
            <NgoGroupApplicationsView />
          ) : (
            <NgoVolunteerApplicationsView />
          )}
        </div>
      </main>
    </div>
  );
}
