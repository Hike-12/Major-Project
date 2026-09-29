"use client";

import React, { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  IconClock,
  IconShieldCheck,
  IconBan,
  IconAlertTriangle,
  IconSearch,
  IconRefresh,
  IconChartBar,
} from "@tabler/icons-react";
import { useAdminNgos } from "@/features/admin/hooks/useAdminNgos";
import { NgoVerificationTable } from "./NgoVerificationTable";
import { NgoReviewModal } from "./NgoReviewModal";
import { PlatformAnalyticsDashboard } from "@/features/analytics";
import { AnomalyAlertBanner } from "@/features/intelligence";
import type {
  AdminNgoItem,
  NgoVerificationStatus,
} from "@/features/admin/services/admin-ngo.service";

type AdminTab = "governance" | "analytics";

export function AdminDashboard(): React.JSX.Element {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tabParam = searchParams.get("tab");
  const adminTab: AdminTab = tabParam === "analytics" ? "analytics" : "governance";

  const setAdminTab = (tab: AdminTab) => {
    if (tab === "analytics") {
      router.push("/admin?tab=analytics");
    } else {
      router.push("/admin");
    }
  };
  const [selectedStatus, setSelectedStatus] = useState<NgoVerificationStatus | "ALL">(
    "PENDING",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeReviewNgo, setActiveReviewNgo] = useState<AdminNgoItem | null>(null);

  const { ngos, counts, isLoading, isFetching, refetch, verifyMutation } = useAdminNgos(
    selectedStatus,
    searchQuery,
  );

  const handleQuickApprove = (ngo: AdminNgoItem) => {
    verifyMutation.mutate({
      ngoId: ngo.id,
      status: "VERIFIED",
    });
  };

  const handleUpdateStatus = async ({
    ngoId,
    status,
    reason,
  }: {
    ngoId: string;
    status: NgoVerificationStatus;
    reason?: string | null;
  }) => {
    await verifyMutation.mutateAsync({ ngoId, status, reason });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Platform Administration
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            NGO verification governance, registration oversight, and platform-wide
            operational analytics.
          </p>
        </div>
      </div>

      {/* Top-level Tab Switcher */}
      <div className="flex items-center gap-1 border-b border-border">
        <button
          type="button"
          onClick={() => setAdminTab("governance")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
            adminTab === "governance"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <IconShieldCheck size={15} />
          NGO Governance
        </button>
        <button
          type="button"
          onClick={() => setAdminTab("analytics")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
            adminTab === "analytics"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <IconChartBar size={15} />
          Platform Analytics
        </button>
      </div>

      {/* Analytics Tab */}
      {adminTab === "analytics" && <PlatformAnalyticsDashboard />}

      {/* Governance Tab */}
      {adminTab === "governance" && (
        <div className="space-y-6">
          <AnomalyAlertBanner />

          {/* Page Title & Overview */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                NGO Verification &amp; Governance
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Review registration submissions, inspect official proof documents, and
                manage organization authorizations.
              </p>
            </div>

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-md border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              <IconRefresh size={14} className={isFetching ? "animate-spin" : ""} />
              <span>Refresh Queue</span>
            </button>
          </div>

          {/* Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {/* Pending Card */}
            <button
              type="button"
              onClick={() => setSelectedStatus("PENDING")}
              className={`rounded-xl border p-4 text-left transition-all shadow-xs ${
                selectedStatus === "PENDING"
                  ? "border-amber-500 bg-amber-500/10"
                  : "border-border bg-card hover:bg-muted/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Pending Review
                </span>
                <IconClock size={18} className="text-amber-600 dark:text-amber-400" />
              </div>
              <p className="font-heading text-2xl font-bold text-foreground mt-2">
                {counts.pending}
              </p>
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                Requires action
              </span>
            </button>

            {/* Verified Card */}
            <button
              type="button"
              onClick={() => setSelectedStatus("VERIFIED")}
              className={`rounded-xl border p-4 text-left transition-all shadow-xs ${
                selectedStatus === "VERIFIED"
                  ? "border-emerald-500 bg-emerald-500/10"
                  : "border-border bg-card hover:bg-muted/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Verified Active
                </span>
                <IconShieldCheck
                  size={18}
                  className="text-emerald-600 dark:text-emerald-400"
                />
              </div>
              <p className="font-heading text-2xl font-bold text-foreground mt-2">
                {counts.verified}
              </p>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                Full platform access
              </span>
            </button>

            {/* Rejected Card */}
            <button
              type="button"
              onClick={() => setSelectedStatus("REJECTED")}
              className={`rounded-xl border p-4 text-left transition-all shadow-xs ${
                selectedStatus === "REJECTED"
                  ? "border-destructive bg-destructive/10"
                  : "border-border bg-card hover:bg-muted/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Rejected
                </span>
                <IconBan size={18} className="text-destructive" />
              </div>
              <p className="font-heading text-2xl font-bold text-foreground mt-2">
                {counts.rejected}
              </p>
              <span className="text-[11px] text-destructive font-medium">
                Awaiting resubmission
              </span>
            </button>

            {/* Suspended Card */}
            <button
              type="button"
              onClick={() => setSelectedStatus("SUSPENDED")}
              className={`rounded-xl border p-4 text-left transition-all shadow-xs ${
                selectedStatus === "SUSPENDED"
                  ? "border-rose-500 bg-rose-500/10"
                  : "border-border bg-card hover:bg-muted/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Suspended
                </span>
                <IconAlertTriangle
                  size={18}
                  className="text-rose-600 dark:text-rose-400"
                />
              </div>
              <p className="font-heading text-2xl font-bold text-foreground mt-2">
                {counts.suspended}
              </p>
              <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                Access revoked
              </span>
            </button>
          </div>

          {/* Main Table Container */}
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            {/* Controls Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border-b border-border">
              {/* Status Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                <button
                  type="button"
                  onClick={() => setSelectedStatus("PENDING")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedStatus === "PENDING"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  Pending ({counts.pending})
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedStatus("VERIFIED")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedStatus === "VERIFIED"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  Verified ({counts.verified})
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedStatus("REJECTED")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedStatus === "REJECTED"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  Rejected ({counts.rejected})
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedStatus("SUSPENDED")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedStatus === "SUSPENDED"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  Suspended ({counts.suspended})
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedStatus("ALL")}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedStatus === "ALL"
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  All ({counts.all})
                </button>
              </div>

              {/* Search Input */}
              <div className="relative w-full sm:w-64">
                <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <IconSearch size={15} aria-hidden />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search NGO name, email, city..."
                  className="h-9 w-full rounded-md border border-border bg-muted/20 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
            </div>

            {/* Data Table */}
            <NgoVerificationTable
              ngos={ngos}
              onSelectNgo={(ngo) => setActiveReviewNgo(ngo)}
              onQuickApprove={handleQuickApprove}
              isLoading={isLoading}
            />
          </div>
        </div>
      )}

      {/* Review & Decision Modal — always mounted to allow dismissal */}
      <NgoReviewModal
        ngo={activeReviewNgo}
        isOpen={Boolean(activeReviewNgo)}
        onClose={() => setActiveReviewNgo(null)}
        onUpdateStatus={handleUpdateStatus}
        isSubmitting={verifyMutation.isPending}
      />
    </div>
  );
}
