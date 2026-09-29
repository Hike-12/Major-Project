"use client";

import React, { useState } from "react";
import {
  IconHeartHandshake,
  IconCheck,
  IconClock,
  IconAlertTriangle,
  IconBuildingCommunity,
  IconUsers,
  IconBox,
  IconRefresh,
  IconHourglass,
  IconPercentage,
} from "@tabler/icons-react";
import { usePlatformAnalytics, usePlatformTrends } from "../hooks/useAnalytics";
import type { AnalyticsTimeWindow } from "../types/analytics.types";
import { MetricKpiCard } from "./MetricKpiCard";
import { AnalyticsTimeWindowSelector } from "./AnalyticsTimeWindowSelector";
import { AnalyticsTimeSeriesChart } from "./AnalyticsTimeSeriesChart";
import { CategoryVolumeBarChart } from "./CategoryVolumeBarChart";
import { DistributionBreakdownChart } from "./DistributionBreakdownChart";
import { AiExecutiveSummaryCard, AskResourceBridgeWidget } from "@/features/ai";

export function PlatformAnalyticsDashboard(): React.JSX.Element {
  const [timeWindow, setTimeWindow] = useState<AnalyticsTimeWindow>("30d");

  const {
    data: summary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    error: summaryError,
    refetch: refetchSummary,
    isFetching: isSummaryFetching,
  } = usePlatformAnalytics(timeWindow);

  const {
    data: trends,
    isLoading: isTrendsLoading,
    isError: isTrendsError,
    error: trendsError,
    refetch: refetchTrends,
    isFetching: isTrendsFetching,
  } = usePlatformTrends(timeWindow);

  const isUpdating = isSummaryFetching || isTrendsFetching;

  const handleRefresh = () => {
    void refetchSummary();
    void refetchTrends();
  };

  return (
    <div className="space-y-8">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h2 className="text-xl font-bold text-foreground tracking-tight">
            Ecosystem Analytics & Operational Metrics
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Deterministic platform KPIs, throughput velocity, inventory balances, and
            relief distribution reach.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <AnalyticsTimeWindowSelector
            value={timeWindow}
            onChange={setTimeWindow}
            disabled={isSummaryLoading}
          />
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isUpdating}
            className="p-2 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all shadow-2xs"
            title="Refresh analytics data"
          >
            <IconRefresh size={16} className={isUpdating ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* AI Executive Summary Card */}
      <AiExecutiveSummaryCard
        scope="PLATFORM"
        windowDays={timeWindow === "7d" ? 7 : timeWindow === "90d" ? 90 : 30}
      />

      {/* Natural Language Analytics Assistant */}
      <AskResourceBridgeWidget defaultExpanded={false} />

      {/* Row 1: Core Flow KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          label="Total Donations"
          value={summary?.donations.total ?? 0}
          subtext={`${summary?.donations.inWindow ?? 0} created in window`}
          icon={IconHeartHandshake}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 dark:bg-blue-950/40"
          tooltip="Total non-cancelled donations posted to the platform."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Donation Claim Rate"
          value={`${summary?.donations.claimRate ?? 0}%`}
          subtext={`${(summary?.donations.claimed ?? 0) + (summary?.donations.received ?? 0)} claimed or received`}
          icon={IconPercentage}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 dark:bg-emerald-950/40"
          tooltip="Percentage of eligible donations claimed by verified NGOs."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Receipt Conversion"
          value={`${summary?.donations.receiptConversion ?? 0}%`}
          subtext={`${summary?.donations.received ?? 0} confirmed received`}
          icon={IconCheck}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50 dark:bg-indigo-950/40"
          tooltip="Percentage of claimed donations successfully confirmed and taken into inventory."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Donation Expiration Rate"
          value={`${summary?.donations.expirationRate ?? 0}%`}
          subtext={`${summary?.donations.expired ?? 0} expired donations`}
          icon={IconAlertTriangle}
          iconColor="text-amber-600"
          iconBg="bg-amber-50 dark:bg-amber-950/40"
          tooltip="Percentage of donations that expired before an NGO could claim them."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
      </div>

      {/* Row 2: Operational Latencies & Beneficiary Reach */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          label="Avg Claim Latency"
          value={`${summary?.donations.avgClaimLatencyHours ?? 0} hrs`}
          subtext="From creation to NGO claim"
          icon={IconClock}
          iconColor="text-sky-600"
          iconBg="bg-sky-50 dark:bg-sky-950/40"
          tooltip="Average time taken for a posted donation to be claimed by a partner organization."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Avg Intake Turnaround"
          value={`${summary?.donations.avgReceiptTurnaroundHours ?? 0} hrs`}
          subtext="From claim to receipt confirm"
          icon={IconHourglass}
          iconColor="text-teal-600"
          iconBg="bg-teal-50 dark:bg-teal-950/40"
          tooltip="Average turnaround time from NGO claim to physical intake confirmation."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Inventory Allocation"
          value={`${summary?.inventoryAndDistributions.allocationRatio ?? 0}%`}
          subtext={`${summary?.inventoryAndDistributions.totalDistributionsCount ?? 0} distributions logged`}
          icon={IconBox}
          iconColor="text-purple-600"
          iconBg="bg-purple-50 dark:bg-purple-950/40"
          tooltip="Ratio of intake resources currently allocated or distributed to verified beneficiaries."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Beneficiary Coverage"
          value={`${summary?.beneficiaries.coverageRate ?? 0}%`}
          subtext={`${summary?.beneficiaries.assistedInWindow ?? 0} of ${summary?.beneficiaries.totalActive ?? 0} active assisted`}
          icon={IconUsers}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 dark:bg-emerald-950/40"
          tooltip="Percentage of registered active beneficiaries who received relief aid in the selected window."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
      </div>

      {/* Row 3: Daily Activity Trends Chart */}
      <AnalyticsTimeSeriesChart
        title="Platform Operational Activity Over Time"
        description="Daily counts of donations created, NGO claims, confirmed intakes, and relief distributions."
        data={trends || []}
        series={[
          { key: "donationsCreated", label: "Donations Created", color: "#3B82F6" },
          { key: "donationsClaimed", label: "Donations Claimed", color: "#10B981" },
          { key: "donationsReceived", label: "Donations Received", color: "#6366F1" },
          { key: "distributionsCount", label: "Distributions", color: "#8B5CF6" },
        ]}
        isLoading={isTrendsLoading}
        isError={isTrendsError}
        errorMessage={trendsError?.message}
        onRetry={refetchTrends}
        isUpdating={isUpdating}
      />

      {/* Row 4: Inventory Breakdown vs Distribution Volume */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryVolumeBarChart
          title="Inventory Volume by Category & Unit"
          description="Total physical quantity received across all partner NGOs, segmented by allocated vs remaining stock."
          data={summary?.inventoryAndDistributions.categoryBreakdown || []}
          isLoading={isSummaryLoading}
          isError={isSummaryError}
          errorMessage={summaryError?.message}
          onRetry={refetchSummary}
          isUpdating={isUpdating}
        />

        <DistributionBreakdownChart
          title="Relief Distributed in Selected Window"
          description="Cumulative aid distributed directly to beneficiaries, grouped by category and physical unit."
          data={summary?.inventoryAndDistributions.distributionBreakdown || []}
          isLoading={isSummaryLoading}
          isError={isSummaryError}
          errorMessage={summaryError?.message}
          onRetry={refetchSummary}
          isUpdating={isUpdating}
        />
      </div>

      {/* Row 5: NGO Network & Community Volunteer Impact */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          label="Verified Partner NGOs"
          value={summary?.ngoNetwork.verifiedNgos ?? 0}
          subtext={`${summary?.ngoNetwork.pendingNgos ?? 0} pending review`}
          icon={IconBuildingCommunity}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 dark:bg-blue-950/40"
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Active NGOs in Window"
          value={summary?.ngoNetwork.activeNgosInWindow ?? 0}
          subtext="Participated in claims or aid"
          icon={IconBuildingCommunity}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 dark:bg-emerald-950/40"
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Volunteer Attendance"
          value={`${summary?.volunteers.attendanceRate ?? 0}%`}
          subtext={`${summary?.volunteers.presentRegistrations ?? 0} of ${summary?.volunteers.totalRegistrations ?? 0} attended`}
          icon={IconUsers}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50 dark:bg-indigo-950/40"
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Verified Volunteer Hours"
          value={`${summary?.volunteers.totalVolunteerHours ?? 0} hrs`}
          subtext={`Across ${summary?.volunteers.completedDrives ?? 0} completed drives`}
          icon={IconHeartHandshake}
          iconColor="text-purple-600"
          iconBg="bg-purple-50 dark:bg-purple-950/40"
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
      </div>
    </div>
  );
}
