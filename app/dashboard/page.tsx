"use client";

import React from "react";
import Link from "next/link";
import {
  IconUser,
  IconHeartHandshake,
  IconCoin,
  IconBuildingCommunity,
  IconShieldCheck,
  IconArrowRight,
  IconClock,
  IconInfoCircle,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { AvailabilityToggle } from "@/features/availability";
import { MemberAssignmentsView } from "@/features/assignments";

export default function DashboardPage(): React.JSX.Element {
  const { profile, ngo, isPlatformAdmin, isNgoUser } = useAuth();
  const stats = useQuery({
    queryKey: ["volunteer-drive-stats"],
    queryFn: async (): Promise<{
      activeDrives: number;
      drivesParticipated: number;
      totalVolunteerHours: number;
      communitiesServed: number;
    }> => {
      const response = await fetch("/api/volunteer/drives/stats");
      if (!response.ok) throw new Error("Volunteer stats unavailable.");
      const payload = (await response.json()) as {
        data: {
          activeDrives: number;
          drivesParticipated: number;
          totalVolunteerHours: number;
          communitiesServed: number;
        };
      };
      return payload.data;
    },
  });

  return (
    <div className="space-y-6">
      {/* Welcome Header Banner */}
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary mb-2">
              <IconUser size={14} />
              <span>COMMUNITY MEMBER</span>
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {profile?.full_name || "Community Member"}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Your unified ResourceBridge identity for community relief, volunteering, and
              organization coordination.
            </p>
          </div>

          {isNgoUser && ngo ? (
            <Link
              href="/ngo"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors self-start sm:self-auto shadow-xs"
            >
              <IconBuildingCommunity size={16} />
              <span>Go to {ngo.name} Workspace</span>
              <IconArrowRight size={14} />
            </Link>
          ) : isPlatformAdmin ? (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors self-start sm:self-auto shadow-xs"
            >
              <IconShieldCheck size={16} />
              <span>Platform Admin Portal</span>
              <IconArrowRight size={14} />
            </Link>
          ) : (
            <Link
              href="/dashboard/profile"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors self-start sm:self-auto shadow-xs"
            >
              <IconUser size={16} />
              <span>Manage Profile &amp; Account</span>
              <IconArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>

      {/* Availability Toggle — for NGO members only */}
      {ngo?.role === "NGO_MEMBER" && (
        <div className="space-y-4 mb-2">
          <AvailabilityToggle />
          <MemberAssignmentsView />
        </div>
      )}

      {/* Activity & Participation Overview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* Volunteering Card */}
        <div
          id="volunteering"
          className="rounded-xl border border-border bg-card p-6 shadow-2xs flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <IconHeartHandshake size={22} aria-hidden />
              </div>
              <span className="rounded-sm bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground uppercase">
                Multi-NGO
              </span>
            </div>
            <h3 className="font-heading text-base font-bold text-foreground mt-4">
              Volunteer Activity
            </h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              You can participate and volunteer across multiple relief initiatives and
              community events.
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-border/80 flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <IconClock size={14} />
              <span>Active drives: {stats.data?.activeDrives ?? 0}</span>
            </span>
            <span className="text-[11px] font-medium text-primary">Ready to enroll</span>
          </div>
        </div>

        {/* Donations Card */}
        <div
          id="donations"
          className="rounded-xl border border-border bg-card p-6 shadow-2xs flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <IconCoin size={22} aria-hidden />
              </div>
              <span className="rounded-sm bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground uppercase">
                Impact
              </span>
            </div>
            <h3 className="font-heading text-base font-bold text-foreground mt-4">
              Donation History
            </h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              Track your essential food, supply, and monetary contributions to verified
              humanitarian organizations.
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-border/80 flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <IconShieldCheck size={14} />
              <span>Drives participated: {stats.data?.drivesParticipated ?? 0}</span>
            </span>
            <Link
              href="/dashboard/donations"
              className="text-[11px] font-medium text-primary hover:underline"
            >
              Create donation
            </Link>
          </div>
        </div>

        {/* NGO Affiliation Card */}
        <div
          id="profile"
          className="rounded-xl border border-border bg-card p-6 shadow-2xs flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <IconBuildingCommunity size={22} aria-hidden />
              </div>
              <span className="rounded-sm bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground uppercase">
                Membership
              </span>
            </div>
            <h3 className="font-heading text-base font-bold text-foreground mt-4">
              Formal Organization
            </h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {ngo
                ? `You are an active ${ngo.role === "NGO_ADMIN" ? "Admin" : "Member"} of ${ngo.name}.`
                : "A person can hold formal membership in at most one verified NGO at a time."}
            </p>
          </div>
          <div className="mt-6 pt-4 border-t border-border/80 flex items-center justify-between text-xs">
            {ngo ? (
              <>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 truncate max-w-[140px]">
                  {ngo.name}
                </span>
                <Link href="/ngo" className="text-primary font-medium hover:underline">
                  View Workspace &rarr;
                </Link>
              </>
            ) : (
              <>
                <span className="text-muted-foreground">No NGO affiliated</span>
                <Link
                  href="/volunteer-onboarding"
                  className="text-primary font-medium hover:underline"
                >
                  Browse NGOs &rarr;
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Identity Architecture Info Banner */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 sm:p-5 flex items-start gap-3.5 text-xs text-foreground">
        <IconInfoCircle size={20} className="text-primary shrink-0 mt-0.5" aria-hidden />
        <div className="space-y-1">
          <p className="font-semibold">Unified Account Model</p>
          <p className="text-muted-foreground leading-relaxed">
            Your single account provides access to volunteering and giving across any
            verified NGO on ResourceBridge. If you lead a humanitarian organization, you
            can register and onboard your NGO at any time.
          </p>
        </div>
      </div>
    </div>
  );
}
