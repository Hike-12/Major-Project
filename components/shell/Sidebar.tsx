"use client";

import React from "react";
import Link from "next/link";
import {
  IconBuildingCommunity,
  IconHeartHandshake,
  IconShieldLock,
  IconX,
  IconPlus,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { SidebarNav } from "./SidebarNav";

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  isMobileOpen,
  onCloseMobile,
}: SidebarProps): React.JSX.Element {
  const { data, isPlatformAdmin, isNgoUser, isGeneralUser } = useAuth();

  const getIcon = () => {
    if (isPlatformAdmin) return <IconShieldLock size={20} className="text-amber-500" />;
    if (isNgoUser) return <IconBuildingCommunity size={20} className="text-primary" />;
    return <IconHeartHandshake size={20} className="text-primary" />;
  };

  const getPortalName = () => {
    if (isPlatformAdmin) return "Platform Admin";
    if (isNgoUser) return data?.ngo?.name || "NGO Workspace";
    return "Community Hub";
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen ? (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card transition-transform duration-200 lg:static lg:translate-x-0 ${
          isMobileOpen ? "translate-x-0 shadow-xl" : "-translate-x-full"
        }`}
        aria-label="Application sidebar"
      >
        {/* Brand / Organization Header */}
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link
            href={isPlatformAdmin ? "/admin" : isNgoUser ? "/ngo" : "/dashboard"}
            className="flex items-center gap-2.5 font-heading text-sm font-bold tracking-tight text-foreground hover:opacity-90 transition-opacity"
            onClick={onCloseMobile}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted/60">
              {getIcon()}
            </div>
            <div className="flex flex-col text-left">
              <span className="leading-tight text-sm font-bold text-foreground">
                ResourceBridge
              </span>
              <span className="text-[10px] font-medium text-muted-foreground truncate max-w-[130px]">
                {getPortalName()}
              </span>
            </div>
          </Link>

          {onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
              aria-label="Close navigation sidebar"
            >
              <IconX size={18} aria-hidden />
            </button>
          ) : null}
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto py-3">
          <SidebarNav authData={data ?? null} onNavigate={onCloseMobile} />
        </div>

        {/* General User Callout: Register an NGO */}
        {isGeneralUser ? (
          <div className="p-3 border-t border-border bg-muted/20">
            <div className="rounded-md border border-border/80 bg-card p-3 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <IconBuildingCommunity size={16} className="text-primary" />
                <span>Lead an NGO?</span>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground leading-tight">
                Register your organization to manage relief and beneficiaries.
              </p>
              <Link
                href="/ngo-onboarding"
                onClick={onCloseMobile}
                className="mt-2.5 inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <IconPlus size={13} />
                <span>Onboard NGO</span>
              </Link>
            </div>
          </div>
        ) : null}

        {/* Footer info */}
        <div className="border-t border-border px-4 py-3 text-[11px] text-muted-foreground/80 flex items-center justify-between">
          <span>ResourceBridge Foundation</span>
          <span className="text-[10px] font-mono">v1.0</span>
        </div>
      </aside>
    </>
  );
}
