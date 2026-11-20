"use client";

import React from "react";
import Link from "next/link";
import {
  IconBuildingCommunity,
  IconShieldCheck,
  IconPhone,
  IconMail,
  IconMapPin,
  IconChartBar,
  IconWifi,
} from "@tabler/icons-react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { NgoMembersView } from "@/features/members/components/NgoMembersView";
import { BeneficiaryListView } from "@/features/beneficiaries/components/BeneficiaryListView";
import { NgoVolunteerApplicationsView } from "@/features/volunteers/components/NgoVolunteerApplicationsView";
import { NgoGroupApplicationsView } from "@/features/volunteers/components/NgoGroupApplicationsView";
import { NgoAvailableDonationsView } from "@/features/donations/components/NgoAvailableDonationsView";
import { UrgentFoodAlertBanner } from "@/features/donations/components/UrgentFoodAlertBanner";
import { NgoDrivesView } from "@/features/drives/components/NgoDrivesView";
import { GeospatialIntelligenceView } from "@/features/maps";
import { NgoAnalyticsDashboard } from "@/features/analytics";
import { AnomalyAlertBanner } from "@/features/intelligence";
import { MemberAvailabilityDashboard, AvailabilityToggle } from "@/features/availability";
import { MemberAssignmentsView } from "@/features/assignments";

interface NgoOverviewDashboardProps {
  ngo: NonNullable<ReturnType<typeof useAuth>["ngo"]>;
}

function NgoOverviewDashboard({ ngo }: NgoOverviewDashboardProps): React.JSX.Element {
  return (
    <div className="space-y-6">
      <UrgentFoodAlertBanner isAdmin={ngo.role === "NGO_ADMIN"} />
      <AnomalyAlertBanner ngoId={ngo.id} />

      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Workspace Overview
          </h2>
          <p className="text-xs text-muted-foreground mt-1 max-w-lg">
            Monitor your organization profile, active integrations, and platform
            verification status.
          </p>
        </div>

        {/* Member Availability Toggle - Top right for non-admin members */}
        {ngo.role === "NGO_MEMBER" && (
          <div className="w-full lg:w-auto lg:min-w-[340px] shrink-0">
            <AvailabilityToggle />
          </div>
        )}
      </div>

      {/* Active Assignments - Only for non-admin members inside the workspace */}
      {ngo.role === "NGO_MEMBER" && (
        <div className="space-y-4">
          <MemberAssignmentsView />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="rounded-lg border border-border bg-card p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <IconBuildingCommunity size={18} className="text-primary" />
            <span>Organization Profile</span>
          </h3>
          <div className="text-xs space-y-2 text-muted-foreground">
            <p className="font-semibold text-foreground text-sm">{ngo.name}</p>
            {ngo.description && <p className="leading-relaxed">{ngo.description}</p>}
            <div className="pt-3 space-y-1.5 border-t border-border/40 mt-3">
              {ngo.email && (
                <p className="flex items-center gap-2">
                  <IconMail size={14} className="text-muted-foreground" />
                  <span className="font-medium text-foreground">Email:</span> {ngo.email}
                </p>
              )}
              {ngo.phone && (
                <p className="flex items-center gap-2">
                  <IconPhone size={14} className="text-muted-foreground" />
                  <span className="font-medium text-foreground">Phone:</span> {ngo.phone}
                </p>
              )}
              {ngo.address && (
                <p className="flex items-center gap-2 leading-tight">
                  <IconMapPin size={14} className="text-muted-foreground shrink-0" />
                  <span className="font-medium text-foreground shrink-0">
                    Address:
                  </span>{" "}
                  {ngo.address}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Access Rights Card */}
        <div className="rounded-lg border border-border bg-card p-5 shadow-2xs space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <IconShieldCheck size={18} className="text-primary" />
              <span>Verification &amp; Access Control</span>
            </h3>
            <div className="text-xs space-y-2 text-muted-foreground leading-relaxed">
              <p>
                Your organization is fully{" "}
                <strong className="text-primary font-semibold">VERIFIED</strong> by
                Platform Administration.
              </p>
              <p>
                Your personal membership role is:{" "}
                <strong className="text-foreground font-semibold">{ngo.role}</strong>.
              </p>
              {ngo.role === "NGO_ADMIN" ? (
                <p>
                  As an <strong>NGO Admin</strong>, you have access to review volunteering
                  applications, group relief applications, invite team members, and modify
                  organization settings.
                </p>
              ) : (
                <p>
                  As an <strong>NGO Member</strong>, you can view the registry, coordinate
                  active drives, and manage beneficiary listings. Administrative tasks
                  like settings and applications require Admin role.
                </p>
              )}
            </div>
          </div>
          <div className="pt-3 border-t border-border/40 text-[11px] text-muted-foreground">
            Role level:{" "}
            <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-foreground font-semibold">
              {ngo.role}
            </span>
          </div>
        </div>
      </div>

      {/* Portal Operations Quick Links */}
      <div className="rounded-lg border border-border bg-card p-5 shadow-2xs space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Workspace Operations</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Link
            href="/ngo?tab=analytics"
            className="flex flex-col justify-between p-4 rounded-md border border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors text-xs"
          >
            <div>
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <IconChartBar size={14} className="text-primary" />
                <span>Operational Analytics</span>
              </p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                Track intake throughput, inventory depletion forecasts, and AI executive
                summaries.
              </p>
            </div>
            <span className="text-[10px] text-primary font-semibold mt-3 inline-block">
              View Analytics &rarr;
            </span>
          </Link>

          <Link
            href="/ngo?tab=map"
            className="flex flex-col justify-between p-4 rounded-md border border-border/80 bg-muted/10 hover:bg-muted/30 transition-colors text-xs"
          >
            <div>
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <IconMapPin size={14} className="text-primary" />
                <span>Geospatial Map</span>
              </p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                Visualize nearby donations, beneficiary need, and local relief operations.
              </p>
            </div>
            <span className="text-[10px] text-primary font-semibold mt-3 inline-block">
              Open Map &rarr;
            </span>
          </Link>

          <Link
            href="/ngo?tab=beneficiaries"
            className="flex flex-col justify-between p-4 rounded-md border border-border/80 bg-muted/10 hover:bg-muted/30 transition-colors text-xs"
          >
            <div>
              <p className="font-semibold text-foreground">Beneficiary Registry</p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                Register recipients, manage demographic criteria, and audit listings.
              </p>
            </div>
            <span className="text-[10px] text-primary font-semibold mt-3 inline-block">
              Manage Registry &rarr;
            </span>
          </Link>

          {ngo.role === "NGO_ADMIN" && (
            <Link
              href="/ngo?tab=drives"
              className="flex flex-col justify-between p-4 rounded-md border border-border/80 bg-muted/10 hover:bg-muted/30 transition-colors text-xs"
            >
              <div>
                <p className="font-semibold text-foreground">Relief Drives</p>
                <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                  Create new food and supply distribution events and track attendance.
                </p>
              </div>
              <span className="text-[10px] text-primary font-semibold mt-3 inline-block">
                Coordinate Drives &rarr;
              </span>
            </Link>
          )}

          {ngo.role === "NGO_ADMIN" && (
            <Link
              href="/ngo?tab=availability"
              className="flex flex-col justify-between p-4 rounded-md border border-emerald-200/60 bg-emerald-50/40 hover:bg-emerald-50/80 dark:border-emerald-800/40 dark:bg-emerald-900/10 dark:hover:bg-emerald-900/20 transition-colors text-xs"
            >
              <div>
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <IconWifi
                    size={14}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                  <span>Member Availability</span>
                </p>
                <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                  See who is online and available for task and drive assignments.
                </p>
              </div>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold mt-3 inline-block">
                View Availability &rarr;
              </span>
            </Link>
          )}

          <Link
            href="/ngo?tab=donations"
            className="flex flex-col justify-between p-4 rounded-md border border-border/80 bg-muted/10 hover:bg-muted/30 transition-colors text-xs"
          >
            <div>
              <p className="font-semibold text-foreground">Donations Pool</p>
              <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                Allocate incoming food items, supplies, and packages to needy families.
              </p>
            </div>
            <span className="text-[10px] text-primary font-semibold mt-3 inline-block">
              Review Donations &rarr;
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function NgoWorkspaceDashboard(): React.JSX.Element {
  const { ngo } = useAuth();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const isNgoAdmin = ngo?.role === "NGO_ADMIN";

  const activeTab =
    tabParam === "map"
      ? "map"
      : tabParam === "analytics"
        ? "analytics"
        : tabParam === "members"
          ? "members"
          : tabParam === "availability" && isNgoAdmin
            ? "availability"
            : tabParam === "volunteers" && isNgoAdmin
              ? "volunteers"
              : tabParam === "group-volunteers" && isNgoAdmin
                ? "group-volunteers"
                : tabParam === "donations"
                  ? "donations"
                  : tabParam === "resources"
                    ? "resources"
                    : tabParam === "drives" && isNgoAdmin
                      ? "drives"
                      : tabParam === "beneficiaries"
                        ? "beneficiaries"
                        : "overview";

  return (
    <div className="space-y-6">
      {ngo && (
        <>
          {activeTab === "overview" ? (
            <NgoOverviewDashboard ngo={ngo} />
          ) : activeTab === "map" ? (
            <GeospatialIntelligenceView
              initialCenterLat={ngo.latitude ?? undefined}
              initialCenterLng={ngo.longitude ?? undefined}
              contextTitle={`${ngo.name} — Geospatial Intelligence`}
              contextDescription="Discover available donations within proximity, track beneficiary need distribution, and coordinate verified community partners."
            />
          ) : activeTab === "analytics" ? (
            <NgoAnalyticsDashboard ngoId={ngo.id} ngoName={ngo.name} />
          ) : activeTab === "availability" ? (
            <MemberAvailabilityDashboard />
          ) : activeTab === "beneficiaries" ? (
            <BeneficiaryListView />
          ) : activeTab === "members" ? (
            <NgoMembersView />
          ) : activeTab === "drives" ? (
            <NgoDrivesView />
          ) : activeTab === "donations" ? (
            <NgoAvailableDonationsView
              key="donations"
              isAdmin={isNgoAdmin}
              initialTab="available"
            />
          ) : activeTab === "resources" ? (
            <NgoAvailableDonationsView
              key="resources"
              isAdmin={isNgoAdmin}
              initialTab="resources"
            />
          ) : activeTab === "group-volunteers" ? (
            <NgoGroupApplicationsView />
          ) : (
            <NgoVolunteerApplicationsView />
          )}
        </>
      )}
    </div>
  );
}
