"use client";

import React, { useState } from "react";
import {
  IconLoader2,
  IconClipboardCheck,
  IconPackage,
  IconUser,
  IconClock,
  IconRefresh,
  IconSparkles,
  IconTruck,
} from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NgoReceiptModal, type DonationClaim } from "./NgoReceiptModal";
import { DonationCollectorRecommendationModal } from "@/features/assignments";

const formatDate = (value: string): string =>
  new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

const STATUS_LABELS: Record<string, string> = {
  CLAIMED: "Claimed",
  RECEIVED: "Received",
};

interface NgoDonationClaimsViewProps {
  isAdmin: boolean;
}

export function NgoDonationClaimsView({
  isAdmin,
}: NgoDonationClaimsViewProps): React.JSX.Element {
  const [selectedClaim, setSelectedClaim] = useState<DonationClaim | null>(null);
  const [recommendationDonationId, setRecommendationDonationId] = useState<string | null>(
    null,
  );
  const queryClient = useQueryClient();

  const claims = useQuery({
    queryKey: ["ngo-donation-claims"],
    queryFn: async (): Promise<DonationClaim[]> => {
      const res = await fetch("/api/ngo/donations/claims");
      if (!res.ok) throw new Error("Failed to load claims.");
      const json = await res.json();
      return json.data || [];
    },
  });

  const handleReceiptSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ["ngo-donation-claims"] });
    void queryClient.invalidateQueries({ queryKey: ["ngo-resources"] });
    void queryClient.invalidateQueries({ queryKey: ["member-assignments"] });
  };

  if (claims.isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (claims.isError) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive flex items-center justify-between gap-3">
        <span>Could not load claimed donations.</span>
        <button
          onClick={() => void claims.refetch()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-semibold hover:bg-destructive/10 transition-colors"
        >
          <IconRefresh size={13} />
          Retry
        </button>
      </div>
    );
  }

  if (!claims.data?.length) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        <IconClipboardCheck className="mx-auto mb-3 text-muted-foreground/50" size={32} />
        <p className="font-medium">No claimed donations yet.</p>
        <p className="text-xs mt-1">
          When you claim a nearby donation, it will appear here for receipt confirmation.
        </p>
      </div>
    );
  }

  const pendingClaims = claims.data.filter((c) => c.status === "CLAIMED");
  const receivedClaims = claims.data.filter((c) => c.status !== "CLAIMED");

  return (
    <>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground">
              Claimed Donations
            </h2>
            <p className="text-sm text-muted-foreground">
              {pendingClaims.length} awaiting receipt · {receivedClaims.length} confirmed
            </p>
          </div>
          <button
            onClick={() => void claims.refetch()}
            className="inline-flex items-center gap-1.5 min-h-10 rounded-md border border-border px-3 text-xs font-semibold hover:bg-muted transition-colors"
          >
            {claims.isFetching ? (
              <IconLoader2 size={13} className="animate-spin" />
            ) : (
              <IconRefresh size={13} />
            )}
            Refresh
          </button>
        </div>

        {claims.data.map((claim) => {
          const d = claim.donation;
          const isPending = claim.status === "CLAIMED";
          const activeAssignment = claim.active_assignment;

          return (
            <article
              key={claim.id}
              className={`rounded-xl border p-5 shadow-xs transition-colors ${
                isPending ? "border-primary/30 bg-primary/5" : "border-border bg-card"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-sm font-bold text-foreground">
                      {d ? `${d.quantity} ${d.unit} · ${d.title}` : "—"}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isPending
                          ? "bg-primary/10 text-primary"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {STATUS_LABELS[claim.status] ?? claim.status}
                    </span>
                  </div>
                  {d && (
                    <p className="text-xs text-muted-foreground">
                      {d.donation_type} · {d.address}
                    </p>
                  )}
                </div>

                {isAdmin && isPending && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setRecommendationDonationId(claim.donation_id)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-primary/30 bg-card px-3.5 text-xs font-semibold text-primary hover:bg-primary/5 transition-colors shadow-xs"
                    >
                      <IconSparkles size={14} />
                      AI Assign Collector
                    </button>
                    <button
                      onClick={() => setSelectedClaim(claim)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
                    >
                      <IconPackage size={14} />
                      Confirm Receipt
                    </button>
                  </div>
                )}
              </div>

              {/* Assigned Collector Banner if active */}
              {activeAssignment && (
                <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-medium">
                    <IconTruck
                      size={14}
                      className="text-emerald-600 dark:text-emerald-400"
                    />
                    <span>
                      Assigned Collector:{" "}
                      <strong>
                        {activeAssignment.assigned_to_profile?.full_name || "Team Member"}
                      </strong>
                    </span>
                  </div>
                  <span className="rounded bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 text-[10px] font-bold uppercase">
                    {activeAssignment.status.replace("_", " ")}
                  </span>
                </div>
              )}

              <div className="mt-3 grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
                {claim.claimed_by_profile && (
                  <span className="inline-flex items-center gap-1">
                    <IconUser size={13} />
                    Claimed by {claim.claimed_by_profile.full_name}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <IconClock size={13} />
                  {formatDate(claim.claimed_at)}
                </span>
              </div>

              {claim.notes && (
                <p className="mt-2 text-xs text-muted-foreground italic">
                  &ldquo;{claim.notes}&rdquo;
                </p>
              )}
            </article>
          );
        })}
      </div>

      <NgoReceiptModal
        claim={selectedClaim}
        isOpen={selectedClaim !== null}
        onClose={() => setSelectedClaim(null)}
        onReceiptSuccess={handleReceiptSuccess}
      />

      <DonationCollectorRecommendationModal
        donationId={recommendationDonationId}
        isOpen={recommendationDonationId !== null}
        onClose={() => setRecommendationDonationId(null)}
        onAssigned={() => void claims.refetch()}
      />
    </>
  );
}
