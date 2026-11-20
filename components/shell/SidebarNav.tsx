"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  IconLayoutDashboard,
  IconHeartHandshake,
  IconCoin,
  IconUser,
  IconUsers,
  IconUserHeart,
  IconFileCheck,
  IconHistory,
  IconBoxSeam,
  IconWorld,
  IconClipboardCheck,
  IconUsersGroup,
  IconMapPin,
  IconPackage,
  IconChartBar,
  IconWifi,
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
  isCollapsed?: boolean;
  onNavigate?: () => void;
}

export function getNavItemsForContext(
  authData: AuthMeData | null,
  beneficiaryCount?: number | null,
): {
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
          label: "Platform Analytics",
          href: "/admin?tab=analytics",
          icon: IconChartBar,
          badge: "AI",
        },
        {
          label: "Platform Audit",
          href: "/admin/audit",
          icon: IconHistory,
        },
        {
          label: "Geospatial Map",
          href: "/admin/map",
          icon: IconMapPin,
        },
      ],
    };
  }

  // 2. Verified NGO Workspace Context
  if (authData.ngo && authData.ngo.verification_status === "VERIFIED") {
    const isNgoAdmin = authData.ngo.role === "NGO_ADMIN";
    const items: NavItem[] = [
      {
        label: "Workspace Overview",
        href: "/ngo",
        icon: IconLayoutDashboard,
        exact: true,
      },
      {
        label: "Operational Analytics",
        href: "/ngo?tab=analytics",
        icon: IconChartBar,
        badge: "AI",
      },
      {
        label: "Geospatial Map",
        href: "/ngo?tab=map",
        icon: IconMapPin,
        badge: "Live",
      },
      {
        label: "Beneficiaries",
        href: "/ngo?tab=beneficiaries",
        icon: IconUserHeart,
        badge:
          typeof beneficiaryCount === "number" && beneficiaryCount > 0
            ? String(beneficiaryCount)
            : undefined,
      },
    ];

    if (isNgoAdmin) {
      items.push(
        {
          label: "Drives",
          href: "/ngo?tab=drives",
          icon: IconWorld,
        },
        {
          label: "Volunteer Applications",
          href: "/ngo?tab=volunteers",
          icon: IconClipboardCheck,
        },
        {
          label: "Group Applications",
          href: "/ngo?tab=group-volunteers",
          icon: IconUsersGroup,
        },
        {
          label: "Member Availability",
          href: "/ngo?tab=availability",
          icon: IconWifi,
          badge: "Live",
        },
      );
    }

    items.push(
      {
        label: "Received Resources",
        href: "/ngo?tab=resources",
        icon: IconPackage,
      },
      {
        label: "Available Donations",
        href: "/ngo?tab=donations",
        icon: IconBoxSeam,
      },
      {
        label: "Team & Members",
        href: "/ngo?tab=members",
        icon: IconUsers,
      },
    );

    return {
      sectionTitle: authData.ngo.name || "NGO Workspace",
      items,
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
        label: "Explore Map",
        href: "/dashboard/map",
        icon: IconMapPin,
        badge: "Live",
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
        href: "/dashboard/profile",
        icon: IconUser,
      },
    ],
  };
}

export function SidebarNav({
  authData,
  isCollapsed = false,
  onNavigate,
}: SidebarNavProps): React.JSX.Element {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab");

  const isVerifiedNgo = Boolean(
    authData?.ngo && authData.ngo.verification_status === "VERIFIED",
  );

  const { data: beneficiaryCount } = useQuery<number | null>({
    queryKey: ["ngo-beneficiary-count"],
    queryFn: async () => {
      const res = await fetch("/api/ngo/beneficiaries?status=ACTIVE&limit=1");
      if (!res.ok) return null;
      const json = await res.json();
      return typeof json.data?.totalCount === "number" ? json.data.totalCount : null;
    },
    enabled: isVerifiedNgo,
    staleTime: 30000,
  });

  const { sectionTitle, items } = getNavItemsForContext(authData, beneficiaryCount);

  const isItemActive = (item: NavItem): boolean => {
    // 1. Tab query parameter matching
    if (item.href.includes("?tab=")) {
      const [basePath, query] = item.href.split("?");
      const targetTab = new URLSearchParams(query).get("tab");
      return pathname === basePath && currentTab === targetTab;
    }

    // 2. Hash anchor matching
    if (item.href.includes("#")) {
      const [basePath, targetHash] = item.href.split("#");
      if (pathname !== basePath) return false;
      if (typeof window !== "undefined" && window.location.hash) {
        return window.location.hash === `#${targetHash}`;
      }
      return false;
    }

    // 3. Exact matching
    if (item.exact) {
      if (item.href === "/ngo") {
        return pathname === "/ngo" && !currentTab;
      }
      if (item.href === "/admin") {
        return pathname === "/admin" && !currentTab;
      }
      return pathname === item.href;
    }

    // 4. Sub-route matching (e.g. /volunteer/drives or /admin/audit)
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <nav
      className={`flex flex-col gap-1 ${isCollapsed ? "px-2 py-2" : "px-3 py-2"}`}
      aria-label="Sidebar navigation"
    >
      {isCollapsed ? (
        <div className="my-1.5 mx-auto w-6 border-t border-border" />
      ) : (
        <div className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 truncate">
          {sectionTitle}
        </div>
      )}

      {items.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item);

        if (isCollapsed) {
          return (
            <Link
              key={item.href + item.label}
              href={item.href}
              onClick={onNavigate}
              title={item.label}
              aria-label={item.label}
              className={`group relative flex h-10 w-10 mx-auto items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                active
                  ? "bg-primary/10 text-primary font-semibold shadow-2xs"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              }`}
            >
              <Icon
                size={20}
                className={
                  active
                    ? "text-primary"
                    : "text-muted-foreground group-hover:text-foreground"
                }
              />
              {item.badge && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary" />
              )}
            </Link>
          );
        }

        return (
          <Link
            key={item.href + item.label}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
              active
                ? "bg-primary/10 text-primary font-semibold shadow-2xs"
                : "text-muted-foreground hover:bg-muted/80 hover:text-foreground"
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
              <span className="truncate">{item.label}</span>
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
