"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  IconToolsKitchen2,
  IconClock,
  IconMapPin,
  IconRefresh,
  IconChevronDown,
  IconChevronUp,
  IconArrowRight,
  IconShieldLock,
} from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NgoClaimModal, type NearbyDonation } from "./NgoClaimModal";

interface UrgentFoodAlertBannerProps {
  isAdmin: boolean;
}

function formatExpiryTime(
  expiryAt: string | null,
  availableUntil: string,
): {
  label: string;
  isCritical: boolean;
} {
  const targetDate = new Date(expiryAt || availableUntil);
  const now = new Date();
  const diffMs = targetDate.getTime() - now.getTime();

  if (diffMs <= 0) {
    return { label: "Expiring immediately", isCritical: true };
  }

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffHours < 1) {
    return { label: `Expires in ${diffMinutes}m`, isCritical: true };
  }
  if (diffHours < 4) {
    return { label: `Expires in ${diffHours}h ${diffMinutes}m`, isCritical: true };
  }
  if (diffHours < 24) {
    return { label: `Expires in ${diffHours}h`, isCritical: false };
  }
  const diffDays = Math.floor(diffHours / 24);
  return { label: `Expires in ${diffDays}d`, isCritical: false };
}

export function UrgentFoodAlertBanner({
  isAdmin,
}: UrgentFoodAlertBannerProps): React.JSX.Element | null {
  const [isExpanded, setIsExpanded] = useState(false);
  const [claimTarget, setClaimTarget] = useState<NearbyDonation | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["ngo-available-donations"],
    queryFn: async (): Promise<NearbyDonation[]> => {
      const res = await fetch("/api/ngo/donations");
      if (!res.ok) throw new Error("Unable to check nearby food donations.");
      const json = await res.json();
      return (json.data || []) as NearbyDonation[];
    },
    // Poll every 60 seconds to detect incoming donations proactively
    refetchInterval: 60000,
  });

  const foodDonations = useMemo(() => {
    if (!data || data.length === 0) return [];
    return data
      .filter((item) => item.donation_type === "FOOD")
      .sort((a, b) => {
        const timeA = new Date(a.expiry_at || a.available_until).getTime();
        const timeB = new Date(b.expiry_at || b.available_until).getTime();
        if (timeA !== timeB) return timeA - timeB;
        return a.distance_km - b.distance_km;
      });
  }, [data]);

  if (isLoading || isError || foodDonations.length === 0) {
    return null;
  }

  const handleClaimSuccess = () => {
    setClaimTarget(null);
    void queryClient.invalidateQueries({ queryKey: ["ngo-available-donations"] });
    void queryClient.invalidateQueries({ queryKey: ["ngo-donation-claims"] });
  };

  const displayedList = isExpanded ? foodDonations : foodDonations.slice(0, 1);

  return (
    <>
      <section
        aria-label="Urgent Food Donations Alert"
        className="rounded-xl border border-amber-500/40 bg-amber-50/50 dark:bg-amber-950/25 p-4 sm:p-5 shadow-xs space-y-4"
      >
        {/* Banner Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-600 text-white shadow-xs">
              <IconToolsKitchen2 size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-heading text-sm font-bold text-foreground">
                  Urgent Food Donation{foodDonations.length > 1 ? "s" : ""} Available
                  Nearby
                </h3>
                <span className="rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[11px] font-bold px-2 py-0.5 border border-amber-500/30">
                  {foodDonations.length} within 10 km
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Perishable food relief requiring prompt claim and dispatch.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
              title="Refresh nearby food listings"
              aria-label="Refresh food listings"
            >
              <IconRefresh size={14} className={isFetching ? "animate-spin" : ""} />
            </button>
            {foodDonations.length > 1 && (
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <span>
                  {isExpanded ? "Collapse" : `View all (${foodDonations.length})`}
                </span>
                {isExpanded ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
              </button>
            )}
          </div>
        </div>

        {/* Donation Items */}
        <div className="space-y-3">
          {displayedList.map((item) => {
            const expiryInfo = formatExpiryTime(item.expiry_at, item.available_until);
            return (
              <div
                key={item.id}
                className="rounded-lg border border-amber-500/25 bg-card p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-foreground">
                      {item.quantity} {item.unit} · {item.title}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        expiryInfo.isCritical
                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/20"
                      }`}
                    >
                      <IconClock size={11} />
                      {expiryInfo.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <IconMapPin size={13} className="text-muted-foreground/80" />
                      <span>{item.distance_km.toFixed(1)} km away</span>
                    </span>
                    {item.address && (
                      <span className="truncate max-w-xs">{item.address}</span>
                    )}
                    {item.donor_type && (
                      <span className="text-[11px] bg-muted/60 px-1.5 py-0.5 rounded text-muted-foreground">
                        {item.donor_type}
                      </span>
                    )}
                  </div>

                  {item.description && (
                    <p className="text-xs text-muted-foreground/90 line-clamp-1">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => setClaimTarget(item)}
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs cursor-pointer"
                    >
                      <span>Review &amp; Claim</span>
                      <IconArrowRight size={13} />
                    </button>
                  ) : (
                    <Link
                      href="/ngo?tab=donations"
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      <IconShieldLock size={13} className="text-muted-foreground" />
                      <span>View in Pool</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Link to full donations pool */}
        <div className="flex items-center justify-between pt-1 border-t border-amber-500/20 text-xs text-muted-foreground">
          <span>
            {foodDonations.length === 1
              ? "All listings are within the 10 km operational threshold."
              : `Showing ${displayedList.length} of ${foodDonations.length} urgent food listings.`}
          </span>
          <Link
            href="/ngo?tab=donations"
            className="text-primary hover:underline font-semibold inline-flex items-center gap-1"
          >
            <span>Open Donations Pool</span>
            <IconArrowRight size={12} />
          </Link>
        </div>
      </section>

      {/* Claim Modal */}
      {claimTarget && (
        <NgoClaimModal
          donation={claimTarget}
          isOpen={Boolean(claimTarget)}
          onClose={() => setClaimTarget(null)}
          onClaimSuccess={handleClaimSuccess}
        />
      )}
    </>
  );
}
