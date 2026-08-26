"use client";

import React from "react";
import {
  IconMenu2,
  IconLogout,
  IconUser,
  IconShieldLock,
  IconBuildingCommunity,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";

interface HeaderProps {
  onToggleMobileMenu?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Header({
  onToggleMobileMenu,
  isCollapsed = false,
  onToggleCollapse,
}: HeaderProps): React.JSX.Element {
  const { user, profile, ngo, logout, isPlatformAdmin, isNgoUser } = useAuth();

  const getPortalBadge = () => {
    if (isPlatformAdmin) {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
          <IconShieldLock size={12} aria-hidden />
          PLATFORM ADMIN
        </span>
      );
    }
    if (isNgoUser && ngo?.verification_status === "VERIFIED") {
      return (
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
          <IconBuildingCommunity size={12} aria-hidden />
          {ngo.name} ({ngo.role === "NGO_ADMIN" ? "ADMIN" : "MEMBER"})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
        <IconUser size={12} aria-hidden />
        COMMUNITY MEMBER
      </span>
    );
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-card/95 px-4 sm:px-6 backdrop-blur-sm">
      <div className="flex items-center gap-3">
        {/* Mobile menu toggle */}
        {onToggleMobileMenu ? (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden focus-visible:outline-2 focus-visible:outline-ring"
            aria-label="Open navigation menu"
          >
            <IconMenu2 size={20} aria-hidden />
          </button>
        ) : null}

        {/* Desktop sidebar collapse toggle */}
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <IconChevronRight size={18} /> : <IconChevronLeft size={18} />}
          </button>
        ) : null}

        <div className="flex items-center gap-2.5">
          <span className="font-heading text-base font-bold tracking-tight text-foreground sm:text-lg">
            ResourceBridge
          </span>
          <div className="hidden sm:block">{getPortalBadge()}</div>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
            {(profile?.full_name || user?.email || "U").charAt(0).toUpperCase()}
          </div>
          <div className="hidden md:flex flex-col text-left">
            <span className="font-medium text-foreground text-xs leading-none truncate max-w-[140px]">
              {profile?.full_name || "User"}
            </span>
            <span className="text-[10px] text-muted-foreground leading-tight truncate max-w-[140px]">
              {user?.email}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => logout()}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring"
          title="Sign out of your session"
        >
          <IconLogout size={14} aria-hidden />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </header>
  );
}
