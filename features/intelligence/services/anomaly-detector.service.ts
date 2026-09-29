import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type {
  AnomalyResponsePayload,
  OperationalAnomalyDTO,
} from "../types/anomaly.types";

export const ANOMALY_THRESHOLDS = {
  VELOCITY_SPIKE_RATIO: 3.0, // 300% of daily baseline
  MIN_SPIKE_QUANTITY: 10,
  CLAIM_LAG_WARNING_HOURS: 48,
  CLAIM_LAG_HIGH_HOURS: 72,
} as const;

/**
 * Detects operational anomalies for a specific NGO or platform-wide for admin review.
 * Purely advisory and statistical.
 */
export async function detectOperationalAnomalies(
  supabase: SupabaseClient<Database>,
  options: {
    ngoId?: string;
    windowDays?: number;
    isPlatformAdmin?: boolean;
  },
): Promise<AnomalyResponsePayload> {
  const { ngoId, windowDays = 30 } = options;
  const now = new Date();
  const nowIso = now.toISOString();
  const windowStart = new Date(now.getTime() - windowDays * 86400000).toISOString();
  const last24hStart = new Date(now.getTime() - 24 * 3600000).toISOString();

  const anomalies: OperationalAnomalyDTO[] = [];

  // ===========================================================================
  // SIGNAL 1: Distribution Velocity Spikes (Last 24 Hours vs 30-Day Daily Average)
  // ===========================================================================
  let distQuery = supabase
    .from("resource_distributions")
    .select("id, ngo_id, category, unit, quantity, distributed_at")
    .gte("distributed_at", windowStart);

  if (ngoId) {
    distQuery = distQuery.eq("ngo_id", ngoId);
  }

  const { data: distributions } = await distQuery;

  if (distributions && distributions.length > 0) {
    // Group distributions by (ngo_id, category, unit)
    interface VolMetrics {
      totalWindowQty: number;
      last24hQty: number;
      ngoId: string;
      category: string;
      unit: string;
    }

    const groupMap = new Map<string, VolMetrics>();

    distributions.forEach((d) => {
      const org = d.ngo_id;
      const cat = (d.category || "GENERAL").trim().toUpperCase();
      const unit = (d.unit || "units").trim().toLowerCase();
      const key = `${org}__${cat}__${unit}`;
      const qty = Number(d.quantity || 0);

      const existing = groupMap.get(key) || {
        totalWindowQty: 0,
        last24hQty: 0,
        ngoId: org,
        category: cat,
        unit,
      };

      existing.totalWindowQty += qty;
      if (new Date(d.distributed_at) >= new Date(last24hStart)) {
        existing.last24hQty += qty;
      }
      groupMap.set(key, existing);
    });

    groupMap.forEach((metrics, key) => {
      const dailyBaseline = metrics.totalWindowQty / Math.max(1, windowDays);
      if (
        metrics.last24hQty >= ANOMALY_THRESHOLDS.MIN_SPIKE_QUANTITY &&
        dailyBaseline > 0 &&
        metrics.last24hQty >= dailyBaseline * ANOMALY_THRESHOLDS.VELOCITY_SPIKE_RATIO
      ) {
        const spikeRatio = (metrics.last24hQty / dailyBaseline).toFixed(1);
        anomalies.push({
          id: `spike-${key}-${now.getTime()}`,
          type: "DISTRIBUTION_VELOCITY_SPIKE",
          title: "Distribution Velocity Spike",
          severity: Number(spikeRatio) > 5.0 ? "HIGH" : "WARNING",
          affectedEntityId: metrics.ngoId,
          affectedEntityType: "DISTRIBUTION",
          affectedEntityName: `${metrics.category} (${metrics.unit})`,
          observedValue: `${metrics.last24hQty} ${metrics.unit} in last 24h`,
          baselineValue: `~${dailyBaseline.toFixed(1)} ${metrics.unit}/day baseline`,
          thresholdApplied: `>${ANOMALY_THRESHOLDS.VELOCITY_SPIKE_RATIO * 100}% baseline volume`,
          evidence: [
            `24-hour distribution volume (${metrics.last24hQty} ${metrics.unit}) is ${spikeRatio}x higher than the ${windowDays}-day average.`,
            `Total volume distributed in observation window: ${metrics.totalWindowQty} ${metrics.unit}.`,
          ],
          suggestedReviewAction:
            "Operational review recommended to verify distribution logs against active relief drive events.",
          timeWindowDescription: "Last 24 hours vs 30-day baseline",
          detectedAt: nowIso,
        });
      }
    });
  }

  // ===========================================================================
  // SIGNAL 2: Unreceived Claim Lag / Stalled Physical Intake
  // ===========================================================================
  let claimsQuery = supabase
    .from("donation_claims")
    .select(
      "id, ngo_id, claimed_at, status, received_at, donation_id, donations (id, title, donation_type, available_until, expiry_at)",
    )
    .is("received_at", null);

  if (ngoId) {
    claimsQuery = claimsQuery.eq("ngo_id", ngoId);
  }

  const { data: unreceivedClaims } = await claimsQuery;

  if (unreceivedClaims) {
    unreceivedClaims.forEach((claim) => {
      const claimedTime = new Date(claim.claimed_at).getTime();
      const hoursSinceClaim = (now.getTime() - claimedTime) / (1000 * 3600);

      if (hoursSinceClaim >= ANOMALY_THRESHOLDS.CLAIM_LAG_WARNING_HOURS) {
        const donation = Array.isArray(claim.donations)
          ? claim.donations[0]
          : claim.donations;
        const donationTitle = donation ? donation.title : "Donation Package";
        const isUrgent =
          hoursSinceClaim >= ANOMALY_THRESHOLDS.CLAIM_LAG_HIGH_HOURS ||
          (donation?.expiry_at &&
            new Date(donation.expiry_at).getTime() - now.getTime() < 24 * 3600000);

        anomalies.push({
          id: `claim-lag-${claim.id}`,
          type: "UNRECEIVED_CLAIM_LAG",
          title: "Stalled Donation Intake",
          severity: isUrgent ? "HIGH" : "WARNING",
          affectedEntityId: claim.id,
          affectedEntityType: "DONATION_CLAIM",
          affectedEntityName: donationTitle,
          observedValue: `${Math.round(hoursSinceClaim)} hours elapsed since claim`,
          baselineValue: "< 24 hours typical intake confirmation",
          thresholdApplied: `> ${ANOMALY_THRESHOLDS.CLAIM_LAG_WARNING_HOURS} hours unreceived`,
          evidence: [
            `Donation was claimed ${Math.round(hoursSinceClaim)} hours ago without receipt confirmation.`,
            donation?.expiry_at
              ? `Donation expiration scheduled: ${new Date(donation.expiry_at).toLocaleString()}`
              : "Pending physical intake inspection and stock receipt.",
          ],
          suggestedReviewAction:
            "Confirm physical collection with the donor or update intake status in the donation ledger.",
          timeWindowDescription: `Elapsed: ${Math.round(hoursSinceClaim)} hours`,
          detectedAt: nowIso,
        });
      }
    });
  }

  // Count severities
  const severityCounts = {
    info: anomalies.filter((a) => a.severity === "INFO").length,
    warning: anomalies.filter((a) => a.severity === "WARNING").length,
    high: anomalies.filter((a) => a.severity === "HIGH").length,
  };

  return {
    scope: ngoId ? "NGO" : "PLATFORM",
    ngoId,
    totalAnomaliesFound: anomalies.length,
    severityCounts,
    anomalies,
    generatedAt: nowIso,
  };
}
