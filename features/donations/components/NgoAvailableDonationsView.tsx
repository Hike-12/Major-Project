"use client";

import React, { useState } from "react";
import {
  IconCalendar,
  IconClock,
  IconMapPin,
  IconPhoto,
  IconX,
  IconLoader2,
  IconRefresh,
  IconShieldLock,
} from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NgoClaimModal, type NearbyDonation } from "./NgoClaimModal";
import { NgoDonationClaimsView } from "./NgoDonationClaimsView";
import { NgoResourcesView } from "./NgoResourcesView";
import { RecommendedDonationsBanner } from "@/features/intelligence";

type SubTab = "available" | "claimed" | "resources";

const SUB_TABS: { key: SubTab; label: string }[] = [
  { key: "available", label: "Available Nearby" },
  { key: "claimed", label: "Claimed by Us" },
  { key: "resources", label: "Received Resources" },
];

const formatDate = (value: string): string =>
  new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

interface NgoAvailableDonationsViewProps {
  isAdmin: boolean;
  initialTab?: SubTab;
}

export function NgoAvailableDonationsView({
  isAdmin,
  initialTab = "available",
}: NgoAvailableDonationsViewProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<SubTab>(initialTab);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [claimTarget, setClaimTarget] = useState<NearbyDonation | null>(null);
  const queryClient = useQueryClient();

  const donations = useQuery({
    queryKey: ["ngo-available-donations"],
    queryFn: async (): Promise<NearbyDonation[]> => {
      const response = await fetch("/api/ngo/donations");
      if (!response.ok) throw new Error("Unable to load nearby donations.");
      const payload = await response.json();
      return (payload.data || []) as NearbyDonation[];
    },
    enabled: activeTab === "available",
  });

  const handleClaimSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ["ngo-available-donations"] });
    void queryClient.invalidateQueries({ queryKey: ["ngo-donation-claims"] });
  };

  const renderAvailableContent = (): React.JSX.Element => {
    if (donations.isLoading) {
      return (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      );
    }

    if (donations.isError) {
      return (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive flex items-center justify-between gap-3">
          <span>Nearby donations could not be loaded.</span>
          <button
            onClick={() => void donations.refetch()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-semibold hover:bg-destructive/10 transition-colors"
          >
            <IconRefresh size={13} />
            Retry
          </button>
        </div>
      );
    }

    if (!donations.data?.length) {
      return (
        <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          <IconMapPin className="mx-auto mb-2 text-muted-foreground/50" size={30} />
          <p className="font-medium">No active donations are available within 10 km.</p>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <RecommendedDonationsBanner
          isAdmin={isAdmin}
          onClaimDonation={(donationId) => {
            const match = donations.data?.find((d) => d.id === donationId);
            if (match) {
              setClaimTarget(match);
            }
          }}
        />

        <div className="flex items-center justify-between pt-1">
          <p className="text-sm font-medium text-foreground">
            All Nearby Donations ({donations.data.length})
          </p>
          <button
            onClick={() => void donations.refetch()}
            className="inline-flex items-center gap-1.5 min-h-10 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted transition-colors"
          >
            {donations.isFetching ? (
              <IconLoader2 size={13} className="animate-spin" />
            ) : (
              <IconRefresh size={13} />
            )}
            Refresh
          </button>
        </div>

        {donations.data.map((donation) => (
          <article
            key={donation.id}
            className={`rounded-xl border p-5 shadow-xs ${
              donation.donation_type === "FOOD" && donation.expiry_at
                ? "border-amber-400/60 bg-amber-50/40"
                : "border-border bg-card"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-heading text-base font-bold">
                  {donation.quantity} {donation.unit} {donation.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {donation.donation_type} ·{" "}
                  {String(
                    donation.details.dietaryType ||
                      donation.details.condition ||
                      donation.donor_type,
                  )}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                <IconMapPin size={15} />
                {donation.distance_km.toFixed(1)} km away
              </span>
            </div>

            <div className="mt-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
              <span className="inline-flex items-center gap-1">
                <IconClock size={14} />
                Available until {formatDate(donation.available_until)}
              </span>
              {donation.expiry_at && (
                <span className="inline-flex items-center gap-1">
                  <IconCalendar size={14} />
                  Expires {formatDate(donation.expiry_at)}
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {/* View details toggle */}
              <button
                onClick={() =>
                  setExpandedId(expandedId === donation.id ? null : donation.id)
                }
                className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted transition-colors"
              >
                {expandedId === donation.id ? <IconX size={15} /> : null}
                {expandedId === donation.id ? "Close details" : "View details"}
              </button>

              {/* Claim button – admin only */}
              {isAdmin ? (
                <button
                  onClick={() => setClaimTarget(donation)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Claim Donation
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  <IconShieldLock size={13} />
                  NGO Admin only
                </span>
              )}
            </div>

            {expandedId === donation.id && (
              <div className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
                <p>
                  <strong>Description:</strong>{" "}
                  {donation.description || "No description provided."}
                </p>
                <p>
                  <strong>Donor type:</strong> {donation.donor_type}
                </p>
                <p>
                  <strong>Location:</strong> {donation.address} (
                  {donation.distance_km.toFixed(1)} km away)
                </p>
                <p>
                  <strong>Available:</strong> {formatDate(donation.available_from)} to{" "}
                  {formatDate(donation.available_until)}
                </p>
                {donation.special_instructions && (
                  <p>
                    <strong>Special instructions:</strong> {donation.special_instructions}
                  </p>
                )}
                {donation.images.length > 0 && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <IconPhoto size={16} />
                    {donation.images.length} image
                    {donation.images.length === 1 ? "" : "s"} attached
                  </div>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Page heading */}
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">Donations</h2>
        <p className="text-sm text-muted-foreground">
          Discover, claim, and receive donated resources for your NGO.
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 rounded-xl border border-border bg-muted/40 p-1">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.key
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab panels */}
      {activeTab === "available" && renderAvailableContent()}
      {activeTab === "claimed" && <NgoDonationClaimsView isAdmin={isAdmin} />}
      {activeTab === "resources" && <NgoResourcesView isAdmin={isAdmin} />}

      {/* Claim modal */}
      <NgoClaimModal
        donation={claimTarget}
        isOpen={claimTarget !== null}
        onClose={() => setClaimTarget(null)}
        onClaimSuccess={handleClaimSuccess}
      />
    </div>
  );
}
