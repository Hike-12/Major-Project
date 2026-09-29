"use client";

import React, { useState } from "react";
import {
  IconHeartHandshake,
  IconCheck,
  IconClock,
  IconBox,
  IconUsers,
  IconPackage,
  IconRefresh,
  IconPercentage,
} from "@tabler/icons-react";
import { useNgoAnalytics, useNgoTrends } from "../hooks/useAnalytics";
import type { AnalyticsTimeWindow } from "../types/analytics.types";
import { MetricKpiCard } from "./MetricKpiCard";
import { AnalyticsTimeWindowSelector } from "./AnalyticsTimeWindowSelector";
import { AnalyticsTimeSeriesChart } from "./AnalyticsTimeSeriesChart";
import { CategoryVolumeBarChart } from "./CategoryVolumeBarChart";
import { DistributionBreakdownChart } from "./DistributionBreakdownChart";
import { AiExecutiveSummaryCard, AskResourceBridgeWidget } from "@/features/ai";

interface NgoAnalyticsDashboardProps {
  ngoId: string;
  ngoName?: string;
}

export function NgoAnalyticsDashboard({
  ngoId,
  ngoName,
}: NgoAnalyticsDashboardProps): React.JSX.Element {
  const [timeWindow, setTimeWindow] = useState<AnalyticsTimeWindow>("30d");

  const {
    data: summary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
    error: summaryError,
    refetch: refetchSummary,
    isFetching: isSummaryFetching,
  } = useNgoAnalytics(timeWindow, ngoId);

  const {
    data: trends,
    isLoading: isTrendsLoading,
    isError: isTrendsError,
    error: trendsError,
    refetch: refetchTrends,
    isFetching: isTrendsFetching,
  } = useNgoTrends(timeWindow, ngoId);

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
            {ngoName ? `${ngoName} — ` : ""}Operational Analytics
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Intake throughput, inventory allocation, beneficiary coverage, and volunteer
            impact metrics.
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
        scope="NGO"
        ngoId={ngoId}
        windowDays={timeWindow === "7d" ? 7 : timeWindow === "90d" ? 90 : 30}
      />

      {/* Natural Language Analytics Assistant */}
      <AskResourceBridgeWidget ngoId={ngoId} defaultExpanded={false} />

      {/* Row 1: Donation Intake KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          label="Donations Claimed"
          value={summary?.intake.claimedCount ?? 0}
          subtext={`${summary?.intake.receivedCount ?? 0} confirmed received`}
          icon={IconHeartHandshake}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 dark:bg-blue-950/40"
          tooltip="Number of donations your NGO has claimed from the platform in the selected window."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Receipt Conversion"
          value={`${summary?.intake.conversionRate ?? 0}%`}
          subtext="Claimed → physically received"
          icon={IconCheck}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 dark:bg-emerald-950/40"
          tooltip="Percentage of your claimed donations that were successfully confirmed as physically received and logged in inventory."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Avg Intake Turnaround"
          value={`${summary?.intake.avgTurnaroundHours ?? 0} hrs`}
          subtext="From claim to receipt confirmation"
          icon={IconClock}
          iconColor="text-sky-600"
          iconBg="bg-sky-50 dark:bg-sky-950/40"
          tooltip="Average time between your NGO claiming a donation and physically confirming its receipt."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Inventory Allocation"
          value={`${summary?.inventory.allocationRatio ?? 0}%`}
          subtext={`${summary?.inventory.totalResourcesCount ?? 0} resource entries`}
          icon={IconPercentage}
          iconColor="text-purple-600"
          iconBg="bg-purple-50 dark:bg-purple-950/40"
          tooltip="Ratio of your received inventory that has been allocated or distributed to registered beneficiaries."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
      </div>

      {/* Row 2: Inventory & Distribution KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          label="Total Stock (Received)"
          value={summary?.inventory.totalQuantity ?? 0}
          subtext="Aggregate quantity units received"
          icon={IconPackage}
          iconColor="text-teal-600"
          iconBg="bg-teal-50 dark:bg-teal-950/40"
          tooltip="Total physical quantity received across all resource categories. Note: this aggregates different units — refer to the breakdown chart below for per-unit detail."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Allocated Quantity"
          value={summary?.inventory.allocatedQuantity ?? 0}
          subtext="Units allocated to beneficiaries"
          icon={IconBox}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-50 dark:bg-indigo-950/40"
          tooltip="Total quantity units currently allocated or distributed to registered beneficiaries."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Distributions Logged"
          value={summary?.distributions.totalDistributionsCount ?? 0}
          subtext="Aid delivery transactions"
          icon={IconHeartHandshake}
          iconColor="text-rose-600"
          iconBg="bg-rose-50 dark:bg-rose-950/40"
          tooltip="Total number of individual resource distribution transactions recorded in the selected window."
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
          tooltip="Percentage of your organization's active registered beneficiaries who received relief aid in the selected window."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
      </div>

      {/* Row 3: Activity Trends */}
      <AnalyticsTimeSeriesChart
        title="Operational Activity Over Time"
        description="Daily intake claims, receipt confirmations, and distributions logged by your organization."
        data={trends || []}
        series={[
          { key: "donationsClaimed", label: "Claims Made", color: "#3B82F6" },
          { key: "donationsReceived", label: "Receipts Confirmed", color: "#10B981" },
          { key: "distributionsCount", label: "Distributions", color: "#8B5CF6" },
          {
            key: "beneficiariesAssisted",
            label: "Beneficiaries Assisted",
            color: "#F59E0B",
          },
        ]}
        isLoading={isTrendsLoading}
        isError={isTrendsError}
        errorMessage={trendsError?.message}
        onRetry={refetchTrends}
        isUpdating={isUpdating}
      />

      {/* Row 4: Inventory & Distribution Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryVolumeBarChart
          title="Inventory by Category & Unit"
          description="Physical stock received, segmented by allocated vs remaining quantity across resource categories."
          data={summary?.inventory.categoryBreakdown || []}
          isLoading={isSummaryLoading}
          isError={isSummaryError}
          errorMessage={summaryError?.message}
          onRetry={refetchSummary}
          isUpdating={isUpdating}
        />

        <DistributionBreakdownChart
          title="Aid Distributed in Window"
          description="Cumulative relief distributed directly to your beneficiaries, grouped by category and physical unit."
          data={summary?.distributions.categoryBreakdown || []}
          isLoading={isSummaryLoading}
          isError={isSummaryError}
          errorMessage={summaryError?.message}
          onRetry={refetchSummary}
          isUpdating={isUpdating}
        />
      </div>

      {/* Row 5: Volunteer Impact */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricKpiCard
          label="Total Relief Drives"
          value={summary?.volunteers.totalDrives ?? 0}
          subtext="Drives organized by your NGO"
          icon={IconHeartHandshake}
          iconColor="text-blue-600"
          iconBg="bg-blue-50 dark:bg-blue-950/40"
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Volunteer Registrations"
          value={summary?.volunteers.totalRegistrations ?? 0}
          subtext={`${summary?.volunteers.presentRegistrations ?? 0} confirmed attended`}
          icon={IconUsers}
          iconColor="text-teal-600"
          iconBg="bg-teal-50 dark:bg-teal-950/40"
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Volunteer Attendance"
          value={`${summary?.volunteers.attendanceRate ?? 0}%`}
          subtext="Present / registered ratio"
          icon={IconCheck}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-50 dark:bg-emerald-950/40"
          tooltip="Percentage of registered volunteers who were confirmed present at drives."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
        <MetricKpiCard
          label="Volunteer Hours"
          value={`${summary?.volunteers.totalVolunteerHours ?? 0} hrs`}
          subtext="Verified community contribution"
          icon={IconClock}
          iconColor="text-purple-600"
          iconBg="bg-purple-50 dark:bg-purple-950/40"
          tooltip="Estimated volunteer hours logged based on drive attendance records."
          isLoading={isSummaryLoading}
          isUpdating={isUpdating}
        />
      </div>
    </div>
  );
}
