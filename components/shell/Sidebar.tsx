"use client";

import React from "react";
import Link from "next/link";
import {
  IconBuildingCommunity,
  IconHeartHandshake,
  IconShieldLock,
  IconX,
  IconPlus,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { SidebarNav } from "./SidebarNav";

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  isMobileOpen,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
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

  const portalHref = isPlatformAdmin ? "/admin" : isNgoUser ? "/ngo" : "/dashboard";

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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-border bg-card transition-all duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isMobileOpen ? "translate-x-0 shadow-xl" : "-translate-x-full"
        } ${isCollapsed ? "w-64 lg:w-[72px]" : "w-64 lg:w-64"}`}
        aria-label="Application sidebar"
      >
        {/* Brand / Organization Header */}
        <div
          className={`flex h-16 items-center border-b border-border transition-all duration-300 ${
            isCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {isCollapsed ? (
            <div className="flex items-center gap-1.5">
              <Link
                href={portalHref}
                title={`ResourceBridge — ${getPortalName()}`}
                className="flex h-8 w-8 items-center justify-center rounded-md bg-muted/60 hover:opacity-90 transition-opacity"
                onClick={onCloseMobile}
              >
                {getIcon()}
              </Link>
              {onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="hidden lg:flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  title="Expand sidebar"
                  aria-label="Expand sidebar"
                >
                  <IconChevronRight size={14} aria-hidden />
                </button>
              )}
            </div>
          ) : (
            <>
              <Link
                href={portalHref}
                className="flex items-center gap-2.5 font-heading text-sm font-bold tracking-tight text-foreground hover:opacity-90 transition-opacity min-w-0"
                onClick={onCloseMobile}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted/60">
                  {getIcon()}
                </div>
                <div className="flex flex-col text-left overflow-hidden">
                  <span className="leading-tight text-sm font-bold text-foreground truncate">
                    ResourceBridge
                  </span>
                  <span className="text-[10px] font-medium text-muted-foreground truncate max-w-[125px]">
                    {getPortalName()}
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-1">
                {onToggleCollapse && (
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    title="Collapse sidebar"
                    aria-label="Collapse sidebar"
                  >
                    <IconChevronLeft size={16} aria-hidden />
                  </button>
                )}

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
            </>
          )}
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto py-3 overflow-x-hidden">
          <SidebarNav
            authData={data ?? null}
            isCollapsed={isCollapsed}
            onNavigate={onCloseMobile}
          />
        </div>

        {/* General User Callout: Register an NGO */}
        {isGeneralUser ? (
          <div
            className={`border-t border-border bg-muted/20 ${isCollapsed ? "p-2" : "p-3"}`}
          >
            {isCollapsed ? (
              <Link
                href="/ngo-onboarding"
                onClick={onCloseMobile}
                title="Onboard NGO"
                aria-label="Onboard NGO"
                className="flex h-9 w-9 mx-auto items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs"
              >
                <IconPlus size={16} />
              </Link>
            ) : (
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
            )}
          </div>
        ) : null}

        {/* Footer info removed */}
      </aside>
    </>
  );
}
