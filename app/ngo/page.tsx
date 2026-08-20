"use client";

import React from "react";
import {
  IconBuildingCommunity,
  IconLogout,
  IconCheck,
  IconShieldCheck,
  IconUser,
} from "@tabler/icons-react";
import { useAuth } from "@/lib/auth/use-auth";

export default function NgoDashboardShell(): React.JSX.Element {
  const { user, profile, ngo, logout } = useAuth();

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

      {/* Main NGO Content */}
      <main className="mx-auto flex max-w-7xl flex-1 flex-col px-6 py-10 w-full">
        <div className="rounded-md border border-border bg-card p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
              <IconCheck size={22} aria-hidden />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold text-foreground">
                Verified NGO Application Hub
              </h1>
              <p className="text-xs text-muted-foreground">
                Organization: {ngo?.name} • User: {profile?.full_name || user?.email} ({ngo?.role})
              </p>
            </div>
          </div>

          <div className="rounded-md border border-border/80 bg-muted/40 p-4 text-xs text-muted-foreground leading-relaxed">
            <p>
              Your organization is verified and active. The NGO food logistics and coordination features will be accessible directly from this portal.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
