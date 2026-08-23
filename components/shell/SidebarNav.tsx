"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  IconLayoutDashboard,
  IconHeartHandshake,
  IconCoin,
  IconUser,
  IconBuildingCommunity,
  IconUsers,
  IconUserHeart,
  IconSettings,
  IconShieldLock,
  IconFileCheck,
  IconHistory,
  IconBoxSeam,
  IconWorld,
} from "@tabler/icons-react";
import type { AuthMeData } from "@/features/auth/hooks/useAuth";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: string;
  exact?: boolean;
}

interface SidebarNavProps {
  authData: AuthMeData | null;
  onNavigate?: () => void;
}

export function getNavItemsForContext(authData: AuthMeData | null): {
  sectionTitle: string;
  items: NavItem[];
} {
  if (!authData) {
    return { sectionTitle: "Menu", items: [] };
  }

  // 1. Platform Admin Context
  if (authData.profile.role === "PLATFORM_ADMIN") {
    return {
      sectionTitle: "Platform Administration",
      items: [
        {
          label: "NGO Verification",
          href: "/admin",
          icon: IconFileCheck,
          exact: true,
        },
        {
          label: "Governance & Policies",
          href: "/admin#governance",
          icon: IconShieldLock,
          badge: "Admin",
        },
        {
          label: "Platform Audit",
          href: "/admin#audit",
          icon: IconHistory,
          badge: "Upcoming",
        },
      ],
    };
  }

  // 2. Verified NGO Workspace Context
  if (authData.ngo && authData.ngo.verification_status === "VERIFIED") {
    return {
      sectionTitle: authData.ngo.name || "NGO Workspace",
      items: [
        {
          label: "Workspace Overview",
          href: "/ngo",
          icon: IconLayoutDashboard,
          exact: true,
        },
        {
          label: "Beneficiaries",
          href: "/ngo?tab=beneficiaries",
          icon: IconUserHeart,
        },
        {
          label: "Available Donations",
          href: "/ngo?tab=donations",
          icon: IconBoxSeam,
        },
        {
          label: "Drives",
          href: "/ngo?tab=drives",
          icon: IconWorld,
        },
        {
          label: "Team & Members",
          href: "/ngo?tab=members",
          icon: IconUsers,
        },
        {
          label: "Organization Settings",
          href: "/ngo#settings",
          icon: IconSettings,
          badge: authData.ngo.role === "NGO_ADMIN" ? "Admin" : "Member",
        },
      ],
    };
  }

  // 3. General User Context (default)
  return {
    sectionTitle: "Personal Hub",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: IconLayoutDashboard,
        exact: true,
      },
      {
        label: "My Volunteering",
        href: "/drives",
        icon: IconHeartHandshake,
        badge: "Explore",
      },
      {
        label: "My Drives",
        href: "/volunteer/drives",
        icon: IconWorld,
      },
      {
        label: "My Donations",
        href: "/dashboard/donations",
        icon: IconCoin,
      },
      {
        label: "Profile & Account",
        href: "/dashboard#profile",
        icon: IconUser,
      },
      {
        label: "Register an NGO",
        href: "/ngo-onboarding",
        icon: IconBuildingCommunity,
      },
    ],
  };
}

export function SidebarNav({ authData, onNavigate }: SidebarNavProps): React.JSX.Element {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab");

  const { sectionTitle, items } = getNavItemsForContext(authData);

  const isItemActive = (item: NavItem): boolean => {
    if (item.href.includes("?tab=")) {
      const targetTab = item.href.split("?tab=")[1];
      return pathname === "/ngo" && currentTab === targetTab;
    }
    if (item.exact) {
      if (item.href === "/ngo") {
        return pathname === "/ngo" && !currentTab;
      }
      return pathname === item.href;
    }
    return pathname.startsWith(item.href.split("#")[0]);
  };

  return (
    <nav className="flex flex-col gap-1 px-3 py-2" aria-label="Sidebar navigation">
      <div className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
        {sectionTitle}
      </div>

      {items.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item);

        return (
          <Link
            key={item.href + item.label}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
              active
                ? "bg-primary/10 text-primary font-semibold"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <div className="flex items-center gap-3">
              <Icon
                size={18}
                className={
                  active
                    ? "text-primary"
                    : "text-muted-foreground group-hover:text-foreground"
                }
              />
              <span>{item.label}</span>
            </div>

            {item.badge ? (
              <span
                className={`rounded-sm px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground group-hover:text-foreground"
                }`}
              >
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
