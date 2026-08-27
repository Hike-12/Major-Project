"use client";

import React from "react";
import Link from "next/link";
import {
  IconMail,
  IconShield,
  IconBuildingCommunity,
  IconLogout,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { PersonalDetailsCard } from "./profile/PersonalDetailsCard";
import { PasswordChangeCard } from "./profile/PasswordChangeCard";

export function ProfileAccountView(): React.JSX.Element {
  const { profile, user, ngo, isNgoUser, isPlatformAdmin, logout } = useAuth();

  const initials = (profile?.full_name || user?.email || "U")
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const roleLabel = isPlatformAdmin
    ? "Platform Admin"
    : isNgoUser
      ? `${ngo?.role === "NGO_ADMIN" ? "NGO Admin" : "NGO Member"} (${ngo?.name})`
      : "Community Member";

  return (
    <div className="space-y-6 pb-12">
      {/* Profile Header Banner */}
      <div className="rounded-xl border border-border bg-card p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold font-heading text-xl shadow-inner">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl sm:text-2xl font-bold text-foreground truncate">
                {profile?.full_name || "Community Member"}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                <IconShield size={13} />
                <span>{roleLabel}</span>
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1.5">
              <IconMail size={14} />
              <span>{user?.email}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-colors self-start sm:self-auto"
          >
            <IconLogout size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Personal Details Form with Key for auto-reset */}
        <PersonalDetailsCard
          key={profile?.full_name || "empty"}
          initialFullName={profile?.full_name || ""}
          email={user?.email}
        />

        {/* Security & Password Form */}
        <PasswordChangeCard />

        {/* Organization Affiliation Card */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs md:col-span-2">
          <div className="flex items-center gap-2.5 border-b border-border pb-3 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              <IconBuildingCommunity size={18} />
            </div>
            <div>
              <h2 className="font-heading text-sm font-bold text-foreground">
                Organization &amp; Affiliation
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Your organizational membership context across the platform.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted/20 p-4">
            {ngo ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-heading text-sm font-bold text-foreground">
                      {ngo.name}
                    </span>
                    <span className="rounded-sm bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 uppercase">
                      {ngo.role === "NGO_ADMIN" ? "Admin" : "Member"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Status:{" "}
                    <strong className="text-foreground">{ngo.verification_status}</strong>
                  </p>
                </div>
                <Link
                  href="/ngo"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors self-start sm:self-auto"
                >
                  <span>Open NGO Workspace</span>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-heading text-sm font-semibold text-foreground">
                    Community Member
                  </span>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    You can participate in volunteer drives and donate items across all
                    verified NGOs.
                  </p>
                </div>
                <Link
                  href="/drives"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-border px-4 text-sm font-semibold text-foreground hover:bg-muted transition-colors self-start sm:self-auto"
                >
                  <span>Explore Drives</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
