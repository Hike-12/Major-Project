"use client";

import React from "react";
import { IconShieldLock, IconLogout, IconUser } from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";

export function AdminHeader(): React.JSX.Element {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-border bg-card px-6 py-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-foreground text-background">
            <IconShieldLock size={20} aria-hidden />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading text-base font-bold tracking-tight text-foreground">
                ResourceBridge
              </span>
              <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                PLATFORM ADMIN
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <IconUser size={14} aria-hidden />
            <span>{user?.email || "admin@resourcebridge.org"}</span>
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
  );
}
